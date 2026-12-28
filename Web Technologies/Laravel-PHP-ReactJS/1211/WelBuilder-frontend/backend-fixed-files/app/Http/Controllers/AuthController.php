<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Users;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validator = Validator::make(
            $request->all(),
            [
                'name' => 'required|string',
                'email' => 'required|email|unique:users,email',
                'password' => 'required|min:6'
            ]
        );

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid field',
                'errors' => $validator->errors(),
            ], 422);
        }

        $users = Users::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
        ]);

        $token = $users->createToken('login_tokens')->plainTextToken;

        return response()->json([
            'status' => "success",
            'message' => 'Registration successful',
            'data' => [
                'id' => $users->id,
                'name' => $users->name,
                'email' => $users->email,
                'created_at' => $users->created_at,
                'updated_at' => $users->updated_at,
                'token' => $token,
            ]
        ], 201);

    }

    public function login(Request $request)
    {
        $validator = Validator::make(
            $request->all(),
            [
                'email' => 'required',
                'password' => 'required'
            ]
        );

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid field',
                'errors' => $validator->errors(),
            ], 422);
        }

        $users = Users::where('email', $request->email)->first();
        if (!$users || !Hash::check($request->password, $users->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Username or password incorrect',
            ], 401);
        }

        $token = $users->createToken('login_tokens')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login successful',
            'data' => [
                'id' => $users->id,
                'name' => $users->name,
                'email' => $users->email,
                'created_at' => $users->created_at,
                'updated_at' => $users->updated_at,
                'token' => $token,
            ]
        ], 200);
    }

    /**
     * Display the specified resource.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Logout successful',
        ], 200);
    }
}
