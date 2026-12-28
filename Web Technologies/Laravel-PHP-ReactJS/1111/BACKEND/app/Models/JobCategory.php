<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobCategory extends Model
{
    protected $table = 'job_categories';
    public $timestamps = false;
    protected $guarded = [];

    public function category()
    {
        return $this->belongsTo(JobCategory::class, 'job_category_id');
    }
    public function vacancy()
    {
        return $this->belongsTo(JobVacancy::class, 'job_vacancy_id');
    }
}
