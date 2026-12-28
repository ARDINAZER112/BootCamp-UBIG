<?php

namespace App\Http\Resources;

use App\Support\Fmt;
use Illuminate\Http\Resources\Json\JsonResource;

class LoanResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'            => $this->id,
            'code'          => $this->code,
            'status'        => $this->status,
            'amount'        => Fmt::money($this->amount),
            'tenor_months'  => $this->tenor_months,
            'interest_rate' => Fmt::money($this->interest_rate),
            'total_payable' => Fmt::money($this->total_payable),
            'installment'   => Fmt::money($this->total_payable / max(1, $this->tenor_months)),
            'purpose'       => $this->purpose,
            'note'          => $this->note,
            'user'          => $this->whenLoaded('user', fn () => ['id' => $this->user->id, 'name' => $this->user->name]),
            'approved_at'   => Fmt::dt($this->approved_at),
            'disbursed_at'  => Fmt::dt($this->disbursed_at),
            'paid_at'       => Fmt::dt($this->paid_at),
            'created_at'    => Fmt::dt($this->created_at),
        ];
    }
}
