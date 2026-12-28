<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\LoanController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SavingController;
use Illuminate\Support\Facades\Route;

// ---- PUBLIK ----
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/categories', [CategoryController::class, 'index']);

// ---- TOKEN AUTH (Sanctum) : admin & user ----
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::get('/orders', [OrderController::class, 'index']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::get('/loans', [LoanController::class, 'index']);
    Route::get('/loans/{loan}', [LoanController::class, 'show']);

    // ---- RBAC: hanya role user (anggota) ----
    Route::middleware('role:user')->group(function () {
        Route::post('/orders', [OrderController::class, 'store']);
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);

        Route::get('/savings', [SavingController::class, 'index']);
        Route::post('/savings/deposit', [SavingController::class, 'deposit']);
        Route::post('/savings/withdraw', [SavingController::class, 'withdraw']);

        Route::post('/loans', [LoanController::class, 'store']);
        Route::post('/loans/{loan}/pay', [LoanController::class, 'pay']);
    });

    // ---- RBAC: hanya role admin ----
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{product}', [ProductController::class, 'update']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);

        Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus']);
        Route::patch('/loans/{loan}/status', [LoanController::class, 'updateStatus']);

        Route::get('/reports/summary', [ReportController::class, 'summary']);
        Route::get('/members', [ReportController::class, 'members']);
    });
});
