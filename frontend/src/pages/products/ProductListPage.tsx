import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Eye, Edit2, Power } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatNumber } from '../../utils/formatters';
import { ApiResponse, Category, Product } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { SearchInput } from '../../components/forms/SearchInput';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Pagination } from '../../components/data-display/Pagination';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const ProductListPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryId, setCategoryId] = useState('');
  const [isActive, setIsActive] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [targetProduct, setTargetProduct] = useState<Product | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Category[]>>('/categories', {
        params: { per_page: 100 },
      });
      return res.data.data;
    },
  });

  const productsQuery = useQuery({
    queryKey: ['products', debouncedSearch, categoryId, isActive, stockStatus, sortBy, sortDir, page, perPage],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Product[]>>('/products', {
        params: {
          search: debouncedSearch || undefined,
          category_id: categoryId || undefined,
          is_active: isActive !== '' ? isActive : undefined,
          stock_status: stockStatus || undefined,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          per_page: perPage,
        },
      });
      return res.data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (product: Product) => {
      if (product.is_active) {
        return apiClient.delete(`/products/${product.id}`);
      }
      return apiClient.put(`/products/${product.id}`, {
        category_id: product.category_id,
        sku: product.sku,
        name: product.name,
        unit: product.unit,
        minimum_stock: product.minimum_stock,
        description: product.description,
        is_active: true,
      });
    },
    onSuccess: (_, product) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(
        product.is_active
          ? `Barang ${product.name} berhasil dinonaktifkan.`
          : `Barang ${product.name} berhasil diaktifkan kembali.`
      );
      setTargetProduct(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Gagal mengubah status barang.'));
    },
  });

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryId('');
    setIsActive('');
    setStockStatus('');
    setPage(1);
  };

  const getStockCondition = (p: Product): 'NORMAL' | 'LOW_STOCK' | 'OUT_OF_STOCK' => {
    const qty = p.stock_balance?.quantity ?? 0;
    if (qty === 0) return 'OUT_OF_STOCK';
    if (qty <= p.minimum_stock) return 'LOW_STOCK';
    return 'NORMAL';
  };

  const columns: ColumnDef<Product>[] = [
    {
      key: 'sku',
      header: 'SKU',
      sortable: true,
      render: (p) => <span className="font-mono font-semibold text-slate-900">{p.sku}</span>,
    },
    {
      key: 'name',
      header: 'Nama Barang',
      sortable: true,
      render: (p) => (
        <div>
          <Link to={`/products/${p.id}`} className="font-semibold text-indigo-600 hover:underline">
            {p.name}
          </Link>
          {p.description && (
            <p className="text-[11px] text-slate-400 truncate max-w-xs">{p.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      render: (p) => <span className="text-slate-600">{p.category?.name || '-'}</span>,
    },
    {
      key: 'stock',
      header: 'Stok Terkini',
      sortable: true,
      align: 'right',
      render: (p) => (
        <span className="font-bold tabular-nums text-slate-900">
          {formatNumber(p.stock_balance?.quantity ?? 0)} {p.unit}
        </span>
      ),
    },
    {
      key: 'minimum_stock',
      header: 'Min. Stok',
      sortable: true,
      align: 'right',
      render: (p) => (
        <span className="tabular-nums text-slate-500">
          {formatNumber(p.minimum_stock)} {p.unit}
        </span>
      ),
    },
    {
      key: 'stock_status',
      header: 'Kondisi Stok',
      align: 'center',
      render: (p) => <StatusBadge status={getStockCondition(p)} />,
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'center',
      render: (p) => <StatusBadge status={p.is_active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1">
          <Link
            to={`/products/${p.id}`}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
            title="Detail Barang"
          >
            <Eye className="w-4 h-4" />
          </Link>
          {hasPermission('products.update') && (
            <Link
              to={`/products/${p.id}/edit`}
              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
              title="Edit Barang"
            >
              <Edit2 className="w-4 h-4" />
            </Link>
          )}
          {hasPermission('products.delete') && (
            <button
              type="button"
              onClick={() => setTargetProduct(p)}
              className={`p-1.5 rounded-lg hover:bg-slate-100 ${
                p.is_active ? 'text-slate-500 hover:text-red-600' : 'text-emerald-600 hover:text-emerald-700'
              }`}
              title={p.is_active ? 'Nonaktifkan Barang' : 'Aktifkan Barang'}
            >
              <Power className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const hasActiveFilters = Boolean(search || categoryId || isActive !== '' || stockStatus);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Barang"
        description="Daftar master barang, SKU, kategori, dan posisi saldo stok terkini."
        actions={
          hasPermission('products.create') ? (
            <Link
              to="/products/create"
              className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Barang</span>
            </Link>
          ) : undefined
        }
      />

      <FilterBar onReset={resetFilters} hasActiveFilters={hasActiveFilters}>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari SKU atau nama barang..."
          className="flex-1 min-w-[220px]"
        />

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">Semua Kategori</option>
          {categoriesQuery.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={stockStatus}
          onChange={(e) => {
            setStockStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">Semua Kondisi Stok</option>
          <option value="normal">Stok Aman</option>
          <option value="low">Stok Rendah</option>
          <option value="out">Habis (0)</option>
        </select>

        <select
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">Semua Status</option>
          <option value="1">Aktif</option>
          <option value="0">Nonaktif</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={productsQuery.data?.data || []}
          keyExtractor={(p) => p.id}
          isLoading={productsQuery.isLoading}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={handleSort}
          emptyTitle="Tidak ada barang ditemukan"
          emptyDescription={
            hasActiveFilters
              ? 'Tidak ada barang yang cocok dengan filter pencarian Anda.'
              : 'Belum ada data barang yang terdaftar.'
          }
          emptyAction={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="h-8 px-3 text-xs font-semibold text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50"
              >
                Reset Filter
              </button>
            ) : undefined
          }
        />

        <Pagination
          meta={productsQuery.data?.meta}
          onPageChange={setPage}
          onPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
        />
      </div>

      <ConfirmDialog
        open={Boolean(targetProduct)}
        title={targetProduct?.is_active ? 'Nonaktifkan Barang' : 'Aktifkan Barang'}
        variant={targetProduct?.is_active ? 'danger' : 'primary'}
        confirmLabel={targetProduct?.is_active ? 'Nonaktifkan' : 'Aktifkan'}
        isLoading={toggleMutation.isPending}
        onCancel={() => setTargetProduct(null)}
        onConfirm={() => targetProduct && toggleMutation.mutate(targetProduct)}
        description={
          targetProduct?.is_active ? (
            <>
              Nonaktifkan barang <strong>{targetProduct.sku} — {targetProduct.name}</strong>? Barang
              nonaktif tidak dapat dipilih pada transaksi baru, namun riwayat tetap tersimpan.
            </>
          ) : (
            <>
              Aktifkan kembali barang <strong>{targetProduct?.sku} — {targetProduct?.name}</strong>?
            </>
          )
        }
      />
    </div>
  );
};

