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
import { APP_NAME, LOGO_SRC, LOGO_WORDMARK_SRC, ROUTES } from '../constants';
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
    title: 'Vehicle Management',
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
    ],
  },
  {
    id: 'operations',
    title: 'Work Management',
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
        label: 'Users & Access',
        path: ROUTES.SETTINGS,
        menuKeys: ['settings', 'roles', 'user_roles', 'role_permissions', 'menus', 'actions', 'menu_actions'],
        icon: Shield,
      },
      { label: 'Drivers', path: ROUTES.DRIVERS, menuKeys: ['drivers'], icon: Users },
      {
        label: 'System Logs',
        path: ROUTES.AUDIT_LOGS,
        menuKeys: ['audit_logs', 'data_audits', 'client_error_cache', 'login_history', 'table_catalog'],
        icon: ShieldAlert,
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
          `relative group flex items-center rounded-xl font-medium border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent/70 ${isCollapsed
            ? 'justify-center w-11 h-10 mx-auto px-0'
            : nested
              ? 'gap-2.5 pl-3 pr-3 py-2 text-[13px]'
              : 'gap-3 px-3 py-2.5 text-[13.5px]'
          } ${isActive
            ? 'trams-sidebar-active-item text-sidebar-text font-semibold'
            : 'text-sidebar-muted border-transparent hover:bg-sidebar-hover/80 hover:border-white/[0.07] hover:text-sidebar-text'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              className={`shrink-0 transition-colors duration-200 ${nested && !isCollapsed ? 'w-[15px] h-[15px]' : 'w-[17px] h-[17px]'
                } ${isActive
                  ? 'text-sidebar-active-icon'
                  : 'text-sidebar-muted group-hover:text-sidebar-accent'
                }`}
            />
            {!isCollapsed && (
              <span className="flex-1 text-left leading-snug break-words">{t(label)}</span>
            )}
            {!isCollapsed && showErrorsBadge && (
              <span className="px-1.5 py-0.5 rounded-full bg-orange text-white text-[10px] font-semibold leading-none tabular-nums shadow-sm">
                {cachedErrorCount}
              </span>
            )}
            {isCollapsed && (
              <span
                role="tooltip"
                className="hidden lg:block pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 z-50 whitespace-nowrap rounded-xl bg-sidebar-surface/95 backdrop-blur-md border border-sidebar-accent/30 px-3 py-1.5 text-xs font-medium text-sidebar-text shadow-lg opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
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
      className={`relative flex flex-col h-full text-sidebar-text transition-all duration-300 ease-out ${isCollapsed ? 'w-[74px]' : 'w-[284px] max-w-[86vw]'
        }`}
    >
      {/* Theme-Driven Sidebar Surface Backdrop */}
      <div
        className="trams-sidebar-panel pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      />

      {/* Unified Sidebar Border Collapse/Expand Toggle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        title={isCollapsed ? t('Expand sidebar') : t('Collapse sidebar')}
        aria-label={isCollapsed ? t('Expand sidebar') : t('Collapse sidebar')}
        className="hidden lg:inline-flex items-center justify-center absolute -right-3.5 top-14 -translate-y-1/2 z-40 w-7 h-7 rounded-full bg-surface text-heading border border-line-strong shadow-md hover:bg-accent hover:text-accent-ink hover:border-accent hover:scale-105 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Brand Header */}
      <div
        className={`trams-sidebar-header relative z-10 h-14 flex items-center shrink-0 border-b ${isCollapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3'
          }`}
      >
        <Link
          to={ROUTES.DASHBOARD}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0 group/brand relative focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent/70 rounded-xl"
        >
          <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center ring-2 ring-sidebar-accent/30 shadow-sm overflow-hidden shrink-0 transition-transform duration-200 group-hover/brand:scale-[1.03]">
            <img
              src={LOGO_SRC}
              alt={`${APP_NAME} ${t('logo')}`}
              className="w-full h-full object-contain rounded-full select-none"
            />
          </div>

          {!isCollapsed && (
            <div className="min-w-0 flex-1 flex items-center">
              <img
                src={LOGO_WORDMARK_SRC}
                alt={APP_NAME}
                className="h-6 w-auto max-w-[136px] object-contain object-left select-none drop-shadow-[0_1px_8px_rgba(34,211,238,0.28)] transition-transform duration-200 group-hover/brand:scale-[1.02]"
              />
            </div>
          )}

          {isCollapsed && (
            <span
              role="tooltip"
              className="hidden lg:block pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 z-50 whitespace-nowrap rounded-xl bg-sidebar-surface/95 backdrop-blur-md border border-sidebar-accent/30 px-3 py-2 text-left shadow-lg opacity-0 group-hover/brand:opacity-100 group-focus-visible/brand:opacity-100 transition-opacity duration-150"
            >
              <span className="flex items-center gap-1.5 text-xs font-bold leading-none text-sidebar-text">
                <span>
                  <span className="text-sidebar-active-icon">{APP_NAME.slice(0, 1)}</span>
                  <span>{APP_NAME.slice(1)}</span>
                </span>
                <span className="px-1.5 py-[2px] rounded bg-sidebar-active border border-sidebar-accent/35 text-sidebar-active-icon text-[9px] font-bold uppercase">
                  ERP
                </span>
              </span>
              <span className="mt-1 block text-[10.5px] font-medium text-sidebar-muted leading-none">
                {t('NavShift System')}
              </span>
            </span>
          )}
        </Link>

        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl text-sidebar-muted hover:text-sidebar-text hover:bg-sidebar-hover transition-colors"
            aria-label={t('Close navigation menu')}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 h-[1.5px] bg-sidebar-accent/45 ${isCollapsed ? 'left-2.5 right-2.5' : 'left-3.5 right-3.5'
            }`}
        />
      </div>

      {/* Scrollable Navigation */}
      <nav
        className={`relative z-10 flex-1 py-3.5 ${isCollapsed
          ? 'px-2 space-y-1 overflow-visible'
          : 'px-3 space-y-1.5 overflow-y-auto trams-sidebar-scroll'
          }`}
      >
        {visibleDirectItems.map((item) => renderLeafLink(item, isCollapsed, false))}

        {visibleAccordions.map((group) => {
          const GroupIcon = group.icon;
          const isOpen = Boolean(openGroups[group.id]);
          const hasActiveChild = group.items.some((it) => location.pathname.startsWith(it.path));

          if (isCollapsed) {
            return (
              <div key={group.id} className="pt-2.5 mt-2.5 border-t border-white/[0.08] space-y-1">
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
                className={`group w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent/70 ${hasActiveChild
                  ? 'bg-sidebar-hover/75 border-white/[0.08] text-sidebar-text'
                  : 'text-sidebar-muted border-transparent hover:bg-sidebar-hover/65 hover:border-white/[0.06] hover:text-sidebar-text'
                  }`}
              >
                <span className="flex items-center gap-3 min-w-0 flex-1 text-left">
                  <GroupIcon
                    className={`w-[17px] h-[17px] shrink-0 transition-colors duration-200 ${hasActiveChild
                      ? 'text-sidebar-active-icon'
                      : 'text-sidebar-muted group-hover:text-sidebar-accent'
                      }`}
                  />
                  <span className="leading-snug break-words">{t(group.title)}</span>
                </span>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 text-sidebar-muted transition-transform duration-200 ${isOpen ? 'rotate-90 text-sidebar-accent' : 'group-hover:text-sidebar-text'
                    }`}
                />
              </button>

              <div
                aria-hidden={!isOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100 mt-1 visible' : 'grid-rows-[0fr] opacity-0 pointer-events-none invisible'
                  }`}
              >
                <div className="overflow-hidden">
                  <div className="ml-5 pl-2.5 py-0.5 space-y-0.5 border-l border-sidebar-accent/25">
                    {group.items.map((item) => renderLeafLink(item, false, true))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="trams-sidebar-footer relative z-10 px-3 py-3 border-t shrink-0">
        <button
          type="button"
          onClick={() => void handleLogout()}
          title={isCollapsed ? t('Sign Out') : undefined}
          aria-label={t('Sign Out')}
          className={`group relative w-full flex items-center rounded-xl text-[13.5px] font-medium border border-transparent text-sidebar-muted hover:bg-danger/20 hover:border-danger/35 hover:text-sidebar-text transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-accent/70 ${isCollapsed ? 'justify-center w-11 h-10 mx-auto px-0' : 'gap-3 px-3 py-2.5'
            }`}
        >
          <LogOut className="w-[17px] h-[17px] shrink-0 text-sidebar-muted group-hover:text-danger-text transition-colors" />
          {!isCollapsed && <span>{t('Sign Out')}</span>}
          {isCollapsed && (
            <span
              role="tooltip"
              className="hidden lg:block pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 z-50 whitespace-nowrap rounded-xl bg-sidebar-surface/95 backdrop-blur-md border border-sidebar-accent/30 px-3 py-1.5 text-xs font-medium text-sidebar-text shadow-lg opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
            >
              {t('Sign Out')}
            </span>
          )}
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
          <div className="fixed inset-0 bg-obsidian/65 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{renderSidebar(false)}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 2-Zone Header Bar (overlaps 28px underneath sidebar's 26px corner curve on desktop) */}
        <header className="h-14 bg-surface border-b border-line px-3 sm:px-5 lg:-ml-[28px] lg:pl-[48px] flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md border border-line bg-surface text-heading hover:bg-elevated shrink-0"
              aria-label={t('Open menu')}
            >
              <Menu className="w-4 h-4" />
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
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent-soft text-accent-text hover:bg-accent hover:text-accent-ink transition-colors"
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
