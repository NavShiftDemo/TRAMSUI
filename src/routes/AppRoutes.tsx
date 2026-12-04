import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from '../constants';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import DriverLayout from '../layouts/DriverLayout';

// Route guards
import ProtectedRoute from './ProtectedRoute';
import RoleBasedRoute from './RoleBasedRoute';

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
        {/* Management & Admin Workspace */}
        <Route element={<RoleBasedRoute allowedRoles={MANAGEMENT_ROLES} />}>
          <Route element={<DashboardLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.ORGANIZATIONS} element={<OrganizationsPage />} />
            <Route path={ROUTES.VEHICLES} element={<VehiclesPage />} />
            <Route path={ROUTES.IMPLEMENTS} element={<ImplementsPage />} />
            <Route path={ROUTES.DRIVERS} element={<DriversPage />} />
            <Route path={ROUTES.JOBS} element={<JobsPage />} />
            <Route path={ROUTES.EXPENSES} element={<ExpensesPage />} />
            <Route path={ROUTES.MAINTENANCE} element={<MaintenancePage />} />
            <Route path={ROUTES.FINANCIALS} element={<FinancialsPage />} />
            <Route path={ROUTES.REPORTS} element={<ReportsPage />} />
            <Route path={ROUTES.AUDIT_LOGS} element={<AuditLogsPage />} />
            <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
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
