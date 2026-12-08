<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\StockBalance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockBalanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $likeOp = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $query = StockBalance::with('product.category')
            ->join('products', 'stock_balances.product_id', '=', 'products.id')
            ->whereNull('products.deleted_at')
            ->select('stock_balances.*');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('products.name', $likeOp, "%{$search}%")
                  ->orWhere('products.sku', $likeOp, "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('products.category_id', $request->input('category_id'));
        }

        if (filter_var($request->input('low_stock_only', false), FILTER_VALIDATE_BOOLEAN)) {
            $query->whereRaw('stock_balances.quantity <= products.minimum_stock');
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $balances = $query->orderBy('products.name')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $balances->items(),
            'meta' => [
                'current_page' => $balances->currentPage(),
                'per_page' => $balances->perPage(),
                'total' => $balances->total(),
                'last_page' => $balances->lastPage(),
            ],
        ]);
    }
}

