<?php

use App\Http\Controllers\KopdesjobvacanciesController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CitizenvalidationController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);



Route::middleware(['auth:sanctum'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/validations', [CitizenvalidationController::class, 'store']);
    Route::get('/validations', [CitizenvalidationController::class, 'show']);
    Route::get('/vacancies', [KopdesjobvacanciesController::class, 'show']);
    Route::get('/vacancies', [KopdesjobvacanciesController::class, 'index']);
});

// Route::get('/user', function (Request $request) {
//     return $request->user();
// })->middleware('auth:sanctum');
