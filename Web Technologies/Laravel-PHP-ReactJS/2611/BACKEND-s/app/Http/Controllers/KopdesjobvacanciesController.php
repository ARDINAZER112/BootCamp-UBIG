<?php

namespace App\Http\Controllers;

use App\Models\kopdesjobvacancies;
use Illuminate\Http\Request;

class KopdesjobvacanciesController extends Controller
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
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, kopdesjobvacancies $kopdesjobvacancies)
    {
        $kopdesjobvacancies->update($request->all());

        return response()->json([
            'status' => 'success',
            'message' => 'Kopdes vacancies retrieved successfully',
            'data' => [
                'vacancies' => [
                    'id' => $kopdesjobvacancies->id,
                    'kopdes_name' => $kopdesjobvacancies->kopdes_name,
                    'address' => $kopdesjobvacancies->address,
                    'description' => $kopdesjobvacancies->description,
                    'category' => [
                        'id' => $kopdesjobvacancies->category_id->id,
                        'job_category' => $kopdesjobvacancies->category_id->job_category,
                    ],
                    'regional' => [
                        'id' => $kopdesjobvacancies->regional_id->id,
                        'province' => $kopdesjobvacancies->regional_id->province,
                        'distric' => $kopdesjobvacancies->regional_id->distric,
                        'village' => $kopdesjobvacancies->regional_id->village,
                    ],
                    'available_positions' => [
                        'id' => $kopdesjobvacancies->job_position->id,
                        "position" => $kopdesjobvacancies->job_position->position,
                        "capacity" => $kopdesjobvacancies->job_position->capacity,
                        "remaining_quota" => $kopdesjobvacancies->job_position->capacity,
                    ],
                ]
            ]
        ], 200);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, kopdesjobvacancies $kopdesjobvacancies)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(kopdesjobvacancies $kopdesjobvacancies)
    {
        //
    }
}
