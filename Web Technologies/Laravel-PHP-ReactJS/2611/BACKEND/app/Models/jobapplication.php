<?php

namespace App\Models;

use App\Http\Controllers\JobapplicationController;
use Illuminate\Database\Eloquent\Model;

class jobapplication extends Model
{
    protected $table = "job_applications";

    protected $fillable = [
        'user_id',
        'vacancy_id',
        'application_reference',
        'notes',
        'application_status'
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    protected function vacancy()
    {
        return $this->belongsTo(kopdesjobvacancies::class, 'vacancy_id');
    }

    protected function appliedPositions()
    {
        return $this->hasMany(JobapplicationController::class, 'application_id');
    }
}
