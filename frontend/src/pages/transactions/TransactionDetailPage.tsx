import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, AlertCircle, Plus } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';
import { ApiResponse, InventoryTransaction } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { TableSkeleton } from '../../components/feedback/LoadingSkeleton';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

interface TransactionDetailPageProps {
  expectedType?: 'IN' | 'OUT';
}

export const TransactionDetailPage: React.FC<TransactionDetailPageProps> = ({ expectedType }) => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const toast = useToast();

  const [reverseOpen, setReverseOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reverseError, setReverseError] = useState<string | null>(null);

  const trxQuery = useQuery({
    queryKey: ['transactions', id],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<InventoryTransaction>>(`/transactions/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  const reverseMutation = useMutation({
    mutationFn: (payload: { reason: string }) =>
      apiClient.post(`/transactions/${id}/reverse`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Transaksi berhasil di-reverse dan saldo stok telah dikembalikan.');
      setReverseOpen(false);
      setReason('');
    },
    onError: (err) => {
      setReverseError(extractErrorMessage(err, 'Gagal melakukan reversal transaksi.'));
    },
  });

  if (trxQuery.isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <TableSkeleton rows={6} cols={3} />
      </div>
    );
  }

  const trx = trxQuery.data;
  if (trxQuery.isError || !trx || (expectedType && trx.type !== expectedType)) {
    return (
      <div className="max-w-lg mx-auto mt-10 bg-white rounded-xl border border-slate-200 p-6 text-center space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Transaksi Tidak Ditemukan</h2>
        <Link to="/transactions" className="text-xs font-semibold text-indigo-600 hover:underline">
          Kembali ke Riwayat Transaksi
        </Link>
      </div>
    );
  }

  const canReverse =
    hasPermission('transactions.reverse') &&
    trx.status === 'POSTED' &&
    (trx.type === 'IN' || trx.type === 'OUT');

  const pageTitle =
    expectedType === 'IN'
      ? `Detail Barang Masuk: ${trx.transaction_number}`
      : expectedType === 'OUT'
      ? `Detail Barang Keluar: ${trx.transaction_number}`
      : `Detail Transaksi: ${trx.transaction_number}`;

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={pageTitle}
        description={`Dicatat pada ${formatDateTime(trx.transaction_date)}`}
        backTo="/transactions"
        backLabel="Kembali ke Riwayat Transaksi"
        actions={
          <div className="flex items-center gap-2">
            {trx.type === 'IN' && hasPermission('transactions.in') && (
              <Link
                to="/transactions/in"
                className="h-9 px-3.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat Barang Masuk Lagi</span>
              </Link>
            )}
            {trx.type === 'OUT' && hasPermission('transactions.out') && (
              <Link
                to="/transactions/out"
                className="h-9 px-3.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat Barang Keluar Lagi</span>
              </Link>
            )}
            {canReverse && (
              <button
                type="button"
                onClick={() => {
                  setReverseError(null);
                  setReason('');
                  setReverseOpen(true);
                }}
                className="h-9 px-3.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reverse Transaksi</span>
              </button>
            )}
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-100">
          <StatusBadge status={trx.type} />
          <StatusBadge status={trx.status} />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 text-xs">
          <div>
            <dt className="text-slate-500">Nomor Transaksi</dt>
            <dd className="font-mono font-semibold text-slate-900 mt-0.5">{trx.transaction_number}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Tanggal Transaksi</dt>
            <dd className="text-slate-900 mt-0.5">{formatDateTime(trx.transaction_date)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Petugas Pencatat</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{trx.user?.name || '-'}</dd>
          </div>
          {trx.type === 'IN' && (
            <div>
              <dt className="text-slate-500">Pemasok</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{trx.supplier?.name || '-'}</dd>
            </div>
          )}
          <div>
            <dt className="text-slate-500">Nomor Referensi</dt>
            <dd className="font-mono text-slate-900 mt-0.5">{trx.reference_number || '-'}</dd>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-slate-500">Catatan</dt>
            <dd className="text-slate-700 mt-0.5">{trx.notes || '-'}</dd>
          </div>
        </dl>
      </div>

      {trx.items && trx.items.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Rincian Item Barang</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Nama Barang</th>
                  <th className="py-3 px-4 text-right">Kuantitas</th>
                  {trx.type === 'IN' && <th className="py-3 px-4 text-right">Harga Satuan</th>}
                  <th className="py-3 px-4">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trx.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      {item.product?.sku || '-'}
                    </td>
                    <td className="py-3 px-4">
                      {item.product ? (
                        <Link
                          to={`/products/${item.product.id}`}
                          className="font-semibold text-indigo-600 hover:underline"
                        >
                          {item.product.name}
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">
                      <span className={trx.type === 'IN' ? 'text-emerald-700' : 'text-red-700'}>
                        {trx.type === 'IN' ? '+' : '-'}
                        {formatNumber(item.quantity)} {item.product?.unit || ''}
                      </span>
                    </td>
                    {trx.type === 'IN' && (
                      <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                        {formatCurrency(item.unit_cost)}
                      </td>
                    )}
                    <td className="py-3 px-4 text-slate-500">{item.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {trx.adjustments && trx.adjustments.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Detail Penyesuaian Stok</h2>
          {trx.adjustments.map((adj) => (
            <div key={adj.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-semibold text-slate-900">
                {adj.product?.sku} — {adj.product?.name}
              </div>
              <div className="flex flex-wrap gap-4 text-slate-600">
                <span>Stok Sebelum: <strong>{adj.quantity_before}</strong></span>
                <span>Stok Sesudah: <strong>{adj.quantity_after}</strong></span>
                <span>
                  Selisih:{' '}
                  <strong className={adj.difference >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                    {adj.difference >= 0 ? `+${adj.difference}` : adj.difference}
                  </strong>
                </span>
              </div>
              <div className="text-slate-600">Alasan: {adj.reason}</div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={reverseOpen}
        title="Konfirmasi Reversal Transaksi"
        variant="warning"
        confirmLabel="Proses Reversal"
        isLoading={reverseMutation.isPending}
        onCancel={() => setReverseOpen(false)}
        onConfirm={() => {
          if (reason.trim().length < 5) {
            setReverseError('Alasan reversal wajib diisi minimal 5 karakter.');
            return;
          }
          setReverseError(null);
          reverseMutation.mutate({ reason: reason.trim() });
        }}
        description={
          <>
            Anda akan membatalkan transaksi <strong>{trx.transaction_number}</strong>. Saldo stok
            barang terkait akan dikembalikan secara otomatis dan tercatat dalam riwayat aktivitas.
          </>
        }
      >
        <div className="space-y-2">
          {reverseError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reverseError}</span>
            </div>
          )}
          <label className="block text-xs font-semibold text-slate-700">
            Alasan Pembatalan <span className="text-red-600">*</span>
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Jelaskan alasan pembatalan transaksi (minimal 5 karakter)..."
            className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

