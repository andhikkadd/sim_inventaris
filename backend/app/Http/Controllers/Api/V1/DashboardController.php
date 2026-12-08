<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\InventoryTransaction;
use App\Models\InventoryTransactionItem;
use App\Models\Product;
use App\Models\StockBalance;
use App\Models\Supplier;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $period = $request->input('period', '30d');
        $startDate = $this->resolveStartDate($period);

        $totalProducts = Product::where('is_active', true)->count();
        $totalStockQty = (int) StockBalance::join('products', 'stock_balances.product_id', '=', 'products.id')
            ->where('products.is_active', true)
            ->whereNull('products.deleted_at')
            ->sum('stock_balances.quantity');
        $totalCategories = Category::count();
        $totalSuppliers = Supplier::where('is_active', true)->count();

        $lowStockCount = Product::where('is_active', true)
            ->whereHas('stockBalance', fn ($q) => $q->whereRaw('stock_balances.quantity <= products.minimum_stock'))
            ->count();

        $inTrxCount = InventoryTransaction::where('type', 'IN')
            ->where('status', 'POSTED')
            ->where('transaction_date', '>=', $startDate)
            ->count();
        $outTrxCount = InventoryTransaction::where('type', 'OUT')
            ->where('status', 'POSTED')
            ->where('transaction_date', '>=', $startDate)
            ->count();

        $inItemsQty = (int) InventoryTransactionItem::whereHas('transaction', function ($q) use ($startDate) {
            $q->where('type', 'IN')->where('status', 'POSTED')->where('transaction_date', '>=', $startDate);
        })->sum('quantity');

        $outItemsQty = (int) InventoryTransactionItem::whereHas('transaction', function ($q) use ($startDate) {
            $q->where('type', 'OUT')->where('status', 'POSTED')->where('transaction_date', '>=', $startDate);
        })->sum('quantity');

        $recentTransactions = InventoryTransaction::with(['user', 'supplier'])
            ->orderBy('transaction_date', 'desc')
            ->take(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'total_products' => $totalProducts,
                'total_stock_quantity' => $totalStockQty,
                'total_categories' => $totalCategories,
                'total_suppliers' => $totalSuppliers,
                'low_stock_count' => $lowStockCount,
                'in_transactions_count' => $inTrxCount,
                'in_items_quantity' => $inItemsQty,
                'out_transactions_count' => $outTrxCount,
                'out_items_quantity' => $outItemsQty,
                'recent_transactions' => $recentTransactions,
            ],
        ]);
    }

    public function lowStock(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->input('limit', 10), 1), 50);

        $products = Product::where('products.is_active', true)
            ->join('stock_balances', 'products.id', '=', 'stock_balances.product_id')
            ->whereRaw('stock_balances.quantity <= products.minimum_stock')
            ->with(['category', 'stockBalance'])
            ->select('products.*')
            ->orderBy('stock_balances.quantity', 'asc')
            ->take($limit)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $products,
        ]);
    }

    public function transactionChart(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'period' => 'nullable|in:7d,30d,12m',
        ]);

        $period = $validated['period'] ?? '30d';
        $startDate = $this->resolveStartDate($period);

        $transactions = InventoryTransaction::with('items')
            ->whereIn('type', ['IN', 'OUT'])
            ->where('status', 'POSTED')
            ->where('transaction_date', '>=', $startDate)
            ->orderBy('transaction_date', 'asc')
            ->get();

        $isMonthly = $period === '12m';
        $buckets = [];

        foreach ($transactions as $trx) {
            $dt = Carbon::parse($trx->transaction_date);
            $key = $isMonthly ? $dt->format('Y-m') : $dt->format('Y-m-d');
            $label = $isMonthly ? $dt->format('M Y') : $dt->format('d M');

            if (! isset($buckets[$key])) {
                $buckets[$key] = [
                    'date' => $key,
                    'label' => $label,
                    'in_quantity' => 0,
                    'out_quantity' => 0,
                    'in_count' => 0,
                    'out_count' => 0,
                ];
            }

            $sumQty = (int) $trx->items->sum('quantity');
            if ($trx->type === 'IN') {
                $buckets[$key]['in_quantity'] += $sumQty;
                $buckets[$key]['in_count']++;
            } else {
                $buckets[$key]['out_quantity'] += $sumQty;
                $buckets[$key]['out_count']++;
            }
        }

        return response()->json([
            'success' => true,
            'data' => array_values($buckets),
        ]);
    }

    protected function resolveStartDate(string $period): Carbon
    {
        return match ($period) {
            '7d' => now()->subDays(6)->startOfDay(),
            '12m' => now()->subMonths(11)->startOfMonth(),
            default => now()->subDays(29)->startOfDay(),
        };
    }
}

