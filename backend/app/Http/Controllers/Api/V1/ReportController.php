<?php

namespace App\Http\Controllers\Api\V1;

use App\Exports\StockReportExport;
use App\Exports\TransactionReportExport;
use App\Http\Controllers\Controller;
use App\Models\InventoryTransaction;
use App\Models\Product;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Facades\Excel;

class ReportController extends Controller
{
    public function stockReport(Request $request): JsonResponse
    {
        $query = $this->buildStockQuery($request);
        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $paginated = $query->orderBy('name', 'asc')->paginate($perPage);

        $rows = $this->mapStockRows(collect($paginated->items()));

        return response()->json([
            'success' => true,
            'data' => $rows,
            'meta' => [
                'current_page' => $paginated->currentPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
                'last_page' => $paginated->lastPage(),
            ],
        ]);
    }

    public function exportStock(Request $request)
    {
        $validated = $request->validate([
            'format' => 'required|in:xlsx,pdf',
        ]);

        $products = $this->buildStockQuery($request)->orderBy('name', 'asc')->get();
        $rows = $this->mapStockRows($products);

        if ($validated['format'] === 'xlsx') {
            return Excel::download(new StockReportExport($rows), 'laporan-stok.xlsx');
        }

        $pdf = Pdf::loadView('reports.stock', ['rows' => $rows]);

        return $pdf->download('laporan-stok.pdf');
    }

    public function transactionReport(Request $request): JsonResponse
    {
        $request->validate([
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
        ]);

        $query = $this->buildTransactionQuery($request);
        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $paginated = $query->orderBy('transaction_date', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $paginated->items(),
            'meta' => [
                'current_page' => $paginated->currentPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
                'last_page' => $paginated->lastPage(),
            ],
        ]);
    }

    public function exportTransactions(Request $request)
    {
        $validated = $request->validate([
            'format' => 'required|in:xlsx,pdf',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
        ]);

        $rows = $this->buildTransactionQuery($request)->orderBy('transaction_date', 'desc')->get();

        if ($validated['format'] === 'xlsx') {
            return Excel::download(new TransactionReportExport($rows), 'laporan-transaksi.xlsx');
        }

        $pdf = Pdf::loadView('reports.transactions', ['rows' => $rows]);

        return $pdf->download('laporan-transaksi.pdf');
    }

    protected function buildStockQuery(Request $request)
    {
        $query = Product::with(['category', 'stockBalance'])->where('is_active', true);

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->input('category_id'));
        }

        if ($request->filled('stock_status')) {
            $status = $request->input('stock_status');
            if ($status === 'OUT_OF_STOCK') {
                $query->whereHas('stockBalance', fn ($q) => $q->where('quantity', 0));
            } elseif ($status === 'LOW_STOCK') {
                $query->whereHas('stockBalance', fn ($q) => $q->whereRaw('stock_balances.quantity > 0 AND stock_balances.quantity <= products.minimum_stock'));
            } elseif ($status === 'NORMAL') {
                $query->whereHas('stockBalance', fn ($q) => $q->whereRaw('stock_balances.quantity > products.minimum_stock'));
            }
        }

        return $query;
    }

    protected function mapStockRows(Collection $products): Collection
    {
        return $products->map(function (Product $product) {
            $qty = $product->stockBalance?->quantity ?? 0;
            $status = $qty === 0 ? 'OUT_OF_STOCK' : ($qty <= $product->minimum_stock ? 'LOW_STOCK' : 'NORMAL');

            return [
                'id' => $product->id,
                'sku' => $product->sku,
                'name' => $product->name,
                'category' => $product->category?->name ?? '-',
                'unit' => $product->unit,
                'quantity' => $qty,
                'minimum_stock' => $product->minimum_stock,
                'status' => $status,
            ];
        });
    }

    protected function buildTransactionQuery(Request $request)
    {
        $query = InventoryTransaction::with(['user', 'supplier', 'items.product']);

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('transaction_date', [
                $request->input('start_date').' 00:00:00',
                $request->input('end_date').' 23:59:59',
            ]);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        if ($request->filled('product_id')) {
            $pid = (int) $request->input('product_id');
            $query->whereHas('items', fn ($q) => $q->where('product_id', $pid));
        }

        return $query;
    }
}

