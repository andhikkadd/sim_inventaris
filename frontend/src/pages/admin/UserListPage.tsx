import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit2, Power, Shield, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth';
import { userCreateSchema, userUpdateSchema } from '../../schemas';
import { extractErrorMessage, extractFieldErrors } from '../../utils/errorHandler';
import { formatDateTime } from '../../utils/formatters';
import { ApiResponse, Role, User } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FilterBar } from '../../components/forms/FilterBar';
import { SearchInput } from '../../components/forms/SearchInput';
import { FormField } from '../../components/forms/FormField';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Pagination } from '../../components/data-display/Pagination';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

interface UserFormValues {
  name: string;
  email: string;
  password?: string;
  role: string;
  is_active: boolean;
}

export const UserListPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [targetUser, setTargetUser] = useState<User | null>(null);

  const usersQuery = useQuery({
    queryKey: ['users', debouncedSearch, roleFilter, page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<User[]>>('/users', {
        params: {
          search: debouncedSearch || undefined,
          role: roleFilter || undefined,
          page,
          per_page: 15,
        },
      });
      return res.data;
    },
  });

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Role[]>>('/roles');
      return res.data.data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(editing ? userUpdateSchema : userCreateSchema),
    defaultValues: { name: '', email: '', password: '', role: 'petugas_gudang', is_active: true },
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', email: '', password: '', role: 'petugas_gudang', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    reset({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      is_active: u.is_active,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: UserFormValues) => {
    try {
      const payload = { ...values };
      if (editing && !payload.password) {
        delete payload.password;
      }
      if (editing) {
        await apiClient.put(`/users/${editing.id}`, payload);
        toast.success('Data pengguna berhasil diperbarui.');
      } else {
        await apiClient.post('/users', payload);
        toast.success('Pengguna baru berhasil ditambahkan.');
      }
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setModalOpen(false);
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      for (const [k, msg] of Object.entries(fieldErrs)) {
        setError(k as keyof UserFormValues, { message: msg });
      }
      if (!Object.keys(fieldErrs).length) {
        toast.error(extractErrorMessage(err, 'Gagal menyimpan data pengguna.'));
      }
    }
  };

  const toggleMutation = useMutation({
    mutationFn: (u: User) =>
      u.is_active
        ? apiClient.delete(`/users/${u.id}`)
        : apiClient.put(`/users/${u.id}`, {
            name: u.name,
            email: u.email,
            role: u.role,
            is_active: true,
          }),
    onSuccess: (_, u) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(
        u.is_active ? `Pengguna ${u.name} dinonaktifkan.` : `Pengguna ${u.name} diaktifkan.`
      );
      setTargetUser(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Gagal mengubah status pengguna.'));
      setTargetUser(null);
    },
  });

  const columns: ColumnDef<User>[] = [
    {
      key: 'name',
      header: 'Nama Lengkap',
      render: (u) => <span className="font-semibold text-slate-900">{u.name}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (u) => <span className="font-mono text-slate-600">{u.email}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
          <Shield className="w-3 h-3" />
          {u.role_label || u.role}
        </span>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'center',
      render: (u) => <StatusBadge status={u.is_active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'created_at',
      header: 'Terdaftar',
      render: (u) => <span className="text-slate-500">{formatDateTime(u.created_at)}</span>,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (u) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEdit(u)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
            title="Edit Pengguna"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {u.id !== currentUser?.id && (
            <button
              type="button"
              onClick={() => setTargetUser(u)}
              className={`p-1.5 rounded-lg hover:bg-slate-100 ${
                u.is_active ? 'text-slate-500 hover:text-red-600' : 'text-emerald-600'
              }`}
              title={u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
            >
              <Power className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengguna"
        description="Kelola akun pengguna, tetapkan peran (role), dan atur status aktif."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pengguna</span>
          </button>
        }
      />

      <FilterBar
        onReset={() => {
          setSearch('');
          setRoleFilter('');
          setPage(1);
        }}
        hasActiveFilters={Boolean(search || roleFilter)}
      >
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari nama atau email..."
          className="flex-1 min-w-[220px]"
        />
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
        >
          <option value="">Semua Role</option>
          {(rolesQuery.data || []).map((r) => (
            <option key={r.id} value={r.name}>
              {r.label}
            </option>
          ))}
        </select>
      </FilterBar>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={usersQuery.data?.data || []}
          keyExtractor={(u) => u.id}
          isLoading={usersQuery.isLoading}
          emptyTitle="Tidak ada pengguna yang cocok"
        />
        <Pagination meta={usersQuery.data?.meta} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              <FormField label="Nama Lengkap" required error={errors.name?.message}>
                <input type="text" {...register('name')} className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg" />
              </FormField>

              <FormField label="Email" required error={errors.email?.message}>
                <input type="email" {...register('email')} className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg" />
              </FormField>

              <FormField
                label={editing ? 'Kata Sandi (Kosongkan jika tidak diubah)' : 'Kata Sandi'}
                required={!editing}
                error={errors.password?.message}
              >
                <input type="password" {...register('password')} className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg" />
              </FormField>

              <FormField label="Role" required error={errors.role?.message}>
                <select {...register('role')} className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg">
                  {(rolesQuery.data || []).map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('is_active')} className="w-4 h-4 rounded border-slate-300 text-indigo-600" />
                <span className="text-xs text-slate-700">Akun Aktif</span>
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
        open={Boolean(targetUser)}
        title={targetUser?.is_active ? 'Nonaktifkan Pengguna' : 'Aktifkan Pengguna'}
        variant={targetUser?.is_active ? 'danger' : 'primary'}
        confirmLabel={targetUser?.is_active ? 'Nonaktifkan' : 'Aktifkan'}
        isLoading={toggleMutation.isPending}
        onCancel={() => setTargetUser(null)}
        onConfirm={() => targetUser && toggleMutation.mutate(targetUser)}
        description={
          targetUser?.is_active
            ? `Pengguna ${targetUser.name} akan langsung kehilangan akses sesi aktifnya.`
            : `Aktifkan kembali akun ${targetUser?.name}?`
        }
      />
    </div>
  );
};

