<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobApplySociety extends Model
{
    protected $table = 'job_apply_societies';
    public $timestamps = false;
    protected $guarded = [];

    protected function casts(): array
    {
        return ['date' => 'date'];
    }

    public function vacancy()
    {
        return $this->belongsTo(JobVacancy::class, 'job_vacancy_id');
    }

    public function positions()
    {
        return $this->hasMany(JobApplyPosition::class, 'job_apply_societies_id');
    }

    public function position()
    {
        return $this->positions();
    }
}
