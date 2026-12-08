import React from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

type BadgeVariant =
  | 'IN'
  | 'OUT'
  | 'ADJUSTMENT'
  | 'POSTED'
  | 'REVERSED'
  | 'DRAFT'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'NORMAL'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK';

interface StatusBadgeProps {
  status: BadgeVariant | string;
  label?: string;
}

const configMap: Record<string, { classes: string; label: string; icon?: React.ReactNode }> = {
  IN: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    label: 'Barang Masuk',
    icon: <ArrowDownToLine className="w-3 h-3" />,
  },
  OUT: {
    classes: 'bg-red-50 text-red-700 border-red-200',
    label: 'Barang Keluar',
    icon: <ArrowUpFromLine className="w-3 h-3" />,
  },
  ADJUSTMENT: {
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    label: 'Penyesuaian',
    icon: <SlidersHorizontal className="w-3 h-3" />,
  },
  POSTED: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    label: 'Selesai',
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  REVERSED: {
    classes: 'bg-slate-100 text-slate-600 border-slate-300 line-through',
    label: 'Dibatalkan',
    icon: <RotateCcw className="w-3 h-3" />,
  },
  DRAFT: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Draft',
  },
  ACTIVE: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    label: 'Aktif',
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  INACTIVE: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Nonaktif',
    icon: <XCircle className="w-3 h-3" />,
  },
  NORMAL: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    label: 'Stok Aman',
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  LOW_STOCK: {
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    label: 'Stok Rendah',
    icon: <AlertTriangle className="w-3 h-3" />,
  },
  OUT_OF_STOCK: {
    classes: 'bg-red-50 text-red-700 border-red-200',
    label: 'Habis',
    icon: <XCircle className="w-3 h-3" />,
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const cfg = configMap[status] || {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    label: status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${cfg.classes}`}
    >
      {cfg.icon}
      <span>{label || cfg.label}</span>
    </span>
  );
};
