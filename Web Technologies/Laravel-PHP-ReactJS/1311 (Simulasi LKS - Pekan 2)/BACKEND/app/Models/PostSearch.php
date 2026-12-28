<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PostSearch extends Model
{
    const UPDATED_AT = null;
    public $timestamps = false;
    protected $table = 'post_attachments';
    protected $fillable = ['storage_path', 'post_id'];
}
