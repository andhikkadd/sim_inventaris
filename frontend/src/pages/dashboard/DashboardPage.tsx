import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  Tags,
  Truck,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import {
  ApiResponse,
  DashboardSummary,
  Product,
  TransactionChartPoint,
} from '../../types';
import { formatDateTime, formatNumber } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { CardSkeleton, TableSkeleton } from '../../components/feedback/LoadingSkeleton';
import { EmptyState } from '../../components/feedback/EmptyState';

export const DashboardPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [period, setPeriod] = useState<'7d' | '30d' | '12m'>('30d');

  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary', period],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<DashboardSummary>>('/dashboard/summary', {
        params: { period },
      });
      return res.data.data;
    },
  });

  const lowStockQuery = useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Product[]>>('/dashboard/low-stock', {
        params: { limit: 10 },
      });
      return res.data.data;
    },
  });

  const chartQuery = useQuery({
    queryKey: ['dashboard', 'chart', period],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<TransactionChartPoint[]>>(
        '/dashboard/transaction-chart',
        { params: { period } }
      );
      return res.data.data;
    },
  });

  const summary = summaryQuery.data;
  const lowStockItems = lowStockQuery.data || [];
  const chartData = chartQuery.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Inventaris"
        description="Ringkasan stok terkini, peringatan stok minimum, dan tren pergerakan barang."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as '7d' | '30d' | '12m')}
              className="h-9 px-3 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              aria-label="Filter periode dashboard"
            >
              <option value="7d">7 Hari Terakhir</option>
              <option value="30d">30 Hari Terakhir</option>
              <option value="12m">12 Bulan Terakhir</option>
            </select>

            {hasPermission('transactions.in') && (
              <Link
                to="/transactions/in"
                className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                <span>Barang Masuk</span>
              </Link>
            )}

            {hasPermission('transactions.out') && (
              <Link
                to="/transactions/out"
                className="h-9 px-3.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Barang Keluar</span>
              </Link>
            )}
          </div>
        }
      />

      {summaryQuery.isError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between text-xs text-red-700">
          <span>Gagal memuat data ringkasan dashboard.</span>
          <button
            type="button"
            onClick={() => summaryQuery.refetch()}
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {summaryQuery.isLoading ? (
        <CardSkeleton count={6} />
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            title="Total Jenis Barang"
            value={formatNumber(summary.total_products)}
            icon={Package}
            color="indigo"
            subtitle="Produk aktif terdaftar"
          />
          <StatCard
            title="Total Stok Fisik"
            value={formatNumber(summary.total_stock_quantity)}
            icon={Boxes}
            color="slate"
            subtitle="Akumulasi saldo seluruh barang"
          />
          <StatCard
            title="Kategori & Pemasok"
            value={`${formatNumber(summary.total_categories)} / ${formatNumber(summary.total_suppliers)}`}
            icon={Tags}
            color="indigo"
            subtitle="Kategori barang / Pemasok aktif"
          />
          <StatCard
            title="Barang Stok Minimum"
            value={formatNumber(summary.low_stock_count)}
            icon={AlertTriangle}
            color={summary.low_stock_count > 0 ? 'amber' : 'emerald'}
            subtitle="Perlu pengadaan ulang"
          />
          <StatCard
            title="Barang Masuk (Periode)"
            value={`${formatNumber(summary.in_items_quantity)} unit`}
            icon={ArrowDownToLine}
            color="emerald"
            subtitle={`${formatNumber(summary.in_transactions_count)} transaksi tercatat`}
          />
          <StatCard
            title="Barang Keluar (Periode)"
            value={`${formatNumber(summary.out_items_quantity)} unit`}
            icon={ArrowUpFromLine}
            color="red"
            subtitle={`${formatNumber(summary.out_transactions_count)} transaksi tercatat`}
          />
        </div>
      ) : null}

      {/* Middle Section: Chart (2/3) + Low Stock Watchlist (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Grafik Pergerakan Barang Masuk & Keluar
              </h2>
              <p className="text-[11px] text-slate-500">
                Kuantitas barang diposting berdasarkan periode terpilih
              </p>
            </div>
          </div>

          {chartQuery.isLoading ? (
            <div className="h-64 bg-slate-100 rounded-lg animate-pulse" />
          ) : chartData.length === 0 ? (
            <EmptyState
              title="Belum ada aktivitas transaksi pada periode ini"
              description="Grafik akan muncul setelah transaksi barang masuk atau keluar diposting."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="in_quantity" name="Barang Masuk" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="out_quantity" name="Barang Keluar" fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">Stok Minimum</h2>
            </div>
            <Link
              to="/products?stock_status=low"
              className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1"
            >
              Lihat Semua <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {lowStockQuery.isLoading ? (
            <TableSkeleton rows={5} cols={2} />
          ) : lowStockItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center py-8">
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
                Semua stok barang berada di atas batas minimum.
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-y-auto max-h-64">
              {lowStockItems.map((item) => {
                const qty = item.stock_balance?.quantity ?? 0;
                return (
                  <Link
                    key={item.id}
                    to={`/products/${item.id}`}
                    className="py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 px-1 rounded transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                      <p className="text-[11px] font-mono text-slate-500">{item.sku}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-bold tabular-nums ${
                          qty === 0 ? 'text-red-600' : 'text-amber-600'
                        }`}
                      >
                        {qty} {item.unit}
                      </p>
                      <p className="text-[10px] text-slate-400">Min: {item.minimum_stock}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section: Recent Transactions */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Aktivitas Transaksi Terbaru</h2>
            <p className="text-[11px] text-slate-500">10 transaksi terakhir yang tercatat di sistem</p>
          </div>
          <Link
            to="/transactions"
            className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1"
          >
            Semua Riwayat <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {summaryQuery.isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : !summary?.recent_transactions || summary.recent_transactions.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="Belum ada transaksi tercatat"
            description="Mulai dengan mencatat transaksi barang masuk."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Nomor Transaksi</th>
                  <th className="py-3 px-4">Tipe</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Pencatat</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.recent_transactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-semibold text-indigo-600">
                      <Link to={`/transactions/${trx.id}`} className="hover:underline">
                        {trx.transaction_number}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={trx.type} />
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {formatDateTime(trx.transaction_date)}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {trx.user?.name || '-'}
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
      </div>
    </div>
  );
};

