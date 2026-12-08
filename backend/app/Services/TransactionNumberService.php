<?php

namespace App\Services;

use App\Models\InventoryTransaction;
use Illuminate\Support\Str;

class TransactionNumberService
{
    /**
     * Generate unique transaction number: TRX-{TYPE}-{YYYYMMDD}-{XXXX}
     */
    public function generate(string $type): string
    {
        $prefix = match ($type) {
            'IN' => 'IN',
            'OUT' => 'OUT',
            'ADJUSTMENT' => 'ADJ',
            default => strtoupper($type),
        };

        $dateStr = now()->format('Ymd');
        $base = "TRX-{$prefix}-{$dateStr}-";

        $latest = InventoryTransaction::where('transaction_number', 'like', $base.'%')
            ->orderByDesc('id')
            ->value('transaction_number');

        $nextSeq = 1;
        if ($latest && preg_match('/(\d+)$/', $latest, $matches)) {
            $nextSeq = ((int) $matches[1]) + 1;
        }

        $candidate = $base.str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);

        // Collision fallback under concurrent load
        if (InventoryTransaction::where('transaction_number', $candidate)->exists()) {
            $candidate = $base.strtoupper(Str::random(6));
        }

        return $candidate;
    }
}

