<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        $userCounts = DB::table('model_has_roles')
            ->join('users', function ($join) {
                $join->on('model_has_roles.model_id', '=', 'users.id')
                     ->where('model_has_roles.model_type', '=', User::class)
                     ->whereNull('users.deleted_at');
            })
            ->select('model_has_roles.role_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('model_has_roles.role_id')
            ->pluck('aggregate', 'role_id');

        $roles = Role::with('permissions')
            ->orderBy('id')
            ->get()
            ->map(function (Role $role) use ($userCounts) {
                $role->setAttribute('users_count', (int) ($userCounts[$role->id] ?? 0));

                return $role;
            });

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
