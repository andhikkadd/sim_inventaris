import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Info } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { productSchema, ProductFormValues } from '../../schemas';
import { extractErrorMessage, extractFieldErrors } from '../../utils/errorHandler';
import { formatNumber } from '../../utils/formatters';
import { ApiResponse, Category, Product } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { TableSkeleton } from '../../components/feedback/LoadingSkeleton';

export const ProductEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const productQuery = useQuery({
    queryKey: ['products', id],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Product>>(`/products/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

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
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
  });

  useEffect(() => {
    if (productQuery.data) {
      const p = productQuery.data;
      reset({
        sku: p.sku,
        name: p.name,
        category_id: p.category_id,
        unit: p.unit,
        minimum_stock: p.minimum_stock,
        description: p.description || '',
        is_active: p.is_active,
      });
    }
  }, [productQuery.data, reset]);

  const onSubmit = async (values: ProductFormValues) => {
    setServerError(null);
    try {
      await apiClient.put(`/products/${id}`, {
        ...values,
        sku: values.sku.trim().toUpperCase(),
      });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Data barang berhasil diperbarui.');
      navigate(`/products/${id}`);
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      for (const [k, msg] of Object.entries(fieldErrs)) {
        setError(k as keyof ProductFormValues, { message: msg });
      }
      setServerError(extractErrorMessage(err, 'Gagal memperbarui data barang.'));
    }
  };

  if (productQuery.isLoading) {
    return (
      <div className="max-w-3xl bg-white rounded-xl border border-slate-200 p-6">
        <TableSkeleton rows={6} cols={2} />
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

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title={`Edit Barang: ${product.name}`}
        description={`SKU: ${product.sku}`}
        backTo={`/products/${id}`}
        backLabel="Kembali ke Detail Barang"
      />

      <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex items-center gap-2.5">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          Stok Terkini:{' '}
          <strong>
            {formatNumber(product.stock_balance?.quantity ?? 0)} {product.unit}
          </strong>{' '}
          (Perubahan stok hanya dapat dilakukan melalui Transaksi atau Penyesuaian Stok).
        </span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Kode SKU" required error={errors.sku?.message}>
              <input
                type="text"
                {...register('sku')}
                className="w-full h-9 px-3 text-xs font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Nama Barang" required error={errors.name?.message}>
              <input
                type="text"
                {...register('name')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Kategori" required error={errors.category_id?.message}>
              <select
                {...register('category_id')}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                {(categoriesQuery.data || []).map((c) => (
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
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Minimum Stock" required error={errors.minimum_stock?.message}>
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
                <span className="text-xs text-slate-700">Barang aktif</span>
              </label>
            </FormField>
          </div>

          <FormField label="Deskripsi" error={errors.description?.message}>
            <textarea
              rows={3}
              {...register('description')}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </FormField>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <Link
              to={`/products/${id}`}
              className="h-9 px-4 inline-flex items-center text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

