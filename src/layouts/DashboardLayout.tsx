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
import { APP_NAME, ROUTES } from '../constants';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { PreferenceControls } from '@/components/common';
import { errorLogger } from '@/services/errorLogger.service';

interface NavGroup {
  title: string;
  items: { label: string; path: string; icon: React.ComponentType<{ className?: string }> }[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: ROUTES.DASHBOARD, icon: LayoutDashboard },
      { label: 'Organizations', path: ROUTES.ORGANIZATIONS, icon: Building2 },
    ],
  },
  {
    title: 'Fleet & Assets',
    items: [
      { label: 'Vehicles & Masters', path: ROUTES.VEHICLES, icon: Truck },
      { label: 'Implements', path: ROUTES.IMPLEMENTS, icon: Cog },
      { label: 'Drivers & Operators', path: ROUTES.DRIVERS, icon: Users },
    ],
  },
  {
    title: 'Operations & Billing',
    items: [
      { label: 'Jobs & Rate Cards', path: ROUTES.JOBS, icon: ClipboardList },
      { label: 'Maintenance', path: ROUTES.MAINTENANCE, icon: Wrench },
      { label: 'Expenses', path: ROUTES.EXPENSES, icon: Receipt },
    ],
  },
  {
    title: 'Finance & Reports',
    items: [
      { label: 'Financials & Payroll', path: ROUTES.FINANCIALS, icon: Wallet },
      { label: 'Reports', path: ROUTES.REPORTS, icon: BarChart3 },
    ],
  },
  {
    title: 'Governance',
    items: [
      { label: 'Audit & Error Logs', path: ROUTES.AUDIT_LOGS, icon: ShieldAlert },
      { label: 'Users, Roles & RBAC', path: ROUTES.SETTINGS, icon: Settings },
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
  const { t } = useTranslation();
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

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  const userInitials = getInitials(user?.name || user?.email);

  const renderSidebar = (isCollapsed: boolean) => (
    <div
      className={`trams-sidebar-shell flex flex-col h-full bg-slate-950 text-white border-r border-slate-800/80 transition-all duration-200 ${
        isCollapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {/* Brand Bar */}
      <div
        className={`h-16 flex items-center border-b border-slate-800/80 shrink-0 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link to={ROUTES.DASHBOARD} className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-indigo-500/25 shrink-0">
            T
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold tracking-wider leading-none">{APP_NAME}</h2>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-400/20">
                  ERP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-[140px] mt-1">
                {user?.tenantName || 'Fleet Operations'}
              </p>
            </div>
          )}
        </Link>
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.title}>
            {!isCollapsed ? (
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {t(group.title)}
              </p>
            ) : (
              <div className="my-2 mx-3 border-t border-slate-800/80" />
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
                    `flex items-center rounded-xl text-xs font-medium transition-all ${
                      isCollapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-950/40'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCollapsed && <span className="truncate">{t(label)}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-900/50">
        <div
          className={`flex items-center ${
            isCollapsed ? 'flex-col gap-2' : 'justify-between gap-2.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 text-indigo-300 text-xs font-semibold flex items-center justify-center shrink-0">
              {userInitials}
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name || 'User'}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {user?.roles?.join(', ') || 'Authenticated'}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="p-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{renderSidebar(false)}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="min-h-[56px] sm:min-h-[64px] bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="hidden sm:inline font-medium text-slate-400">{t(activeNav.group)}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-900 truncate">{t(activeNav.label)}</span>
              {user?.tenantCode && (
                <span className="hidden md:inline-flex ml-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-slate-700 font-mono text-[11px] font-medium">
                  {activeTenantId !== null
                    ? activeTenantId === 0
                      ? t('All Tenants')
                      : `#${activeTenantId}`
                    : user.tenantCode}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PreferenceControls />

            <Link
              to={ROUTES.JOBS}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 hover:bg-indigo-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Jobs')}
            </Link>

            {cachedErrorCount > 0 && (
              <button
                type="button"
                onClick={() => navigate(ROUTES.AUDIT_LOGS)}
                className="inline-flex items-center gap-1.5 text-xs px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-medium hover:bg-amber-100 transition-colors tabular-nums shrink-0"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{cachedErrorCount} err</span>
                <span className="hidden sm:inline">{cachedErrorCount} cached UI error(s)</span>
              </button>
            )}

            <div className="hidden 2xl:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-slate-900 text-white text-[11px] font-semibold flex items-center justify-center">
                {userInitials}
              </div>
              <div className="text-right leading-tight max-w-[150px]">
                <p className="text-xs font-semibold text-slate-800 truncate">{user?.name || 'Operator'}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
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
