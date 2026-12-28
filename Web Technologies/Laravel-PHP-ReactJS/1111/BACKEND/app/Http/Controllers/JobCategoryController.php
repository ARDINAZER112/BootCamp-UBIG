<?php

namespace App\Http\Controllers;

use App\Models\JobCategory;
use Illuminate\Http\Request;

class JobCategoryController extends Controller
{
    public function index()
    {
        return response()->json([
            'job_categories' => JobCategory::all(),
        ], 200);
    }
}
