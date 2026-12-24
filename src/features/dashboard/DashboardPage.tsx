import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  IndianRupee,
  Plus,
  Receipt,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { DataTable, RecordDetailModal, TableImageThumb, type ColumnDef } from '@/components/common';
import { Badge, StatCard } from '@/components/ui';
import { EmptyState, Spinner } from '@/components/feedback';
import { ROUTES } from '@/constants';
import {
  expensesService,
  jobsService,
  maintenanceRecordsService,
  reportsService,
  vehiclesService,
} from '@/services/modules.service';
import {
  AssetStatus,
  DashboardSummaryDto,
  ExpenseDto,
  ExpenseSummaryDto,
  JobDto,
  VehicleDto,
  VehicleMaintenanceRecordDto,
} from '@/types';
import { extractErrorMessage, formatCurrency, formatDateTime, getAssetStatusBadgeColor } from '@/utils';
import { useAuth, usePaginatedResource, useTranslation } from '@/hooks';
import { useToastStore } from '@/store';
import { ExpenseDonutChart } from './components/ExpenseDonutChart';

type ActivityFeedTab = 'fleet' | 'expenses' | 'maintenance';

export const DashboardPage: React.FC = () => {
  const { user, activeTenantId } = useAuth();
  const { language, t } = useTranslation();
  const toastError = useToastStore((s) => s.error);
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [expenseSummary, setExpenseSummary] = useState<ExpenseSummaryDto | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [activityTab, setActivityTab] = useState<ActivityFeedTab>('fleet');
  const [inspectingVehicle, setInspectingVehicle] = useState<VehicleDto | null>(null);
  const [inspectingExpense, setInspectingExpense] = useState<ExpenseDto | null>(null);
  const [inspectingMaintenance, setInspectingMaintenance] =
    useState<VehicleMaintenanceRecordDto | null>(null);
  const recordsSectionRef = useRef<HTMLElement | null>(null);
  const recordsHeaderRef = useRef<HTMLDivElement | null>(null);
  const [canStickRecordsHeader, setCanStickRecordsHeader] = useState(false);

  useEffect(() => {
    const sectionEl = recordsSectionRef.current;
    const headerEl = recordsHeaderRef.current;
    if (!sectionEl || !headerEl) return;

    const syncBar = () => {
      const isMdUp = window.innerWidth >= 768;
      const h = Math.round(headerEl.getBoundingClientRect().height);
      const allowStick = isMdUp && h > 0 && h <= Math.max(120, window.innerHeight * 0.25);
      setCanStickRecordsHeader(allowStick);
      sectionEl.style.setProperty('--trams-section-bar-h', allowStick ? `${h}px` : '0px');
    };

    syncBar();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncBar()) : null;
    ro?.observe(headerEl);
    window.addEventListener('resize', syncBar);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncBar);
      sectionEl.style.setProperty('--trams-section-bar-h', '0px');
    };
  }, []);

  const recentJobs = usePaginatedResource<JobDto>(jobsService.getAll, undefined, 4);
  const recentExpenses = usePaginatedResource<ExpenseDto>(expensesService.getAll, undefined, 5);
  const fleetVehicles = usePaginatedResource<VehicleDto>(vehiclesService.getAll, undefined, 5);
  const recentMaintenance = usePaginatedResource<VehicleMaintenanceRecordDto>(
    maintenanceRecordsService.getAll,
    undefined,
    5
  );

  useEffect(() => {
    let active = true;
    setLoadingSummary(true);

    Promise.allSettled([reportsService.getDashboard(), expensesService.getSummary()])
      .then(([dashResult, expResult]) => {
        if (!active) return;

        if (dashResult.status === 'fulfilled') {
          setSummary(dashResult.value);
        } else {
          toastError(extractErrorMessage(dashResult.reason, 'Could not load dashboard metrics.'));
        }

        if (expResult.status === 'fulfilled') {
          setExpenseSummary(expResult.value);
        }
      })
      .finally(() => {
        if (active) setLoadingSummary(false);
      });

    return () => {
      active = false;
    };
  }, [toastError]);

  const totalRevenue = summary?.totalJobRevenue ?? 0;
  const totalCollected = summary?.totalCollectedPayments ?? 0;
  const totalExpenses = summary?.totalExpenses ?? 0;
  const collectionPct =
    totalRevenue > 0 ? Math.min(100, Math.round((totalCollected / totalRevenue) * 100)) : 0;
  const expensePct =
    totalRevenue > 0 ? Math.min(100, Math.round((totalExpenses / totalRevenue) * 100)) : 0;

  const sortedCategories = useMemo(
    () =>
      [...(expenseSummary?.byCategory ?? [])]
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 6),
    [expenseSummary?.byCategory]
  );
  const totalCategorySpend = expenseSummary?.totalAmount ?? 0;
  const hasExpenseChartData = sortedCategories.length > 0 && totalCategorySpend > 0;

  const dateLocale = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
  const formattedToday = new Intl.DateTimeFormat(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const tenantLabel =
    activeTenantId === 0
      ? t('All Organizations (System)')
      : user?.tenantName || t('Organization Workspace');

  const fleetColumns: ColumnDef<VehicleDto>[] = [
    {
      key: 'veh',
      header: 'Vehicle',
      render: (r) => {
        const hasMedia = Boolean(
          r.imageUrl || r.rcBookUrl || r.insuranceUrl || r.fitnessCertUrl || r.permitUrl
        );
        return (
          <div className="flex items-center gap-2.5">
            {hasMedia ? (
              <TableImageThumb
                size="sm"
                images={[
                  { label: 'Vehicle Photo', url: r.imageUrl },
                  { label: 'RC Book', url: r.rcBookUrl },
                  { label: 'Insurance', url: r.insuranceUrl },
                  { label: 'Fitness Certificate', url: r.fitnessCertUrl },
                  { label: 'Permit', url: r.permitUrl },
                ]}
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-accent text-accent-ink text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                {(r.vehicleNumber || 'V').slice(0, 2).toUpperCase()}
              </span>
            )}
            <span className="font-mono text-xs font-semibold text-heading">{r.vehicleNumber}</span>
          </div>
        );
      },
    },
    {
      key: 'spec',
      header: 'Type & Brand',
      render: (r) =>
        [r.brandName, r.modelName, r.typeName]
          .filter(Boolean)
          .join(' • ') || t('Registered Asset'),
    },
    {
      key: 'fuel',
      header: 'Fuel',
      render: (r) => r.fuelName || '-',
    },
    {
      key: 'odo',
      header: 'Meter Reading',
      render: (r) => (
        <span className="tabular-nums font-medium">
          {r.currentKilometers != null ? `${r.currentKilometers.toLocaleString()} ${t('km/hr')}` : '-'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge translate color={getAssetStatusBadgeColor(r.vehicleStatus)}>
          {r.vehicleStatusLabel || AssetStatus[r.vehicleStatus]}
        </Badge>
      ),
    },
  ];

  const expenseColumns: ColumnDef<ExpenseDto>[] = [
    {
      key: 'title',
      header: 'Expense Title',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          {r.billImageUrl ? (
            <TableImageThumb
              size="sm"
              images={[{ label: 'Bill / Receipt Image', url: r.billImageUrl }]}
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-orange/15 text-orange-text text-[11px] font-bold inline-flex items-center justify-center shrink-0">
              ₹
            </span>
          )}
          <span className="font-medium text-heading">{r.title}</span>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Category / Vehicle',
      render: (r) => (
        <Badge color={r.isForVehicle ? 'amber' : 'info'}>
          {r.vehicleNumber || r.categoryName || t('General')}
        </Badge>
      ),
    },
    {
      key: 'mode',
      header: 'Payment Mode',
      render: (r) => t(r.paymentMode),
    },
    {
      key: 'date',
      header: 'Date',
      render: (r) => <span className="tabular-nums">{r.expenseDate}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (r) => (
        <span className="font-semibold text-danger-text tabular-nums">
          {formatCurrency(r.amount)}
        </span>
      ),
    },
  ];

  const maintenanceColumns: ColumnDef<VehicleMaintenanceRecordDto>[] = [
    {
      key: 'veh',
      header: 'Vehicle',
      render: (r) => (
        <div className="flex items-center gap-2">
          <TableImageThumb
            size="sm"
            images={[{ label: 'Service Invoice', url: r.invoiceUrl }]}
          />
          <span className="font-mono text-xs font-semibold text-heading">
            {r.vehicleNumber || `#${r.vehicleId}`}
          </span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Service Type',
      render: (r) => (
        <Badge color="amber">{r.maintenanceName || `#${r.maintenanceTypeId}`}</Badge>
      ),
    },
    {
      key: 'provider',
      header: 'Service Provider',
      render: (r) => r.serviceProviderName || r.servicePerformedBy || t('Internal Service'),
    },
    {
      key: 'date',
      header: 'Service Date',
      render: (r) => <span className="tabular-nums">{r.serviceDate}</span>,
    },
    {
      key: 'reading',
      header: 'Service / Next',
      render: (r) => (
        <span className="tabular-nums text-xs">
          {r.serviceReading ?? '-'}
          {r.nextServiceReading != null ? ` → ${r.nextServiceReading}` : ''}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Screen 3 Framed Header + Left-Tab KPI Strip */}
      <section className="bg-surface border border-line rounded-xl p-4 sm:p-5 shadow-card space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-line">
          <div className="min-w-0 space-y-1">
            <h1 className="trams-page-title">
              {t('Welcome back')}, {user?.name || t('Operator')}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-secondary">
              <span className="inline-flex items-center gap-1.5 font-medium text-accent-text">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>{tenantLabel}</span>
                {user?.tenantCode && activeTenantId !== 0 && (
                  <span className="font-mono text-secondary">• {user.tenantCode}</span>
                )}
              </span>
              <span className="text-line-strong">|</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{formattedToday}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={ROUTES.VEHICLES}
              className="inline-flex items-center justify-center text-center font-semibold leading-snug rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-accent border border-line bg-surface text-ink hover:bg-elevated hover:border-line-strong min-h-[34px] px-3 py-1.5 text-[13px] gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" />
              {t('Vehicles')}
            </Link>
            <Link
              to={ROUTES.EXPENSES}
              className="inline-flex items-center justify-center text-center font-semibold leading-snug rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-accent border border-line bg-surface text-ink hover:bg-elevated hover:border-line-strong min-h-[34px] px-3 py-1.5 text-[13px] gap-1.5"
            >
              <Receipt className="w-3.5 h-3.5" />
              {t('Record Expense')}
            </Link>
            <Link
              to={ROUTES.JOBS}
              className="inline-flex items-center justify-center text-center font-semibold leading-snug rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-accent bg-accent text-accent-ink hover:bg-accent-hover min-h-[34px] px-3 py-1.5 text-[13px] gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Create Job')}
            </Link>
          </div>
        </div>

        {/* 4-Col Screen-3 Compact Left-Tab KPI Strip */}
        {loadingSummary ? (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
            aria-label={t('Loading...')}
          >
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="relative overflow-hidden bg-surface border border-line rounded-xl px-4 py-4 animate-pulse flex items-center gap-3.5"
              >
                <div className="w-10 h-10 rounded-lg bg-subtle shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-24 rounded bg-subtle" />
                  <div className="h-6 w-28 rounded bg-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Fleet Vehicles"
              value={summary?.totalVehicles ?? 0}
              icon={<Truck className="w-5 h-5" />}
              accent="emerald"
              subtext={
                <>
                  {summary?.activeDrivers ?? 0} {t('active drivers/operators')}
                </>
              }
            />
            <StatCard
              label="Total Jobs Revenue"
              value={formatCurrency(summary?.totalJobRevenue)}
              icon={<IndianRupee className="w-5 h-5" />}
              accent="blue"
              subtext={
                <>
                  {summary?.totalJobs ?? 0} {t('total jobs executed')}
                </>
              }
            />
            <StatCard
              label="Collected Payments"
              value={formatCurrency(summary?.totalCollectedPayments)}
              icon={<Wallet className="w-5 h-5" />}
              accent="orange"
              badgeText={`${collectionPct}%`}
              subtext={
                <>
                  {t('Pending')}: {formatCurrency(summary?.pendingReceivables)}
                </>
              }
            />
            <StatCard
              label="Operating Balance"
              value={formatCurrency(summary?.netOperatingBalance)}
              icon={<TrendingUp className="w-5 h-5" />}
              accent={(summary?.netOperatingBalance ?? 0) >= 0 ? 'warning' : 'danger'}
              badgeText={(summary?.netOperatingBalance ?? 0) >= 0 ? 'Surplus' : 'Deficit'}
              subtext={
                <>
                  {t('Expenses')}: {formatCurrency(summary?.totalExpenses)}
                </>
              }
            />
          </div>
        )}
      </section>

      {/* Screen 6 Asymmetric 8 + 4 Bento Section */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left 8 Cols: Recent Dispatch Timeline + Embedded Orange-Border Financial Summary Card */}
        <section className="xl:col-span-8 bg-surface border border-line rounded-xl shadow-card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
            <div className="flex items-center gap-2 min-w-0">
              <ClipboardList className="w-4 h-4 text-heading shrink-0" />
              <h2 className="text-[15px] font-semibold text-heading truncate">
                {t('Recent Dispatch Activity')}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={ROUTES.REPORTS}
                className="text-xs font-medium text-secondary hover:text-heading transition-colors"
              >
                {t('Full reports')}
              </Link>
              <Link
                to={ROUTES.JOBS}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors"
              >
                <Eye className="w-3 h-3" />
                {t('View All')}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start flex-1">
            {/* Screen-6 Style Vertical Timeline of Latest Jobs */}
            <div className="md:col-span-7">
              {recentJobs.loading ? (
                <Spinner label="Loading recent jobs..." />
              ) : (recentJobs.data?.items.length ?? 0) === 0 ? (
                <EmptyState
                  title="No jobs recorded yet"
                  description="Create a dispatch job to track readings, waiting charges, and customer billing."
                  action={
                    <Link
                      to={ROUTES.JOBS}
                      className="inline-flex items-center justify-center text-center font-semibold leading-snug rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-accent border border-line bg-surface text-ink hover:bg-elevated hover:border-line-strong min-h-[34px] px-3 py-1.5 text-[13px] gap-1.5"
                    >
                      {t('Create Job')}
                    </Link>
                  }
                />
              ) : (
                <div className="relative pl-6 space-y-4 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-line">
                  {recentJobs.data?.items.map((j) => {
                    const isDone = j.jobStatus === 3;
                    const isCancelled = j.jobStatus === 4;
                    return (
                      <div key={j.jobId} className="relative flex items-start gap-3">
                        <span
                          className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 border-surface inline-flex items-center justify-center shrink-0 ${isDone
                              ? 'bg-success text-white'
                              : isCancelled
                                ? 'bg-danger text-white'
                                : 'bg-orange text-white'
                            }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                        </span>

                        <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-2 pb-1">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold font-mono ${isDone
                                    ? 'bg-success/10 text-success-text'
                                    : isCancelled
                                      ? 'bg-danger/10 text-danger-text'
                                      : 'bg-orange/10 text-orange-text'
                                  }`}
                              >
                                {j.jobKey}
                              </span>
                              <span className="text-[13px] font-semibold text-heading truncate">
                                {j.vehicleSummary || t('Vehicle Job')}
                              </span>
                            </div>
                            <p className="text-xs text-secondary truncate">
                              {j.customerName ? `${t('Client')}: ${j.customerName} • ` : ''}
                              {formatDateTime(j.createdAt)}
                            </p>
                          </div>

                          <div className="text-right tabular-nums shrink-0">
                            <p className="text-[13px] font-bold text-heading">
                              {formatCurrency(j.totalAmount)}
                            </p>
                            {j.additionalAmount > 0 && (
                              <p className="text-[11px] text-warning-text">
                                +{formatCurrency(j.additionalAmount)} {t('waiting')}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Screen-6 Embedded Warm-Border Summary Box */}
            <div className="md:col-span-5">
              <div className="rounded-xl bg-orange/[0.04] border border-orange/25 border-l-[3px] border-l-orange p-4 space-y-3">
                <p className="text-sm font-medium text-heading">
                  <span className="font-semibold text-orange-text">{t('Financial Health')}</span>
                  {' — '}
                  {t('Summary')}
                </p>

                <div className="divide-y divide-line/80 text-[13px] tabular-nums">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-secondary">{t('Payment Collection Rate')}</span>
                    <span className="font-bold text-success-text">{collectionPct}%</span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-secondary">{t('Pending Receivables')}</span>
                    <span className="font-semibold text-orange-text">
                      {formatCurrency(summary?.pendingReceivables)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-secondary">{t('Expense-to-Revenue Ratio')}</span>
                    <span className="font-bold text-warning-text">{expensePct}%</span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-secondary">{t('Active Drivers')}</span>
                    <span className="font-semibold text-heading">
                      {summary?.activeDrivers ?? 0}
                    </span>
                  </div>
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <span className="text-secondary">{t('Maintenance Records')}</span>
                    <span className="font-semibold text-heading">
                      {summary?.maintenanceRecordsCount ?? 0}
                    </span>
                  </div>
                </div>

                {/* Slim Progress Indicators */}
                <div className="space-y-2 pt-1">
                  <div className="h-1.5 w-full rounded-full bg-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-success transition-all duration-500"
                      style={{ width: `${collectionPct}%` }}
                    />
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-orange transition-all duration-500"
                      style={{ width: `${expensePct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right 4 Cols: Screen-6 Styled Card (Icon + Title + View All & + Add Pills) */}
        <section className="xl:col-span-4 bg-surface border border-line rounded-xl shadow-card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
            <div className="flex items-center gap-2 min-w-0">
              <Receipt className="w-4 h-4 text-heading shrink-0" />
              <h2 className="text-[15px] font-semibold text-heading truncate">
                {t('Expense Breakdown')}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to={ROUTES.EXPENSES}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors"
              >
                <Eye className="w-3 h-3" />
                {t('View All')}
              </Link>
              <Link
                to={ROUTES.EXPENSES}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning text-obsidian text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3 h-3" />
                {t('Add')}
              </Link>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {loadingSummary ? (
              <Spinner label="Loading expense analytics..." />
            ) : !hasExpenseChartData ? (
              <EmptyState
                title="No expense breakdown available"
                description="Record categorized fleet or operational expenses to visualize cost distribution."
              />
            ) : (
              <ExpenseDonutChart
                categories={sortedCategories}
                totalAmount={totalCategorySpend}
                totalCount={expenseSummary?.totalCount ?? 0}
              />
            )}
          </div>

          <div className="pt-3 border-t border-line grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 text-xs">
            <Link
              to={ROUTES.DRIVERS}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-elevated border border-line hover:border-accent-border transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-accent-text shrink-0" />
              <span className="font-medium text-heading truncate">{t('Drivers')}</span>
            </Link>
            <Link
              to={ROUTES.AUDIT_LOGS}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-elevated border border-line hover:border-accent-border transition-colors"
            >
              <Wrench className="w-3.5 h-3.5 text-orange-text shrink-0" />
              <span className="font-medium text-heading truncate">{t('System Logs')}</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Bottom Full-Width Screen-6 Records Table Card (Fleet / Expenses / Maintenance) */}
      <section
        ref={recordsSectionRef}
        className="bg-surface border border-line rounded-xl shadow-card overflow-x-clip"
      >
        <div
          ref={recordsHeaderRef}
          style={canStickRecordsHeader ? { top: 'var(--trams-header-h, 56px)' } : undefined}
          className={`px-4 sm:px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-surface rounded-t-[11px] ${canStickRecordsHeader ? 'sticky z-[13]' : ''
            }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-heading shrink-0" />
            <h2 className="text-[15px] font-semibold text-heading">
              {t('Operations & Fleet Records')}
            </h2>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-elevated border border-line max-w-full w-full sm:w-auto">
            {(
              [
                { key: 'fleet', label: 'Fleet Roster', count: fleetVehicles.data?.totalCount },
                { key: 'expenses', label: 'Recent Expenses', count: recentExpenses.data?.totalCount },
                { key: 'maintenance', label: 'Maintenance Logs', count: recentMaintenance.data?.totalCount },
              ] as const
            ).map((opt) => {
              const active = activityTab === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setActivityTab(opt.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${active
                      ? 'bg-accent text-accent-ink font-semibold'
                      : 'text-secondary hover:text-heading hover:bg-surface'
                    }`}
                >
                  <span>{t(opt.label)}</span>
                  {opt.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums ${active ? 'bg-accent-ink/15 text-accent-ink' : 'bg-subtle text-secondary'
                        }`}
                    >
                      {opt.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {activityTab === 'fleet' && (
          <DataTable
            flat
            variant="embedded"
            selectedRowKey={inspectingVehicle?.vehicleId ?? null}
            onRowClick={(row) => setInspectingVehicle(row)}
            data={fleetVehicles.data}
            columns={fleetColumns}
            rowKey={(r) => r.vehicleId}
            loading={fleetVehicles.loading}
            pageNumber={fleetVehicles.pageNumber}
            pageSize={fleetVehicles.pageSize}
            search={fleetVehicles.search}
            searchPlaceholder="Search vehicles..."
            onSearchChange={fleetVehicles.handleSearchChange}
            onPageChange={fleetVehicles.setPageNumber}
            onPageSizeChange={fleetVehicles.handlePageSizeChange}
          />
        )}

        {activityTab === 'expenses' && (
          <DataTable
            flat
            variant="embedded"
            selectedRowKey={inspectingExpense?.expenseId ?? null}
            onRowClick={(row) => setInspectingExpense(row)}
            data={recentExpenses.data}
            columns={expenseColumns}
            rowKey={(r) => r.expenseId}
            loading={recentExpenses.loading}
            pageNumber={recentExpenses.pageNumber}
            pageSize={recentExpenses.pageSize}
            search={recentExpenses.search}
            searchPlaceholder="Search expenses..."
            onSearchChange={recentExpenses.handleSearchChange}
            onPageChange={recentExpenses.setPageNumber}
            onPageSizeChange={recentExpenses.handlePageSizeChange}
          />
        )}

        {activityTab === 'maintenance' && (
          <DataTable
            flat
            variant="embedded"
            selectedRowKey={inspectingMaintenance?.vehicleMaintenanceRecordId ?? null}
            onRowClick={(row) => setInspectingMaintenance(row)}
            data={recentMaintenance.data}
            columns={maintenanceColumns}
            rowKey={(r) => r.vehicleMaintenanceRecordId}
            loading={recentMaintenance.loading}
            pageNumber={recentMaintenance.pageNumber}
            pageSize={recentMaintenance.pageSize}
            search={recentMaintenance.search}
            searchPlaceholder="Search maintenance logs..."
            onSearchChange={recentMaintenance.handleSearchChange}
            onPageChange={recentMaintenance.setPageNumber}
            onPageSizeChange={recentMaintenance.handlePageSizeChange}
          />
        )}
      </section>

      <RecordDetailModal
        isOpen={Boolean(inspectingVehicle)}
        onClose={() => setInspectingVehicle(null)}
        title="Vehicle Details"
        profile={
          inspectingVehicle
            ? {
                modalTitle: 'Vehicle Details',
                initials: (inspectingVehicle.vehicleNumber || 'VH').slice(0, 2).toUpperCase(),
                avatarUrl: inspectingVehicle.imageUrl,
                title: inspectingVehicle.vehicleNumber,
                subtitle:
                  [inspectingVehicle.brandName, inspectingVehicle.modelName, inspectingVehicle.typeName]
                    .filter(Boolean)
                    .join(' • ') || t('Registered Asset'),
                statusText:
                  inspectingVehicle.vehicleStatusLabel ||
                  AssetStatus[inspectingVehicle.vehicleStatus],
                statusColor: getAssetStatusBadgeColor(inspectingVehicle.vehicleStatus),
                sections: [
                  {
                    title: 'Asset Specification',
                    icon: <Truck className="w-4 h-4" />,
                    fields: [
                      { label: 'Vehicle Number', value: <span className="font-mono">{inspectingVehicle.vehicleNumber}</span> },
                      { label: 'Vehicle Type', value: inspectingVehicle.typeName || '-' },
                      { label: 'Brand', value: inspectingVehicle.brandName || '-' },
                      { label: 'Model Name', value: inspectingVehicle.modelName || '-' },
                      { label: 'Fuel Type', value: inspectingVehicle.fuelName || '-' },
                      {
                        label: 'Current KM / Hours',
                        value:
                          inspectingVehicle.currentKilometers != null
                            ? `${inspectingVehicle.currentKilometers}`
                            : '-',
                      },
                    ],
                    note: inspectingVehicle.description || undefined,
                  },
                ],
                images: [
                  { label: 'Vehicle Photo', url: inspectingVehicle.imageUrl },
                  { label: 'RC Book', url: inspectingVehicle.rcBookUrl },
                  { label: 'Insurance', url: inspectingVehicle.insuranceUrl },
                  { label: 'Fitness Certificate', url: inspectingVehicle.fitnessCertUrl },
                  { label: 'Permit', url: inspectingVehicle.permitUrl },
                ],
              }
            : null
        }
      />

      <RecordDetailModal
        isOpen={Boolean(inspectingExpense)}
        onClose={() => setInspectingExpense(null)}
        title="Expense Details"
        profile={
          inspectingExpense
            ? {
                modalTitle: 'Expense Details',
                initials: (inspectingExpense.categoryName || inspectingExpense.title || 'EX')
                  .slice(0, 2)
                  .toUpperCase(),
                title: inspectingExpense.title,
                subtitle: inspectingExpense.categoryName || `#${inspectingExpense.expenseCategoryId}`,
                statusText: formatCurrency(inspectingExpense.amount),
                statusColor: 'amber',
                sections: [
                  {
                    title: 'Expense Voucher',
                    icon: <Receipt className="w-4 h-4" />,
                    fields: [
                      { label: 'Category', value: inspectingExpense.categoryName || `#${inspectingExpense.expenseCategoryId}` },
                      { label: 'Scope', value: inspectingExpense.vehicleNumber || inspectingExpense.implementCode || t('General') },
                      { label: 'Date', value: inspectingExpense.expenseDate },
                      { label: 'Payment Mode', value: inspectingExpense.paymentMode },
                      { label: 'Vendor Name', value: inspectingExpense.vendorName || '-' },
                      { label: 'Bill Number', value: inspectingExpense.billNumber || '-' },
                    ],
                    note: inspectingExpense.description || undefined,
                  },
                ],
                images: [{ label: 'Bill / Receipt Image', url: inspectingExpense.billImageUrl }],
              }
            : null
        }
      />

      <RecordDetailModal
        isOpen={Boolean(inspectingMaintenance)}
        onClose={() => setInspectingMaintenance(null)}
        title="Maintenance Record Details"
        profile={
          inspectingMaintenance
            ? {
                modalTitle: 'Maintenance Record Details',
                initials: 'MN',
                title:
                  inspectingMaintenance.implementCode ||
                  inspectingMaintenance.vehicleNumber ||
                  `#${inspectingMaintenance.vehicleMaintenanceRecordId}`,
                subtitle:
                  inspectingMaintenance.maintenanceName ||
                  `#${inspectingMaintenance.maintenanceTypeId}`,
                statusText: inspectingMaintenance.serviceDate,
                statusColor: 'amber',
                sections: [
                  {
                    title: 'Service Details',
                    icon: <Wrench className="w-4 h-4" />,
                    fields: [
                      {
                        label: 'Vehicle / Implement',
                        value:
                          inspectingMaintenance.implementCode ||
                          inspectingMaintenance.vehicleNumber ||
                          '-',
                      },
                      {
                        label: 'Service Type',
                        value:
                          inspectingMaintenance.maintenanceName ||
                          `#${inspectingMaintenance.maintenanceTypeId}`,
                      },
                      { label: 'Service Date', value: inspectingMaintenance.serviceDate },
                      { label: 'Service Reading', value: inspectingMaintenance.serviceReading ?? '-' },
                      { label: 'Next Service Reading', value: inspectingMaintenance.nextServiceReading ?? '-' },
                      {
                        label: 'Performed By / Provider',
                        value:
                          inspectingMaintenance.servicePerformedBy ||
                          inspectingMaintenance.serviceProviderName ||
                          '-',
                      },
                    ],
                    note: inspectingMaintenance.description || undefined,
                  },
                ],
                images: [{ label: 'Service Invoice', url: inspectingMaintenance.invoiceUrl }],
              }
            : null
        }
      />
    </div>
  );
};
