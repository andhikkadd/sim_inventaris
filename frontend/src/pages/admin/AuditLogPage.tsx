import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateTime } from '../../utils/formatters';
import { ApiResponse, AuditLog } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { SearchInput } from '../../components/forms/SearchInput';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { Pagination } from '../../components/data-display/Pagination';

const actionLabelMap: Record<string, string> = {
  USER_LOGIN: 'Login Pengguna',
  USER_LOGOUT: 'Logout Pengguna',
  PROFILE_UPDATED: 'Pembaruan Profil',
  PASSWORD_UPDATED: 'Perubahan Kata Sandi',
  USER_CREATED: 'Penambahan Pengguna',
  USER_UPDATED: 'Pembaruan Pengguna',
  USER_DEACTIVATED: 'Penonaktifan Pengguna',
  ROLE_PERMISSIONS_UPDATED: 'Perubahan Hak Akses Peran',
  CATEGORY_CREATED: 'Penambahan Kategori',
  CATEGORY_UPDATED: 'Pembaruan Kategori',
  CATEGORY_DELETED: 'Penghapusan Kategori',
  SUPPLIER_CREATED: 'Penambahan Pemasok',
  SUPPLIER_UPDATED: 'Pembaruan Pemasok',
  SUPPLIER_DEACTIVATED: 'Penonaktifan Pemasok',
  PRODUCT_CREATED: 'Penambahan Barang',
  PRODUCT_UPDATED: 'Pembaruan Barang',
  PRODUCT_DEACTIVATED: 'Penonaktifan Barang',
  TRANSACTION_IN_CREATED: 'Pencatatan Barang Masuk',
  TRANSACTION_OUT_CREATED: 'Pencatatan Barang Keluar',
  TRANSACTION_REVERSED: 'Pembatalan Transaksi',
  STOCK_ADJUSTMENT_CREATED: 'Penyesuaian Stok',
  SETTINGS_UPDATED: 'Pembaruan Pengaturan',
};

const entityLabelMap: Record<string, string> = {
  users: 'Pengguna',
  roles: 'Peran',
  categories: 'Kategori',
  suppliers: 'Pemasok',
  products: 'Barang',
  inventory_transactions: 'Transaksi',
  stock_adjustments: 'Penyesuaian Stok',
  settings: 'Pengaturan',
};

export const AuditLogPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const logsQuery = useQuery({
    queryKey: ['audit-logs', debouncedSearch, startDate, endDate, page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<AuditLog[]>>('/audit-logs', {
        params: {
          search: debouncedSearch || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          page,
          per_page: 20,
        },
      });
      return res.data;
    },
  });

  const columns: ColumnDef<AuditLog>[] = [
    {
      key: 'created_at',
      header: 'Waktu',
      render: (l) => <span className="text-slate-600">{formatDateTime(l.created_at)}</span>,
    },
    {
      key: 'user',
      header: 'Pengguna',
      render: (l) => <span className="font-semibold text-slate-900">{l.user?.name || 'Sistem'}</span>,
    },
    {
      key: 'action',
      header: 'Aktivitas',
      render: (l) => (
        <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
          {actionLabelMap[l.action] || l.action}
        </span>
      ),
    },
    {
      key: 'entity',
      header: 'Modul',
      render: (l) => (
        <span className="text-slate-600">
          {entityLabelMap[l.entity_type] || l.entity_type}
          {l.entity_id ? ` (#${l.entity_id})` : ''}
        </span>
      ),
    },
    {
      key: 'ip_address',
      header: 'Alamat IP',
      render: (l) => <span className="font-mono text-slate-500">{l.ip_address || '-'}</span>,
    },
    {
      key: 'actions',
      header: 'Detail',
      align: 'right',
      render: (l) => (
        <button
          type="button"
          onClick={() => setSelectedLog(l)}
          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
          title="Lihat Rincian Perubahan"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const hasFilters = Boolean(search || startDate || endDate);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log Aktivitas"
        description="Riwayat aktivitas pengguna dan jejak perubahan data pada sistem."
      />

      <FilterBar
        onReset={() => {
          setSearch('');
          setStartDate('');
          setEndDate('');
          setPage(1);
        }}
        hasActiveFilters={hasFilters}
      >
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari jenis aktivitas..."
          className="flex-1 min-w-[200px]"
        />
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
        />
      </FilterBar>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={logsQuery.data?.data || []}
          keyExtractor={(l) => l.id}
          isLoading={logsQuery.isLoading}
          emptyTitle="Belum ada riwayat aktivitas yang sesuai"
        />
        <Pagination meta={logsQuery.data?.meta} onPageChange={setPage} />
      </div>

      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Rincian Perubahan Data</h3>
                <p className="text-xs text-indigo-600 font-medium">
                  {actionLabelMap[selectedLog.action] || selectedLog.action}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs max-h-[60vh] overflow-y-auto">
              <div>
                <p className="font-semibold text-slate-700 mb-1">Data Terbaru</p>
                <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto">
                  {selectedLog.new_values ? JSON.stringify(selectedLog.new_values, null, 2) : 'Tidak ada rincian'}
                </pre>
              </div>
              {selectedLog.old_values && (
                <div>
                  <p className="font-semibold text-slate-700 mb-1">Data Sebelumnya</p>
                  <pre className="p-3 rounded-lg bg-slate-900 text-amber-300 font-mono text-[11px] overflow-x-auto">
                    {JSON.stringify(selectedLog.old_values, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="h-9 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
