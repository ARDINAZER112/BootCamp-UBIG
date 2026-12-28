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
    ];
    public $timestamps = true;
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
    public function category()
    {
        return $this->belongsTo(jobcategory::class, 'job_category_id');
    }
    public function validator()
    {
        return $this->belongsTo(User::class, 'validator_id');
    }
}
