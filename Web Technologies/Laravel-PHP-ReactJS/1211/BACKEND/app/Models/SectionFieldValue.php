<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SectionFieldValue extends Model
{
    protected $fillable = ['page_section_id', 'template_field_id', 'value'];
}
