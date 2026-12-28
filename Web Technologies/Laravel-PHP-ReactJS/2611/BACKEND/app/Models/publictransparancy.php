<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class publictransparancy extends Model
{
    protected $table = "kopdes_audits";

    protected $fillable = [
        'vacancy_id',
        'legality_status',
        'village_capital_realization',
        'real_employment_count',
        'auditor_notes',
        'last_audited_at',
    ];

    public function vacancy()
    {
        return $this->belongsTo(kopdesjobvacancies::class, 'vacancy_id');
    }

}
