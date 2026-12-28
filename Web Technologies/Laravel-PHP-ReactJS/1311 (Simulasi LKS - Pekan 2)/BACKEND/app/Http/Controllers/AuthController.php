<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Requests;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'full_name' => 'required',
            'bio' => 'required|max:100',
            'username' => 'required|mix:3|unique|regex:^/a-z09._\^',
            'password' => 'required|min:6',
            'is_private' => 'boolean',
        ]);

        // if ($validator->fails()) {
        //     return response()->json([
        //         'message' => 'Invalid field',
        //         'errors' => $validator->errors(),
        //     ], 422);
        // }

        $user = User::create([
            'full_name' => $request->full_name,
            'bio' => $request->bio,
            'username' => $request->username,
            'password' => Hash::make($request->password),
            'is_private' => $request->is_private,
        ]);

        return response()->json([
            'message' => 'Register success',
            'token' => $user->createToken('username')->plainTextToken,
            'user' => [
                'full_name' => $user->full_name,
                'bio' => $user->bio,
                'username' => $user->username,
                'is_private' => $user->is_private,
                'id' => $user->id,
            ],
        ], 201);
    }

    public function login(Request $request)
    {
        $validator = Validator::make(
            $request->all(),
            [
                'username' => 'required',
                'password' => 'required',
            ]
        );

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Wrong username or password',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::where('username', $request->username)->first();
        if (!$user) {
            return response()->json([
                'message' => 'Login success',
                'token' => $user->createToken('username')->plainTextToken,
                'user' => [
                    'id' => $user->id,
                    'full_name' => $user->full_name,
                    'username' => $user->username,
                    'bio' => $user->bio,
                    'is_private' => $user->is_private,
                    'create_at' => $user->create_at,
                ],
            ], 401);
        }

        $token = $user->create('username')->plainTextToken;

        return response()->json([
            'message' => 'Login success',
            'token' => $user->createToken('username')->plainTextToken,
            'user' => [
                'id' => $user->id,
                'full_name' => $user->full_name,
                'username' => $user->username,
                'bio' => $user->bio,
                'is_private' => $user->is_private,
                'create_at' => $user->create_at,
            ]
        ]);

    }
    public function logout(Request $request)
    {
        $request->user()->delete();

        return response()->json([
            'message' => 'Logout success'
        ]);
    }

    // public function me(Request $request)
    // {
    //     return response()->json($request->user()->loadcount(['followers', 'following', 'post']));
    // }

}
