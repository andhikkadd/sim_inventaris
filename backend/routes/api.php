<?php

use App\Http\Controllers\Api\V1\AuditLogController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\RoleController;
use App\Http\Controllers\Api\V1\SettingController;
use App\Http\Controllers\Api\V1\StockBalanceController;
use App\Http\Controllers\Api\V1\SupplierController;
use App\Http\Controllers\Api\V1\TransactionController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::get('/health', function () {
    return response()->json([
        'status' => 'healthy',
        'server_time' => now()->toIso8601String(),
        'app_env' => config('app.env'),
        'served_by' => gethostname(),
    ]);
});

// Protected routes (Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    // Auth & Profile
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::put('/auth/password', [AuthController::class, 'updatePassword']);

    // Dashboard
    Route::middleware('permission:dashboard.view')->group(function () {
        Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
        Route::get('/dashboard/low-stock', [DashboardController::class, 'lowStock']);
        Route::get('/dashboard/transaction-chart', [DashboardController::class, 'transactionChart']);
    });

    // Products
    Route::get('/products', [ProductController::class, 'index'])->middleware('permission:products.view');
    Route::get('/products/{id}', [ProductController::class, 'show'])->middleware('permission:products.view');
    Route::post('/products', [ProductController::class, 'store'])->middleware('permission:products.create');
    Route::put('/products/{id}', [ProductController::class, 'update'])->middleware('permission:products.update');
    Route::delete('/products/{id}', [ProductController::class, 'destroy'])->middleware('permission:products.delete');

    // Categories
    Route::get('/categories', [CategoryController::class, 'index'])->middleware('permission:categories.view');
    Route::get('/categories/{id}', [CategoryController::class, 'show'])->middleware('permission:categories.view');
    Route::post('/categories', [CategoryController::class, 'store'])->middleware('permission:categories.create');
    Route::put('/categories/{id}', [CategoryController::class, 'update'])->middleware('permission:categories.update');
    Route::delete('/categories/{id}', [CategoryController::class, 'destroy'])->middleware('permission:categories.delete');

    // Suppliers
    Route::get('/suppliers', [SupplierController::class, 'index'])->middleware('permission:suppliers.view');
    Route::get('/suppliers/{id}', [SupplierController::class, 'show'])->middleware('permission:suppliers.view');
    Route::post('/suppliers', [SupplierController::class, 'store'])->middleware('permission:suppliers.create');
    Route::put('/suppliers/{id}', [SupplierController::class, 'update'])->middleware('permission:suppliers.update');
    Route::delete('/suppliers/{id}', [SupplierController::class, 'destroy'])->middleware('permission:suppliers.delete');

    // Stock Balances & Adjustments
    Route::get('/stock-balances', [StockBalanceController::class, 'index'])->middleware('permission:stock_balances.view');
    Route::get('/stock-adjustments', [TransactionController::class, 'adjustmentsIndex'])->middleware('permission:stock_adjustments.view');

    // Inventory Transactions
    Route::get('/transactions', [TransactionController::class, 'index'])->middleware('permission:transactions.view');
    Route::get('/transactions/{id}', [TransactionController::class, 'show'])->middleware('permission:transactions.view');
    Route::post('/transactions/in', [TransactionController::class, 'storeIn'])->middleware('permission:transactions.in');
    Route::post('/transactions/out', [TransactionController::class, 'storeOut'])->middleware('permission:transactions.out');
    Route::post('/transactions/adjustment', [TransactionController::class, 'storeAdjustment'])->middleware('permission:stock_adjustments.create');
    Route::post('/transactions/{id}/reverse', [TransactionController::class, 'reverse'])->middleware('permission:transactions.reverse');

    // Reports
    Route::get('/reports/stock', [ReportController::class, 'stockReport'])->middleware('permission:reports.view');
    Route::get('/reports/stock/export', [ReportController::class, 'exportStock'])->middleware('permission:reports.export');
    Route::get('/reports/transactions', [ReportController::class, 'transactionReport'])->middleware('permission:reports.view');
    Route::get('/reports/transactions/export', [ReportController::class, 'exportTransactions'])->middleware('permission:reports.export');

    // Users
    Route::get('/users', [UserController::class, 'index'])->middleware('permission:users.view');
    Route::get('/users/{id}', [UserController::class, 'show'])->middleware('permission:users.view');
    Route::post('/users', [UserController::class, 'store'])->middleware('permission:users.create');
    Route::put('/users/{id}', [UserController::class, 'update'])->middleware('permission:users.update');
    Route::delete('/users/{id}', [UserController::class, 'destroy'])->middleware('permission:users.delete');

    // Roles & Permissions
    Route::get('/roles', [RoleController::class, 'index'])->middleware('permission:roles.view');
    Route::get('/permissions', [RoleController::class, 'permissions'])->middleware('permission:roles.view');
    Route::put('/roles/{id}/permissions', [RoleController::class, 'syncPermissions'])->middleware('permission:roles.manage');

    // Audit Logs
    Route::get('/audit-logs', [AuditLogController::class, 'index'])->middleware('permission:audit_logs.view');

    // Settings
    Route::get('/settings', [SettingController::class, 'index'])->middleware('permission:settings.manage');
    Route::put('/settings', [SettingController::class, 'update'])->middleware('permission:settings.manage');
});
