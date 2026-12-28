<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class kopdesfeedback extends Model
{
    protected $table = "kopdes_feedbacks";

    protected $fillable = [
        'vacancy_id',
        'user_id',
        'rating',
        'comment',
        'is_anonymous',
        'admin_response',
    ];

    protected $casts = [
        'rating' => 'integer',
        'is_anynomus' => 'boolean',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function vacancy()
    {
        return $this->belongsTo(kopdesjobvacancies::class, 'vacancy_id');
    }


}
