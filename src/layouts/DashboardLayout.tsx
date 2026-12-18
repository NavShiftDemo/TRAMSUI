import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderKanban,
  Gauge,
  Hammer,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Shield,
  ShieldAlert,
  ShieldCheck,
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

interface NavLeafItem {
  label: string;
  path: string;
  menuKeys: string[];
  icon: React.ComponentType<{ className?: string }>;
}

interface NavAccordionGroup {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavLeafItem[];
}

const directNavItems: NavLeafItem[] = [
  { label: 'Dashboard', path: ROUTES.DASHBOARD, menuKeys: ['dashboard'], icon: Gauge },
  { label: 'Organizations', path: ROUTES.ORGANIZATIONS, menuKeys: ['organizations'], icon: Building2 },
];

const accordionGroups: NavAccordionGroup[] = [
  {
    id: 'fleet',
    title: 'Fleet Portal',
    icon: Truck,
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
        icon: Hammer,
      },
      { label: 'Drivers', path: ROUTES.DRIVERS, menuKeys: ['drivers'], icon: Users },
    ],
  },
  {
    id: 'operations',
    title: 'Operations',
    icon: FolderKanban,
    items: [
      {
        label: 'Jobs & Billing',
        path: ROUTES.JOBS,
        menuKeys: ['jobs', 'waiting_charges', 'rate_cards', 'job_payments'],
        icon: ClipboardList,
      },
      {
        label: 'Maintenance',
        path: ROUTES.MAINTENANCE,
        menuKeys: ['maintenance', 'maintenance_types'],
        icon: Wrench,
      },
      {
        label: 'Expenses',
        path: ROUTES.EXPENSES,
        menuKeys: ['expenses', 'expense_categories'],
        icon: Receipt,
      },
    ],
  },
  {
    id: 'finance',
    title: 'Finance & Reports',
    icon: Wallet,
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
    id: 'admin',
    title: 'Administration',
    icon: ShieldCheck,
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
        icon: Shield,
      },
    ],
  },
];

