import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
  History,
  FileBarChart,
  Users,
  Shield,
  ShieldCheck,
  Settings,
  Boxes,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: {
    name: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    permission?: string;
    end?: boolean;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, mobileOpen, onCloseMobile }) => {
  const { user, hasPermission } = useAuth();

  const groups: NavGroup[] = [
    {
      label: 'Utama',
      items: [
        { name: 'Dashboard', to: '/', icon: LayoutDashboard, permission: 'dashboard.view', end: true },
      ],
    },
    {
      label: 'Master Data',
      items: [
        { name: 'Manajemen Barang', to: '/products', icon: Package, permission: 'products.view' },
        { name: 'Kategori', to: '/categories', icon: Tags, permission: 'categories.view' },
        { name: 'Pemasok', to: '/suppliers', icon: Truck, permission: 'suppliers.view' },
      ],
    },
    {
      label: 'Transaksi Stok',
      items: [
        { name: 'Barang Masuk', to: '/transactions/in', icon: ArrowDownToLine, permission: 'transactions.in' },
        { name: 'Barang Keluar', to: '/transactions/out', icon: ArrowUpFromLine, permission: 'transactions.out' },
        { name: 'Penyesuaian Stok', to: '/transactions/adjustment', icon: SlidersHorizontal, permission: 'stock_adjustments.create' },
        { name: 'Riwayat Transaksi', to: '/transactions', icon: History, permission: 'transactions.view', end: true },
      ],
    },
    {
      label: 'Laporan & Sistem',
      items: [
        { name: 'Laporan Inventaris', to: '/reports', icon: FileBarChart, permission: 'reports.view' },
        { name: 'Manajemen Pengguna', to: '/users', icon: Users, permission: 'users.view' },
        { name: 'Role & Permission', to: '/roles', icon: Shield, permission: 'roles.view' },
        { name: 'Audit Log', to: '/audit-logs', icon: ShieldCheck, permission: 'audit_logs.view' },
        { name: 'Pengaturan', to: '/settings', icon: Settings, permission: 'settings.manage' },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300">
      {/* Brand */}
      <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-indigo-600 rounded-lg text-white shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-semibold text-white text-sm truncate">SIM Inventaris</div>
              <div className="text-[11px] text-slate-400 truncate">Manajemen Gudang</div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-5 overflow-y-auto sidebar-scroll">
        {groups.map((group) => {
          const visibleItems = group.items.filter((item) => hasPermission(item.permission));
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.label}
                </div>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    title={collapsed ? item.name : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center text-xs font-bold uppercase shrink-0">
              {user?.name?.slice(0, 2) || 'US'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{user?.name}</div>
              <div className="text-[11px] text-indigo-300 truncate">{user?.role_label || user?.role}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={onCloseMobile} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

