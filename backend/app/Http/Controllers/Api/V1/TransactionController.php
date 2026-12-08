<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\InventoryTransaction;
use App\Models\StockAdjustment;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TransactionController extends Controller
{
    public function __construct(
        protected StockService $stockService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $likeOp = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $query = InventoryTransaction::with(['user', 'supplier', 'items.product']);

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->input('user_id'));
        }

        if ($request->filled('product_id')) {
            $productId = (int) $request->input('product_id');
            $query->where(function ($q) use ($productId) {
                $q->whereHas('items', fn ($iq) => $iq->where('product_id', $productId))
                  ->orWhereHas('adjustments', fn ($aq) => $aq->where('product_id', $productId));
            });
        }

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('transaction_date', [
                $request->input('start_date').' 00:00:00',
                $request->input('end_date').' 23:59:59',
            ]);
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('transaction_number', $likeOp, "%{$search}%")
                  ->orWhere('reference_number', $likeOp, "%{$search}%");
            });
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $transactions = $query->orderBy('transaction_date', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $transactions->items(),
            'meta' => [
                'current_page' => $transactions->currentPage(),
                'per_page' => $transactions->perPage(),
                'total' => $transactions->total(),
                'last_page' => $transactions->lastPage(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $transaction = InventoryTransaction::with([
            'user',
            'supplier',
            'items.product.category',
            'adjustments.product',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $transaction,
        ]);
    }

    public function storeIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'supplier_id' => 'nullable|exists:suppliers,id',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
            'transaction_date' => 'nullable|date',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id|distinct',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_cost' => 'nullable|numeric|min:0',
            'items.*.notes' => 'nullable|string|max:255',
        ]);

        $transaction = $this->stockService->processGoodsIn($validated, $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'Transaksi barang masuk berhasil disimpan.',
            'data' => $transaction,
        ], 201);
    }

    public function storeOut(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
            'transaction_date' => 'nullable|date',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id|distinct',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.notes' => 'nullable|string|max:255',
        ]);

        $transaction = $this->stockService->processGoodsOut($validated, $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'Transaksi barang keluar berhasil disimpan.',
            'data' => $transaction,
        ], 201);
    }

    public function storeAdjustment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity_after' => 'required|integer|min:0',
            'reason' => 'required|string|min:5|max:500',
            'reference_number' => 'nullable|string|max:100',
        ]);

        $adjustment = $this->stockService->processAdjustment($validated, $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'Penyesuaian stok berhasil disimpan.',
            'data' => $adjustment,
        ], 201);
    }

    public function reverse(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'required|string|min:5|max:255',
        ]);

        $transaction = $this->stockService->processReversal($id, $request->user()->id, $validated['reason']);

        return response()->json([
            'success' => true,
            'message' => 'Transaksi berhasil di-reverse.',
            'data' => $transaction,
        ]);
    }

    public function adjustmentsIndex(Request $request): JsonResponse
    {
        $query = StockAdjustment::with(['product', 'user', 'transaction']);

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->input('product_id'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->input('user_id'));
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $adjustments = $query->orderBy('created_at', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $adjustments->items(),
            'meta' => [
                'current_page' => $adjustments->currentPage(),
                'per_page' => $adjustments->perPage(),
                'total' => $adjustments->total(),
                'last_page' => $adjustments->lastPage(),
            ],
        ]);
    }
}

