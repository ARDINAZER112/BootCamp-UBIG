<?php

use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\JobCategoryController;
use App\Http\Controllers\JobVacancyController;
use App\Http\Controllers\ValidationController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('auth/login', [AuthController::class, 'login']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('job_categories', [JobCategoryController::class, 'index']);

    Route::middleware('society.token')->group(function () {
        Route::post('validations', [ValidationController::class, 'store']);
        Route::post('validation', [ValidationController::class, 'store']);
        Route::get('validations', [ValidationController::class, 'show']);

        Route::get('job_vacancies', [JobVacancyController::class, 'index']);
        Route::get('job_vacancies/{id}', [JobVacancyController::class, 'show']);

        Route::get('applications', [ApplicationController::class, 'index']);
        Route::post('applications', [ApplicationController::class, 'store']);
    });
});
