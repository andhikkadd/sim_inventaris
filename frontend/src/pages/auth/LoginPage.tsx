import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Boxes, Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { loginSchema, LoginFormValues } from '../../schemas';
import { extractErrorMessage } from '../../utils/errorHandler';
import { FormField } from '../../components/forms/FormField';
import { User, ApiResponse } from '../../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, setAuth } = useAuth();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const res = await apiClient.post<ApiResponse<{ token: string; user: User }>>(
        '/auth/login',
        values
      );
      const { token, user } = res.data.data;
      setAuth(user, token);
      toast.success(`Selamat datang kembali, ${user.name}!`);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Email atau kata sandi tidak valid.'));
    }
  };

  const quickFill = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'password123', { shouldValidate: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-indigo-600 text-white rounded-xl shadow-sm">
            <Boxes className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Sistem Informasi Manajemen Inventaris
          </h1>
          <p className="text-xs text-slate-500">
            Silakan masuk dengan akun Anda untuk mengelola stok & transaksi.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          {serverError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Email" required error={errors.email?.message}>
              <input
                type="email"
                {...register('email')}
                disabled={isSubmitting}
                placeholder="nama@inventory.local"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 disabled:bg-slate-50"
              />
            </FormField>

            <FormField label="Kata Sandi" required error={errors.password?.message}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  disabled={isSubmitting}
                  placeholder="••••••••"
                  className="w-full h-10 pl-3 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 disabled:bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Memverifikasi...' : 'Masuk'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
              Akun Demo (Password: password123)
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'Administrator', email: 'admin@inventory.local' },
                { label: 'Petugas Gudang', email: 'gudang@inventory.local' },
                { label: 'Manager', email: 'manager@inventory.local' },
                { label: 'Viewer', email: 'viewer@inventory.local' },
              ].map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => quickFill(acc.email)}
                  className="p-2 text-left rounded-lg border border-slate-200 hover:bg-slate-50 hover:border-indigo-300 transition-colors"
                >
                  <div className="font-semibold text-slate-800">{acc.label}</div>
                  <div className="text-[10px] text-slate-500 font-mono truncate">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

