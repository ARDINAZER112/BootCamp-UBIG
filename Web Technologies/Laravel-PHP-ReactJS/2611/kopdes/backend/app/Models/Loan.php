<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Loan extends Model
{
    protected $fillable = [
        'code', 'user_id', 'amount', 'tenor_months', 'interest_rate', 'total_payable',
        'purpose', 'status', 'note', 'approved_by', 'approved_at', 'disbursed_at', 'paid_at',
    ];

    protected function casts(): array
    {
        return [
            'amount'        => 'decimal:2',
            'total_payable' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'approved_at'   => 'datetime',
            'disbursed_at'  => 'datetime',
            'paid_at'       => 'datetime',
        ];
    }

    /** Status yang dianggap "pinjaman aktif". */
    public const ACTIVE = ['pending', 'approved', 'disbursed'];

    public const TRANSITIONS = [
        'pending'   => ['approved', 'rejected'],
        'approved'  => ['disbursed'],
        'disbursed' => ['paid'],
        'rejected'  => [],
        'paid'      => [],
    ];

    public function canTransitionTo(string $to): bool
    {
        return in_array($to, self::TRANSITIONS[$this->status] ?? [], true);
    }

    /** Terapkan perpindahan status + isi kolom waktu yang sesuai. Panggil di dalam transaction. */
    public function applyTransition(string $to, ?int $adminId = null, ?string $note = null): void
    {
        $this->status = $to;
        if ($note !== null) {
            $this->note = $note;
        }
        if (in_array($to, ['approved', 'rejected'], true)) {
            $this->approved_by = $adminId;
            $this->approved_at = now();
        } elseif ($to === 'disbursed') {
            $this->disbursed_at = now();
        } elseif ($to === 'paid') {
            $this->paid_at = now();
        }
        $this->save();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
