import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit2, Power, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { supplierSchema, SupplierFormValues } from '../../schemas';
import { extractErrorMessage, extractFieldErrors } from '../../utils/errorHandler';
import { ApiResponse, Supplier } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { SearchInput } from '../../components/forms/SearchInput';
import { FormField } from '../../components/forms/FormField';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Pagination } from '../../components/data-display/Pagination';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const SupplierListPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [isActiveFilter, setIsActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [targetSupplier, setTargetSupplier] = useState<Supplier | null>(null);

  const suppliersQuery = useQuery({
    queryKey: ['suppliers', debouncedSearch, isActiveFilter, page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Supplier[]>>('/suppliers', {
        params: {
          search: debouncedSearch || undefined,
          is_active: isActiveFilter !== '' ? isActiveFilter : undefined,
          page,
          per_page: 15,
        },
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
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      contact_person: '',
      phone: '',
      email: '',
      address: '',
      is_active: true,
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', contact_person: '', phone: '', email: '', address: '', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (sup: Supplier) => {
    setEditing(sup);
    reset({
      name: sup.name,
      contact_person: sup.contact_person || '',
      phone: sup.phone || '',
      email: sup.email || '',
      address: sup.address || '',
      is_active: sup.is_active,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: SupplierFormValues) => {
    try {
      const payload = { ...values, email: values.email || null };
      if (editing) {
        await apiClient.put(`/suppliers/${editing.id}`, payload);
        toast.success('Data pemasok berhasil diperbarui.');
      } else {
        await apiClient.post('/suppliers', payload);
        toast.success('Pemasok baru berhasil ditambahkan.');
      }
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setModalOpen(false);
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      for (const [k, msg] of Object.entries(fieldErrs)) {
        setError(k as keyof SupplierFormValues, { message: msg });
      }
      if (!Object.keys(fieldErrs).length) {
        toast.error(extractErrorMessage(err, 'Gagal menyimpan data pemasok.'));
      }
    }
  };

  const toggleMutation = useMutation({
    mutationFn: (sup: Supplier) =>
      sup.is_active
        ? apiClient.delete(`/suppliers/${sup.id}`)
        : apiClient.put(`/suppliers/${sup.id}`, { ...sup, is_active: true }),
    onSuccess: (_, sup) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(
        sup.is_active ? 'Pemasok berhasil dinonaktifkan.' : 'Pemasok berhasil diaktifkan.'
      );
      setTargetSupplier(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Gagal mengubah status pemasok.'));
      setTargetSupplier(null);
    },
  });

  const columns: ColumnDef<Supplier>[] = [
    {
      key: 'name',
      header: 'Nama Pemasok',
      render: (s) => (
        <div>
          <p className="font-semibold text-slate-900">{s.name}</p>
          {s.address && <p className="text-[11px] text-slate-400 truncate max-w-xs">{s.address}</p>}
        </div>
      ),
    },
    {
      key: 'contact_person',
      header: 'Kontak (PIC)',
      render: (s) => s.contact_person || '-',
    },
    {
      key: 'phone',
      header: 'Telepon',
      render: (s) => <span className="font-mono">{s.phone || '-'}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (s) => s.email || '-',
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'center',
      render: (s) => <StatusBadge status={s.is_active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (s) => (
        <div className="inline-flex items-center gap-1">
          {hasPermission('suppliers.update') && (
            <button
              type="button"
              onClick={() => openEdit(s)}
              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
              title="Edit Pemasok"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {hasPermission('suppliers.delete') && (
            <button
              type="button"
              onClick={() => setTargetSupplier(s)}
              className={`p-1.5 rounded-lg hover:bg-slate-100 ${
                s.is_active ? 'text-slate-500 hover:text-red-600' : 'text-emerald-600'
              }`}
              title={s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
            >
              <Power className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const hasFilters = Boolean(search || isActiveFilter !== '');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pemasok"
        description="Kelola daftar vendor/pemasok untuk transaksi barang masuk."
        actions={
          hasPermission('suppliers.create') ? (
            <button
              type="button"
              onClick={openCreate}
              className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pemasok</span>
            </button>
          ) : undefined
        }
      />

      <FilterBar
        onReset={() => {
          setSearch('');
          setIsActiveFilter('');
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
          placeholder="Cari nama pemasok atau kontak..."
          className="flex-1 min-w-[220px]"
        />

        <select
          value={isActiveFilter}
          onChange={(e) => {
            setIsActiveFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
        >
          <option value="">Semua Status</option>
          <option value="1">Aktif</option>
          <option value="0">Nonaktif</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={suppliersQuery.data?.data || []}
          keyExtractor={(s) => s.id}
          isLoading={suppliersQuery.isLoading}
          emptyTitle="Belum ada data pemasok"
          emptyDescription="Tambahkan pemasok untuk mencatat sumber barang masuk."
        />
        <Pagination meta={suppliersQuery.data?.meta} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Pemasok' : 'Tambah Pemasok Baru'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              <FormField label="Nama Pemasok" required error={errors.name?.message}>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Contact Person" error={errors.contact_person?.message}>
                  <input
                    type="text"
                    {...register('contact_person')}
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
                  />
                </FormField>
                <FormField label="Nomor Telepon" error={errors.phone?.message}>
                  <input
                    type="text"
                    {...register('phone')}
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
                  />
                </FormField>
              </div>

              <FormField label="Email" error={errors.email?.message}>
                <input
                  type="email"
                  {...register('email')}
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
                />
              </FormField>

              <FormField label="Alamat" error={errors.address?.message}>
                <textarea
                  rows={2}
                  {...register('address')}
                  className="w-full p-3 text-xs border border-slate-300 rounded-lg"
                />
              </FormField>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('is_active')} className="w-4 h-4 rounded border-slate-300 text-indigo-600" />
                <span className="text-xs text-slate-700">Pemasok Aktif</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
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
        open={Boolean(targetSupplier)}
        title={targetSupplier?.is_active ? 'Nonaktifkan Pemasok' : 'Aktifkan Pemasok'}
        variant={targetSupplier?.is_active ? 'danger' : 'primary'}
        confirmLabel={targetSupplier?.is_active ? 'Nonaktifkan' : 'Aktifkan'}
        isLoading={toggleMutation.isPending}
        onCancel={() => setTargetSupplier(null)}
        onConfirm={() => targetSupplier && toggleMutation.mutate(targetSupplier)}
        description={
          <>
            Apakah Anda yakin ingin {targetSupplier?.is_active ? 'menonaktifkan' : 'mengaktifkan'}{' '}
            pemasok <strong>{targetSupplier?.name}</strong>?
          </>
        }
      />
    </div>
  );
};

