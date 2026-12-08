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

const groupLabelMap: Record<string, string> = {
  dashboard: 'Dashboard',
  products: 'Manajemen Barang',
  categories: 'Kategori Barang',
  suppliers: 'Data Pemasok',
  transactions: 'Transaksi Masuk & Keluar',
  stock_balances: 'Saldo Stok',
  stock_adjustments: 'Penyesuaian Stok',
  reports: 'Laporan Inventaris',
  users: 'Manajemen Pengguna',
  roles: 'Peran & Hak Akses',
  audit_logs: 'Log Aktivitas',
  settings: 'Pengaturan',
};

const permissionLabelMap: Record<string, string> = {
  'dashboard.view': 'Lihat ringkasan & grafik dashboard',
  'products.view': 'Lihat daftar & detail barang',
  'products.create': 'Tambah barang baru',
  'products.update': 'Ubah informasi barang',
  'products.delete': 'Nonaktifkan barang',
  'categories.view': 'Lihat daftar kategori',
  'categories.create': 'Tambah kategori baru',
  'categories.update': 'Ubah kategori',
  'categories.delete': 'Hapus kategori',
  'suppliers.view': 'Lihat daftar pemasok',
  'suppliers.create': 'Tambah pemasok baru',
  'suppliers.update': 'Ubah data pemasok',
  'suppliers.delete': 'Nonaktifkan pemasok',
  'transactions.view': 'Lihat riwayat & detail transaksi',
  'transactions.in': 'Catat transaksi barang masuk',
  'transactions.out': 'Catat transaksi barang keluar',
  'transactions.reverse': 'Batalkan transaksi (Reversal)',
  'stock_balances.view': 'Lihat posisi saldo stok',
  'stock_adjustments.view': 'Lihat riwayat penyesuaian stok',
  'stock_adjustments.create': 'Buat penyesuaian stok (Opname)',
  'reports.view': 'Lihat laporan stok & transaksi',
  'reports.export': 'Unduh laporan Excel & PDF',
  'users.view': 'Lihat daftar pengguna',
  'users.create': 'Tambah pengguna baru',
  'users.update': 'Ubah data & peran pengguna',
  'users.delete': 'Nonaktifkan akun pengguna',
  'roles.view': 'Lihat daftar peran & hak akses',
  'roles.manage': 'Ubah pengaturan hak akses peran',
  'audit_logs.view': 'Lihat riwayat audit aktivitas',
  'settings.manage': 'Kelola pengaturan organisasi',
};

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
      toast.success(`Hak akses untuk ${activeRole?.label} berhasil diperbarui.`);
      setConfirmOpen(false);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Gagal memperbarui hak akses peran.'));
      setConfirmOpen(false);
    },
  });

  const togglePerm = (permName: string) => {
    if (
      activeRole?.name === 'administrator' &&
      ['roles.view', 'roles.manage', 'users.view'].includes(permName)
    ) {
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
        title="Peran & Hak Akses"
        description="Kelola kewenangan fitur dan akses modul untuk setiap peran pengguna."
      />

      {rolesQuery.isLoading || permsQuery.isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <TableSkeleton rows={6} cols={3} />
        </div>
      ) : rolesQuery.isError || permsQuery.isError ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between text-xs text-red-700">
          <span>Gagal memuat daftar peran dan hak akses.</span>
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
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 h-fit">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-2 pb-2">
              Peran Pengguna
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
                  <span className="text-xs font-semibold">{r.label}</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                  {r.users_count ?? 0} akun
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
            {!activeRole ? (
              <p className="text-xs text-slate-500">Pilih peran di sebelah kiri untuk mengatur hak akses.</p>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Kewenangan {activeRole.label}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {activeRole.name === 'administrator'
                        ? 'Akses utama Administrator dilindungi agar pengelolaan sistem tetap aman.'
                        : 'Pilih fitur dan tindakan yang diizinkan untuk peran ini.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Hak Akses</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(grouped).map(([group, perms]) => (
                    <div key={group} className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2.5">
                      <div className="text-xs font-semibold text-slate-800">
                        {groupLabelMap[group] || group}
                      </div>
                      <div className="space-y-2">
                        {perms.map((p) => {
                          const locked =
                            activeRole.name === 'administrator' &&
                            ['roles.view', 'roles.manage', 'users.view'].includes(p.name);
                          return (
                            <label
                              key={p.id}
                              className={`flex items-start gap-2.5 text-xs ${
                                locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={selectedPerms.includes(p.name)}
                                disabled={locked}
                                onChange={() => togglePerm(p.name)}
                                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600"
                              />
                              <span className="text-slate-700 leading-snug">
                                {permissionLabelMap[p.name] || p.name}
                              </span>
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
        title="Simpan Perubahan Hak Akses?"
        confirmLabel="Simpan"
        isLoading={saveMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => saveMutation.mutate()}
        description={
          <>
            Perubahan kewenangan untuk peran <strong>{activeRole?.label}</strong> akan langsung
            diterapkan pada seluruh pengguna terkait.
          </>
        }
      />
    </div>
  );
};
