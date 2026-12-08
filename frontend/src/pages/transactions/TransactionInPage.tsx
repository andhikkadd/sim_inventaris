import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDownToLine, Plus, Trash2, AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { transactionInSchema, TransactionInFormValues } from '../../schemas';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatNumber } from '../../utils/formatters';
import { ApiResponse, InventoryTransaction, Product, Supplier } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const TransactionInPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<TransactionInFormValues | null>(null);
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

  const suppliersQuery = useQuery({
    queryKey: ['suppliers', 'active-list'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Supplier[]>>('/suppliers', {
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
  } = useForm<TransactionInFormValues>({
    resolver: zodResolver(transactionInSchema),
    defaultValues: {
      supplier_id: '',
      transaction_date: nowLocal,
      reference_number: '',
      notes: '',
      items: [{ product_id: 0, quantity: 1, unit_cost: 0, notes: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchedItems = watch('items');
  const totalQuantity = watchedItems.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);

  const onPreSubmit = (values: TransactionInFormValues) => {
    setServerError(null);
    const ids = values.items.map((i) => Number(i.product_id));
    if (new Set(ids).size !== ids.length) {
      setServerError('Terdapat barang duplikat pada daftar item. Gabungkan kuantitas pada satu baris.');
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
        supplier_id: pendingValues.supplier_id ? Number(pendingValues.supplier_id) : null,
        transaction_date: new Date(pendingValues.transaction_date).toISOString(),
        reference_number: pendingValues.reference_number || null,
        notes: pendingValues.notes || null,
        items: pendingValues.items.map((i) => ({
          product_id: Number(i.product_id),
          quantity: Number(i.quantity),
          unit_cost: i.unit_cost !== undefined && i.unit_cost !== null ? Number(i.unit_cost) : null,
          notes: i.notes || null,
        })),
      };

      const res = await apiClient.post<ApiResponse<InventoryTransaction>>('/transactions/in', payload);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['stock-balances'] });
      toast.success(`Transaksi Barang Masuk ${res.data.data.transaction_number} berhasil disimpan.`);
      navigate(`/transactions/in/${res.data.data.id}`);
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Gagal menyimpan transaksi barang masuk.'));
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const products = productsQuery.data || [];
  const suppliers = suppliersQuery.data || [];

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Catat Barang Masuk"
        description="Penerimaan barang dari pemasok atau sumber lain yang menambah saldo stok secara atomik."
        backTo="/transactions"
        backLabel="Riwayat Transaksi"
      />

      {!productsQuery.isLoading && products.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
          Belum ada barang aktif terdaftar. Hubungi Administrator untuk menambahkan master barang.
        </div>
      )}

      {serverError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onPreSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Nomor Transaksi" helperText="Dibuat otomatis oleh sistem saat disimpan.">
            <input
              type="text"
              value="TRX-IN-OTOMATIS"
              disabled
              className="w-full h-9 px-3 text-xs font-mono bg-slate-50 border border-slate-200 text-slate-500 rounded-lg"
            />
          </FormField>

          <FormField label="Tanggal Transaksi" required error={errors.transaction_date?.message}>
            <input
              type="datetime-local"
              {...register('transaction_date')}
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </FormField>

          <FormField label="Pemasok (Opsional)">
            <select
              {...register('supplier_id')}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">-- Tanpa Pemasok / Internal --</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Nomor Referensi / Surat Jalan" error={errors.reference_number?.message}>
            <input
              type="text"
              {...register('reference_number')}
              placeholder="Contoh: SJ-2026-001"
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </FormField>

          <div className="md:col-span-2">
            <FormField label="Catatan Transaksi" error={errors.notes?.message}>
              <input
                type="text"
                {...register('notes')}
                placeholder="Keterangan penerimaan barang..."
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </FormField>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Daftar Barang Masuk</h2>
            <button
              type="button"
              onClick={() => append({ product_id: 0, quantity: 1, unit_cost: 0, notes: '' })}
              className="h-8 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris</span>
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => {
              const selectedProd = products.find((p) => p.id === Number(watchedItems[index]?.product_id));
              return (
                <div
                  key={field.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
                >
                  <div className="sm:col-span-5">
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
                          <option key={p.id} value={p.id}>
                            [{p.sku}] {p.name} (Stok: {p.stock_balance?.quantity ?? 0} {p.unit})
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
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </FormField>
                  </div>

                  <div className="sm:col-span-2">
                    <FormField
                      label="Harga Satuan"
                      error={errors.items?.[index]?.unit_cost?.message}
                    >
                      <input
                        type="number"
                        min={0}
                        {...register(`items.${index}.unit_cost`)}
                        className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </FormField>
                  </div>

                  <div className="sm:col-span-2">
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
                      title="Hapus baris"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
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
                Total Kuantitas Masuk:{' '}
                <strong className="text-emerald-700">{formatNumber(totalQuantity)} unit</strong>
              </span>
            </div>

            <button
              type="submit"
              className="h-9 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg inline-flex items-center justify-center gap-1.5"
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>Simpan Transaksi Barang Masuk</span>
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Barang Masuk"
        confirmLabel="Ya, Simpan & Tambah Stok"
        isLoading={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
        description={
          <>
            Anda akan mencatat penerimaan <strong>{pendingValues?.items.length || 0} jenis barang</strong>{' '}
            dengan total kuantitas <strong>{formatNumber(totalQuantity)} unit</strong>. Saldo stok
            akan langsung bertambah.
          </>
        }
      />
    </div>
  );
};

