import React, { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save, Server } from 'lucide-react';
import { apiClient, lastServedByServer } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/errorHandler';
import { ApiResponse, SystemSettings } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { TableSkeleton } from '../../components/feedback/LoadingSkeleton';

const settingsSchema = z.object({
  organization_name: z.string().min(1, 'Nama organisasi wajib diisi.').max(150),
  warehouse_address: z.string().optional(),
  default_minimum_stock: z.coerce.number().int().min(0, 'Minimal 0.'),
  timezone: z.string().min(1),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const settingsQuery = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<SystemSettings>>('/settings');
      return res.data.data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      organization_name: 'Gudang Utama Inventaris',
      warehouse_address: '',
      default_minimum_stock: 5,
      timezone: 'Asia/Jakarta',
    },
  });

  useEffect(() => {
    if (settingsQuery.data) {
      reset({
        organization_name: settingsQuery.data.organization_name,
        warehouse_address: settingsQuery.data.warehouse_address || '',
        default_minimum_stock: settingsQuery.data.default_minimum_stock,
        timezone: settingsQuery.data.timezone,
      });
    }
  }, [settingsQuery.data, reset]);

  const onSubmit = async (values: SettingsFormValues) => {
    try {
      await apiClient.put('/settings', values);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Pengaturan sistem berhasil disimpan.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal menyimpan pengaturan.'));
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Pengaturan Sistem"
        description="Konfigurasi umum aplikasi web yang tersinkronisasi melalui database."
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        {settingsQuery.isLoading ? (
          <TableSkeleton rows={4} cols={2} />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Nama Organisasi / Gudang" required error={errors.organization_name?.message}>
              <input
                type="text"
                {...register('organization_name')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
            </FormField>

            <FormField label="Alamat Gudang Utama" error={errors.warehouse_address?.message}>
              <textarea
                rows={2}
                {...register('warehouse_address')}
                className="w-full p-3 text-xs border border-slate-300 rounded-lg"
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Default Minimum Stock" required error={errors.default_minimum_stock?.message}>
                <input
                  type="number"
                  min={0}
                  {...register('default_minimum_stock')}
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
                />
              </FormField>

              <FormField label="Zona Waktu Tampilan" required error={errors.timezone?.message}>
                <select
                  {...register('timezone')}
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                  <option value="UTC">UTC</option>
                </select>
              </FormField>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center justify-between text-xs">
        <div className="flex items-center gap-2.5 text-slate-600">
          <Server className="w-4 h-4 text-indigo-600" />
          <span>Versi Aplikasi: <strong>{settingsQuery.data?.app_version || 'v1.0.0'}</strong></span>
        </div>
        <span className="font-mono text-slate-500">
          Served By: {lastServedByServer || 'Local / Direct API'}
        </span>
      </div>
    </div>
  );
};

