import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cog,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Settings,
  ShieldAlert,
  Truck,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { APP_NAME, LOGO_SRC, ROUTES } from '../constants';
import { useAuth, usePermissions } from '../hooks';
import { useTranslation } from '@/hooks/useTranslation';
import { PreferenceControls } from '@/components/common';
import { errorLogger } from '@/services/errorLogger.service';

interface NavGroup {
  title: string;
  items: {
    label: string;
    path: string;
    menuKeys: string[];
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: ROUTES.DASHBOARD, menuKeys: ['dashboard'], icon: LayoutDashboard },
      { label: 'Organizations', path: ROUTES.ORGANIZATIONS, menuKeys: ['organizations'], icon: Building2 },
    ],
  },
  {
    title: 'Fleet',
    items: [
      {
        label: 'Vehicles',
        path: ROUTES.VEHICLES,
        menuKeys: ['vehicles', 'vehicle_categories', 'vehicle_types', 'vehicle_brands', 'fuel_types'],
        icon: Truck,
      },
      {
        label: 'Implements',
        path: ROUTES.IMPLEMENTS,
        menuKeys: ['implements', 'implementation_masters'],
        icon: Cog,
      },
      { label: 'Drivers', path: ROUTES.DRIVERS, menuKeys: ['drivers'], icon: Users },
    ],
  },
  {
    title: 'Operations',
    items: [
      {
        label: 'Jobs & Billing',
        path: ROUTES.JOBS,
        menuKeys: ['jobs', 'waiting_charges', 'rate_cards', 'job_payments'],
        icon: ClipboardList,
      },
      { label: 'Maintenance', path: ROUTES.MAINTENANCE, menuKeys: ['maintenance', 'maintenance_types'], icon: Wrench },
      { label: 'Expenses', path: ROUTES.EXPENSES, menuKeys: ['expenses', 'expense_categories'], icon: Receipt },
    ],
  },
  {
    title: 'Finance',
    items: [
      {
        label: 'Payroll & Accounts',
        path: ROUTES.FINANCIALS,
        menuKeys: ['financials', 'salary_configs', 'bank_accounts'],
        icon: Wallet,
      },
      {
        label: 'Reports',
        path: ROUTES.REPORTS,
        menuKeys: ['reports', 'vehicle_utilization_report', 'driver_payroll_report'],
        icon: BarChart3,
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'System Logs',
        path: ROUTES.AUDIT_LOGS,
        menuKeys: ['audit_logs', 'data_audits', 'client_error_cache', 'login_history', 'table_catalog'],
        icon: ShieldAlert,
      },
      {
        label: 'Users & Access',
        path: ROUTES.SETTINGS,
        menuKeys: ['settings', 'roles', 'user_roles', 'role_permissions', 'menus', 'actions', 'menu_actions'],
        icon: Settings,
      },
    ],
  },
];

