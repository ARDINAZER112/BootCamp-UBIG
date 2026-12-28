<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LoanResource;
use App\Models\Loan;
use App\Models\SavingTransaction;
use App\Models\User;
use App\Support\Fmt;
use App\Support\ReferenceCode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LoanController extends Controller
{
    public function index(Request $r)
    {
        $user = $r->user();

        $q = Loan::query()
            ->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id))
            ->when($r->status, fn ($q, $s) => $q->where('status', $s))
            ->when($r->search, fn ($q, $s) => $q->where('code', 'like', "%$s%"));

        $summary = (clone $q)->selectRaw('status, COUNT(*) as count, COALESCE(SUM(amount),0) as amount')
            ->groupBy('status')->get()
            ->mapWithKeys(fn ($x) => [$x->status => ['count' => (int) $x->count, 'amount' => Fmt::money($x->amount)]]);

        $loans = $q->with('user')->orderByDesc('id')->paginate(min((int) ($r->per_page ?: 10), 50));

        return LoanResource::collection($loans)->additional(['summary' => $summary]);
    }

    public function show(Request $r, Loan $loan)
    {
        if (! $r->user()->isAdmin() && $loan->user_id !== $r->user()->id) {
            return response()->json(['message' => 'Forbidden. Ini bukan pinjaman Anda.'], 403);
        }

        return new LoanResource($loan->load('user'));
    }

    /** Ajukan pinjaman -- ELIGIBILITY GUARD berlapis. */
    public function store(Request $r)
    {
        $cfg  = config('kopdes.loan');
        $data = $r->validate([
            'amount'       => 'required|numeric|min:100000',
            'tenor_months' => "required|integer|between:{$cfg['min_tenor']},{$cfg['max_tenor']}",
            'purpose'      => 'nullable|string|max:150',
        ]);

        $loan = DB::transaction(function () use ($data, $r, $cfg) {
            // kunci anggota -> dua pengajuan bersamaan tidak bisa lolos bersamaan
            $user = User::lockForUpdate()->findOrFail($r->user()->id);

            // 1) lama keanggotaan  -> 403
            if (! $user->joined_at || $user->joined_at->gt(now()->subDays($cfg['min_member_days']))) {
                abort(403, "Belum memenuhi syarat: minimal {$cfg['min_member_days']} hari menjadi anggota");
            }
            // 2) simpanan pokok sudah dibayar -> 403
            if (! SavingTransaction::where('user_id', $user->id)->where('type', 'pokok')->exists()) {
                abort(403, 'Belum memenuhi syarat: simpanan pokok belum dibayar');
            }
            // 3) tidak ada pinjaman aktif -> 409
            if ($user->activeLoan()) {
                abort(409, 'Masih ada pinjaman yang aktif/menunggu persetujuan');
            }
            // 4) plafon = N x total simpanan -> 422 (error per field)
            $max = (float) $user->savings_balance * $cfg['max_multiplier'];
            if ($data['amount'] > $max) {
                throw ValidationException::withMessages([
                    'amount' => 'Maksimal pinjaman Rp '.number_format($max, 0, ',', '.')." ({$cfg['max_multiplier']}x total simpanan)",
                ]);
            }

            $total = $data['amount'] + $data['amount'] * $cfg['interest_rate_per_month'] / 100 * $data['tenor_months'];

            return Loan::create([
                'code'          => ReferenceCode::next('PJM'),
                'user_id'       => $user->id,
                'amount'        => $data['amount'],
                'tenor_months'  => $data['tenor_months'],
                'interest_rate' => $cfg['interest_rate_per_month'],
                'total_payable' => $total,
                'purpose'       => $data['purpose'] ?? null,
                'status'        => 'pending',
            ]);
        });

        return (new LoanResource($loan->load('user')))->response()->setStatusCode(201);
    }

    /** Anggota melunasi pinjamannya sendiri (disbursed -> paid). */
    public function pay(Request $r, Loan $loan)
    {
        if ($loan->user_id !== $r->user()->id) {
            return response()->json(['message' => 'Forbidden. Ini bukan pinjaman Anda.'], 403);
        }

        return new LoanResource($this->transition($loan, 'paid', $r->user()->id)->load('user'));
    }

    /** ADMIN: approve / reject / disburse. */
    public function updateStatus(Request $r, Loan $loan)
    {
        $data = $r->validate([
            'status' => 'required|in:approved,rejected,disbursed',
            'note'   => 'required_if:status,rejected|nullable|string|max:150',
        ]);

        return new LoanResource($this->transition($loan, $data['status'], $r->user()->id, $data['note'] ?? null)->load('user'));
    }

    private function transition(Loan $loan, string $to, int $actorId, ?string $note = null): Loan
    {
        return DB::transaction(function () use ($loan, $to, $actorId, $note) {
            $l = Loan::lockForUpdate()->findOrFail($loan->id);

            if (! $l->canTransitionTo($to)) {
                abort(409, "Pinjaman berstatus {$l->status}, tidak bisa diubah ke {$to}");
            }
            $l->applyTransition($to, $actorId, $note);

            return $l;
        });
    }
}
