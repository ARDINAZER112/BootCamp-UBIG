<?php

namespace App\Http\Resources;

use App\Support\Fmt;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'              => $this->id,
            'name'            => $this->name,
            'email'           => $this->email,
            'role'            => $this->role,
            'member_no'       => $this->member_no,
            'phone'           => $this->phone,
            'savings_balance' => Fmt::money($this->savings_balance),
            'joined_at'       => Fmt::dt($this->joined_at),
            'orders_count'    => $this->when(isset($this->orders_count), fn () => (int) $this->orders_count),
            'loans_count'     => $this->when(isset($this->loans_count), fn () => (int) $this->loans_count),
        ];
    }
}
