import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  IndianRupee,
  Plus,
  Receipt,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { Badge, Button, Card, StatCard } from '@/components/ui';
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
import { extractErrorMessage, formatCurrency, formatDateTime } from '@/utils';
import { useAuth, usePaginatedResource, useTranslation } from '@/hooks';
import { useToastStore } from '@/store';
import { ExpenseDonutChart } from './components/ExpenseDonutChart';

export const DashboardPage: React.FC = () => {
  const { user, activeTenantId } = useAuth();
  const { language, t } = useTranslation();
  const toastError = useToastStore((s) => s.error);
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [expenseSummary, setExpenseSummary] = useState<ExpenseSummaryDto | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const recentJobs = usePaginatedResource<JobDto>(jobsService.getAll, undefined, 5);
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

  const sortedCategories = [...(expenseSummary?.byCategory ?? [])]
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 6);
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

  return (
    <div className="space-y-6">
      {/* Executive Welcome & Context Header */}
      <section className="bg-surface border border-line rounded-2xl p-4 sm:p-6 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-soft text-accent-text border border-accent-border font-semibold max-w-full">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span className="break-words">{tenantLabel}</span>
                {user?.tenantCode && activeTenantId !== 0 && (
                  <span className="font-mono opacity-80">• {user.tenantCode}</span>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-elevated text-secondary border border-line font-medium">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{formattedToday}</span>
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              {t('Welcome back')}, {user?.name || t('Operator')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to={ROUTES.VEHICLES}>
              <Button variant="outline" size="sm">
                <Truck className="w-3.5 h-3.5" />
                Fleet Registry
              </Button>
            </Link>
            <Link to={ROUTES.EXPENSES}>
              <Button variant="outline" size="sm">
                <Receipt className="w-3.5 h-3.5" />
                Record Expense
              </Button>
            </Link>
            <Link to={ROUTES.JOBS}>
              <Button size="sm">
                <Plus className="w-3.5 h-3.5" />
                Manage Jobs
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Section */}
      {loadingSummary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label={t('Loading...')}>
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="relative overflow-hidden bg-surface border border-line rounded-2xl p-5 shadow-card animate-pulse"
            >
              <span className="absolute inset-x-0 top-0 h-[3px] bg-line" />
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="h-3 w-24 rounded bg-subtle" />
                  <div className="h-7 w-28 rounded bg-subtle" />
                </div>
                <div className="w-10 h-10 rounded-xl bg-subtle shrink-0" />
              </div>
              <div className="mt-4 pt-2.5 border-t border-line/70">
                <div className="h-3 w-36 rounded bg-subtle" />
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
            accent="lime"
            subtext={
              <>
                {summary?.activeDrivers ?? 0} {t('active drivers/operators')}
              </>
            }
            badgeText="Assets"
          />
          <StatCard
            label="Total Jobs Revenue"
            value={formatCurrency(summary?.totalJobRevenue)}
            icon={<IndianRupee className="w-5 h-5" />}
            accent="emerald"
            subtext={
              <>
                {summary?.totalJobs ?? 0} {t('total jobs executed')}
              </>
            }
            badgeText="Revenue"
          />
          <StatCard
            label="Collected Payments"
            value={formatCurrency(summary?.totalCollectedPayments)}
            icon={<Wallet className="w-5 h-5" />}
            accent="info"
            subtext={
              <>
                {t('Pending')}: {formatCurrency(summary?.pendingReceivables)}
              </>
            }
            badgeText={`${collectionPct}%`}
          />
          <StatCard
            label="Operating Balance"
            value={formatCurrency(summary?.netOperatingBalance)}
            icon={<TrendingUp className="w-5 h-5" />}
            accent={(summary?.netOperatingBalance ?? 0) >= 0 ? 'warning' : 'danger'}
            subtext={
              <>
                {t('Expenses')}: {formatCurrency(summary?.totalExpenses)}
              </>
            }
            badgeText={(summary?.netOperatingBalance ?? 0) >= 0 ? 'Surplus' : 'Deficit'}
          />
        </div>
      )}

      {/* Analytics Section */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card
          className="xl:col-span-5"
          title="Receivable & Margin Health"
          subtitle="Collection realization & operating spend share"
          action={
            <Link
              to={ROUTES.REPORTS}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t('Full reports')}
            </Link>
          }
        >
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-ink">{t('Payment Collection Rate')}</span>
                <span className="font-bold text-success tabular-nums">{collectionPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-success transition-all duration-500"
                  style={{ width: `${collectionPct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-secondary mt-1.5 tabular-nums">
                <span>
                  {t('Collected')}: {formatCurrency(totalCollected)}
                </span>
                <span>
                  {t('Pending')}: {formatCurrency(summary?.pendingReceivables)}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-ink">{t('Expense-to-Revenue Ratio')}</span>
                <span className="font-bold text-warning tabular-nums">{expensePct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-warning transition-all duration-500"
                  style={{ width: `${expensePct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-secondary mt-1.5 tabular-nums">
                <span>
                  {t('Expenses')}: {formatCurrency(totalExpenses)}
                </span>
                <span>
                  {t('Net')}: {formatCurrency(summary?.netOperatingBalance)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 min-[480px]:grid-cols-3 gap-2 sm:gap-2.5 pt-3 border-t border-line text-center tabular-nums">
              <div className="rounded-xl bg-elevated border border-line p-2.5 sm:p-3 min-w-0">
                <p className="text-[11px] text-secondary break-words">{t('Total Jobs')}</p>
                <p className="text-base font-bold text-ink mt-0.5">{summary?.totalJobs ?? 0}</p>
              </div>
              <div className="rounded-xl bg-elevated border border-line p-2.5 sm:p-3 min-w-0">
                <p className="text-[11px] text-secondary break-words">{t('Active Drivers')}</p>
                <p className="text-base font-bold text-ink mt-0.5">{summary?.activeDrivers ?? 0}</p>
              </div>
              <div className="rounded-xl bg-elevated border border-line p-2.5 sm:p-3 min-w-0">
                <p className="text-[11px] text-secondary break-words">{t('Maintenance')}</p>
                <p className="text-base font-bold text-ink mt-0.5">
                  {summary?.maintenanceRecordsCount ?? 0}
                </p>
              </div>
            </div>
          </div>
        </Card>

        <Card
          className="xl:col-span-7"
          title="Expense Category Breakdown"
          subtitle={
            expenseSummary ? (
              <>
                {expenseSummary.totalCount} {t('categorized entries totaling')}{' '}
                {formatCurrency(expenseSummary.totalAmount)}
              </>
            ) : (
              'Live spend distribution across cost centers'
            )
          }
          action={
            <Link
              to={ROUTES.EXPENSES}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t('Inspect expenses')}
            </Link>
          }
        >
          {loadingSummary ? (
            <Spinner label="Loading expense analytics..." />
          ) : !hasExpenseChartData ? (
            <EmptyState
              title="No expense breakdown available"
              description="Record categorized fleet or operational expenses to visualize cost distribution."
              action={
                <Link to={ROUTES.EXPENSES}>
                  <Button size="sm">
                    <Plus className="w-3.5 h-3.5" />
                    Add First Expense
                  </Button>
                </Link>
              }
            />
          ) : (
            <ExpenseDonutChart
              categories={sortedCategories}
              totalAmount={totalCategorySpend}
              totalCount={expenseSummary?.totalCount ?? 0}
            />
          )}
        </Card>
      </div>

      {/* Recent Jobs & Recent Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Recent Jobs"
          subtitle="Latest vehicle assignments and billing totals"
          action={
            <Link
              to={ROUTES.JOBS}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t('View all')}
            </Link>
          }
        >
          {recentJobs.loading ? (
            <Spinner label="Loading recent jobs..." />
          ) : (recentJobs.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No jobs recorded yet"
              description="Create a dispatch job to track readings, waiting charges, and customer billing."
              action={
                <Link to={ROUTES.JOBS}>
                  <Button size="sm" variant="outline">
                    Create Job
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-line -mx-4 sm:-mx-5 px-4 sm:px-5">
              {recentJobs.data?.items.map((j) => (
                <div
                  key={j.jobId}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-accent-soft/45 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-mono text-xs font-semibold text-ink">{j.jobKey}</span>
                      <Badge color="lime">{j.vehicleSummary || '-'}</Badge>
                      <Badge color={j.jobStatus === 3 ? 'green' : j.jobStatus === 4 ? 'red' : 'info'}>
                        {(j.jobStatusLabel || 'Scheduled').replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-secondary mt-0.5 truncate">
                      {j.crewSummary ? `${t('Crew')}: ${j.crewSummary}` : t('Unassigned Crew')}
                      {j.customerName ? ` • ${t('Client')}: ${j.customerName}` : ''} •{' '}
                      {formatDateTime(j.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold text-ink">
                      {formatCurrency(j.totalAmount)}
                    </p>
                    {j.additionalAmount > 0 && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-400">
                        +{formatCurrency(j.additionalAmount)} {t('waiting')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Recent Expenses"
          subtitle="Latest recorded operational and fleet expenses"
          action={
            <Link
              to={ROUTES.EXPENSES}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t('View all')}
            </Link>
          }
        >
          {recentExpenses.loading ? (
            <Spinner label="Loading recent expenses..." />
          ) : (recentExpenses.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No expenses recorded yet"
              description="Log fuel, vendor bills, or general fleet operating costs."
              action={
                <Link to={ROUTES.EXPENSES}>
                  <Button size="sm" variant="outline">
                    Record Expense
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-line -mx-4 sm:-mx-5 px-4 sm:px-5">
              {recentExpenses.data?.items.map((ex) => (
                <div
                  key={ex.expenseId}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-accent-soft/45 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-sm font-medium text-ink break-words">{t(ex.title)}</span>
                      <Badge color={ex.isForVehicle ? 'amber' : 'slate'}>
                        {ex.vehicleNumber || (ex.categoryName ? t(ex.categoryName) : t('General'))}
                      </Badge>
                    </div>
                    <p className="text-xs text-secondary mt-0.5 truncate">
                      {t(ex.paymentMode)} • {ex.expenseDate}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {formatCurrency(ex.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Fleet Activity & Maintenance Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Fleet Activity"
          subtitle="Active vehicle roster, status, and current meter readings"
          action={
            <Link
              to={ROUTES.VEHICLES}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t('Manage fleet')}
            </Link>
          }
        >
          {fleetVehicles.loading ? (
            <Spinner label="Loading fleet activity..." />
          ) : (fleetVehicles.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No fleet vehicles registered"
              description="Add vehicles or machinery to monitor operational availability and meter readings."
              action={
                <Link to={ROUTES.VEHICLES}>
                  <Button size="sm" variant="outline">
                    Add Vehicle
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-line -mx-4 sm:-mx-5 px-4 sm:px-5">
              {fleetVehicles.data?.items.map((v) => {
                const isHealthy =
                  v.vehicleStatus === AssetStatus.Active ||
                  v.vehicleStatus === AssetStatus.Available;
                const isMaintenance = v.vehicleStatus === AssetStatus.Maintenance;
                return (
                  <div
                    key={v.vehicleId}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-accent-soft/45 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="font-mono text-xs font-semibold text-ink">
                          {v.vehicleNumber}
                        </span>
                        <Badge color={isHealthy ? 'lime' : isMaintenance ? 'amber' : 'slate'}>
                          {v.vehicleStatusLabel || AssetStatus[v.vehicleStatus]}
                        </Badge>
                      </div>
                      <p className="text-xs text-secondary mt-0.5 truncate">
                        {[v.brandName, v.modelName, v.typeName ? t(v.typeName) : undefined].filter(Boolean).join(' • ') ||
                          t('Registered Asset')}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-xs font-semibold text-ink">
                        {v.currentKilometers != null ? `${v.currentKilometers.toLocaleString()} ${t('km/hr')}` : '-'}
                      </p>
                      <p className="text-[11px] text-secondary">
                        {v.fuelName ? t(v.fuelName) : '-'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          title="Maintenance Overview"
          subtitle="Recent servicing logs and next reading milestones"
          action={
            <Link
              to={ROUTES.MAINTENANCE}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t('View maintenance')}
            </Link>
          }
        >
          {recentMaintenance.loading ? (
            <Spinner label="Loading maintenance logs..." />
          ) : (recentMaintenance.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No maintenance logs yet"
              description="Log servicing entries to keep vehicle inspections and next reading intervals up to date."
              action={
                <Link to={ROUTES.MAINTENANCE}>
                  <Button size="sm" variant="outline">
                    Log Service
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-line -mx-4 sm:-mx-5 px-4 sm:px-5">
              {recentMaintenance.data?.items.map((m) => (
                <div
                  key={m.vehicleMaintenanceRecordId}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-accent-soft/45 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-mono text-xs font-semibold text-ink">
                        {m.vehicleNumber || `#${m.vehicleId}`}
                      </span>
                      <Badge color="amber">{m.maintenanceName || `#${m.maintenanceTypeId}`}</Badge>
                    </div>
                    <p className="text-xs text-secondary mt-0.5 truncate">
                      {m.serviceProviderName || m.servicePerformedBy || t('Internal Service')} •{' '}
                      {m.serviceDate}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-semibold text-ink">
                      {m.serviceReading != null ? `${t('At')} ${m.serviceReading}` : '-'}
                    </p>
                    {m.nextServiceReading != null && (
                      <p className="text-[11px] text-accent-text font-medium">
                        {t('Next')}: {m.nextServiceReading}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Module Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <Link
          to={ROUTES.MAINTENANCE}
          className="group bg-surface border border-line rounded-2xl p-4 flex items-center justify-between gap-3 shadow-card hover:border-accent-border hover:shadow-card-hover transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-accent-soft text-accent-text ring-1 ring-inset ring-accent-border shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink tabular-nums">
                {t('Maintenance Records')} ({summary?.maintenanceRecordsCount ?? 0})
              </p>
              <p className="text-xs text-secondary truncate">
                {t('Track vehicle servicing & next reading alerts')}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent-text shrink-0 transition-colors" />
        </Link>

        <Link
          to={ROUTES.DRIVERS}
          className="group bg-surface border border-line rounded-2xl p-4 flex items-center justify-between gap-3 shadow-card hover:border-accent-border hover:shadow-card-hover transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-accent-soft text-accent-text ring-1 ring-inset ring-accent-border shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink tabular-nums">
                {t('Drivers & Operators')} ({summary?.activeDrivers ?? 0})
              </p>
              <p className="text-xs text-secondary truncate">
                {t('Manage licenses, specializations & payroll')}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent-text shrink-0 transition-colors" />
        </Link>

        <Link
          to={ROUTES.AUDIT_LOGS}
          className="group bg-surface border border-line rounded-2xl p-4 flex items-center justify-between gap-3 shadow-card hover:border-accent-border hover:shadow-card-hover transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-elevated text-ink ring-1 ring-inset ring-line shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{t('Audit Trail & Error Logs')}</p>
              <p className="text-xs text-secondary truncate">
                {t('Inspect table changes, login history & errors')}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent-text shrink-0 transition-colors" />
        </Link>
      </div>
    </div>
  );
};
