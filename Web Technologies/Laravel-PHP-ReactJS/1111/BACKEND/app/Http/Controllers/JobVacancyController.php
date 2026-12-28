<?php

namespace App\Http\Controllers;

use App\Models\JobApplyPosition;
use App\Models\JobVacancy;
use App\Models\Validation;
use Illuminate\Http\Request;

class JobVacancyController extends Controller
{
    public function index(Request $request)
    {
        $validation = Validation::where('society_id', $request->user()->id)->first();

        $vacancies = $validation
            ? JobVacancy::with(['category', 'positions'])
                ->where('job_category_id', $validation->job_category_id)
                ->orderBy('id')->get()
            : collect();

        return response()->json([
            'vacancies' => $vacancies->map(fn($v) => [
                'id' => $v->id,
                'category' => $v->category ? [
                    'id' => $v->category->id,
                    'job_category' => $v->category->job_category,
                ] : null,
                'Company' => $v->company,
                'company' => $v->company,
                'address' => $v->address,
                'description' => $v->description,
                'available_position' => $v->positions->map(fn($p) => [
                    'id' => $p->id,
                    'position' => $p->position,
                    'capacity' => (int) $p->capacity,
                    'apply_capacity' => (int) $p->apply_capacity,
                ])->values(),
            ])->values(),
        ], 200);
    }

    public function show(Request $request, $id)
    {
        $v = JobVacancy::with(['category', 'positions'])->find($id);

        if (!$v) {
            return response()->json(['message' => 'Job vacancy not found'], 404);
        }

        $counts = JobApplyPosition::selectRaw('position_id, count(*) as total')
            ->whereIn('position_id', $v->positions->pluck('id'))
            ->groupBy('position_id')
            ->pluck('total', 'position_id');

        return response()->json([
            'vacancy' => [
                'id' => $v->id,
                'category' => $v->category ? [
                    'id' => $v->category->id,
                    'job_category' => $v->category->job_category,
                ] : null,
                'company' => $v->company,
                'address' => $v->address,
                'description' => $v->description,
                'available_position' => $v->positions->map(fn($p) => [
                    'id' => $p->id,
                    'position' => $p->position,
                    'capacity' => (int) $p->capacity,
                    'apply_capacity' => (int) $p->apply_capacity,
                    'apply_count' => (int) ($counts[$p->id] ?? 0),
                ])->values(),
            ],
        ], 200);
    }
}
