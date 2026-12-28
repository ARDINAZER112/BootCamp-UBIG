<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class kopdesjobvacancies extends Model
{
    protected $table = "job_vacancies";

    protected $fillable = [
        'id',
        'job_category',
        'regional_id',
        'kopdes_name',
        'address',
        'description',
        'created_at',
        'updated_at'
    ];

    public $timestamps = true;

    public function job_category()
    {
        return $this->belongsTo(jobcategory::class, 'job_category', 'id');
    }
    public function job_position()
    {
        return $this->belongsTo(vacancypostion::class, 'id', 'position', 'remaining_quota', 'capacity');
    }
}
