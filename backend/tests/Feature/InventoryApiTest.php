<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockBalance;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_user_can_login_with_valid_credentials_and_invalid_is_rejected(): void
    {
        $valid = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@inventory.local',
            'password' => 'password123',
        ]);

        $valid->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => ['token', 'user' => ['id', 'name', 'email', 'role', 'permissions']]]);

        $invalid = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@inventory.local',
            'password' => 'wrong-password',
        ]);

        $invalid->assertStatus(401)->assertJsonPath('success', false);
    }

    public function test_rbac_enforced_at_backend_endpoints(): void
    {
        $viewer = User::where('email', 'viewer@inventory.local')->firstOrFail();
        $gudang = User::where('email', 'gudang@inventory.local')->firstOrFail();
        $manager = User::where('email', 'manager@inventory.local')->firstOrFail();

        $category = Category::firstOrFail();

        // Viewer cannot create product (403)
        $this->actingAs($viewer)
            ->postJson('/api/v1/products', [
                'category_id' => $category->id,
                'sku' => 'TEST-001',
                'name' => 'Barang Test',
                'unit' => 'pcs',
                'minimum_stock' => 5,
            ])
            ->assertStatus(403);

        // Petugas Gudang cannot access audit logs or reports (403)
        $this->actingAs($gudang)->getJson('/api/v1/audit-logs')->assertStatus(403);
        $this->actingAs($gudang)->getJson('/api/v1/reports/stock')->assertStatus(403);

        // Manager can view reports but cannot manage users (403)
        $this->actingAs($manager)->getJson('/api/v1/reports/stock')->assertOk();
        $this->actingAs($manager)->getJson('/api/v1/users')->assertStatus(403);
    }

    public function test_goods_in_out_and_stock_guard_prevent_negative_stock(): void
    {
        $gudang = User::where('email', 'gudang@inventory.local')->firstOrFail();
        $admin = User::where('email', 'admin@inventory.local')->firstOrFail();
        $category = Category::firstOrFail();

        // Admin creates product -> stock balance initialized to 0
        $createRes = $this->actingAs($admin)->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'sku' => 'QA-SKU-001',
            'name' => 'QA Test Item',
            'unit' => 'pcs',
            'minimum_stock' => 2,
        ]);
        $createRes->assertCreated();
        $productId = $createRes->json('data.id');

        $this->assertDatabaseHas('stock_balances', ['product_id' => $productId, 'quantity' => 0]);

        // Duplicate SKU rejected
        $this->actingAs($admin)->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'sku' => 'QA-SKU-001',
            'name' => 'Duplicate SKU',
            'unit' => 'pcs',
            'minimum_stock' => 2,
        ])->assertStatus(422);

        // Goods IN: +10
        $inRes = $this->actingAs($gudang)->postJson('/api/v1/transactions/in', [
            'items' => [['product_id' => $productId, 'quantity' => 10, 'unit_cost' => 50000]],
        ]);
        $inRes->assertCreated()->assertJsonPath('data.type', 'IN');
        $this->assertDatabaseHas('stock_balances', ['product_id' => $productId, 'quantity' => 10]);

        // Goods OUT exceeding stock (15 > 10) -> rejected 422, stock stays 10
        $this->actingAs($gudang)->postJson('/api/v1/transactions/out', [
            'items' => [['product_id' => $productId, 'quantity' => 15]],
        ])->assertStatus(422);
        $this->assertDatabaseHas('stock_balances', ['product_id' => $productId, 'quantity' => 10]);

        // Goods OUT valid (4 <= 10) -> stock becomes 6
        $outRes = $this->actingAs($gudang)->postJson('/api/v1/transactions/out', [
            'items' => [['product_id' => $productId, 'quantity' => 4]],
        ]);
        $outRes->assertCreated();
        $outId = $outRes->json('data.id');
        $this->assertDatabaseHas('stock_balances', ['product_id' => $productId, 'quantity' => 6]);

        // Admin reverses Goods OUT -> stock returns to 10
        $this->actingAs($admin)->postJson("/api/v1/transactions/{$outId}/reverse", [
            'reason' => 'Salah input kuantitas pengiriman',
        ])->assertOk()->assertJsonPath('data.status', 'REVERSED');

        $this->assertDatabaseHas('stock_balances', ['product_id' => $productId, 'quantity' => 10]);
    }

    public function test_stock_adjustment_and_audit_trail(): void
    {
        $manager = User::where('email', 'manager@inventory.local')->firstOrFail();
        $product = Product::firstOrFail();
        $before = StockBalance::where('product_id', $product->id)->value('quantity');

        $res = $this->actingAs($manager)->postJson('/api/v1/transactions/adjustment', [
            'product_id' => $product->id,
            'quantity_after' => $before + 3,
            'reason' => 'Hasil stock opname ditemukan 3 unit tambahan',
        ]);

        $res->assertCreated()
            ->assertJsonPath('data.quantity_before', $before)
            ->assertJsonPath('data.quantity_after', $before + 3)
            ->assertJsonPath('data.difference', 3);

        $this->assertDatabaseHas('stock_balances', [
            'product_id' => $product->id,
            'quantity' => $before + 3,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'STOCK_ADJUSTMENT_CREATED',
            'user_id' => $manager->id,
        ]);
    }

    public function test_roles_and_permissions_endpoints_work_under_sanctum_bearer_token(): void
    {
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@inventory.local',
            'password' => 'password123',
        ])->assertOk();

        $token = $login->json('data.token');

        $rolesRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/roles');

        $rolesRes->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.name', 'administrator')
            ->assertJsonPath('data.0.users_count', 1);

        $permsRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/permissions');

        $permsRes->assertOk()->assertJsonPath('success', true);
    }
}

