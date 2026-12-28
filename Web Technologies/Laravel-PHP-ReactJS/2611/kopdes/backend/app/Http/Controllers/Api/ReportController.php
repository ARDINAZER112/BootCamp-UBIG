<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\ReportService;
use Illuminate\Http\Request;

/** Khusus admin (role:admin). */
class ReportController extends Controller
{
    public function summary(ReportService $report)
    {
        return response()->json(['data' => $report->summary()]);
    }

    public function members(Request $r)
    {
        $members = User::where('role', 'user')
            ->withCount(['orders', 'loans'])
            ->when($r->search, fn ($q, $s) => $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('member_no', 'like', "%$s%")))
            ->orderBy('name')->paginate(min((int) ($r->per_page ?: 15), 50));

        return UserResource::collection($members);
    }
}
