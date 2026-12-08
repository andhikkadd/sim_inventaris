import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Eye, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateTime, formatNumber } from '../../utils/formatters';
import { ApiResponse, InventoryTransaction } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { SearchInput } from '../../components/forms/SearchInput';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Pagination } from '../../components/data-display/Pagination';

export const TransactionHistoryPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const trxQuery = useQuery({
    queryKey: ['transactions', debouncedSearch, typeFilter, statusFilter, startDate, endDate, page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<InventoryTransaction[]>>('/transactions', {
        params: {
          search: debouncedSearch || undefined,
          type: typeFilter || undefined,
          status: statusFilter || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          page,
          per_page: 15,
        },
      });
      return res.data;
    },
  });

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const columns: ColumnDef<InventoryTransaction>[] = [
    {
      key: 'transaction_number',
      header: 'Nomor Transaksi',
      render: (t) => (
        <Link
          to={`/transactions/${t.id}`}
          className="font-mono font-semibold text-indigo-600 hover:underline"
        >
          {t.transaction_number}
        </Link>
      ),
    },
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (t) => formatDateTime(t.transaction_date),
    },
    {
      key: 'type',
      header: 'Tipe',
      render: (t) => <StatusBadge status={t.type} />,
    },
    {
      key: 'supplier',
      header: 'Pemasok / Referensi',
      render: (t) => (
        <div>
          <div className="font-medium text-slate-800">{t.supplier?.name || '-'}</div>
          {t.reference_number && (
            <div className="text-[10px] font-mono text-slate-500">{t.reference_number}</div>
          )}
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Total Kuantitas',
      align: 'right',
      render: (t) => {
        const total = (t.items || []).reduce((acc, i) => acc + i.quantity, 0);
        return <span className="font-semibold tabular-nums">{total ? `${formatNumber(total)} unit` : '-'}</span>;
      },
    },
    {
      key: 'user',
      header: 'Pencatat',
      render: (t) => t.user?.name || '-',
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (t) => (
        <Link
          to={`/transactions/${t.id}`}
          className="p-1.5 inline-flex text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
          title="Detail Transaksi"
        >
          <Eye className="w-4 h-4" />
        </Link>
      ),
    },
  ];

  const hasFilters = Boolean(search || typeFilter || statusFilter || startDate || endDate);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Transaksi"
        description="Penelusuran buku besar seluruh mutasi barang masuk, keluar, dan penyesuaian."
        actions={
          <div className="flex items-center gap-2">
            {hasPermission('transactions.in') && (
              <Link
                to="/transactions/in"
                className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                <span>Barang Masuk</span>
              </Link>
            )}
            {hasPermission('transactions.out') && (
              <Link
                to="/transactions/out"
                className="h-9 px-3.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Barang Keluar</span>
              </Link>
            )}
          </div>
        }
      />

      <FilterBar onReset={resetFilters} hasActiveFilters={hasFilters}>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari nomor transaksi / referensi..."
          className="flex-1 min-w-[200px]"
        />

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
        >
          <option value="">Semua Tipe</option>
          <option value="IN">Barang Masuk (IN)</option>
          <option value="OUT">Barang Keluar (OUT)</option>
          <option value="ADJUSTMENT">Penyesuaian</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
        >
          <option value="">Semua Status</option>
          <option value="POSTED">Selesai</option>
          <option value="REVERSED">Dibatalkan</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
          aria-label="Tanggal mulai"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
          aria-label="Tanggal akhir"
        />
      </FilterBar>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={trxQuery.data?.data || []}
          keyExtractor={(t) => t.id}
          isLoading={trxQuery.isLoading}
          emptyTitle="Belum ada transaksi yang sesuai"
          emptyDescription="Ubah filter pencarian atau catat transaksi baru."
        />
        <Pagination meta={trxQuery.data?.meta} onPageChange={setPage} />
      </div>
    </div>
  );
};

