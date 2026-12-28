<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/** AUTH TOKEN-BASED (Sanctum) -- dipakai Customer Platform (React). */
class AuthController extends Controller
{
    public function register(Request $r)
    {
        $data = $r->validate([
            'name'     => 'required|string|max:100',
            'email'    => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'phone'    => 'nullable|string|max:20',
        ]);

        $user = User::create($data + ['role' => 'user', 'joined_at' => now()]);
        $user->update(['member_no' => 'KDM-'.str_pad((string) $user->id, 5, '0', STR_PAD_LEFT)]);

        return response()->json([
            'token' => $user->createToken('api', ['user'])->plainTextToken,
            'user'  => new UserResource($user),
        ], 201);
    }

    public function login(Request $r)
    {
        $r->validate(['email' => 'required|email', 'password' => 'required']);

        $user = User::where('email', $r->email)->first();
        if (! $user || ! Hash::check($r->password, $user->password)) {
            return response()->json(['message' => 'Email atau password salah'], 401);
        }

        return response()->json([
            'token' => $user->createToken('api', [$user->role])->plainTextToken,
            'user'  => new UserResource($user),
        ]);
    }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()->delete();   // hanya token yang sedang dipakai

        return response()->json(['message' => 'Logout berhasil']);
    }

    public function me(Request $r)
    {
        return new UserResource($r->user());
    }
}
