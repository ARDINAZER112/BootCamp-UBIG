<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class validator extends Model
{
    protected $table = "validations";
    protected $fillable = [
        'id',
        'validator_id',
    ];
}