function getInitials(name?: string | null): string {
  const parts = (name || 'U').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const DashboardLayout: React.FC = () => {
  const { user, activeTenantId, logout } = useAuth();
  const { canAccessAny } = usePermissions();
  const { t } = useTranslation();

  const visibleNavGroups = useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => canAccessAny(item.menuKeys)),
        }))
        .filter((group) => group.items.length > 0),
    [canAccessAny]
  );
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const cachedErrorCount = errorLogger.getCachedErrors().filter((e) => !e.synced).length;

  const activeNav = useMemo(() => {
    for (const group of navGroups) {
      for (const item of group.items) {
        if (item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)) {
          return { group: group.title, label: item.label };
        }
      }
    }
    return { group: 'Workspace', label: 'Overview' };
  }, [location.pathname]);

  useEffect(() => {
    document.title = `${t(activeNav.label)} — ${APP_NAME}`;
  }, [activeNav.label, t]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  const userInitials = getInitials(user?.name || user?.email);

  const renderSidebar = (isCollapsed: boolean) => (
    <div
      className={`trams-sidebar-shell flex flex-col h-full bg-sidebar text-sidebar-text border-r border-sidebar-border transition-all duration-200 ${
        isCollapsed ? 'w-[76px]' : 'w-64 max-w-[85vw]'
      }`}
    >
      {/* Brand Bar */}
      <div
        className={`h-16 flex items-center border-b border-sidebar-border shrink-0 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link to={ROUTES.DASHBOARD} className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white p-0.5 flex items-center justify-center shadow-sm ring-1 ring-[#30342C] overflow-hidden shrink-0">
            <img
              src={LOGO_SRC}
              alt={`${APP_NAME} ${t('logo')}`}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold tracking-wider leading-tight text-white">{APP_NAME}</h2>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/35">
                  ERP
                </span>
              </div>
              <p className="text-[11px] text-sidebar-muted truncate mt-0.5">
                {user?.tenantName || t('Fleet Operations')}
              </p>
            </div>
          )}
        </Link>
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-sidebar-muted hover:text-white hover:bg-sidebar-hover"
            aria-label={t('Close navigation menu')}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {visibleNavGroups.map((group) => (
          <div key={group.title}>
            {!isCollapsed ? (
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-sidebar-muted/85">
                {t(group.title)}
              </p>
            ) : (
              <div className="my-2 mx-3 border-t border-sidebar-border" />
            )}
            <div className="space-y-0.5">
              {group.items.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === '/'}
                  onClick={() => setMobileOpen(false)}
                  title={isCollapsed ? t(label) : undefined}
                  className={({ isActive }) =>
                    `group flex items-center rounded-xl text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isCollapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-accent text-accent-ink font-semibold shadow-sm'
                        : 'font-medium text-sidebar-text hover:bg-sidebar-hover hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive ? 'text-accent-ink' : 'text-sidebar-muted group-hover:text-sidebar-text'
                        }`}
                      />
                      {!isCollapsed && <span className="leading-snug break-words min-w-0">{t(label)}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-sidebar-border bg-sidebar-surface">
        <div
          className={`flex items-center ${
            isCollapsed ? 'flex-col gap-2' : 'justify-between gap-2.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sidebar-hover border border-sidebar-border text-accent text-xs font-bold flex items-center justify-center shrink-0">
              {userInitials}
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name || t('User')}</p>
                <p className="text-[11px] text-sidebar-muted truncate">
                  {user?.roles?.length ? user.roles.map((r) => t(r)).join(', ') : t('Authenticated')}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-danger hover:bg-danger/15 transition-colors shrink-0"
            title={t('Sign out')}
            aria-label={t('Sign out')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('Navigation menu')}
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-obsidian/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{renderSidebar(false)}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="min-h-[52px] sm:min-h-[64px] bg-surface/95 backdrop-blur-md border-b border-line px-3 sm:px-6 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-secondary hover:text-ink hover:bg-subtle shrink-0"
              aria-label={t('Open menu')}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-secondary hover:text-ink hover:bg-subtle transition-colors"
              title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
              aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 text-xs text-secondary min-w-0">
              <span className="hidden sm:inline font-medium text-muted shrink-0">{t(activeNav.group)}</span>
              <span className="hidden sm:inline text-line-strong shrink-0">/</span>
              <span className="font-semibold text-ink truncate">{t(activeNav.label)}</span>
              {user?.tenantCode && (
                <span className="hidden md:inline-flex ml-1 px-2 py-0.5 rounded-md bg-subtle border border-line text-secondary font-mono text-[11px] font-medium shrink-0">
                  {activeTenantId !== null
                    ? activeTenantId === 0
                      ? t('All Tenants')
                      : `#${activeTenantId}`
                    : user.tenantCode}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
            <PreferenceControls />

            <Link
              to={ROUTES.JOBS}
              className="hidden sm:inline-flex items-center min-h-[36px] gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-accent-ink hover:bg-accent-hover shadow-sm transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Jobs')}
            </Link>

            {cachedErrorCount > 0 && (
              <button
                type="button"
                onClick={() => navigate(ROUTES.AUDIT_LOGS)}
                className="inline-flex items-center min-h-[36px] gap-1.5 text-xs px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 text-amber-800 dark:text-amber-300 font-medium hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors tabular-nums shrink-0"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">
                  {cachedErrorCount} {t('err')}
                </span>
                <span className="hidden sm:inline">
                  {cachedErrorCount} {t('cached UI error(s)')}
                </span>
              </button>
            )}

            <div className="hidden 2xl:flex items-center gap-2 pl-2 border-l border-line">
              <div className="w-7 h-7 rounded-lg bg-sidebar-surface text-accent border border-sidebar-border text-[11px] font-semibold flex items-center justify-center">
                {userInitials}
              </div>
              <div className="text-right leading-tight max-w-[150px]">
                <p className="text-xs font-semibold text-ink truncate">{user?.name || t('Operator')}</p>
                <p className="text-[11px] text-secondary truncate">{user?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 md:p-6 max-w-[1600px] w-full mx-auto min-w-0">
          <Outlet key={activeTenantId ?? 'default'} />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
