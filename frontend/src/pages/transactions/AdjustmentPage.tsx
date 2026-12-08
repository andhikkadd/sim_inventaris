import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SlidersHorizontal, AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { adjustmentSchema, AdjustmentFormValues } from '../../schemas';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatDateTime, formatNumber } from '../../utils/formatters';
import { ApiResponse, Product, StockAdjustment } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { DataTable, ColumnDef } from '../../components/data-display/DataTable';
import { Pagination } from '../../components/data-display/Pagination';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const AdjustmentPage: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<AdjustmentFormValues | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const productsQuery = useQuery({
    queryKey: ['products', 'active-list'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Product[]>>('/products', {
        params: { is_active: 1, per_page: 100 },
      });
      return res.data.data;
    },
  });

  const adjustmentsQuery = useQuery({
    queryKey: ['stock-adjustments', page],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<StockAdjustment[]>>('/stock-adjustments', {
        params: { page, per_page: 10 },
      });
      return res.data;
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<AdjustmentFormValues>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { product_id: 0, quantity_after: 0, reason: '' },
  });

  const products = productsQuery.data || [];
  const selectedProdId = Number(watch('product_id'));
  const quantityAfter = Number(watch('quantity_after'));
  const selectedProduct = products.find((p) => p.id === selectedProdId);
  const qtyBefore = selectedProduct?.stock_balance?.quantity ?? 0;
  const diff = selectedProduct ? quantityAfter - qtyBefore : 0;

  const onPreSubmit = (values: AdjustmentFormValues) => {
    setServerError(null);
    if (selectedProduct && values.quantity_after === qtyBefore) {
      setServerError('Stok setelah penyesuaian sama dengan stok saat ini. Tidak ada perubahan.');
      return;
    }
    setPendingValues(values);
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!pendingValues) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await apiClient.post('/transactions/adjustment', pendingValues);
      queryClient.invalidateQueries({ queryKey: ['stock-adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Penyesuaian stok untuk ${selectedProduct?.name || 'barang'} berhasil disimpan.`);
      reset({ product_id: 0, quantity_after: 0, reason: '' });
      setConfirmOpen(false);
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Gagal menyimpan penyesuaian stok.'));
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnDef<StockAdjustment>[] = [
    {
      key: 'created_at',
      header: 'Waktu',
      render: (a) => <span className="text-slate-600">{formatDateTime(a.created_at)}</span>,
    },
    {
      key: 'product',
      header: 'Barang',
      render: (a) => (
        <div>
          <span className="font-semibold text-slate-900">{a.product?.name}</span>
          <span className="block font-mono text-[10px] text-slate-500">{a.product?.sku}</span>
        </div>
      ),
    },
    {
      key: 'before_after',
      header: 'Sebelum -> Sesudah',
      align: 'center',
      render: (a) => (
        <span className="font-mono">
          {formatNumber(a.quantity_before)} → <strong>{formatNumber(a.quantity_after)}</strong>
        </span>
      ),
    },
    {
      key: 'difference',
      header: 'Selisih',
      align: 'center',
      render: (a) => (
        <span className={`font-bold ${a.difference >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
          {a.difference >= 0 ? `+${a.difference}` : a.difference}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Alasan',
      render: (a) => <span className="text-slate-600">{a.reason}</span>,
    },
    {
      key: 'user',
      header: 'Pencatat',
      render: (a) => a.user?.name || '-',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penyesuaian Stok (Stock Opname)"
        description="Koreksi saldo stok fisik dengan alasan wajib dan pencatatan audit trail."
      />

      <div className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        {serverError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onPreSubmit)} className="space-y-4">
          <FormField label="Pilih Barang" required error={errors.product_id?.message}>
            <select
              {...register('product_id')}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value={0}>-- Pilih Barang --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.sku}] {p.name} (Saldo Sistem: {p.stock_balance?.quantity ?? 0} {p.unit})
                </option>
              ))}
            </select>
          </FormField>

          {selectedProduct && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-slate-500">Stok Sebelumnya:</span>{' '}
                <strong className="text-slate-900">
                  {formatNumber(qtyBefore)} {selectedProduct.unit}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Selisih:</span>{' '}
                <strong className={diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-700' : 'text-slate-700'}>
                  {diff > 0 ? `+${diff}` : diff} {selectedProduct.unit}
                </strong>
              </div>
            </div>
          )}

          <FormField
            label="Stok Setelah Penyesuaian (Hasil Hitung Fisik)"
            required
            error={errors.quantity_after?.message}
          >
            <input
              type="number"
              min={0}
              {...register('quantity_after')}
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
            />
          </FormField>

          <FormField label="Alasan Penyesuaian" required error={errors.reason?.message}>
            <textarea
              rows={3}
              {...register('reason')}
              placeholder="Contoh: Selisih hasil stock opname bulanan / 2 unit rusak..."
              className="w-full p-3 text-xs border border-slate-300 rounded-lg"
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => reset({ product_id: 0, quantity_after: 0, reason: '' })}
              className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Reset
            </button>
            <button
              type="submit"
              className="h-9 px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Simpan Penyesuaian Stok</span>
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Riwayat Penyesuaian Stok</h2>
        </div>

        <DataTable
          columns={columns}
          data={adjustmentsQuery.data?.data || []}
          keyExtractor={(a) => a.id}
          isLoading={adjustmentsQuery.isLoading}
          emptyTitle="Belum ada catatan penyesuaian stok"
        />

        <Pagination meta={adjustmentsQuery.data?.meta} onPageChange={setPage} />
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Penyesuaian Stok"
        variant="warning"
        confirmLabel="Simpan Penyesuaian"
        isLoading={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
        description={
          <div className="space-y-1.5">
            <p>
              Barang: <strong>{selectedProduct?.name}</strong>
            </p>
            <p>
              Perubahan Saldo:{' '}
              <strong>
                {qtyBefore} → {pendingValues?.quantity_after} ({diff >= 0 ? `+${diff}` : diff})
              </strong>
            </p>
            <p>Alasan: {pendingValues?.reason}</p>
          </div>
        }
      />
    </div>
  );
};

