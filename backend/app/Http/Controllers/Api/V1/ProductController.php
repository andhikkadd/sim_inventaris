<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockBalance;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $likeOp = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $query = Product::with(['category', 'stockBalance'])
            ->leftJoin('stock_balances', 'products.id', '=', 'stock_balances.product_id')
            ->select('products.*');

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

        if ($request->filled('is_active')) {
            $query->where('products.is_active', filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('stock_status')) {
            $status = $request->input('stock_status');
            if ($status === 'out') {
                $query->where('stock_balances.quantity', 0);
            } elseif ($status === 'low') {
                $query->whereRaw('stock_balances.quantity > 0 AND stock_balances.quantity <= products.minimum_stock');
            } elseif ($status === 'normal') {
                $query->whereRaw('stock_balances.quantity > products.minimum_stock');
            }
        }

        $sortBy = $request->input('sort_by', 'name');
        $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        match ($sortBy) {
            'sku' => $query->orderBy('products.sku', $sortDir),
            'stock' => $query->orderBy('stock_balances.quantity', $sortDir),
            'minimum_stock' => $query->orderBy('products.minimum_stock', $sortDir),
            'created_at' => $query->orderBy('products.created_at', $sortDir),
            default => $query->orderBy('products.name', $sortDir),
        };

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $products = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $products->items(),
            'meta' => [
                'current_page' => $products->currentPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
                'last_page' => $products->lastPage(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'sku' => 'required|string|max:64|unique:products,sku',
            'name' => 'required|string|max:200',
            'unit' => 'required|string|max:30',
            'description' => 'nullable|string',
            'minimum_stock' => 'required|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $product = DB::transaction(function () use ($validated) {
            $product = Product::create([
                ...$validated,
                'sku' => strtoupper(trim($validated['sku'])),
            ]);

            StockBalance::create([
                'product_id' => $product->id,
                'quantity' => 0,
            ]);

            AuditLogService::log('PRODUCT_CREATED', 'products', $product->id, null, $product->toArray());

            return $product;
        });

        return response()->json([
            'success' => true,
            'message' => 'Barang berhasil ditambahkan.',
            'data' => $product->load(['category', 'stockBalance']),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $product = Product::with(['category', 'stockBalance'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $product,
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $product = Product::findOrFail($id);

        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'sku' => ['required', 'string', 'max:64', Rule::unique('products', 'sku')->ignore($product->id)],
            'name' => 'required|string|max:200',
            'unit' => 'required|string|max:30',
            'description' => 'nullable|string',
            'minimum_stock' => 'required|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $oldValues = $product->toArray();
        $product->update([
            ...$validated,
            'sku' => strtoupper(trim($validated['sku'])),
        ]);

        AuditLogService::log('PRODUCT_UPDATED', 'products', $product->id, $oldValues, $product->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Data barang berhasil diperbarui.',
            'data' => $product->load(['category', 'stockBalance']),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $product->update(['is_active' => false]);

        AuditLogService::log('PRODUCT_DEACTIVATED', 'products', $product->id);

        return response()->json([
            'success' => true,
            'message' => 'Barang berhasil dinonaktifkan.',
        ]);
    }
}

