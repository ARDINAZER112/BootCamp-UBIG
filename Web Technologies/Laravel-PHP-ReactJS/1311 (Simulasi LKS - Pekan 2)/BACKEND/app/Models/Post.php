<?php

namespace App\Models;

use Arr;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Post extends Model
{
    use SoftDeletes;
    const UPDATED_AT = null;
    const DELETED_AT = 'deleted_at';
    protected $table = 'posts';
    protected $fillable = ['caption'];
    public $timestamps = false;

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function attachment()
    {
        return $this->hasMany(Post::class);
    }

    public function toPublic(bool $withUser = true): array
    {
        $data = [
            'id' => $this->id,
            'caption' => $this->caption,
            'user_id' => $this->user_id,
            'created_at' => (int) $this->created_at,
            'deleted_at' => (int) $this->deleted_at,
        ];

        if ($withUser) {
            $data['user'] = $this->user->toPublic();

            $data['attachments'] = $this->attachments->map(fn($a) => [
                'id' => $a->id,
                'storage_path' => $a->storage_path,
            ])->values();

            return $data;
        }

    }
}