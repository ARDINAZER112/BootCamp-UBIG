<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Loan;
use App\Services\ReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function index(ReportService $report)
    {
        return view('admin.dashboard', ['s' => $report->summary()]);
    }

    public function loans(Request $r)
    {
        $loans = Loan::with('user')
            ->when($r->status, fn ($q, $s) => $q->where('status', $s))
            ->orderByDesc('id')->paginate(15)->withQueryString();

        return view('admin.loans', compact('loans'));
    }

    public function updateLoan(Request $r, Loan $loan)
    {
        $data = $r->validate([
            'status' => 'required|in:approved,rejected,disbursed',
            'note'   => 'nullable|string|max:150',
        ]);

        $error = DB::transaction(function () use ($loan, $data, $r) {
            $l = Loan::lockForUpdate()->findOrFail($loan->id);
            if (! $l->canTransitionTo($data['status'])) {
                return "Pinjaman {$l->code} berstatus {$l->status}, tidak bisa diubah ke {$data['status']}";
            }
            $l->applyTransition($data['status'], $r->user()->id, $data['note'] ?? null);

            return null;
        });

        return back()->with($error ? 'error' : 'ok', $error ?? "Pinjaman {$loan->code} -> {$data['status']}");
    }
}
