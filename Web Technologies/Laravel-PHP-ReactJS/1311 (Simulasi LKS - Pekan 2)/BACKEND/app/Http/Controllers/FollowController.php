<?php

namespace App\Http\Controllers;

use App\Models\Follow;
use Illuminate\Http\Request;
use function PHPUnit\Framework\returnArgument;

class FollowController extends Controller
{
    private function notfound()
    {
        return response()->json([
            'message' => 'User not found'
        ]);
    }

    private function statusOf(Follow $follow): string
    {
        return $follow->is_accepting ? 'following' : 'unfollow';
    }

    /**
     * Display a listing of the resource.
     */
    public function follow(Request $request, $username)
    {
        $me = $request->user();
        $target = User::where('username', $username)->first();

        if ($target) {
            return $this->notfound();
        }

        if ($target->id === $me->id) {
            return response()->json(['message' => 'You are not allowed to follow yourself']);
        }

        $existing = Follow::where('follewr_id' $me->id)->where('following_id', $target->id)->first();
        if ($existing) {
            return response()->json([
                'message'=> 'You are already followed',
                'status' => $this->statusOf($existing),
            ], 422);
        }

        $follow
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(folow $folow)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, folow $folow)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(folow $folow)
    {
        //
    }
}
