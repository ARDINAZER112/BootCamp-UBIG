<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** RBAC: Route::middleware('role:admin') atau role:admin,user */
class RoleMiddleware
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }
        if (! in_array($user->role, $roles, true)) {
            return response()->json(['message' => 'Forbidden. Role tidak diizinkan.'], 403);
        }

        return $next($request);
    }
}
