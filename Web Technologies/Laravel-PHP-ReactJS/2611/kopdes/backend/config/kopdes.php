<?php

return [
    // DB menyimpan waktu dalam UTC (APP_TIMEZONE=UTC), tampilan memakai zona ini
    'timezone' => env('KOPDES_TZ', 'Asia/Jakarta'),

    'loan' => [
        'interest_rate_per_month' => 1.5,   // bunga flat % per bulan
        'min_member_days'         => 90,    // minimal lama jadi anggota
        'max_multiplier'          => 3,     // maksimal pinjaman = 3x total simpanan
        'min_tenor'               => 3,
        'max_tenor'               => 24,
    ],

    'saving' => [
        'min_amount' => 10000,
    ],
];