export const DashboardLayout: React.FC = () => {
  const { activeTenantId, logout, isActiveSystemDeveloper } = useAuth();
  const { canAccessAny } = usePermissions();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const visibleDirectItems = useMemo(
    () => directNavItems.filter((item) => canAccessAny(item.menuKeys)),
    [canAccessAny]
  );

  const visibleAccordions = useMemo(
    () =>
      accordionGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => canAccessAny(item.menuKeys)),
        }))
        .filter((group) => group.items.length > 0),
    [canAccessAny]
  );

  const cachedErrorCount = errorLogger.getCachedErrors().filter((e) => !e.synced).length;

  const activeRouteInfo = useMemo(() => {
    for (const item of directNavItems) {
      if (item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)) {
        return { groupId: null as string | null, label: item.label, icon: item.icon };
      }
    }
    for (const group of accordionGroups) {
      for (const item of group.items) {
        if (location.pathname.startsWith(item.path)) {
          return { groupId: group.id, label: item.label, icon: item.icon };
        }
      }
    }
    return { groupId: null as string | null, label: 'Dashboard', icon: Gauge };
  }, [location.pathname]);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => ({
    fleet: true,
    operations: true,
    ...(activeRouteInfo.groupId ? { [activeRouteInfo.groupId]: true } : {}),
  }));

  useEffect(() => {
    if (activeRouteInfo.groupId) {
      setOpenGroups((prev) =>
        prev[activeRouteInfo.groupId!] ? prev : { ...prev, [activeRouteInfo.groupId!]: true }
      );
    }
  }, [activeRouteInfo.groupId]);

  useEffect(() => {
    document.title = `${t(activeRouteInfo.label)} — ${APP_NAME}`;
  }, [activeRouteInfo.label, t]);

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

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderLeafLink = (
    { label, path, icon: Icon }: NavLeafItem,
    isCollapsed: boolean,
    nested = false
  ) => {
    const showErrorsBadge = path === ROUTES.AUDIT_LOGS && cachedErrorCount > 0;
    return (
      <NavLink
        key={path}
        to={path}
        end={path === '/'}
        onClick={() => setMobileOpen(false)}
        title={isCollapsed ? t(label) : undefined}
        aria-label={isCollapsed ? t(label) : undefined}
        className={({ isActive }) =>
          `relative group flex items-center rounded-lg text-[13.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            isCollapsed
              ? 'justify-center px-2 py-2.5'
              : nested
                ? 'gap-2.5 pl-9 pr-3 py-2 text-[13px]'
                : 'gap-3 px-3 py-2.5'
          } ${
            isActive
              ? 'bg-sidebar-active text-white font-semibold before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-sm before:bg-brand-lime'
              : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                isActive ? 'text-brand-lime' : 'text-sidebar-muted group-hover:text-white'
              }`}
            />
            {!isCollapsed && (
              <span className="flex-1 leading-snug truncate">{t(label)}</span>
            )}
            {!isCollapsed && showErrorsBadge && (
              <span className="px-1.5 py-0.5 rounded-full bg-orange text-white text-[10px] font-semibold leading-none tabular-nums">
                {cachedErrorCount}
              </span>
            )}
            {isCollapsed && (
              <span
                role="tooltip"
                className="hidden lg:block pointer-events-none absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 whitespace-nowrap rounded-md bg-sidebar-surface border border-sidebar-border px-2.5 py-1 text-xs font-medium text-white shadow-md opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
              >
                {t(label)}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const renderSidebar = (isCollapsed: boolean) => (
    <div
      className={`trams-sidebar-shell flex flex-col h-full bg-sidebar text-sidebar-text border-r border-sidebar-border transition-all duration-200 ${
        isCollapsed ? 'w-[68px]' : 'w-56 max-w-[82vw]'
      }`}
    >
      {/* Clean Brand Bar (Matching INDEXER Sidebar Header) */}
      <div
        className={`h-14 flex items-center shrink-0 border-b border-sidebar-border/70 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link to={ROUTES.DASHBOARD} className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center ring-1 ring-sidebar-border overflow-hidden shrink-0">
            <img
              src={LOGO_SRC}
              alt={`${APP_NAME} ${t('logo')}`}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          {!isCollapsed && (
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[17px] font-bold tracking-tight text-white leading-none">
                {APP_NAME}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-lime shrink-0" aria-hidden="true" />
            </div>
          )}
        </Link>
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-sidebar-muted hover:text-white hover:bg-sidebar-hover"
            aria-label={t('Close navigation menu')}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Accordion Navigation Links */}
      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto overflow-x-visible no-scrollbar">
        {visibleDirectItems.map((item) => renderLeafLink(item, isCollapsed, false))}

        {visibleAccordions.map((group) => {
          const GroupIcon = group.icon;
          const isOpen = Boolean(openGroups[group.id]);
          const hasActiveChild = group.items.some((it) => location.pathname.startsWith(it.path));

          if (isCollapsed) {
            return (
              <div key={group.id} className="pt-2 mt-2 border-t border-sidebar-border/60 space-y-1">
                {group.items.map((item) => renderLeafLink(item, true, false))}
              </div>
            );
          }

          return (
            <div key={group.id} className="pt-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  hasActiveChild && !isOpen
                    ? 'bg-sidebar-hover text-white'
                    : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <GroupIcon
                    className={`w-[17px] h-[17px] shrink-0 ${
                      hasActiveChild ? 'text-brand-lime' : 'text-sidebar-muted'
                    }`}
                  />
                  <span className="truncate">{t(group.title)}</span>
                </span>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 text-sidebar-muted transition-transform duration-150 ${
                    isOpen ? 'rotate-90 text-white' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => renderLeafLink(item, false, true))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Sign Out Link (Matching INDEXER Sidebar Footer) */}
      <div className="px-2.5 py-3 border-t border-sidebar-border/70">
        <button
          type="button"
          onClick={() => void handleLogout()}
          title={isCollapsed ? t('Sign Out') : undefined}
          aria-label={t('Sign Out')}
          className={`w-full flex items-center rounded-lg text-[13.5px] font-medium text-sidebar-text hover:bg-danger/90 hover:text-white transition-colors ${
            isCollapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
          }`}
        >
          <LogOut className="w-[17px] h-[17px] shrink-0 text-sidebar-muted group-hover:text-white" />
          {!isCollapsed && <span>{t('Sign Out')}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-30">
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
          <div className="fixed inset-0 bg-obsidian/65" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{renderSidebar(false)}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 2-Zone White Header Bar */}
        <header className="h-14 bg-surface border-b border-line px-3 sm:px-5 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md border border-line bg-surface text-heading hover:bg-elevated shrink-0"
              aria-label={t('Open menu')}
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text hover:bg-accent hover:text-white transition-colors shrink-0"
              title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
              aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <activeRouteInfo.icon className="w-5 h-5 text-accent-text shrink-0" />
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-heading truncate">
                {t(activeRouteInfo.label)}
              </h1>
            </div>

            {isActiveSystemDeveloper() && activeTenantId !== null && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-accent-soft border border-accent-border text-accent-text font-mono text-[11px] font-semibold shrink-0">
                {activeTenantId === 0 ? t('All Tenants') : `#${activeTenantId}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canAccessAny(['jobs']) && (
              <Link
                to={ROUTES.JOBS}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent-soft text-accent-text hover:bg-accent hover:text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('Jobs')}
              </Link>
            )}

            <PreferenceControls
              mode="accountMenu"
              cachedErrorCount={cachedErrorCount}
              onNavigateErrors={() => navigate(ROUTES.AUDIT_LOGS)}
              onLogout={() => void handleLogout()}
            />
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
