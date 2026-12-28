<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobApplyPosition extends Model
{
    protected $table = 'job_apply_positions';
    public $timestamps = false;
    protected $guarded = [];

    public function position()
    {
        return $this->belongsTo(AvailablePosition::class, 'position_id');
    }


}
