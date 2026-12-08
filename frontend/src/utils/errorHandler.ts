import { AxiosError } from 'axios';

interface ApiErrorPayload {
  message?: string;
  errors?: Record<string, string[]>;
}

export function extractErrorMessage(error: unknown, fallback = 'Terjadi kesalahan pada sistem.'): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiErrorPayload | undefined;
    if (data?.message) {
      return data.message;
    }
    if (error.response?.status === 429) {
      return 'Terlalu banyak percobaan. Silakan tunggu beberapa saat.';
    }
    if (error.response?.status === 403) {
      return 'Anda tidak memiliki izin untuk melakukan tindakan ini.';
    }
  }
  return fallback;
}

export function extractFieldErrors(error: unknown): Record<string, string> {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiErrorPayload | undefined;
    if (data?.errors) {
      const result: Record<string, string> = {};
      for (const [key, messages] of Object.entries(data.errors)) {
        if (Array.isArray(messages) && messages.length > 0) {
          result[key] = messages[0];
        }
      }
      return result;
    }
  }
  return {};
}

