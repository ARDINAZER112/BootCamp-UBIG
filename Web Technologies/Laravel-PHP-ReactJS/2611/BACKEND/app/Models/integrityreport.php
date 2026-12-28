<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class integrityreport extends Model
{
    protected $table = "intergrity_reports";

    protected $fillable = [
        'vacancy_id',
        'user_id',
        'report_reference',
        'issue_type',
        'chronology',
        'status',
    ];

    public function vacancy()
    {
        return $this->belongsTo(kopdesjobvacancies::class, 'vacancy_id');
    }
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
