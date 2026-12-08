import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Edit2, Package } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { formatDateTime, formatNumber } from '../../utils/formatters';
import { ApiResponse, InventoryTransaction, Product } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { Pagination } from '../../components/data-display/Pagination';
import { TableSkeleton } from '../../components/feedback/LoadingSkeleton';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);

  const productQuery = useQuery({
    queryKey: ['products', id],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Product>>(`/products/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  const mutationsQuery = useQuery({
    queryKey: ['transactions', 'product', id, page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<InventoryTransaction[]>>('/transactions', {
        params: { product_id: id, page, per_page: 10 },
      });
      return res.data;
    },
    enabled: Boolean(id),
  });

  if (productQuery.isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <TableSkeleton rows={6} cols={3} />
      </div>
    );
  }

  if (productQuery.isError || !productQuery.data) {
    return (
      <div className="max-w-lg mx-auto mt-10 bg-white rounded-xl border border-slate-200 p-6 text-center space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Barang Tidak Ditemukan</h2>
        <Link to="/products" className="text-xs font-semibold text-indigo-600 hover:underline">
          Kembali ke Daftar Barang
        </Link>
      </div>
    );
  }

  const product = productQuery.data;
  const qty = product.stock_balance?.quantity ?? 0;
  const stockStatus =
    qty === 0 ? 'OUT_OF_STOCK' : qty <= product.minimum_stock ? 'LOW_STOCK' : 'NORMAL';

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
      key: 'type',
      header: 'Tipe',
      render: (t) => <StatusBadge status={t.type} />,
    },
    {
      key: 'quantity',
      header: 'Kuantitas',
      align: 'right',
      render: (t) => {
        const item = t.items?.find((i) => i.product_id === product.id);
        return (
          <span className="font-bold tabular-nums">
            {item ? `${formatNumber(item.quantity)} ${product.unit}` : '-'}
          </span>
        );
      },
    },
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (t) => formatDateTime(t.transaction_date),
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
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.name}
        description={`SKU: ${product.sku}`}
        backTo="/products"
        backLabel="Kembali ke Manajemen Barang"
        actions={
          hasPermission('products.update') ? (
            <Link
              to={`/products/${product.id}/edit`}
              className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Barang</span>
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">Informasi Barang</h2>
            </div>
            <StatusBadge status={product.is_active ? 'ACTIVE' : 'INACTIVE'} />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-slate-500">Kode SKU</dt>
              <dd className="font-mono font-semibold text-slate-900 mt-0.5">{product.sku}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Kategori</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{product.category?.name || '-'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Satuan</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{product.unit}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Terakhir Diperbarui</dt>
              <dd className="text-slate-700 mt-0.5">{formatDateTime(product.updated_at)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Deskripsi</dt>
              <dd className="text-slate-700 mt-0.5">{product.description || '-'}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Stok Terkini
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
              {formatNumber(qty)}{' '}
              <span className="text-sm font-medium text-slate-500">{product.unit}</span>
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Batas Minimum</span>
              <span className="font-semibold text-slate-800">
                {formatNumber(product.minimum_stock)} {product.unit}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Kondisi Stok</span>
              <StatusBadge status={stockStatus} />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Riwayat Mutasi Barang</h2>
          <p className="text-[11px] text-slate-500">
            Seluruh transaksi yang melibatkan {product.name}
          </p>
        </div>

        <DataTable
          columns={columns}
          data={mutationsQuery.data?.data || []}
          keyExtractor={(t) => t.id}
          isLoading={mutationsQuery.isLoading}
          emptyTitle="Belum ada mutasi transaksi"
          emptyDescription="Belum ada transaksi yang melibatkan barang ini."
        />

        <Pagination meta={mutationsQuery.data?.meta} onPageChange={setPage} />
      </div>
    </div>
  );
};

