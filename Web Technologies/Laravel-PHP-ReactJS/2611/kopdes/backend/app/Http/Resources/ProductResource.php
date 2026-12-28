<?php

namespace App\Http\Resources;

use App\Support\Fmt;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'         => $this->id,
            'name'       => $this->name,
            'sku'        => $this->sku,
            'price'      => Fmt::money($this->price),
            'stock'      => $this->stock,
            'unit'       => $this->unit,
            'is_active'  => $this->is_active,
            'sold_qty'   => isset($this->sold_qty) ? (int) $this->sold_qty : null,
            'categories' => $this->whenLoaded('categories', fn () => $this->categories->map(fn ($c) => [
                'id' => $c->id, 'name' => $c->name, 'slug' => $c->slug,
            ])),
            'created_at' => Fmt::dt($this->created_at),
        ];
    }
}
