<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $likeOp = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $query = Category::withCount('products');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where('name', $likeOp, "%{$search}%");
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $categories = $query->orderBy('name', 'asc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $categories->items(),
            'meta' => [
                'current_page' => $categories->currentPage(),
                'per_page' => $categories->perPage(),
                'total' => $categories->total(),
                'last_page' => $categories->lastPage(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'description' => 'nullable|string',
        ]);

        // Case-insensitive duplicate prevention
        $exists = Category::whereRaw('LOWER(name) = ?', [strtolower(trim($validated['name']))])->exists();
        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'Nama kategori sudah terdaftar.',
                'errors' => ['name' => ['Nama kategori sudah terdaftar.']],
            ], 422);
        }

        $category = Category::create([
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
        ]);

        AuditLogService::log('CATEGORY_CREATED', 'categories', $category->id, null, $category->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil ditambahkan.',
            'data' => $category,
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $category = Category::withCount('products')->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $category,
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('categories', 'name')->ignore($category->id)],
            'description' => 'nullable|string',
        ]);

        $exists = Category::where('id', '!=', $category->id)
            ->whereRaw('LOWER(name) = ?', [strtolower(trim($validated['name']))])
            ->exists();
        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'Nama kategori sudah terdaftar.',
                'errors' => ['name' => ['Nama kategori sudah terdaftar.']],
            ], 422);
        }

        $old = $category->toArray();
        $category->update([
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
        ]);

        AuditLogService::log('CATEGORY_UPDATED', 'categories', $category->id, $old, $category->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil diperbarui.',
            'data' => $category,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $category = Category::withCount('products')->findOrFail($id);

        if ($category->products_count > 0) {
            return response()->json([
                'success' => false,
                'message' => "Kategori tidak dapat dihapus karena masih digunakan oleh {$category->products_count} barang.",
            ], 422);
        }

        $category->delete();
        AuditLogService::log('CATEGORY_DELETED', 'categories', $id);

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil dihapus.',
        ]);
    }
}

