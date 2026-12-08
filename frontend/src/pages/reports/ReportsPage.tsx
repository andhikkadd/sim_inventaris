import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatDateTime, formatNumber } from '../../utils/formatters';
import { ApiResponse, Category, InventoryTransaction } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Pagination } from '../../components/data-display/Pagination';
import { TableSkeleton } from '../../components/feedback/LoadingSkeleton';
import { EmptyState } from '../../components/feedback/EmptyState';

interface StockReportRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  minimum_stock: number;
  status: 'NORMAL' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}

export const ReportsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const canExport = hasPermission('reports.export');

  const [tab, setTab] = useState<'stock' | 'transactions'>('stock');
  const [categoryId, setCategoryId] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [stockPage, setStockPage] = useState(1);

  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [trxType, setTrxType] = useState('');
  const [trxPage, setTrxPage] = useState(1);
  const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'pdf' | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Category[]>>('/categories', {
        params: { per_page: 100 },
      });
      return res.data.data;
    },
  });

  const stockQuery = useQuery({
    queryKey: ['reports', 'stock', categoryId, stockStatus, stockPage],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<StockReportRow[]>>('/reports/stock', {
        params: {
          category_id: categoryId || undefined,
          stock_status: stockStatus || undefined,
          page: stockPage,
          per_page: 15,
        },
      });
      return res.data;
    },
    enabled: tab === 'stock',
  });

  const trxQuery = useQuery({
    queryKey: ['reports', 'transactions', startDate, endDate, trxType, trxPage],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<InventoryTransaction[]>>('/reports/transactions', {
        params: {
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          type: trxType || undefined,
          page: trxPage,
          per_page: 15,
        },
      });
      return res.data;
    },
    enabled: tab === 'transactions',
  });

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    setExportingFormat(format);
    try {
      const endpoint = tab === 'stock' ? '/reports/stock/export' : '/reports/transactions/export';
      const params =
        tab === 'stock'
          ? { format, category_id: categoryId || undefined, stock_status: stockStatus || undefined }
          : { format, start_date: startDate || undefined, end_date: endDate || undefined, type: trxType || undefined };

      const res = await apiClient.get(endpoint, {
        params,
        responseType: 'blob',
      });

      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laporan-${tab}-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Laporan berhasil diunduh.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal mengunduh file laporan.'));
    } finally {
      setExportingFormat(null);
    }
  };

  const currentRows = tab === 'stock' ? stockQuery.data?.data || [] : trxQuery.data?.data || [];
  const isExportDisabled = !canExport || currentRows.length === 0 || exportingFormat !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Inventaris"
        description="Pratinjau posisi stok & rekapitulasi mutasi transaksi dengan ekspor Excel dan PDF."
        actions={
          canExport ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isExportDisabled}
                onClick={() => handleExport('xlsx')}
                className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{exportingFormat === 'xlsx' ? 'Menyiapkan...' : 'Export Excel (.xlsx)'}</span>
              </button>
              <button
                type="button"
                disabled={isExportDisabled}
                onClick={() => handleExport('pdf')}
                className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>{exportingFormat === 'pdf' ? 'Menyiapkan...' : 'Export PDF (.pdf)'}</span>
              </button>
            </div>
          ) : undefined
        }
      />

      <div className="flex border-b border-slate-200 gap-6">
        <button
          type="button"
          onClick={() => setTab('stock')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors ${
            tab === 'stock'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Laporan Stok
        </button>
        <button
          type="button"
          onClick={() => setTab('transactions')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors ${
            tab === 'transactions'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Laporan Transaksi
        </button>
      </div>

      {tab === 'stock' ? (
        <div className="space-y-4">
          <FilterBar
            onReset={() => {
              setCategoryId('');
              setStockStatus('');
              setStockPage(1);
            }}
            hasActiveFilters={Boolean(categoryId || stockStatus)}
          >
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setStockPage(1);
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">Semua Kategori</option>
              {(categoriesQuery.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={stockStatus}
              onChange={(e) => {
                setStockStatus(e.target.value);
                setStockPage(1);
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">Semua Kondisi Stok</option>
              <option value="NORMAL">Stok Aman</option>
              <option value="LOW_STOCK">Stok Rendah</option>
              <option value="OUT_OF_STOCK">Habis (0)</option>
            </select>
          </FilterBar>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {stockQuery.isLoading ? (
              <TableSkeleton rows={6} cols={6} />
            ) : (stockQuery.data?.data || []).length === 0 ? (
              <EmptyState title="Tidak ada data laporan stok untuk kriteria yang dipilih" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Nama Barang</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-right">Stok Terkini</th>
                      <th className="py-3 px-4 text-right">Min. Stok</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stockQuery.data?.data.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">{row.sku}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{row.name}</td>
                        <td className="py-3 px-4 text-slate-600">{row.category}</td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums">
                          {formatNumber(row.quantity)} {row.unit}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-500">
                          {formatNumber(row.minimum_stock)} {row.unit}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination meta={stockQuery.data?.meta} onPageChange={setStockPage} />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <FilterBar>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setTrxPage(1);
              }}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setTrxPage(1);
              }}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
            />
            <select
              value={trxType}
              onChange={(e) => {
                setTrxType(e.target.value);
                setTrxPage(1);
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">Semua Tipe</option>
              <option value="IN">Barang Masuk (IN)</option>
              <option value="OUT">Barang Keluar (OUT)</option>
              <option value="ADJUSTMENT">Penyesuaian</option>
            </select>
          </FilterBar>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {trxQuery.isLoading ? (
              <TableSkeleton rows={6} cols={6} />
            ) : (trxQuery.data?.data || []).length === 0 ? (
              <EmptyState title="Tidak ada data transaksi untuk periode ini" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="py-3 px-4">No. Transaksi</th>
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Tipe</th>
                      <th className="py-3 px-4">Pencatat</th>
                      <th className="py-3 px-4">Item Barang</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trxQuery.data?.data.map((trx) => (
                      <tr key={trx.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                          {trx.transaction_number}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{formatDateTime(trx.transaction_date)}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={trx.type} />
                        </td>
                        <td className="py-3 px-4 text-slate-700">{trx.user?.name || '-'}</td>
                        <td className="py-3 px-4 text-slate-600">
                          {(trx.items || []).map((i) => `${i.product?.name} (${i.quantity})`).join(', ') || '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <StatusBadge status={trx.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination meta={trxQuery.data?.meta} onPageChange={setTrxPage} />
          </div>
        </div>
      )}
    </div>
  );
};

