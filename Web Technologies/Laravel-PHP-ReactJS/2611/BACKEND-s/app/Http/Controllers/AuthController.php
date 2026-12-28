<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Requests;
use App\Models\User;
use Illuminate\Testing\Fluent\Concerns\Has;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function register(Request $request, User $user)
    {
        $data = $request->validate([
            'id_card_number' => 'required|unique:users|min:16',
            'name' => 'required',
            'born_date' => 'required',
            'gender' => 'required',
            'address' => 'required',
            'regional_id' => 'required',
            'password' => 'required|min:6'
        ]);

        $user = User::create($data + ['role' => 'citizen']);
        $user->update(['updated_at' => now()]);
        // $user = User::create([
        //     'id' => $data->id,
        //     'id_card_number' => $data->id_card_number,
        //     'name' => $data->name,
        //     'bord_date' => $data->born_date,
        //     'gender' => $data->gender,
        //     'address' => $data->address,
        //     'regional_id' => $data->regional_id,
        //     'updated_at' => $data->updated_at,
        //     'created_at' => now(),
        // ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Registration successfully',
            'data' => [
                'use' => [
                    'id' => $user->id,
                    'id_card_number' => $user->id_card_number,
                    'name' => $user->name,
                    'bord_date' => $user->born_date,
                    'gender' => $user->gender,
                    'address' => $user->address,
                    'regional_id' => $user->regional_id,
                    'updated_at' => $user->updated_at,
                    'created_at' => $user->created_at,
                    'token' => $user->createToken('id_card_number')->plainTextToken,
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

        $user = User::where('id_card_number', $request->id_card_number)->first();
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
                        'id' => $user->regional_id->id,
                        'province' => $user->regional_id->province,
                        'village' => $user->regional_id->village,
                    ],
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                    'token' => $user->createToken('id_card_number')->plainTextToken,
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
