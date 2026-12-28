<?php

namespace App\Http\Controllers;

use App\Models\AvailablePosition;
use App\Models\JobApplyPosition;
use App\Models\JobApplySociety;
use App\Models\Validation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ApplicationController extends Controller
{
    // A4f
    public function index(Request $request)
    {
        $applies = JobApplySociety::with(['vacancy.category', 'positions.position'])
            ->where('society_id', $request->user()->id)
            ->orderBy('id')->get()
            ->filter(fn($a) => $a->vacancy);

        return response()->json([
            'vacancies' => $applies->map(fn($a) => [
                'id' => $a->vacancy->id,
                'category' => $a->vacancy->category ? [
                    'id' => $a->vacancy->category->id,
                    'job_category' => $a->vacancy->category->job_category,
                ] : null,
                'company' => $a->vacancy->company,
                'address' => $a->vacancy->address,
                'apply_date' => $a->date?->format('Y-m-d'),
                'position' => $a->positions->map(fn($p) => [
                    'position' => $p->position?->position,
                    'apply_status' => $p->status,
                    'notes' => $a->notes,
                ])->values(),
            ])->values(),
        ], 200);
    }

    // A4a - A4e
    public function store(Request $request)
    {
        $society = $request->user();

        // A4c: validasi harus accepted
        $validation = Validation::where('society_id', $society->id)->first();
        if (!$validation || $validation->status !== 'accepted') {
            return response()->json(['message' => 'Your data validator must be accepted by validator before'], 401);
        }

        // positions bisa array atau string "A,B" atau positions[]
        $positions = $request->input('positions') ?? $request->input('positions[]');
        if (is_string($positions)) {
            $positions = array_values(array_filter(array_map('trim', explode(',', $positions)), 'strlen'));
        }

        // A4d: field tidak valid
        $validator = Validator::make(
            ['vacancy_id' => $request->input('vacancy_id'), 'positions' => $positions, 'notes' => $request->input('notes')],
            ['vacancy_id' => 'required|exists:job_vacancies,id', 'positions' => 'required|array|min:1', 'notes' => 'nullable|string'],
            ['vacancy_id.required' => 'The vacancy id field is required.', 'positions.required' => 'The position field is required.', 'positions.min' => 'The position field is required.']
        );
        if ($validator->fails()) {
            return response()->json(['message' => 'Invalid field', 'errors' => $validator->errors()], 401);
        }

        $vacancyId = (int) $request->input('vacancy_id');

        // A4e: hanya boleh melamar satu kali per lowongan
        if (JobApplySociety::where('society_id', $society->id)->where('job_vacancy_id', $vacancyId)->exists()) {
            return response()->json(['message' => 'Application for a job can only be once'], 401);
        }

        // cocokkan posisi (id atau nama) dan cek batas pelamar
        $resolved = [];
        foreach ($positions as $item) {
            $query = AvailablePosition::where('job_vacancy_id', $vacancyId);
            $pos = is_numeric($item) ? $query->where('id', $item)->first() : $query->where('position', $item)->first();

            if (!$pos) {
                return response()->json([
                    'message' => 'Invalid field',
                    'errors' => ['positions' => ["The selected position {$item} is invalid."]],
                ], 401);
            }
            if (JobApplyPosition::where('position_id', $pos->id)->count() >= $pos->apply_capacity) {
                return response()->json(['message' => "Position {$pos->position} has reached the maximum apply"], 401);
            }
            $resolved[$pos->id] = $pos;
        }

        DB::transaction(function () use ($society, $vacancyId, $request, $resolved) {
            $today = now()->toDateString();

            $apply = JobApplySociety::create([
                'notes' => $request->input('notes'),
                'date' => $today,
                'society_id' => $society->id,
                'job_vacancy_id' => $vacancyId,
            ]);

            foreach ($resolved as $pos) {
                JobApplyPosition::create([
                    'date' => $today,
                    'society_id' => $society->id,
                    'job_vacancy_id' => $vacancyId,
                    'position_id' => $pos->id,
                    'job_apply_societies_id' => $apply->id,
                    'status' => 'pending',
                ]);
            }
        });

        return response()->json(['message' => 'Applying for job successful'], 200);
    }
}
