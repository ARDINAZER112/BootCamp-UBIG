<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class kopdesjobvacancies extends Model
{
    protected $table = "job_vacancies";

    protected $fillable = [
        'job_category_id',
        'regional_id',
        'kopdes_name',
        'address',
        'description',
    ];

    public $timestamps = true;

    public function category()
    {
        return $this->belongsTo(jobcategory::class, 'job_category_id');
    }

    public function regional()
    {
        return $this->belongsTo(regional::class, 'regiona_id');
    }
    public function position()
    {
        return $this->hasMany(vacancypostion::class, 'vacancy_id');
    }

    public function audit()
    {
        return $this->hasOne(publictransparancy::class, 'vacancy_id');
    }
    public function feddback()
    {
        return $this->hasMany(kopdesfeedback::class, 'vacancy_id');
    }
}

