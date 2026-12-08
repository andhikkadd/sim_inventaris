import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Save } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/errorHandler';
import { ApiResponse, Permission, Role } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { TableSkeleton } from '../../components/feedback/LoadingSkeleton';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const RolePermissionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Role[]>>('/roles');
      return res.data.data;
    },
  });

  const permsQuery = useQuery({
    queryKey: ['permissions'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Permission[]>>('/permissions');
      return res.data.data;
    },
  });

  const roles = rolesQuery.data || [];
  const permissions = permsQuery.data || [];

  useEffect(() => {
    if (roles.length > 0 && selectedRoleId === null) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const activeRole = roles.find((r) => r.id === selectedRoleId) || null;

  useEffect(() => {
    if (activeRole) {
      setSelectedPerms((activeRole.permissions || []).map((p) => p.name));
    }
  }, [activeRole]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient.put(`/roles/${selectedRoleId}/permissions`, { permissions: selectedPerms }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success(`Permission untuk role ${activeRole?.label} berhasil diperbarui.`);
      setConfirmOpen(false);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Gagal memperbarui permission role.'));
      setConfirmOpen(false);
    },
  });

  const togglePerm = (permName: string) => {
    if (activeRole?.name === 'administrator' && ['roles.view', 'roles.manage', 'users.view'].includes(permName)) {
      return;
    }
    setSelectedPerms((prev) =>
      prev.includes(permName) ? prev.filter((p) => p !== permName) : [...prev, permName]
    );
  };

  const grouped = permissions.reduce<Record<string, Permission[]>>((acc, p) => {
    const grp = p.name.split('.')[0] || 'general';
    if (!acc[grp]) acc[grp] = [];
    acc[grp].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Role & Permission"
        description="Atur pemetaan hak akses (Spatie Laravel Permission) untuk setiap peran pengguna."
      />

      {rolesQuery.isLoading || permsQuery.isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <TableSkeleton rows={6} cols={3} />
        </div>
      ) : rolesQuery.isError || permsQuery.isError ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between text-xs text-red-700">
          <span>Gagal memuat data Role & Permission dari server.</span>
          <button
            type="button"
            onClick={() => {
              rolesQuery.refetch();
              permsQuery.refetch();
            }}
            className="font-semibold underline"
          >
            Muat Ulang
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel: Roles */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 h-fit">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-2 pb-2">
              Daftar Role
            </h2>
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoleId(r.id)}
                className={`w-full p-3 rounded-lg border text-left transition-colors flex items-center justify-between ${
                  selectedRoleId === r.id
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <div>
                    <div className="text-xs font-semibold">{r.label}</div>
                    <div className="text-[11px] font-mono text-slate-500">{r.name}</div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {r.users_count ?? 0} user
                </span>
              </button>
            ))}
          </div>

          {/* Right Panel: Permission Matrix */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
            {!activeRole ? (
              <p className="text-xs text-slate-500">Pilih role di sebelah kiri untuk melihat permission.</p>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Hak Akses: {activeRole.label}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {activeRole.name === 'administrator'
                        ? 'Permission kritikal Administrator dikunci agar akses sistem tetap terjaga.'
                        : 'Centang permission yang diizinkan untuk role ini.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Perubahan Permission</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(grouped).map(([group, perms]) => (
                    <div key={group} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        {group}
                      </div>
                      <div className="space-y-1.5">
                        {perms.map((p) => {
                          const locked =
                            activeRole.name === 'administrator' &&
                            ['roles.view', 'roles.manage', 'users.view'].includes(p.name);
                          return (
                            <label
                              key={p.id}
                              className={`flex items-center gap-2 text-xs ${
                                locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={selectedPerms.includes(p.name)}
                                disabled={locked}
                                onChange={() => togglePerm(p.name)}
                                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                              />
                              <span className="font-mono text-[11px] text-slate-700">{p.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Simpan Perubahan Permission?"
        confirmLabel="Ya, Simpan"
        isLoading={saveMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => saveMutation.mutate()}
        description={
          <>
            Perubahan hak akses untuk role <strong>{activeRole?.label}</strong> akan langsung
            berlaku pada seluruh pengguna dengan role tersebut.
          </>
        }
      />
    </div>
  );
};

