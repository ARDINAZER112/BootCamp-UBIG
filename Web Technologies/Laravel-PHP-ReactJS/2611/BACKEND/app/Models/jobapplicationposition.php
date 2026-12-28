<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class jobapplicationposition extends Model
{
    protected $table = "job_application_positions";

    protected $fillable = [
        'application_id',
        'position_id',
        'status'
    ];

    public function application()
    {
        return $this->belongsTo(jobapplication::class, 'application_id');
    }

    public function position()
    {
        return $this->belongsTo(vacancypostion::class, 'position_id');
    }
}
