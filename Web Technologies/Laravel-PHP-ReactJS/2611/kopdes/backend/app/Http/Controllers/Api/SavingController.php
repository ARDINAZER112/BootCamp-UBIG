<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SavingTransactionResource;
use App\Models\SavingTransaction;
use App\Models\User;
use App\Support\Fmt;
use App\Support\ReferenceCode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SavingController extends Controller
{
    private const NET = "COALESCE(SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END), 0)";

    public function index(Request $r)
    {
        $user = $r->user();
        [$from, $to] = Fmt::range($r->from, $r->to);

        $byType = SavingTransaction::where('user_id', $user->id)
            ->selectRaw('type, '.self::NET.' as balance')->groupBy('type')->pluck('balance', 'type');

        $history = SavingTransaction::where('user_id', $user->id)
            ->when($r->type, fn ($q, $t) => $q->where('type', $t))
            ->when($from, fn ($q, $f) => $q->where('created_at', '>=', $f))
            ->when($to, fn ($q, $t) => $q->where('created_at', '<=', $t))
            ->orderByDesc('id')->paginate(min((int) ($r->per_page ?: 10), 50));

        return SavingTransactionResource::collection($history)->additional([
            'balance' => Fmt::money($user->savings_balance),
            'by_type' => [
                'pokok'    => Fmt::money($byType['pokok'] ?? 0),
                'wajib'    => Fmt::money($byType['wajib'] ?? 0),
                'sukarela' => Fmt::money($byType['sukarela'] ?? 0),
            ],
        ]);
    }

    public function deposit(Request $r)
    {
        $data = $r->validate([
            'type'   => 'required|in:pokok,wajib,sukarela',
            'amount' => 'required|numeric|min:'.config('kopdes.saving.min_amount').'|max:100000000',
            'note'   => 'nullable|string|max:100',
        ]);

        $tx = DB::transaction(function () use ($data, $r) {
            $user = User::lockForUpdate()->findOrFail($r->user()->id);   // kunci baris anggota

            // guard: simpanan pokok hanya sekali
            if ($data['type'] === 'pokok'
                && SavingTransaction::where('user_id', $user->id)->where('type', 'pokok')->exists()) {
                abort(409, 'Simpanan pokok hanya dibayar satu kali');
            }

            $user->increment('savings_balance', $data['amount']);

            return SavingTransaction::create([
                'code'          => ReferenceCode::next('SIM'),
                'user_id'       => $user->id,
                'type'          => $data['type'],
                'direction'     => 'in',
                'amount'        => $data['amount'],
                'balance_after' => $user->savings_balance,
                'note'          => $data['note'] ?? null,
            ]);
        });

        return (new SavingTransactionResource($tx))->response()->setStatusCode(201);
    }

    /** Tarik tunai: hanya dari simpanan SUKARELA. */
    public function withdraw(Request $r)
    {
        $data = $r->validate([
            'amount' => 'required|numeric|min:'.config('kopdes.saving.min_amount'),
            'note'   => 'nullable|string|max:100',
        ]);

        $tx = DB::transaction(function () use ($data, $r) {
            $user = User::lockForUpdate()->findOrFail($r->user()->id);

            if ($user->activeLoan()) {
                abort(409, 'Tidak bisa menarik simpanan selama masih ada pinjaman aktif');
            }

            $sukarela = SavingTransaction::where('user_id', $user->id)->where('type', 'sukarela')
                ->selectRaw(self::NET.' as bal')->first()->bal;

            if ($data['amount'] > $sukarela) {
                abort(409, 'Saldo simpanan sukarela tidak cukup (tersedia '.Fmt::money($sukarela).')');
            }

            $user->decrement('savings_balance', $data['amount']);

            return SavingTransaction::create([
                'code'          => ReferenceCode::next('SIM'),
                'user_id'       => $user->id,
                'type'          => 'sukarela',
                'direction'     => 'out',
                'amount'        => $data['amount'],
                'balance_after' => $user->savings_balance,
                'note'          => $data['note'] ?? 'Penarikan',
            ]);
        });

        return (new SavingTransactionResource($tx))->response()->setStatusCode(201);
    }
}
