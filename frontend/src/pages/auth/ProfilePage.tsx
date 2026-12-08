import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { User as UserIcon, Lock, ShieldCheck } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../utils/errorHandler';
import { formatDateTime } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { FormField } from '../../components/forms/FormField';
import { ApiResponse, User } from '../../types';

const profileSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi.').max(150),
});

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Kata sandi saat ini wajib diisi.'),
    new_password: z.string().min(8, 'Kata sandi baru minimal 8 karakter.'),
    new_password_confirmation: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.new_password === data.new_password_confirmation, {
    message: 'Konfirmasi kata sandi tidak cocok.',
    path: ['new_password_confirmation'],
  });

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [passError, setPassError] = useState<string | null>(null);

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '' },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      new_password_confirmation: '',
    },
  });

  const onSaveProfile = async (values: z.infer<typeof profileSchema>) => {
    try {
      const res = await apiClient.put<ApiResponse<User>>('/auth/profile', values);
      updateUser(res.data.data);
      toast.success('Profil berhasil diperbarui.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal memperbarui profil.'));
    }
  };

  const onSavePassword = async (values: z.infer<typeof passwordSchema>) => {
    setPassError(null);
    try {
      await apiClient.put('/auth/password', values);
      toast.success('Kata sandi berhasil diubah.');
      passwordForm.reset();
    } catch (err) {
      setPassError(extractErrorMessage(err, 'Gagal mengubah kata sandi.'));
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Profil Pengguna"
        description="Kelola informasi akun dan keamanan kata sandi Anda."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <UserIcon className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">Informasi Profil</h2>
          </div>

          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
            <FormField label="Nama Lengkap" required error={profileForm.formState.errors.name?.message}>
              <input
                type="text"
                {...profileForm.register('name')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField label="Email">
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full h-9 px-3 text-xs border border-slate-200 bg-slate-50 text-slate-500 rounded-lg"
              />
            </FormField>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-slate-500">Peran Aktif</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {user?.role_label || user?.role}
              </span>
            </div>

            {user?.created_at && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Terdaftar Sejak</span>
                <span className="text-slate-700">{formatDateTime(user.created_at)}</span>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={profileForm.formState.isSubmitting}
                className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {profileForm.formState.isSubmitting ? 'Menyimpan...' : 'Simpan Profil'}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Lock className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">Ganti Kata Sandi</h2>
          </div>

          {passError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {passError}
            </div>
          )}

          <form onSubmit={passwordForm.handleSubmit(onSavePassword)} className="space-y-4">
            <FormField
              label="Kata Sandi Saat Ini"
              required
              error={passwordForm.formState.errors.current_password?.message}
            >
              <input
                type="password"
                {...passwordForm.register('current_password')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField
              label="Kata Sandi Baru"
              required
              error={passwordForm.formState.errors.new_password?.message}
            >
              <input
                type="password"
                {...passwordForm.register('new_password')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <FormField
              label="Konfirmasi Kata Sandi Baru"
              required
              error={passwordForm.formState.errors.new_password_confirmation?.message}
            >
              <input
                type="password"
                {...passwordForm.register('new_password_confirmation')}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </FormField>

            <div className="pt-2">
              <button
                type="submit"
                disabled={passwordForm.formState.isSubmitting}
                className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {passwordForm.formState.isSubmitting ? 'Memproses...' : 'Ubah Kata Sandi'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

