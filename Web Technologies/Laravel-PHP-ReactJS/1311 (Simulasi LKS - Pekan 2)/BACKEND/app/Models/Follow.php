<?php

namespace App\Models;

use App\Http\Controllers\FollowController;
use Illuminate\Database\Eloquent\Model;

class Follow extends Model
{
    const UPDATED_AT = null;
    protected $table = "follow";
    protected $fillable = ['follower_id', 'following_id', 'is_accepted'];
    public $timestamp = true;

    public function follower()
    {
        return $this->belongsTo(User::class, 'follower_id');
    }

    public function following()
    {
        return $this->belongsTo(User::class, 'following_id');
    }


}
