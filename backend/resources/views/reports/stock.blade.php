<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Stok Inventaris</title>
    <style>
        body { font-family: sans-serif; font-size: 11px; color: #0f172a; }
        h1 { font-size: 16px; margin-bottom: 4px; }
        p { font-size: 10px; color: #475569; margin-top: 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
        th { background-color: #f1f5f9; font-weight: bold; font-size: 10px; text-transform: uppercase; }
        .right { text-align: right; }
    </style>
</head>
<body>
    <h1>Laporan Posisi Stok Inventaris</h1>
    <p>Dicetak pada: {{ now()->format('d M Y H:i') }} UTC</p>
    <table>
        <thead>
            <tr>
                <th>SKU</th>
                <th>Nama Barang</th>
                <th>Kategori</th>
                <th class="right">Stok</th>
                <th class="right">Min. Stok</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @foreach($rows as $row)
            <tr>
                <td>{{ $row['sku'] }}</td>
                <td>{{ $row['name'] }}</td>
                <td>{{ $row['category'] }}</td>
                <td class="right">{{ $row['quantity'] }} {{ $row['unit'] }}</td>
                <td class="right">{{ $row['minimum_stock'] }} {{ $row['unit'] }}</td>
                <td>{{ $row['status'] }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>

