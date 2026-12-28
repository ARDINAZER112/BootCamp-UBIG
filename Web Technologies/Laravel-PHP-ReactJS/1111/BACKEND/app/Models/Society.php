<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Validation;

class Society extends Model
{
    protected $table = 'societies';

    public $timestamps = false;

    protected $guarded = [];

    public function regional()
    {
        return $this->belongsTo(Regional::class, 'regional_id');
    }

    public function validations()
    {
        return $this->hasOne(Validation::class, 'society_id');
    }

    public function jobapplysociety()
    {
        return $this->hasMany(JobApplySociety::class);
    }

    // Alias for backward compatibility
    public function jobapplypositions()
    {
        return $this->hasMany(JobApplyPosition::class);
    }

}
