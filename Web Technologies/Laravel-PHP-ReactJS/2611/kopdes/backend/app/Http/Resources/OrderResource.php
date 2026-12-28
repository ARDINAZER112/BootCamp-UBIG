<?php

namespace App\Http\Resources;

use App\Support\Fmt;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'      => $this->id,
            'code'    => $this->code,
            'status'  => $this->status,
            'total'   => Fmt::money($this->total),
            'user'    => $this->whenLoaded('user', fn () => ['id' => $this->user->id, 'name' => $this->user->name]),
            'items'   => $this->whenLoaded('products', fn () => $this->products->map(fn ($p) => [
                'product_id' => $p->id,
                'name'       => $p->name,
                'unit'       => $p->unit,
                'qty'        => (int) $p->pivot->qty,
                'price'      => Fmt::money($p->pivot->price),
                'subtotal'   => Fmt::money($p->pivot->qty * $p->pivot->price),
            ])),
            'paid_at'    => Fmt::dt($this->paid_at),
            'created_at' => Fmt::dt($this->created_at),
        ];
    }
}
