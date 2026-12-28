<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = ['name', 'sku', 'price', 'stock', 'unit', 'is_active'];

    protected function casts(): array
    {
        return ['price' => 'decimal:2', 'is_active' => 'boolean'];
    }

    // many-to-many #1: produk <-> kategori (pivot polos)
    public function categories()
    {
        return $this->belongsToMany(Category::class);
    }

    // many-to-many #2: produk <-> order lewat pivot order_items (ada kolom qty & price)
    public function orders()
    {
        return $this->belongsToMany(Order::class, 'order_items')
                    ->withPivot('qty', 'price')
                    ->withTimestamps();
    }
}
