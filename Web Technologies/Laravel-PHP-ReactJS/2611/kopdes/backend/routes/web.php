<?php

use App\Http\Controllers\Web\AdminAuthController;
use App\Http\Controllers\Web\AdminDashboardController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/admin');

// ---- SESSION AUTH (guard web) ----
Route::get('/admin/login', [AdminAuthController::class, 'showLogin'])->name('login')->middleware('guest');
Route::post('/admin/login', [AdminAuthController::class, 'login'])->middleware('guest');
Route::post('/admin/logout', [AdminAuthController::class, 'logout'])->middleware('auth');

Route::middleware(['auth', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('/', [AdminDashboardController::class, 'index']);
    Route::get('/loans', [AdminDashboardController::class, 'loans']);
    Route::post('/loans/{loan}/status', [AdminDashboardController::class, 'updateLoan']);
});
