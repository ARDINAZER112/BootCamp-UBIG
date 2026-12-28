<?php

namespace App\Http\Controllers;

use App\Models\Validation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ValidationController extends Controller
{
    public function store(Request $request)
    {
        $society = $request->user();

        $request->merge([
            'job_category_id' => $request->input('job_category_id', $request->input('job_category')),
        ]);

        $validator = Validator::make($request->all(), [
            'work_experience' => 'nullable|string',
            'job_category_id' => 'required|exists:job_categories,id',
            'job_position' => 'nullable|string',
            'reason_accepted' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Invalid field',
                'errors' => $validator->errors(),
            ], 401);
        }

        if (Validation::where('society_id', $society->id)->exists()) {
            return response()->json(['message' => 'Request data validation can be only once'], 401);
        }

        Validation::create([
            'society_id' => $society->id,
            'job_category_id' => $request->job_category_id,
            'work_experience' => $request->work_experience,
            'job_position' => $request->job_position,
            'reason_accepted' => $request->reason_accepted,
            'status' => 'pending',
        ]);

        return response()->json(['message' => 'Request data validation sent successful'], 200);
    }

    public function show(Request $request)
    {
        $validation = Validation::with('validator')
            ->where('society_id', $request->user()->id)
            ->first();

        if (!$validation) {
            return response()->json(['validation' => null], 200);
        }

        return response()->json([
            'validation' => [
                'id' => $validation->id,
                'status' => $validation->status === 'declined' ? 'rejected' : $validation->status,
                'work_experience' => $validation->work_experience,
                'job_category' => $validation->job_category_id,
                'job_category_id' => $validation->job_category_id,
                'job_position' => $validation->job_position,
                'reason_accepted' => $validation->reason_accepted,
                'validator_notes' => $validation->validator_notes,
                'validator' => $validation->validator,
            ],
        ], 200);
    }
}
