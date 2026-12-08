<?php

namespace App\Services;

use App\Exceptions\InsufficientStockException;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\StockAdjustment;
use App\Models\StockBalance;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class StockService
{
    public function __construct(
        protected TransactionNumberService $numberService
    ) {}

    public function processGoodsIn(array $data, int $userId): InventoryTransaction
    {
        return DB::transaction(function () use ($data, $userId) {
            $transaction = InventoryTransaction::create([
                'transaction_number' => $this->numberService->generate('IN'),
                'type' => 'IN',
                'status' => 'POSTED',
                'supplier_id' => $data['supplier_id'] ?? null,
                'user_id' => $userId,
                'reference_number' => $data['reference_number'] ?? null,
                'notes' => $data['notes'] ?? null,
                'transaction_date' => $data['transaction_date'] ?? now(),
            ]);

            // Sort by product_id to prevent deadlocks across concurrent requests
            $items = collect($data['items'])->sortBy('product_id')->values();

            foreach ($items as $item) {
                $balance = StockBalance::firstOrCreate(
                    ['product_id' => $item['product_id']],
                    ['quantity' => 0]
                );

                $locked = StockBalance::where('id', $balance->id)->lockForUpdate()->firstOrFail();
                $locked->increment('quantity', (int) $item['quantity']);

                $transaction->items()->create([
                    'product_id' => $item['product_id'],
                    'quantity' => (int) $item['quantity'],
                    'unit_cost' => $item['unit_cost'] ?? null,
                    'notes' => $item['notes'] ?? null,
                ]);
            }

            AuditLogService::log(
                'TRANSACTION_IN_CREATED',
                'inventory_transactions',
                $transaction->id,
                null,
                $transaction->load('items')->toArray(),
                $userId
            );

            return $transaction->load(['items.product', 'supplier', 'user']);
        }, 5);
    }

    public function processGoodsOut(array $data, int $userId): InventoryTransaction
    {
        return DB::transaction(function () use ($data, $userId) {
            $transaction = InventoryTransaction::create([
                'transaction_number' => $this->numberService->generate('OUT'),
                'type' => 'OUT',
                'status' => 'POSTED',
                'supplier_id' => null,
                'user_id' => $userId,
                'reference_number' => $data['reference_number'] ?? null,
                'notes' => $data['notes'] ?? null,
                'transaction_date' => $data['transaction_date'] ?? now(),
            ]);

            // Sort by product_id to prevent deadlocks across concurrent requests
            $items = collect($data['items'])->sortBy('product_id')->values();

            foreach ($items as $idx => $item) {
                $product = Product::findOrFail($item['product_id']);
                $locked = StockBalance::where('product_id', $product->id)
                    ->lockForUpdate()
                    ->first();

                $available = $locked ? $locked->quantity : 0;
                $requested = (int) $item['quantity'];

                if ($available < $requested) {
                    throw new InsufficientStockException(
                        "Stok untuk barang '{$product->name}' (SKU: {$product->sku}) tidak mencukupi. Tersedia: {$available}, diminta: {$requested}.",
                        ["items.{$idx}.quantity" => ["Stok tersedia hanya {$available} {$product->unit}."]]
                    );
                }

                $locked->decrement('quantity', $requested);

                $transaction->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $requested,
                    'unit_cost' => null,
                    'notes' => $item['notes'] ?? null,
                ]);
            }

            AuditLogService::log(
                'TRANSACTION_OUT_CREATED',
                'inventory_transactions',
                $transaction->id,
                null,
                $transaction->load('items')->toArray(),
                $userId
            );

            return $transaction->load(['items.product', 'user']);
        }, 5);
    }

    public function processAdjustment(array $data, int $userId): StockAdjustment
    {
        return DB::transaction(function () use ($data, $userId) {
            $balance = StockBalance::firstOrCreate(
                ['product_id' => $data['product_id']],
                ['quantity' => 0]
            );

            $locked = StockBalance::where('id', $balance->id)->lockForUpdate()->firstOrFail();
            $qtyBefore = $locked->quantity;
            $qtyAfter = (int) $data['quantity_after'];
            $difference = $qtyAfter - $qtyBefore;

            $transaction = InventoryTransaction::create([
                'transaction_number' => $this->numberService->generate('ADJUSTMENT'),
                'type' => 'ADJUSTMENT',
                'status' => 'POSTED',
                'user_id' => $userId,
                'reference_number' => $data['reference_number'] ?? null,
                'notes' => 'Penyesuaian stok: '.$data['reason'],
                'transaction_date' => now(),
            ]);

            $locked->quantity = $qtyAfter;
            $locked->save();

            $adjustment = StockAdjustment::create([
                'transaction_id' => $transaction->id,
                'product_id' => $data['product_id'],
                'user_id' => $userId,
                'quantity_before' => $qtyBefore,
                'quantity_after' => $qtyAfter,
                'difference' => $difference,
                'reason' => $data['reason'],
            ]);

            AuditLogService::log(
                'STOCK_ADJUSTMENT_CREATED',
                'stock_adjustments',
                $adjustment->id,
                ['quantity' => $qtyBefore],
                ['quantity' => $qtyAfter, 'difference' => $difference, 'reason' => $data['reason']],
                $userId
            );

            return $adjustment->load(['product', 'user', 'transaction']);
        }, 5);
    }

    public function processReversal(int $transactionId, int $userId, string $reason): InventoryTransaction
    {
        return DB::transaction(function () use ($transactionId, $userId, $reason) {
            $transaction = InventoryTransaction::with('items')
                ->lockForUpdate()
                ->findOrFail($transactionId);

            if ($transaction->status === 'REVERSED') {
                throw new UnprocessableEntityHttpException(
                    "Transaksi {$transaction->transaction_number} sudah pernah di-reverse."
                );
            }

            if (! in_array($transaction->type, ['IN', 'OUT'], true)) {
                throw new UnprocessableEntityHttpException(
                    'Reversal hanya diizinkan untuk transaksi Barang Masuk (IN) dan Barang Keluar (OUT).'
                );
            }

            $items = $transaction->items->sortBy('product_id');

            foreach ($items as $item) {
                $locked = StockBalance::where('product_id', $item->product_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($transaction->type === 'IN') {
                    if ($locked->quantity < $item->quantity) {
                        throw new InsufficientStockException(
                            "Tidak dapat membatalkan transaksi masuk. Stok tersisa ({$locked->quantity}) lebih kecil dari kuantitas reversal ({$item->quantity})."
                        );
                    }
                    $locked->decrement('quantity', $item->quantity);
                } else {
                    $locked->increment('quantity', $item->quantity);
                }
            }

            $oldStatus = $transaction->status;
            $transaction->status = 'REVERSED';
            $transaction->notes = trim(($transaction->notes ? $transaction->notes.' | ' : '')."REVERSED: {$reason}");
            $transaction->save();

            AuditLogService::log(
                'TRANSACTION_REVERSED',
                'inventory_transactions',
                $transaction->id,
                ['status' => $oldStatus],
                ['status' => 'REVERSED', 'reason' => $reason],
                $userId
            );

            return $transaction->load(['items.product', 'supplier', 'user']);
        }, 5);
    }
}

