<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Foundation\Auth\Access\Authorizable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{

    use HasApiTokens;

    const UPDATED_AT = null;
    protected $table = "users";
    public $timestamp = false;
    protected $fillable = [
        'full_name',
        'username',
        'password',
        'bio,',
        'is_private',
    ];

    protected $hidden = [
        'password',
        // 'remember_token',
    ];

    public function folowers()
    {
        return $this->belongsToMany(Follow::class, 'follower_id', );
    }

    public function post()
    {
        return $this->hasMany(Post::class);
    }

    public function folowing()
    {
        return $this->belongsToMany(Follow::class, 'following_id');
    }

    public function kePublik(): array
    {
        return [
            'full_name' => $this->full_name,
            'username' => $this->username,
            'bio' => $this->bio,
            'is_private' => (int) $this->is_private,
            'created_at' => $this->created_at,
        ];
    }




}
