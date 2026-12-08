export type RoleName = 'administrator' | 'petugas_gudang' | 'manager' | 'viewer';

export interface Role {
  id: number;
  name: RoleName | string;
  label: string;
  users_count?: number;
  permissions?: Permission[];
  created_at?: string;
}

export interface Permission {
  id: number;
  name: string;
  group?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: RoleName | string;
  role_label: string;
  role_id?: number;
  permissions: string[];
  is_active: boolean;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  is_active: boolean;
  transactions_count?: number;
  created_at?: string;
}

export interface StockBalance {
  id: number;
  product_id: number;
  quantity: number;
  updated_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  sku: string;
  name: string;
  unit: string;
  description?: string | null;
  minimum_stock: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  category?: Category;
  stock_balance?: StockBalance;
}

export type TransactionType = 'IN' | 'OUT' | 'ADJUSTMENT';
export type TransactionStatus = 'DRAFT' | 'POSTED' | 'REVERSED';

export interface InventoryTransactionItem {
  id: number;
  transaction_id: number;
  product_id: number;
  quantity: number;
  unit_cost?: number | string | null;
  notes?: string | null;
  product?: Product;
}

export interface InventoryTransaction {
  id: number;
  transaction_number: string;
  type: TransactionType;
  status: TransactionStatus;
  supplier_id?: number | null;
  user_id: number;
  reference_number?: string | null;
  notes?: string | null;
  transaction_date: string;
  created_at?: string;
  user?: {
    id: number;
    name: string;
    email?: string;
  };
  supplier?: Supplier | null;
  items?: InventoryTransactionItem[];
  adjustments?: StockAdjustment[];
}

export interface StockAdjustment {
  id: number;
  transaction_id?: number | null;
  product_id: number;
  user_id: number;
  quantity_before: number;
  quantity_after: number;
  difference: number;
  reason: string;
  created_at: string;
  product?: Product;
  user?: {
    id: number;
    name: string;
  };
  transaction?: InventoryTransaction;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  action: string;
  entity_type: string;
  entity_id?: number | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
  user?: {
    id: number;
    name: string;
    email?: string;
  } | null;
}

export interface DashboardSummary {
  total_products: number;
  total_stock_quantity: number;
  total_categories: number;
  total_suppliers: number;
  low_stock_count: number;
  in_transactions_count: number;
  in_items_quantity: number;
  out_transactions_count: number;
  out_items_quantity: number;
  recent_transactions: InventoryTransaction[];
}

export interface TransactionChartPoint {
  label: string;
  date: string;
  in_quantity: number;
  out_quantity: number;
  in_count: number;
  out_count: number;
}

export interface SystemSettings {
  organization_name: string;
  warehouse_address: string;
  default_minimum_stock: number;
  timezone: string;
  app_version?: string;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta;
  errors?: Record<string, string[]>;
}

