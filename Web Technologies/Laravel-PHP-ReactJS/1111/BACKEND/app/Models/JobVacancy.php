<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobVacancy extends Model
{
    protected $table = 'job_vacancies';
    public $timestamps = false;
    protected $guarded = [];

    public function category()
    {
        return $this->belongsTo(JobCategory::class, 'job_category_id');
    }

    public function positions()
    {
        return $this->hasMany(AvailablePosition::class, 'job_vacancy_id');
    }
}
