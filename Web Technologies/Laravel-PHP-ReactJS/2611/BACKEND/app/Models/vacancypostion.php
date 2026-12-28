<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class vacancypostion extends Model
{
    protected $table = "vacancy_positions";

    protected $fillable = [
        'vacancy_id',
        'posisition',
        'capacity',
        'remaining_quota',
    ];

    public function vacancy()
    {
        return $this->belongsTo(kopdesjobvacancies::class, 'vacancy_id');
    }


}
