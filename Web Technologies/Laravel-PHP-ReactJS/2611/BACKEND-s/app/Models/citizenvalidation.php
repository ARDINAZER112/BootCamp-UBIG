<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\jobcategory;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\validator;

class citizenvalidation extends Model
{
    protected $table = "validations";
    protected $fillable = [
        'user_id',
        'job_category_id',
        'validator_id',
        'work_experience',
        'job_position',
        'reason_accepted',
        'status',
        'validator_notes',
        'craeted_at',
        'updated-at',
    ];
    public $timestamps = true;

    public function job_category()
    {
        return $this->belongsTo(jobcategory::class, 'job_category', 'id');
    }
    public function validator()
    {
        return $this->belongsTo(validator::class, 'validator_id', 'id');
    }
}
