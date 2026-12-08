<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\StockBalance;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $allPermissions = [
            'dashboard.view',
            'products.view', 'products.create', 'products.update', 'products.delete',
            'categories.view', 'categories.create', 'categories.update', 'categories.delete',
            'suppliers.view', 'suppliers.create', 'suppliers.update', 'suppliers.delete',
            'transactions.view', 'transactions.in', 'transactions.out', 'transactions.reverse',
            'stock_balances.view',
            'stock_adjustments.view', 'stock_adjustments.create',
            'reports.view', 'reports.export',
            'users.view', 'users.create', 'users.update', 'users.delete',
            'roles.view', 'roles.manage',
            'audit_logs.view',
            'settings.manage',
        ];

        foreach ($allPermissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        // 1. Roles
        $adminRole = Role::firstOrCreate(['name' => 'administrator', 'guard_name' => 'web'], ['label' => 'Administrator']);
        $adminRole->update(['label' => 'Administrator']);
        $adminRole->syncPermissions($allPermissions);

        $gudangRole = Role::firstOrCreate(['name' => 'petugas_gudang', 'guard_name' => 'web'], ['label' => 'Petugas Gudang']);
        $gudangRole->update(['label' => 'Petugas Gudang']);
        $gudangRole->syncPermissions([
            'dashboard.view',
            'products.view',
            'categories.view',
            'suppliers.view',
            'transactions.view',
            'transactions.in',
            'transactions.out',
            'stock_balances.view',
        ]);

        $managerRole = Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web'], ['label' => 'Manager']);
        $managerRole->update(['label' => 'Manager']);
        $managerRole->syncPermissions([
            'dashboard.view',
            'products.view',
            'categories.view',
            'suppliers.view',
            'transactions.view',
            'stock_balances.view',
            'stock_adjustments.view',
            'stock_adjustments.create',
            'reports.view',
            'reports.export',
        ]);

        $viewerRole = Role::firstOrCreate(['name' => 'viewer', 'guard_name' => 'web'], ['label' => 'Viewer']);
        $viewerRole->update(['label' => 'Viewer']);
        $viewerRole->syncPermissions([
            'dashboard.view',
            'products.view',
            'categories.view',
            'suppliers.view',
            'transactions.view',
            'stock_balances.view',
        ]);

        // 2. Demo Users
        $users = [
            ['email' => 'admin@inventory.local', 'name' => 'Admin Utama', 'role' => $adminRole],
            ['email' => 'gudang@inventory.local', 'name' => 'Budi Gudang', 'role' => $gudangRole],
            ['email' => 'manager@inventory.local', 'name' => 'Siti Manager', 'role' => $managerRole],
            ['email' => 'viewer@inventory.local', 'name' => 'Rian Auditor', 'role' => $viewerRole],
        ];

        foreach ($users as $u) {
            $user = User::firstOrCreate(
                ['email' => $u['email']],
                [
                    'name' => $u['name'],
                    'password' => Hash::make('password123'),
                    'is_active' => true,
                ]
            );
            $user->syncRoles([$u['role']]);
        }

        // 3. Categories
        $catElektronik = Category::firstOrCreate(
            ['name' => 'Elektronik & Perangkat'],
            ['description' => 'Komponen perangkat keras komputer dan aksesoris']
        );
        $catKantor = Category::firstOrCreate(
            ['name' => 'Alat Tulis Kantor'],
            ['description' => 'Perlengkapan administrasi dan kantor']
        );
        $catKemasan = Category::firstOrCreate(
            ['name' => 'Kemasan & Packaging'],
            ['description' => 'Kardus, bubble wrap, dan lakban pengiriman']
        );

        // 4. Suppliers
        Supplier::firstOrCreate(
            ['name' => 'PT Mitra Logistik Nusantara'],
            [
                'contact_person' => 'Ahmad Suhendra',
                'phone' => '081234567890',
                'email' => 'ahmad@mitralogistik.co.id',
                'address' => 'Kawasan Industri Pulogadung Blok B No. 4, Jakarta Timur',
                'is_active' => true,
            ]
        );
        Supplier::firstOrCreate(
            ['name' => 'CV Sumber Makmur Mandiri'],
            [
                'contact_person' => 'Dewi Lestari',
                'phone' => '082198765432',
                'email' => 'dewi@sumbermakmur.com',
                'address' => 'Jl. Rungkut Industri III No. 12, Surabaya',
                'is_active' => true,
            ]
        );

        // 5. Products & Initial Stock
        $products = [
            ['category_id' => $catElektronik->id, 'sku' => 'ELK-SSD-512GB', 'name' => 'Solid State Drive NVMe 512GB', 'unit' => 'unit', 'minimum_stock' => 10, 'qty' => 45],
            ['category_id' => $catElektronik->id, 'sku' => 'ELK-RAM-16GB', 'name' => 'RAM DDR4 16GB 3200MHz', 'unit' => 'keping', 'minimum_stock' => 15, 'qty' => 8],
            ['category_id' => $catElektronik->id, 'sku' => 'ELK-PSU-650W', 'name' => 'Power Supply 650W 80+ Bronze', 'unit' => 'unit', 'minimum_stock' => 5, 'qty' => 22],
            ['category_id' => $catKantor->id, 'sku' => 'ATK-KRT-A480G', 'name' => 'Kertas HVS A4 80 Gram', 'unit' => 'rim', 'minimum_stock' => 20, 'qty' => 120],
            ['category_id' => $catKemasan->id, 'sku' => 'KMS-KDS-30X20', 'name' => 'Kardus Packing 30x20x15cm', 'unit' => 'pcs', 'minimum_stock' => 50, 'qty' => 350],
            ['category_id' => $catKemasan->id, 'sku' => 'KMS-BBL-50M', 'name' => 'Bubble Wrap Roll 1.25m x 50m', 'unit' => 'roll', 'minimum_stock' => 10, 'qty' => 3],
        ];

        foreach ($products as $p) {
            $qty = $p['qty'];
            unset($p['qty']);
            $product = Product::firstOrCreate(['sku' => $p['sku']], $p);
            StockBalance::firstOrCreate(['product_id' => $product->id], ['quantity' => $qty]);
        }

        // 6. Default Settings
        Setting::firstOrCreate(['key' => 'organization_name'], ['value' => 'Gudang Utama Inventaris']);
        Setting::firstOrCreate(['key' => 'warehouse_address'], ['value' => 'Jl. Infrastruktur Terdistribusi No. 1']);
        Setting::firstOrCreate(['key' => 'default_minimum_stock'], ['value' => '5']);
        Setting::firstOrCreate(['key' => 'timezone'], ['value' => 'Asia/Jakarta']);
    }
}
