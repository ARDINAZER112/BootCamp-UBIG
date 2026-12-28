<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',   // dibuat oleh `php artisan install:api`
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // alias middleware RBAC -> role:admin / role:admin,user
        $middleware->alias([
            'role' => \App\Http\Middleware\RoleMiddleware::class,
        ]);
        // CATATAN dual-auth: statefulApi() SENGAJA TIDAK dipanggil,
        // supaya /api hanya menerima Bearer token (bukan cookie session).
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // semua error di /api/* selalu JSON (401, 403, 404, 422, 409, ...)
        $exceptions->shouldRenderJsonWhen(
            fn ($request, $e) => $request->is('api/*') || $request->expectsJson()
        );
    })->create();
