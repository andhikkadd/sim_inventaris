import { useAuthStore } from '../store/authStore';

export function useAuth() {
  const { user, token, isLoading, setAuth, updateUser, logout, checkAuth } = useAuthStore();

  const hasPermission = (permission?: string): boolean => {
    if (!permission) return true;
    if (!user) return false;
    if (user.role === 'administrator') return true;
    return Array.isArray(user.permissions) && user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some((p) => hasPermission(p));
  };

  return {
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(token && user),
    hasPermission,
    hasAnyPermission,
    setAuth,
    updateUser,
    logout,
    checkAuth,
  };
}

