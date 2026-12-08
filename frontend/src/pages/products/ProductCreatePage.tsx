import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { productSchema, ProductFormValues } from '../../schemas';
import { extractErrorMessage, extractFieldErrors } from '../../utils/errorHandler';
import { ApiResponse, Category, Product } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const ProductCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Category[]>>('/categories', {
        params: { per_page: 100 },
      });
      return res.data.data;
    },
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: '',
      name: '',
      category_id: 0,
      unit: 'pcs',
      minimum_stock: 5,
      description: '',
      is_active: true,
    },
  });

  const onSubmit = async (values: ProductFormValues) => {
    setServerError(null);
    try {
      const res = await apiClient.post<ApiResponse<Product>>('/products', {
        ...values,
        sku: values.sku.trim().toUpperCase(),
      });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Barang ${res.data.data.name} berhasil ditambahkan.`);
      navigate('/products');
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      for (const [k, msg] of Object.entries(fieldErrs)) {
        setError(k as keyof ProductFormValues, { message: msg });
      }
      setServerError(extractErrorMessage(err, 'Gagal menyimpan barang baru.'));
    }
  };

  const categories = categoriesQuery.data || [];

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Tambah Barang Baru"
        description="Saldo stok awal barang baru otomatis diinisialisasi menjadi 0."
        backTo="/products"
        backLabel="Kembali ke Daftar Barang"
      />

      {!categoriesQuery.isLoading && categories.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
          <span>Belum ada kategori barang. Tambahkan kategori terlebih dahulu.</span>
          <Link to="/categories" className="font-semibold underline">
            Kelola Kategori
          </Link>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Kode SKU"
              required
              error={errors.sku?.message}
              helperText="Harus unik di seluruh sistem."
            >
              <input
                type="text"
                {...register('sku')}
                placeholder="ELK-SSD-512GB"
                className="w-full h-9 px-3 text-xs font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Nama Barang" required error={errors.name?.message}>
              <input
                type="text"
                {...register('name')}
                placeholder="Solid State Drive NVMe 512GB"
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Kategori" required error={errors.category_id?.message}>
              <select
                {...register('category_id')}
                disabled={categoriesQuery.isLoading}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                <option value={0}>
                  {categoriesQuery.isLoading ? 'Memuat kategori...' : '-- Pilih Kategori --'}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Satuan" required error={errors.unit?.message}>
              <input
                type="text"
                {...register('unit')}
                placeholder="pcs / unit / box / rim"
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField
              label="Minimum Stock"
              required
              error={errors.minimum_stock?.message}
              helperText="Sistem akan memberi peringatan jika stok <= angka ini."
            >
              <input
                type="number"
                min={0}
                {...register('minimum_stock')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Status Aktif">
              <label className="inline-flex items-center gap-2 h-9 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_active')}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs text-slate-700">Barang aktif dan dapat ditransaksikan</span>
              </label>
            </FormField>
          </div>

          <FormField label="Deskripsi" error={errors.description?.message}>
            <textarea
              rows={3}
              {...register('description')}
              placeholder="Spesifikasi barang atau keterangan tambahan..."
              className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </FormField>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => (isDirty ? setConfirmLeave(true) : navigate('/products'))}
              className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Barang'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmLeave}
        title="Batalkan Penambahan Barang?"
        description="Perubahan pada form belum disimpan. Yakin ingin meninggalkan halaman ini?"
        confirmLabel="Ya, Keluar"
        variant="warning"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => navigate('/products')}
      />
    </div>
  );
};

