<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\citizenvalidation;
use Illuminate\Http\Request;

class CitizenvalidationController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'job_category_id' => 'required|exists:job_categories,id',
            'work_experience' => 'nullable|string',
            'job_position' => 'required|string',
            'reason_accepted' => 'required|string',
        ]);

        $userId = $request->user()->id;

        if (Citizenvalidation::where('user_id', $userId)->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'validation request can only be submitted once'
            ], 409);
        }

        $validation = Citizenvalidation::create($data + ['user_id' => $userId]);
        $validation->refresh();

        return response()->json([
            'status' => 'success',
            'message' => 'Validation request submiited successfully',
            'data' => [
                'validation' => [
                    'id' => $validation->id,
                    'user_id' => $validation->user_id,
                    'job_category' => $validation->job_category,
                    'work_experience' => $validation->work_experience,
                    'job_position' => $validation->job_position,
                    'reason_accepted' => $validation->reason_accepted,
                    'status' => $validation->status,
                    'validator_notes' => $validation->validator_notes,
                    'created_at' => $validation->created_at,
                    'updated_at' => $validation->updated_at,
                ]
            ]
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, citizenvalidation $citizenvalidation)
    {
        $validation = Citizenvalidation::with(['category', 'validator'])
            ->where('user_id', $request->user()->id)
            ->first();

        if (!$validation) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation not found'
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'validation retrieved successfully',
            'data' => [
                'validation' => [
                    'id' => $validation->id,
                    'status' => $validation->status,
                    'work_experience' => $validation->work_experience,
                    'job_position' => $validation->job_position,
                    'reason_accepted' => $validation->reason_accepted,
                    'validator_notes' => $validation->validator_notes,
                    'category' => [
                        'id' => $validation->category->id,
                        'job_category' => $validation->category->job_category
                    ],
                    'validator' => $validation->validator ? [
                        'id' => $validation->validator->id,
                        'name' => $validation->validator->validator_id->name,
                        'role' => $validation->validator->validator_id->role,
                    ] : null,
                ],
            ],
        ], 200);
    }
}
