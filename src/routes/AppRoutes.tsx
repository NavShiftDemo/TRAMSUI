import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from '../constants';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import DriverLayout from '../layouts/DriverLayout';

// Route guards
import ProtectedRoute from './ProtectedRoute';
import RoleBasedRoute, { MenuRouteGuard } from './RoleBasedRoute';

// Feature Pages
import { LoginPage, RegisterPage, ForgotPasswordPage } from '../features/auth';
import { DashboardPage } from '../features/dashboard';
import { OrganizationsPage } from '../features/organizations';
import { VehiclesPage } from '../features/vehicles';
import { ImplementsPage } from '../features/implements';
import { DriversPage } from '../features/drivers';
import { JobsPage } from '../features/jobs';
import { ExpensesPage } from '../features/expenses';
import { MaintenancePage } from '../features/maintenance';
import { FinancialsPage } from '../features/financials';
import { ReportsPage } from '../features/reports';
import { AuditLogsPage } from '../features/audit-logs';
import { SettingsPage } from '../features/settings';

const MANAGEMENT_ROLES = ['Developer', 'Owner', 'Admin', 'Manager', 'Dispatcher'];

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      </Route>

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Management & Admin Workspace (allows full access + any custom tenant role with permitted menus) */}
        <Route element={<RoleBasedRoute allowedRoles={MANAGEMENT_ROLES} allowAnyPermittedMenu />}>
          <Route element={<DashboardLayout />}>
            <Route
              path={ROUTES.DASHBOARD}
              element={
                <MenuRouteGuard menuKeys={['dashboard']}>
                  <DashboardPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.ORGANIZATIONS}
              element={
                <MenuRouteGuard menuKeys={['organizations']} systemOnly>
                  <OrganizationsPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.VEHICLES}
              element={
                <MenuRouteGuard menuKeys={['vehicles', 'vehicle_categories', 'vehicle_types', 'vehicle_brands', 'fuel_types']}>
                  <VehiclesPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.IMPLEMENTS}
              element={
                <MenuRouteGuard menuKeys={['implements', 'implementation_masters']}>
                  <ImplementsPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.DRIVERS}
              element={
                <MenuRouteGuard menuKeys={['drivers']}>
                  <DriversPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.JOBS}
              element={
                <MenuRouteGuard menuKeys={['jobs', 'waiting_charges', 'rate_cards', 'job_payments']}>
                  <JobsPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.EXPENSES}
              element={
                <MenuRouteGuard menuKeys={['expenses', 'expense_categories']}>
                  <ExpensesPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.MAINTENANCE}
              element={
                <MenuRouteGuard menuKeys={['maintenance', 'maintenance_types']}>
                  <MaintenancePage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.FINANCIALS}
              element={
                <MenuRouteGuard menuKeys={['financials', 'salary_configs', 'bank_accounts']}>
                  <FinancialsPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.REPORTS}
              element={
                <MenuRouteGuard menuKeys={['reports', 'vehicle_utilization_report', 'driver_payroll_report']}>
                  <ReportsPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.AUDIT_LOGS}
              element={
                <MenuRouteGuard menuKeys={['audit_logs', 'data_audits', 'client_error_cache', 'login_history', 'table_catalog']}>
                  <AuditLogsPage />
                </MenuRouteGuard>
              }
            />
            <Route
              path={ROUTES.SETTINGS}
              element={
                <MenuRouteGuard menuKeys={['settings', 'roles', 'user_roles', 'role_permissions', 'menus', 'actions', 'menu_actions']}>
                  <SettingsPage />
                </MenuRouteGuard>
              }
            />
          </Route>
        </Route>

        {/* Driver Portal */}
        <Route element={<RoleBasedRoute allowedRoles={['Driver', ...MANAGEMENT_ROLES]} />}>
          <Route path={ROUTES.DRIVER_PORTAL} element={<DriverLayout />}>
            <Route index element={<JobsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
    </Routes>
  );
};

export default AppRoutes;
