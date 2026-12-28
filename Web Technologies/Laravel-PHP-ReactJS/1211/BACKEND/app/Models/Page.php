<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    protected $fillable = ['user_id', 'summary', 'title', 'slug'];

    public function user()
    {
        return $this->belongsTo(Users::class);
    }

    public function sections()
    {
        return $this->hasMany(PageSection::class)->orderBy('position');
    }

}
