import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { categorySchema, CategoryFormValues } from '../../schemas';
import { extractErrorMessage, extractFieldErrors } from '../../utils/errorHandler';
import { formatDateTime } from '../../utils/formatters';
import { ApiResponse, Category } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { SearchInput } from '../../components/forms/SearchInput';
import { FormField } from '../../components/forms/FormField';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { Pagination } from '../../components/data-display/Pagination';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const CategoryListPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories', debouncedSearch, page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Category[]>>('/categories', {
        params: { search: debouncedSearch || undefined, page, per_page: 15 },
      });
      return res.data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '' },
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    reset({ name: cat.name, description: cat.description || '' });
    setModalOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      if (editing) {
        await apiClient.put(`/categories/${editing.id}`, values);
        toast.success('Kategori berhasil diperbarui.');
      } else {
        await apiClient.post('/categories', values);
        toast.success('Kategori berhasil ditambahkan.');
      }
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setModalOpen(false);
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      for (const [k, msg] of Object.entries(fieldErrs)) {
        setError(k as keyof CategoryFormValues, { message: msg });
      }
      if (!Object.keys(fieldErrs).length) {
        toast.error(extractErrorMessage(err, 'Gagal menyimpan kategori.'));
      }
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Kategori berhasil dihapus.');
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Gagal menghapus kategori.'));
      setDeleteTarget(null);
    },
  });

  const columns: ColumnDef<Category>[] = [
    {
      key: 'name',
      header: 'Nama Kategori',
      render: (c) => <span className="font-semibold text-slate-900">{c.name}</span>,
    },
    {
      key: 'description',
      header: 'Deskripsi',
      render: (c) => <span className="text-slate-600">{c.description || '-'}</span>,
    },
    {
      key: 'products_count',
      header: 'Jumlah Barang',
      align: 'center',
      render: (c) => <span className="font-semibold tabular-nums">{c.products_count ?? 0}</span>,
    },
    {
      key: 'created_at',
      header: 'Dibuat Pada',
      render: (c) => <span className="text-slate-500">{formatDateTime(c.created_at)}</span>,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (c) => (
        <div className="inline-flex items-center gap-1">
          {hasPermission('categories.update') && (
            <button
              type="button"
              onClick={() => openEdit(c)}
              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
              title="Edit Kategori"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {hasPermission('categories.delete') && (
            <button
              type="button"
              onClick={() => setDeleteTarget(c)}
              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-slate-100 rounded-lg"
              title="Hapus Kategori"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Kategori"
        description="Kelola klasifikasi kategori barang inventaris."
        actions={
          hasPermission('categories.create') ? (
            <button
              type="button"
              onClick={openCreate}
              className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kategori</span>
            </button>
          ) : undefined
        }
      />

      <FilterBar onReset={() => setSearch('')} hasActiveFilters={Boolean(search)}>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari nama kategori..."
          className="flex-1 max-w-sm"
        />
      </FilterBar>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={categoriesQuery.data?.data || []}
          keyExtractor={(c) => c.id}
          isLoading={categoriesQuery.isLoading}
          emptyTitle="Belum ada kategori barang"
          emptyDescription="Tambahkan kategori pertama Anda untuk mengelompokkan barang."
        />
        <Pagination meta={categoriesQuery.data?.meta} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormField label="Nama Kategori" required error={errors.name?.message}>
                <input
                  type="text"
                  {...register('name')}
                  placeholder="Contoh: Elektronik & Perangkat"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </FormField>

              <FormField label="Deskripsi" error={errors.description?.message}>
                <textarea
                  rows={3}
                  {...register('description')}
                  placeholder="Keterangan singkat kategori..."
                  className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kategori"
        variant="danger"
        confirmLabel="Hapus"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        description={
          <>
            Yakin ingin menghapus kategori <strong>{deleteTarget?.name}</strong>? Kategori yang masih
            digunakan oleh barang tidak dapat dihapus.
          </>
        }
      />
    </div>
  );
};

