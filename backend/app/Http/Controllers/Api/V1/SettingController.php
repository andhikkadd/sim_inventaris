<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = Setting::pluck('value', 'key');

        return response()->json([
            'success' => true,
            'data' => [
                'organization_name' => $rows['organization_name'] ?? 'Sistem Informasi Manajemen Inventaris',
                'warehouse_address' => $rows['warehouse_address'] ?? '',
                'default_minimum_stock' => (int) ($rows['default_minimum_stock'] ?? 5),
                'timezone' => $rows['timezone'] ?? 'Asia/Jakarta',
                'app_version' => 'v1.0.0',
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'organization_name' => 'required|string|max:150',
            'warehouse_address' => 'nullable|string|max:500',
            'default_minimum_stock' => 'required|integer|min:0',
            'timezone' => 'required|timezone',
        ]);

        foreach ($validated as $key => $value) {
            Setting::updateOrCreate(
                ['key' => $key],
                ['value' => (string) ($value ?? '')]
            );
        }

        AuditLogService::log('SETTINGS_UPDATED', 'settings', null, null, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan sistem berhasil disimpan.',
            'data' => $validated,
        ]);
    }
}

