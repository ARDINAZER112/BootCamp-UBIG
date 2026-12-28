<?php

namespace App\Http\Controllers;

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
            'job_category_id' => 'required',
            'work_experience' => 'nullable|string',
            'job_position' => 'required|string',
            'reason_accepted' => 'required|string',
        ]);

        //     if (validator->fails()) {
        // return response()->json([
        //     'error'=> $validator->errors()->first(),
        // ])};



        $citizenvalidation = citizenvalidation::create($data);
        $citizenvalidation->update(['updated_at' => now()]);

        return response()->json([
            'status' => 'success',
            'message' => 'Validation request submiited successfully',
            'data' => [
                'validation' => [
                    'id' => $citizenvalidation->id,
                    'user_id' => $citizenvalidation->user_id,
                    'job_category' => $citizenvalidation->job_category,
                    'work_experience' => $citizenvalidation->work_experience,
                    'job_position' => $citizenvalidation->job_position,
                    'reason_accepted' => $citizenvalidation->reason_accepted,
                    'status' => $citizenvalidation->status,
                    'validator_notes' => $citizenvalidation->validator_notes,
                    'created_at' => $citizenvalidation->created_at,
                    'updated_at' => $citizenvalidation->updated_at,
                ]
            ]
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, citizenvalidation $citizenvalidation)
    {
        $citizenvalidation->update($request->all());

        return response()->json([
            'status' => 'success',
            'message' => 'validation retrieved successfully',
            'data' => [
                'validation' => [
                    'id' => $citizenvalidation->id,
                    'status' => $citizenvalidation->status,
                    'work_experience' => $citizenvalidation->work_experience,
                    'job_position' => $citizenvalidation->job_position,
                    'reason_accepted' => $citizenvalidation->reason_accepted,
                    'validator_notes' => $citizenvalidation->validator_notes,
                    'category' => [
                        'id' => $citizenvalidation->job_category->id,
                        'job_category' => $citizenvalidation->job_category->job_category
                    ],
                    'validator' => [
                        'id' => $citizenvalidation->validator->id,
                        'name' => $citizenvalidation->validator->validator_id->name,
                        'role' => $citizenvalidation->validator->validator_id->role
                    ]
                ]


            ]
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, citizenvalidation $citizenvalidation)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(citizenvalidation $citizenvalidation)
    {
        //
    }
}
