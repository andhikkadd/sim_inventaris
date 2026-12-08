import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '../pages/auth/LoginPage';
import { ProfilePage } from '../pages/auth/ProfilePage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { ProductListPage } from '../pages/products/ProductListPage';
import { ProductCreatePage } from '../pages/products/ProductCreatePage';
import { ProductEditPage } from '../pages/products/ProductEditPage';
import { ProductDetailPage } from '../pages/products/ProductDetailPage';
import { CategoryListPage } from '../pages/categories/CategoryListPage';
import { SupplierListPage } from '../pages/suppliers/SupplierListPage';
import { TransactionInPage } from '../pages/transactions/TransactionInPage';
import { TransactionOutPage } from '../pages/transactions/TransactionOutPage';
import { AdjustmentPage } from '../pages/transactions/AdjustmentPage';
import { TransactionHistoryPage } from '../pages/transactions/TransactionHistoryPage';
import { TransactionDetailPage } from '../pages/transactions/TransactionDetailPage';
import { ReportsPage } from '../pages/reports/ReportsPage';
import { UserListPage } from '../pages/admin/UserListPage';
import { RolePermissionPage } from '../pages/admin/RolePermissionPage';
import { AuditLogPage } from '../pages/admin/AuditLogPage';
import { SettingsPage } from '../pages/admin/SettingsPage';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Master Data */}
            <Route element={<ProtectedRoute requiredPermission="products.view" />}>
              <Route path="/products" element={<ProductListPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="products.create" />}>
              <Route path="/products/create" element={<ProductCreatePage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="products.update" />}>
              <Route path="/products/:id/edit" element={<ProductEditPage />} />
            </Route>

            <Route element={<ProtectedRoute requiredPermission="categories.view" />}>
              <Route path="/categories" element={<CategoryListPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="suppliers.view" />}>
              <Route path="/suppliers" element={<SupplierListPage />} />
            </Route>

            {/* Transactions */}
            <Route element={<ProtectedRoute requiredPermission="transactions.view" />}>
              <Route path="/transactions" element={<TransactionHistoryPage />} />
              <Route path="/transactions/:id" element={<TransactionDetailPage />} />
              <Route path="/transactions/in/:id" element={<TransactionDetailPage expectedType="IN" />} />
              <Route path="/transactions/out/:id" element={<TransactionDetailPage expectedType="OUT" />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="transactions.in" />}>
              <Route path="/transactions/in" element={<TransactionInPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="transactions.out" />}>
              <Route path="/transactions/out" element={<TransactionOutPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="stock_adjustments.create" />}>
              <Route path="/transactions/adjustment" element={<AdjustmentPage />} />
            </Route>

            {/* Reports */}
            <Route element={<ProtectedRoute requiredPermission="reports.view" />}>
              <Route path="/reports" element={<ReportsPage />} />
            </Route>

            {/* Administration */}
            <Route element={<ProtectedRoute requiredPermission="users.view" />}>
              <Route path="/users" element={<UserListPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="roles.view" />}>
              <Route path="/roles" element={<RolePermissionPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="audit_logs.view" />}>
              <Route path="/audit-logs" element={<AuditLogPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermission="settings.manage" />}>
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

