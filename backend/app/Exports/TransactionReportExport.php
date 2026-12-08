<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class TransactionReportExport implements FromCollection, WithHeadings, WithMapping
{
    public function __construct(protected Collection $rows) {}

    public function collection(): Collection
    {
        return $this->rows;
    }

    public function headings(): array
    {
        return ['Nomor Transaksi', 'Tanggal', 'Tipe', 'Pemasok', 'Pencatat', 'Item & Kuantitas', 'Status'];
    }

    public function map($trx): array
    {
        $itemsSummary = $trx->items
            ->map(fn ($i) => ($i->product?->name ?? 'Item')." ({$i->quantity})")
            ->implode(', ');

        return [
            $trx->transaction_number,
            $trx->transaction_date?->format('Y-m-d H:i:s'),
            $trx->type,
            $trx->supplier?->name ?? '-',
            $trx->user?->name ?? '-',
            $itemsSummary ?: '-',
            $trx->status,
        ];
    }
}

