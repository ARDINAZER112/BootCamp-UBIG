<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Validation extends Model
{
    protected $table = 'validations';
    public $timestamps = false;
    protected $guarded = [];
    protected $fillable = [
        'job_category_id',
        'society_id',
        'validator_id',
        'status',
        'work_experience',
        'job_position',
        'reason_accepted',
        'validator_notes'
    ];

    public function society(): BelongsTo
    {
        return $this->belongsTo(Society::class, 'society_id');
    }
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Validator::class, 'validator_id');
    }

    public function apistatus(): string
    {
        return $this->status === 'accepted' ? 'rejected' : 'pending';
    }

}
