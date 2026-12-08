import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  ChevronRight,
  User as UserIcon,
  Settings,
  LogOut,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface TopbarProps {
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

const routeLabelMap: Record<string, string> = {
  '': 'Dashboard',
  products: 'Manajemen Barang',
  create: 'Tambah Barang',
  edit: 'Edit Barang',
  categories: 'Manajemen Kategori',
  suppliers: 'Manajemen Pemasok',
  transactions: 'Riwayat Transaksi',
  in: 'Barang Masuk',
  out: 'Barang Keluar',
  adjustment: 'Penyesuaian Stok',
  reports: 'Laporan Inventaris',
  users: 'Manajemen Pengguna',
  roles: 'Role & Permission',
  'audit-logs': 'Audit Log',
  profile: 'Profil Pengguna',
  settings: 'Pengaturan',
};

export const Topbar: React.FC<TopbarProps> = ({
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}) => {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const segments = location.pathname.split('/').filter(Boolean);
  const breadcrumbs =
    segments.length === 0
      ? [{ label: 'Dashboard', to: '/' }]
      : segments.map((seg, idx) => {
          const path = '/' + segments.slice(0, idx + 1).join('/');
          const label = routeLabelMap[seg] || (Number(seg) ? `#${seg}` : seg);
          return { label, to: path };
        });

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          aria-label="Buka navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          className="hidden lg:inline-flex p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={bc.to}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
              {idx === breadcrumbs.length - 1 ? (
                <span className="font-semibold text-slate-900 truncate">{bc.label}</span>
              ) : (
                <Link to={bc.to} className="hover:text-indigo-600 truncate">
                  {bc.label}
                </Link>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3" ref={dropdownRef}>
        <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          {user?.role_label || user?.role}
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[11px] font-bold uppercase">
              {user?.name?.slice(0, 2) || 'US'}
            </div>
            <span className="hidden md:block text-xs font-medium text-slate-800 max-w-[140px] truncate">
              {user?.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-30 text-xs">
              <div className="px-3.5 py-2 border-b border-slate-100">
                <p className="font-semibold text-slate-900 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>

              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
              >
                <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>Profil Pengguna</span>
              </Link>

              {hasPermission('settings.manage') && (
                <Link
                  to="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>Pengaturan</span>
                </Link>
              )}

              <div className="border-t border-slate-100 my-1" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2 px-3.5 py-2 text-red-600 hover:bg-red-50 text-left"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

