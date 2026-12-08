import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpFromLine, Plus, Trash2, AlertCircle, AlertTriangle } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { transactionOutSchema, TransactionOutFormValues } from '../../schemas';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatNumber } from '../../utils/formatters';
import { ApiResponse, InventoryTransaction, Product } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const TransactionOutPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<TransactionOutFormValues | null>(null);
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

  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<TransactionOutFormValues>({
    resolver: zodResolver(transactionOutSchema),
    defaultValues: {
      transaction_date: nowLocal,
      reference_number: '',
      notes: '',
      items: [{ product_id: 0, quantity: 1, notes: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchedItems = watch('items');
  const products = productsQuery.data || [];

  const hasStockViolation = watchedItems.some((item) => {
    const prod = products.find((p) => p.id === Number(item.product_id));
    if (!prod) return false;
    const avail = prod.stock_balance?.quantity ?? 0;
    return Number(item.quantity) > avail;
  });

  const totalQuantity = watchedItems.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);

  const onPreSubmit = (values: TransactionOutFormValues) => {
    setServerError(null);
    const ids = values.items.map((i) => Number(i.product_id));
    if (new Set(ids).size !== ids.length) {
      setServerError('Terdapat barang duplikat pada daftar item. Gabungkan pada satu baris.');
      return;
    }
    if (hasStockViolation) {
      setServerError('Terdapat barang dengan kuantitas keluar melebihi stok tersedia.');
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
      const payload = {
        transaction_date: new Date(pendingValues.transaction_date).toISOString(),
        reference_number: pendingValues.reference_number || null,
        notes: pendingValues.notes || null,
        items: pendingValues.items.map((i) => ({
          product_id: Number(i.product_id),
          quantity: Number(i.quantity),
          notes: i.notes || null,
        })),
      };

      const res = await apiClient.post<ApiResponse<InventoryTransaction>>('/transactions/out', payload);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['stock-balances'] });
      toast.success(`Transaksi Barang Keluar ${res.data.data.transaction_number} berhasil dicatat.`);
      navigate(`/transactions/out/${res.data.data.id}`);
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Gagal memproses transaksi barang keluar.'));
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Catat Barang Keluar"
        description="Pengeluaran barang dengan validasi ketat ketersediaan stok (anti stok negatif)."
        backTo="/transactions"
        backLabel="Riwayat Transaksi"
      />

      {serverError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onPreSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Nomor Transaksi" helperText="Dibuat otomatis oleh sistem.">
            <input
              type="text"
              value="TRX-OUT-OTOMATIS"
              disabled
              className="w-full h-9 px-3 text-xs font-mono bg-slate-50 border border-slate-200 text-slate-500 rounded-lg"
            />
          </FormField>

          <FormField label="Tanggal Transaksi" required error={errors.transaction_date?.message}>
            <input
              type="datetime-local"
              {...register('transaction_date')}
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
            />
          </FormField>

          <FormField label="Nomor Referensi / SPK" error={errors.reference_number?.message}>
            <input
              type="text"
              {...register('reference_number')}
              placeholder="Contoh: REQ-2026-014"
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
            />
          </FormField>

          <FormField label="Catatan / Tujuan Pengeluaran" error={errors.notes?.message}>
            <input
              type="text"
              {...register('notes')}
              placeholder="Contoh: Kebutuhan proyek divisi IT"
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
            />
          </FormField>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Daftar Barang Keluar</h2>
            <button
              type="button"
              onClick={() => append({ product_id: 0, quantity: 1, notes: '' })}
              className="h-8 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris</span>
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => {
              const selectedProd = products.find((p) => p.id === Number(watchedItems[index]?.product_id));
              const available = selectedProd?.stock_balance?.quantity ?? 0;
              const qtyVal = Number(watchedItems[index]?.quantity) || 0;
              const isOver = Boolean(selectedProd && qtyVal > available);

              return (
                <div
                  key={field.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                    <div className="sm:col-span-6">
                      <FormField
                        label="Barang"
                        required
                        error={errors.items?.[index]?.product_id?.message}
                      >
                        <select
                          {...register(`items.${index}.product_id`)}
                          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          <option value={0}>-- Pilih Barang --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id} disabled={(p.stock_balance?.quantity ?? 0) === 0}>
                              [{p.sku}] {p.name} — Tersedia: {p.stock_balance?.quantity ?? 0} {p.unit}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </div>

                    <div className="sm:col-span-2">
                      <FormField
                        label={`Kuantitas ${selectedProd ? `(${selectedProd.unit})` : ''}`}
                        required
                        error={errors.items?.[index]?.quantity?.message}
                      >
                        <input
                          type="number"
                          min={1}
                          {...register(`items.${index}.quantity`)}
                          className={`w-full h-9 px-2.5 text-xs border rounded-lg ${
                            isOver
                              ? 'border-red-500 bg-red-50 text-red-700'
                              : 'border-slate-300 bg-white'
                          }`}
                        />
                      </FormField>
                    </div>

                    <div className="sm:col-span-3">
                      <FormField label="Catatan Item">
                        <input
                          type="text"
                          {...register(`items.${index}.notes`)}
                          placeholder="Opsional"
                          className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                      </FormField>
                    </div>

                    <div className="sm:col-span-1 flex justify-end sm:pt-6">
                      <button
                        type="button"
                        disabled={fields.length <= 1}
                        onClick={() => remove(index)}
                        className="p-2 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {selectedProd && (
                    <div className="flex flex-wrap items-center justify-between text-[11px] pt-1">
                      <span className="text-slate-600">
                        Stok Tersedia:{' '}
                        <strong className="text-slate-900">
                          {formatNumber(available)} {selectedProd.unit}
                        </strong>
                        {!isOver && qtyVal > 0 && (
                          <span className="ml-2 text-slate-500">
                            (Sisa setelah keluar: {formatNumber(available - qtyVal)} {selectedProd.unit})
                          </span>
                        )}
                      </span>
                      {isOver && (
                        <span className="inline-flex items-center gap-1 text-red-600 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Kuantitas melebihi stok tersedia!
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
            <div className="text-slate-600 space-x-4">
              <span>
                Total Jenis Item: <strong className="text-slate-900">{fields.length}</strong>
              </span>
              <span>
                Total Kuantitas Keluar:{' '}
                <strong className="text-red-700">{formatNumber(totalQuantity)} unit</strong>
              </span>
            </div>

            <button
              type="submit"
              disabled={hasStockViolation}
              className="h-9 px-5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowUpFromLine className="w-4 h-4" />
              <span>Simpan Transaksi Barang Keluar</span>
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Barang Keluar"
        variant="danger"
        confirmLabel="Ya, Kurangi Stok"
        isLoading={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
        description={
          <>
            Anda akan mengeluarkan <strong>{pendingValues?.items.length || 0} jenis barang</strong>{' '}
            dengan total kuantitas <strong>{formatNumber(totalQuantity)} unit</strong>. Saldo stok
            akan langsung berkurang.
          </>
        }
      />
    </div>
  );
};

