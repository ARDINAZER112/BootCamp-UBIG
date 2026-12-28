<?php

namespace App\Http\Middleware;

use App\Models\Society;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SocietyToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->query('token') ?? $request->input('token') ?? $request->bearerToken();
        $society = $token ? Society::where('login_tokens', $token)->first() : null;

        if (!$society) {
            return response()->json(['message' => 'Unauthorized user'], 401);
        }

        $request->setUserResolver(fn() => $society);
        $request->attributes->add(['society' => $society]);
        return $next($request);
    }
}
