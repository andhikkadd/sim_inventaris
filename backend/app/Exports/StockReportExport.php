<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class StockReportExport implements FromCollection, WithHeadings, WithMapping
{
    public function __construct(protected Collection $rows) {}

    public function collection(): Collection
    {
        return $this->rows;
    }

    public function headings(): array
    {
        return ['SKU', 'Nama Barang', 'Kategori', 'Satuan', 'Stok Terkini', 'Minimum Stock', 'Status'];
    }

    public function map($row): array
    {
        return [
            $row['sku'],
            $row['name'],
            $row['category'],
            $row['unit'],
            $row['quantity'],
            $row['minimum_stock'],
            $row['status'],
        ];
    }
}

