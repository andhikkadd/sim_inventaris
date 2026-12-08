<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        $roles = Role::with('permissions')->withCount('users')->orderBy('id')->get();

        return response()->json([
            'success' => true,
            'data' => $roles,
        ]);
    }

    public function permissions(): JsonResponse
    {
        $permissions = Permission::orderBy('name')->get();

        return response()->json([
            'success' => true,
            'data' => $permissions,
        ]);
    }

    public function syncPermissions(Request $request, int $id): JsonResponse
    {
        $role = Role::with('permissions')->findOrFail($id);

        $validated = $request->validate([
            'permissions' => 'required|array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        $perms = $validated['permissions'];
        if ($role->name === 'administrator') {
            $perms = array_unique(array_merge($perms, ['roles.view', 'roles.manage', 'users.view']));
        }

        $oldPerms = $role->permissions->pluck('name')->all();
        $role->syncPermissions($perms);

        AuditLogService::log(
            'ROLE_PERMISSIONS_UPDATED',
            'roles',
            $role->id,
            ['permissions' => $oldPerms],
            ['permissions' => $perms]
        );

        return response()->json([
            'success' => true,
            'message' => 'Permission role berhasil diperbarui.',
            'data' => $role->load('permissions'),
        ]);
    }
}

