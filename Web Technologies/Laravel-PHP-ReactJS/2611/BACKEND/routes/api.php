<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CitizenvalidationController;
use App\Http\Controllers\KopdesjobvacanciesController;
use App\Http\Controllers\JobapplicationController;
use App\Http\Controllers\KopdesfeedbackController;
use App\Http\Controllers\PublictransparancyController;

//Public
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/audits', [publictransparancyController::class, 'index']);

//Need Bearer Tokens
Route::middleware(['auth:sanctum'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    //validations
    Route::post('/validations', [CitizenvalidationController::class, 'store']);
    Route::get('/validations', [CitizenvalidationController::class, 'show']);

    //Vacancies
    Route::get('/vacancies', [KopdesjobvacanciesController::class, 'store']);
    Route::get('/vacancies/{vacancyId}', [KopdesjobvacanciesController::class, 'show']);

    //Feedback
    Route::post('/vacancies/{vacancyId}/feedbacks', [KopdesfeedbackController::class, 'store']);
    Route::get('/vacancies/{vacancyId}/feedbacks', [KopdesfeedbackController::class, 'index']);

    //Applications
    Route::post('/applications', [JobapplicationController::class, 'store']);
    Route::get('/applications', [JobapplicationController::class, 'index']);
    Route::get('/applications/{applicationId}', [JobapplicationController::class, 'show']);

    //Intergrity report
    Route::post('/audits/reports', [PublictransparancyController::class, 'storeReport']);
});

// Route::get('/user', function (Request $request) {
//     return $request->user();
// })->middleware('auth:sanctum');
