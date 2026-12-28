<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use ReturnTypeWillChange;

class PageSection extends Model
{
    protected $fillable = ['page_id', 'template_id', 'position', 'name'];

    public function template()
    {
        return $this->belongsTo(Template::class);
    }
    public function page()
    {
        return $this->belongsTo(Page::class);
    }
    public function fieldValues()
    {
        return $this->hasMany(SectionFieldValue::class);
    }


}
