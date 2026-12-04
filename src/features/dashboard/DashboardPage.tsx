import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  ClipboardList,
  Plus,
  Receipt,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '@/components/common';
import { Badge, Button, Card, StatCard } from '@/components/ui';
import { Spinner } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { expensesService, jobsService, reportsService } from '@/services/modules.service';
import { DashboardSummaryDto, ExpenseDto, ExpenseSummaryDto, JobDto } from '@/types';
import { extractErrorMessage, formatCurrency, formatDateTime } from '@/utils';
import { useAuth, usePaginatedResource, useTranslation } from '@/hooks';
import { useToastStore } from '@/store';

const categoryBarColors = [
  'bg-indigo-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-slate-500',
];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const toastError = useToastStore((s) => s.error);
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [expenseSummary, setExpenseSummary] = useState<ExpenseSummaryDto | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const recentJobs = usePaginatedResource<JobDto>(jobsService.getAll, undefined, 5);
  const recentExpenses = usePaginatedResource<ExpenseDto>(expensesService.getAll, undefined, 5);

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
  const maxCategoryAmount = sortedCategories[0]?.totalAmount || 1;
  const totalCategorySpend = expenseSummary?.totalAmount || totalExpenses || 1;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={user?.tenantCode ? `${t('Tenant')}: ${user.tenantCode}` : 'Live Fleet Overview'}
        title={`${t('Welcome back')}, ${user?.name || t('Operator')}`}
        description={`${t('Real-time fleet operations, billing receivables, and maintenance insights for')} ${user?.tenantName || t('your organization')}.`}
        actions={
          <>
            <Link to={ROUTES.JOBS}>
              <Button size="sm">
                <Plus className="w-3.5 h-3.5" />
                Manage Jobs
              </Button>
            </Link>
            <Link to={ROUTES.EXPENSES}>
              <Button variant="outline" size="sm">
                <Receipt className="w-3.5 h-3.5" />
                Record Expense
              </Button>
            </Link>
          </>
        }
      />

      {loadingSummary ? (
        <Spinner label="Loading KPI metrics..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Fleet Vehicles"
            value={summary?.totalVehicles ?? 0}
            icon={<Truck className="w-5 h-5" />}
            accent="indigo"
            subtext={`${summary?.activeDrivers ?? 0} ${t('active drivers/operators')}`}
          />
          <StatCard
            label="Total Jobs Revenue"
            value={formatCurrency(summary?.totalJobRevenue)}
            icon={<ClipboardList className="w-5 h-5" />}
            accent="emerald"
            subtext={`${summary?.totalJobs ?? 0} ${t('total jobs executed')}`}
          />
          <StatCard
            label="Collected Payments"
            value={formatCurrency(summary?.totalCollectedPayments)}
            icon={<Wallet className="w-5 h-5" />}
            accent="blue"
            subtext={`${t('Pending')}: ${formatCurrency(summary?.pendingReceivables)}`}
          />
          <StatCard
            label="Operating Balance"
            value={formatCurrency(summary?.netOperatingBalance)}
            icon={<TrendingUp className="w-5 h-5" />}
            accent={(summary?.netOperatingBalance ?? 0) >= 0 ? 'emerald' : 'rose'}
            subtext={`${t('Expenses')}: ${formatCurrency(summary?.totalExpenses)}`}
          />
        </div>
      )}

      {/* Financial Health & Expense Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card
          className="xl:col-span-5"
          title="Receivable & Margin Health"
          subtitle="Collection realization & operating spend share"
          action={
            <Link
              to={ROUTES.REPORTS}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              {t('Full reports')}
            </Link>
          }
        >
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">{t('Payment Collection Rate')}</span>
                <span className="font-semibold text-emerald-700 tabular-nums">{collectionPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                  style={{ width: `${collectionPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5 tabular-nums">
                <span>{t('Collected')}: {formatCurrency(totalCollected)}</span>
                <span>{t('Pending')}: {formatCurrency(summary?.pendingReceivables)}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">{t('Expense-to-Revenue Ratio')}</span>
                <span className="font-semibold text-amber-700 tabular-nums">{expensePct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
                  style={{ width: `${expensePct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5 tabular-nums">
                <span>{t('Expenses')}: {formatCurrency(totalExpenses)}</span>
                <span>{t('Net')}: {formatCurrency(summary?.netOperatingBalance)}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center tabular-nums">
              <div className="rounded-xl bg-slate-50 p-2.5">
                <p className="text-[11px] text-slate-500">{t('Total Jobs')}</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{summary?.totalJobs ?? 0}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <p className="text-[11px] text-slate-500">{t('Active Drivers')}</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{summary?.activeDrivers ?? 0}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <p className="text-[11px] text-slate-500">{t('Maintenance')}</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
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
            expenseSummary
              ? `${expenseSummary.totalCount} ${t('categorized entries totaling')} ${formatCurrency(expenseSummary.totalAmount)}`
              : 'Live spend distribution across cost centers'
          }
          action={
            <Link
              to={ROUTES.EXPENSES}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              {t('Inspect expenses')}
            </Link>
          }
        >
          {sortedCategories.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs text-slate-500">
                {t('No categorized expenses recorded yet for this organization.')}
              </p>
              <Link
                to={ROUTES.EXPENSES}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                {t('Add first expense')} <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {sortedCategories.map((cat, idx) => {
                const widthPct = Math.max(4, Math.round((cat.totalAmount / maxCategoryAmount) * 100));
                const sharePct = Math.round((cat.totalAmount / totalCategorySpend) * 100);
                const barColor = categoryBarColors[idx % categoryBarColors.length];
                return (
                  <div key={cat.expenseCategoryId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${barColor}`} />
                        <span className="font-medium text-slate-800 truncate">{t(cat.categoryName)}</span>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          ({cat.count})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(cat.totalAmount)}
                        </span>
                        <span className="text-[11px] text-slate-400 w-9 text-right">{sharePct}%</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Activity Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Recent Jobs"
          subtitle="Latest vehicle assignments and billing totals"
          action={
            <Link
              to={ROUTES.JOBS}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              {t('View all')}
            </Link>
          }
        >
          {recentJobs.loading ? (
            <Spinner />
          ) : (recentJobs.data?.items.length ?? 0) === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">{t('No jobs recorded yet.')}</p>
          ) : (
            <div className="divide-y divide-slate-100 -mx-5 px-5">
              {recentJobs.data?.items.map((j) => (
                <div
                  key={j.jobId}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900">{j.jobKey}</span>
                      <Badge color="indigo">{j.vehicleNumber || `#${j.vehicleId}`}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {t('Driver')}: {j.driverName ? t(j.driverName) : `#${j.driverId}`} • {formatDateTime(j.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatCurrency(j.totalAmount)}
                    </p>
                    {j.waitingTotalAmount > 0 && (
                      <p className="text-[11px] text-amber-600">
                        +{formatCurrency(j.waitingTotalAmount)} {t('waiting')}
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
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              {t('View all')}
            </Link>
          }
        >
          {recentExpenses.loading ? (
            <Spinner />
          ) : (recentExpenses.data?.items.length ?? 0) === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">{t('No expenses recorded yet.')}</p>
          ) : (
            <div className="divide-y divide-slate-100 -mx-5 px-5">
              {recentExpenses.data?.items.map((ex) => (
                <div
                  key={ex.expenseId}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">{t(ex.title)}</span>
                      <Badge color={ex.isForVehicle ? 'amber' : 'slate'}>
                        {ex.vehicleNumber || ex.categoryName || 'General'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t(ex.paymentMode)} • {ex.expenseDate}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-rose-600 tabular-nums shrink-0">
                    {formatCurrency(ex.amount)}
                  </p>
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
          className="group bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-300 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200/70 shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 tabular-nums">
                {t('Maintenance Records')} ({summary?.maintenanceRecordsCount ?? 0})
              </p>
              <p className="text-xs text-slate-500 truncate">
                {t('Track vehicle servicing & next reading alerts')}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
        </Link>

        <Link
          to={ROUTES.DRIVERS}
          className="group bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-300 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-200/70 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 tabular-nums">
                {t('Drivers & Operators')} ({summary?.activeDrivers ?? 0})
              </p>
              <p className="text-xs text-slate-500 truncate">
                {t('Manage licenses, specializations & payroll')}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
        </Link>

        <Link
          to={ROUTES.AUDIT_LOGS}
          className="group bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-300 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/70 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">{t('Audit Trail & Error Logs')}</p>
              <p className="text-xs text-slate-500 truncate">
                {t('Inspect table changes, login history & errors')}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
        </Link>
      </div>
    </div>
  );
};
