<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Post;
use App\Models\Follow;
use function PHPUnit\Framework\returnArgument;
use Laravel\Sanctum;

class PostController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $request->validate([
            'page' => 'integer|min:0',
            'size' => 'integer|min:1'
        ]);

        $page = (int) $request->query('page');
        $size = (int) $request->query('size');
        $me = (int) $request->user('');

        $userId = Follow::where('follow_id', $me->id)
            ->where('is_accepted', 1)
            ->pluck('following_id')
            ->push($me->id);

        $posts = Post::with('user', 'attachment')
            ->whereIn('user_id', $userIds)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->skip($page * $size)
            ->take($size);

        return response()->json([
            'page' => $page,
            'size' => $size,
            'post' => $posts->map(fn($p) => $p->kePublik())->values(),
        ], 200);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request = Validate([
            'caption' => 'required|string',
            'attachments' => 'required|array',
            'attachments.*' => 'mimes:jpg, jpeg, webp, png, gif',
        ]);

        DB::transaction(function () use ($request) {
            $post = Post::create([
                'caption' => $request->input('caption'),
                'user_id' => $request->user('caption'),
            ]);
            foreach ($request->file('attachment') as $file) {
                $path = $file->store('posts', 'public_post');
                PostAttachment::create([
                    'storage_path' => $path,
                    'post_id' => $post->id,
                ]);
            }
        });

        return response()->json([
            'message' => 'create post success'
        ]);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }

    private function forbidden()
    {

    }
}
