<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Generator kode referensi: PREFIX-YYYYMMDD-NNNN (urut per hari, zona Asia/Jakarta).
 * Contoh: ORD-20261125-0001, SIM-20261125-0007, PJM-20261125-0002
 *
 * WAJIB dipanggil di dalam DB::transaction(): baris counter dikunci
 * (lockForUpdate) sehingga dua request bersamaan tidak mendapat nomor sama.
 */
class ReferenceCode
{
    public static function next(string $prefix): string
    {
        $date = now(config('kopdes.timezone'))->format('Ymd');
        $key  = "$prefix-$date";

        // pastikan baris ada (aman walau dua request bersamaan)
        DB::table('reference_counters')->insertOrIgnore(['counter_key' => $key, 'value' => 0]);

        // kunci baris -> request lain menunggu sampai transaksi ini commit
        $row  = DB::table('reference_counters')->where('counter_key', $key)->lockForUpdate()->first();
        $next = $row->value + 1;

        DB::table('reference_counters')->where('counter_key', $key)->update(['value' => $next]);

        return $key.'-'.str_pad((string) $next, 4, '0', STR_PAD_LEFT);
    }
}
