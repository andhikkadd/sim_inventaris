<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Transaksi Inventaris</title>
    <style>
        body { font-family: sans-serif; font-size: 11px; color: #0f172a; }
        h1 { font-size: 16px; margin-bottom: 4px; }
        p { font-size: 10px; color: #475569; margin-top: 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
        th { background-color: #f1f5f9; font-weight: bold; font-size: 10px; text-transform: uppercase; }
    </style>
</head>
<body>
    <h1>Laporan Rekapitulasi Transaksi Inventaris</h1>
    <p>Dicetak pada: {{ now()->format('d M Y H:i') }} UTC</p>
    <table>
        <thead>
            <tr>
                <th>Nomor Transaksi</th>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Pencatat</th>
                <th>Rincian Item</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @foreach($rows as $trx)
            <tr>
                <td>{{ $trx->transaction_number }}</td>
                <td>{{ $trx->transaction_date?->format('d M Y H:i') }}</td>
                <td>{{ $trx->type }}</td>
                <td>{{ $trx->user?->name ?? '-' }}</td>
                <td>{{ $trx->items->map(fn($i) => ($i->product?->name ?? 'Item')." ({$i->quantity})")->implode(', ') ?: '-' }}</td>
                <td>{{ $trx->status }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>

