<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function register(Request $request)
    {
        $data = $request->validate([
            'id_card_number' => 'required|digits:16|unique:users,id_card_number',
            'name' => 'required|string',
            'born_date' => 'required|date_format:Y-m-d',
            'gender' => 'required|in:mate,female',
            'address' => 'required|string',
            'regional_id' => 'required|exists:regionals,id',
            'password' => 'required|min:6'
        ]);

        $user = User::create($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Registration successfully',
            'data' => [
                'use' => [
                    'id' => $user->id,
                    'id_card_number' => $user->id_card_number,
                    'name' => $user->name,
                    'born_date' => $user->born_date,
                    'gender' => $user->gender,
                    'address' => $user->address,
                    'regional_id' => $user->regional_id,
                    'updated_at' => $user->updated_at,
                    'created_at' => $user->created_at,
                    'token' => $user->createToken('auth_token')->plainTextToken,
                ]
            ]
        ], 201);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function login(Request $request, User $user)
    {
        $request->validate([
            'id_card_number' => 'required',
            'password' => 'required',
        ]);

        $user = User::with('regional')
            ->where('id_card_number', $request->id_card_number)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'ID card number or password incorrect'
            ], 401);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Logged in successfully',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'id_card_number' => $user->id_card_number,
                    'name' => $user->name,
                    'born_date' => $user->born_date,
                    'gender' => $user->gender,
                    'address' => $user->address,
                    'is_admin' => $user->is_admin,
                    'regional' => [
                        'id' => $user->regional->id,
                        'province' => $user->regional->province,
                        'district' => $user->regional->district,
                        'village' => $user->regional->village,
                    ],
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                    'token' => $user->createToken('auth_token')->plainTextToken,
                ]
            ]
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json([
            'status' => 'success',
            'message' => 'Logout successfully',
        ], 200);
    }
}
