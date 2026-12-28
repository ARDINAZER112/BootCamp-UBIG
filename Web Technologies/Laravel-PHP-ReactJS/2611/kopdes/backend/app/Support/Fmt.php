<?php

namespace App\Support;

use Carbon\Carbon;

/** Helper format waktu & uang untuk response API. */
class Fmt
{
    /** Waktu UTC dari DB -> objek iso / local / human (Asia/Jakarta). */
    public static function dt($value): ?array
    {
        if (! $value) {
            return null;
        }
        $c = Carbon::parse($value)->timezone(config('kopdes.timezone'));

        return [
            'iso'   => $c->toIso8601String(),          // 2026-11-25T19:00:00+07:00
            'local' => $c->format('Y-m-d H:i:s'),
            'human' => $c->format('d M Y H:i').' WIB',
        ];
    }

    public static function money($value): string
    {
        return number_format((float) $value, 2, '.', '');
    }

    /**
     * Rentang tanggal input user (zona Asia/Jakarta) -> batas UTC untuk query.
     * Contoh: from=2026-11-25 => 2026-11-24 17:00:00 UTC
     */
    public static function range(?string $from, ?string $to): array
    {
        $tz = config('kopdes.timezone');

        return [
            $from ? Carbon::parse($from, $tz)->startOfDay()->utc() : null,
            $to   ? Carbon::parse($to, $tz)->endOfDay()->utc()   : null,
        ];
    }
}
