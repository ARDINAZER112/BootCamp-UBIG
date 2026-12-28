<?php

namespace App\Http\Resources;

use App\Support\Fmt;
use Illuminate\Http\Resources\Json\JsonResource;

class SavingTransactionResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'            => $this->id,
            'code'          => $this->code,
            'type'          => $this->type,
            'direction'     => $this->direction,
            'amount'        => Fmt::money($this->amount),
            'balance_after' => Fmt::money($this->balance_after),
            'note'          => $this->note,
            'created_at'    => Fmt::dt($this->created_at),
        ];
    }
}
