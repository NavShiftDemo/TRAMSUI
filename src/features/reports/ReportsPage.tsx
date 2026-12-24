import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Clock, IndianRupee, TrendingUp, Truck, Users, Wallet } from 'lucide-react';
import { DataTable, FilterToolbarCard, RecordDetailModal } from '@/components/common';
import { Badge, DatePicker, Select, StatCard, Tabs } from '@/components/ui';
import { usePaginatedResource, usePermittedTabs, useTranslation } from '@/hooks';
import { reportsService } from '@/services/modules.service';
import {
  DriverPayrollReportRowDto,
  FinancialReportRowDto,
  VehicleUtilizationReportRowDto,
} from '@/types';
import { exportRowsToCsv, formatCurrency, formatDateTime, parseApiDateMs, toApiDateOnly } from '@/utils';

export const ReportsPage: React.FC = () => {
  const { t } = useTranslation();
  const tabDefs = useMemo(
    () => [
      { key: 'financial', label: 'Financial Statement', menuKey: 'reports', icon: <BarChart3 className="w-4 h-4" /> },
      { key: 'vehicles', label: 'Vehicle Utilization', menuKey: 'vehicle_utilization_report', icon: <Truck className="w-4 h-4" /> },
      { key: 'drivers', label: 'Driver Payroll', menuKey: 'driver_payroll_report', icon: <Users className="w-4 h-4" /> },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [finStatusKey, setFinStatusKey] = useState('all');
  const [finSortBy, setFinSortBy] = useState('dateDesc');
  const [vehProfitFilter, setVehProfitFilter] = useState('');
  const [vehActivityFilter, setVehActivityFilter] = useState('');
  const [vehMaintFilter, setVehMaintFilter] = useState('');
  const [vehSortBy, setVehSortBy] = useState('revDesc');
  const [drvSalaryFilter, setDrvSalaryFilter] = useState('');
  const [drvJobsFilter, setDrvJobsFilter] = useState('');
  const [drvDeductionsFilter, setDrvDeductionsFilter] = useState('');
  const [drvSortBy, setDrvSortBy] = useState('earnedDesc');
  const [inspectingFinRow, setInspectingFinRow] = useState<FinancialReportRowDto | null>(null);
  const [inspectingVehRow, setInspectingVehRow] = useState<VehicleUtilizationReportRowDto | null>(null);
  const [inspectingDrvRow, setInspectingDrvRow] = useState<DriverPayrollReportRowDto | null>(null);

  const financial = usePaginatedResource<FinancialReportRowDto>(reportsService.getFinancial);
  const vehicles = usePaginatedResource<VehicleUtilizationReportRowDto>(reportsService.getVehicleUtilization);
  const drivers = usePaginatedResource<DriverPayrollReportRowDto>(reportsService.getDriverPayroll);

  const dateFilterMountedRef = useRef(false);
  useEffect(() => {
    if (!dateFilterMountedRef.current) {
      dateFilterMountedRef.current = true;
      return;
    }
    financial.updateFilter({
      fromDate: toApiDateOnly(fromDate),
      toDate: toApiDateOnly(toDate),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  const financialStats = useMemo(() => {
    const items = financial.data?.items ?? [];
    const jobRevenue = items.reduce((s, r) => s + Number(r.jobAmount || 0), 0);
    const waitingTotal = items.reduce((s, r) => s + Number(r.waitingCharges || 0), 0);
    const collected = items.reduce((s, r) => s + Number(r.collectedAmount || 0), 0);
    const balance = items.reduce((s, r) => s + Number(r.balanceAmount || 0), 0);
    return { jobRevenue, waitingTotal, collected, balance };
  }, [financial.data]);

  const filteredFinancialData = useMemo(() => {
    if (!financial.data) return null;
    let items = financial.data.items;
    if (finStatusKey !== 'all') {
      items = items.filter((r) => r.settlementStatus === finStatusKey);
    }
    items = [...items].sort((a, b) => {
      if (finSortBy === 'balDesc') return Number(b.balanceAmount || 0) - Number(a.balanceAmount || 0);
      if (finSortBy === 'amtDesc') return Number(b.jobAmount || 0) - Number(a.jobAmount || 0);
      return parseApiDateMs(b.jobDate) - parseApiDateMs(a.jobDate);
    });
    return {
      ...financial.data,
      items,
      totalCount:
        financial.data.totalCount === financial.data.items.length &&
        items.length !== financial.data.items.length
          ? items.length
          : financial.data.totalCount,
    };
  }, [financial.data, finStatusKey, finSortBy]);

  const sortedVehiclesData = useMemo(() => {
    if (!vehicles.data) return null;
    let items = vehicles.data.items;
    if (vehProfitFilter === 'profit') {
      items = items.filter((r) => Number(r.netProfit || 0) >= 0);
    } else if (vehProfitFilter === 'loss') {
      items = items.filter((r) => Number(r.netProfit || 0) < 0);
    }
    if (vehActivityFilter === 'active') {
      items = items.filter((r) => Number(r.jobsCount || 0) > 0);
    } else if (vehActivityFilter === 'idle') {
      items = items.filter((r) => Number(r.jobsCount || 0) === 0);
    }
    if (vehMaintFilter === 'hasMaint') {
      items = items.filter((r) => Number(r.maintenanceCount || 0) > 0);
    } else if (vehMaintFilter === 'noMaint') {
      items = items.filter((r) => Number(r.maintenanceCount || 0) === 0);
    }
    items = [...items].sort((a, b) => {
      if (vehSortBy === 'netDesc') return Number(b.netProfit || 0) - Number(a.netProfit || 0);
      if (vehSortBy === 'jobsDesc') return Number(b.jobsCount || 0) - Number(a.jobsCount || 0);
      return Number(b.totalJobRevenue || 0) - Number(a.totalJobRevenue || 0);
    });
    const baseLen = vehicles.data.items.length;
    return {
      ...vehicles.data,
      items,
      totalCount:
        vehicles.data.totalCount === baseLen && items.length !== baseLen
          ? items.length
          : vehicles.data.totalCount,
    };
  }, [vehicles.data, vehProfitFilter, vehActivityFilter, vehMaintFilter, vehSortBy]);

  const driverSalaryTypeOptions = useMemo(() => {
    const types = new Set<string>();
    (drivers.data?.items ?? []).forEach((d) => {
      if (d.salaryType) types.add(d.salaryType);
    });
    return [
      ...Array.from(types)
        .sort((a, b) => a.localeCompare(b))
        .map((st) => ({ value: st, label: st.replace(/_/g, ' ') })),
      { value: 'unconfigured', label: 'Not Configured' },
    ];
  }, [drivers.data]);

  const sortedDriversData = useMemo(() => {
    if (!drivers.data) return null;
    let items = drivers.data.items;
    if (drvSalaryFilter === 'unconfigured') {
      items = items.filter((r) => r.configuredSalary == null);
    } else if (drvSalaryFilter) {
      items = items.filter((r) => (r.salaryType || '') === drvSalaryFilter);
    }
    if (drvJobsFilter === 'withJobs') {
      items = items.filter((r) => Number(r.completedJobs || 0) > 0);
    } else if (drvJobsFilter === 'noJobs') {
      items = items.filter((r) => Number(r.completedJobs || 0) === 0);
    }
    if (drvDeductionsFilter === 'hasDeductions') {
      items = items.filter((r) => Number(r.totalDeductions || 0) > 0);
    } else if (drvDeductionsFilter === 'none') {
      items = items.filter((r) => Number(r.totalDeductions || 0) === 0);
    }
    items = [...items].sort((a, b) => {
      if (drvSortBy === 'jobsDesc') return Number(b.completedJobs || 0) - Number(a.completedJobs || 0);
      if (drvSortBy === 'nameAsc') return (a.driverName || '').localeCompare(b.driverName || '');
      return Number(b.totalEarnedWages || 0) - Number(a.totalEarnedWages || 0);
    });
    const baseLen = drivers.data.items.length;
    return {
      ...drivers.data,
      items,
      totalCount:
        drivers.data.totalCount === baseLen && items.length !== baseLen
          ? items.length
          : drivers.data.totalCount,
    };
  }, [drivers.data, drvSalaryFilter, drvJobsFilter, drvDeductionsFilter, drvSortBy]);

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'financial' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <StatCard
              label="Jobs Revenue"
              value={formatCurrency(financialStats.jobRevenue)}
              accent="blue"
              icon={<TrendingUp className="w-4 h-4" />}
              subtext={t('Current page total')}
            />
            <StatCard
              label="Waiting Charges"
              value={formatCurrency(financialStats.waitingTotal)}
              accent="warning"
              icon={<Clock className="w-4 h-4" />}
              subtext={t('Additional charges')}
            />
            <StatCard
              label="Total Collected"
              value={formatCurrency(financialStats.collected)}
              accent="emerald"
              icon={<IndianRupee className="w-4 h-4" />}
              subtext={t('Settled payments')}
            />
            <StatCard
              label="Outstanding Balance"
              value={formatCurrency(financialStats.balance)}
              accent="danger"
              icon={<Wallet className="w-4 h-4" />}
              subtext={t('Pending recovery')}
            />
          </div>

          <FilterToolbarCard
            search={financial.search}
            searchPlaceholder="Search job key, vehicle, driver..."
            onSearchChange={financial.handleSearchChange}
            statusLabel="Settlement"
            statusPillVariant="badges"
            activeStatusKey={finStatusKey}
            onStatusChange={setFinStatusKey}
            statusPills={[
              { key: 'all', label: 'All', tone: 'dark' },
              { key: 'Fully Paid', label: 'Fully Paid', tone: 'green' },
              { key: 'Partially Paid', label: 'Partially Paid', tone: 'amber' },
              { key: 'Unpaid', label: 'Unpaid', tone: 'red' },
            ]}
            sortValue={finSortBy}
            onSortChange={setFinSortBy}
            sortOptions={[
              { value: 'dateDesc', label: 'Date (Newest)' },
              { value: 'balDesc', label: 'Balance: High to Low' },
              { value: 'amtDesc', label: 'Job Amt: High to Low' },
            ]}
            activeFilterCount={[fromDate, toDate].filter(Boolean).length}
            onClearFilters={() => {
              setFromDate('');
              setToDate('');
            }}
            filterSlots={[
              {
                key: 'fromDate',
                label: 'From Date',
                node: (
                  <DatePicker
                    compact
                    pill
                    clearable
                    placeholder="From date"
                    value={fromDate}
                    onChange={setFromDate}
                  />
                ),
              },
              {
                key: 'toDate',
                label: 'To Date',
                node: (
                  <DatePicker
                    compact
                    pill
                    clearable
                    placeholder="To date"
                    value={toDate}
                    onChange={setToDate}
                  />
                ),
              },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-financial-statement',
                filteredFinancialData?.items ?? [],
                [
                  { header: 'Job Key', value: (r) => r.jobKey },
                  { header: 'Date', value: (r) => formatDateTime(r.jobDate) },
                  { header: 'Vehicle', value: (r) => r.vehicleNumber || '' },
                  { header: 'Driver', value: (r) => r.driverName || '' },
                  { header: 'Job Amount', value: (r) => r.jobAmount },
                  { header: 'Waiting Charges', value: (r) => r.waitingCharges },
                  { header: 'Collected', value: (r) => r.collectedAmount },
                  { header: 'Balance', value: (r) => r.balanceAmount },
                  { header: 'Status', value: (r) => r.settlementStatus },
                ],
                { startNumber: (Math.max(1, financial.pageNumber) - 1) * financial.pageSize + 1 }
              )
            }
            exportDisabled={(filteredFinancialData?.items?.length ?? 0) === 0}
          />

          <DataTable
            hideToolbar
            variant="standalone"
            selectedRowKey={inspectingFinRow?.jobKey ?? null}
            onRowClick={(row) => setInspectingFinRow(row)}
            data={filteredFinancialData}
            loading={financial.loading}
            pageNumber={financial.pageNumber}
            pageSize={financial.pageSize}
            search={financial.search}
            onSearchChange={financial.handleSearchChange}
            onPageChange={financial.setPageNumber}
            onPageSizeChange={financial.handlePageSizeChange}
            rowKey={(r) => r.jobKey}
            columns={[
              { key: 'key', header: 'Job Key', render: (r) => <span className="font-mono font-semibold">{r.jobKey}</span> },
              { key: 'dt', header: 'Date', render: (r) => formatDateTime(r.jobDate) },
              { key: 'veh', header: 'Vehicle', render: (r) => r.vehicleNumber || '-' },
              { key: 'drv', header: 'Driver', render: (r) => r.driverName || '-' },
              { key: 'amt', header: 'Job Amt', render: (r) => formatCurrency(r.jobAmount) },
              { key: 'wait', header: 'Waiting', render: (r) => formatCurrency(r.waitingCharges) },
              { key: 'col', header: 'Collected', render: (r) => <span className="text-success-text font-semibold tabular-nums">{formatCurrency(r.collectedAmount)}</span> },
              { key: 'bal', header: 'Balance', render: (r) => <span className="text-danger-text font-semibold tabular-nums">{formatCurrency(r.balanceAmount)}</span> },
              {
                key: 'st',
                header: 'Status',
                render: (r) => (
                  <Badge translate color={r.settlementStatus === 'Fully Paid' ? 'green' : r.settlementStatus === 'Partially Paid' ? 'amber' : 'red'}>
                    {r.settlementStatus}
                  </Badge>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'vehicles' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={vehicles.search}
            searchPlaceholder="Search vehicle number or model..."
            onSearchChange={vehicles.handleSearchChange}
            sortValue={vehSortBy}
            onSortChange={setVehSortBy}
            sortOptions={[
              { value: 'revDesc', label: 'Revenue: High to Low' },
              { value: 'netDesc', label: 'Net Profit: High to Low' },
              { value: 'jobsDesc', label: 'Jobs Count: High to Low' },
            ]}
            activeFilterCount={[vehProfitFilter, vehActivityFilter, vehMaintFilter].filter(Boolean).length}
            onClearFilters={() => {
              setVehProfitFilter('');
              setVehActivityFilter('');
              setVehMaintFilter('');
            }}
            filterSlots={[
              {
                key: 'profitability',
                label: 'Profitability',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    searchable={false}
                    placeholder="All Vehicles"
                    value={vehProfitFilter}
                    translateOptions
                    onChange={(e) => setVehProfitFilter(e.target.value)}
                    options={[
                      { value: 'profit', label: 'Profitable (Net >= 0)' },
                      { value: 'loss', label: 'Net Loss (< 0)' },
                    ]}
                  />
                ),
              },
              {
                key: 'activity',
                label: 'Job Activity',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    searchable={false}
                    placeholder="All Activity"
                    value={vehActivityFilter}
                    translateOptions
                    onChange={(e) => setVehActivityFilter(e.target.value)}
                    options={[
                      { value: 'active', label: 'With Jobs (> 0)' },
                      { value: 'idle', label: 'Idle (0 Jobs)' },
                    ]}
                  />
                ),
              },
              {
                key: 'maintenance',
                label: 'Maintenance',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    searchable={false}
                    placeholder="All Service States"
                    value={vehMaintFilter}
                    translateOptions
                    onChange={(e) => setVehMaintFilter(e.target.value)}
                    options={[
                      { value: 'hasMaint', label: 'Has Services (> 0)' },
                      { value: 'noMaint', label: 'No Services' },
                    ]}
                  />
                ),
              },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-vehicle-utilization-report',
                sortedVehiclesData?.items ?? [],
                [
                  { header: 'Vehicle Number', value: (r) => r.vehicleNumber },
                  { header: 'Model', value: (r) => r.modelName || '' },
                  { header: 'Jobs Count', value: (r) => r.jobsCount },
                  { header: 'Gross Revenue', value: (r) => r.totalJobRevenue },
                  { header: 'Expenses', value: (r) => r.totalExpenses },
                  { header: 'Services', value: (r) => r.maintenanceCount },
                  { header: 'Net Profit', value: (r) => r.netProfit },
                ],
                { startNumber: (Math.max(1, vehicles.pageNumber) - 1) * vehicles.pageSize + 1 }
              )
            }
            exportDisabled={(sortedVehiclesData?.items?.length ?? 0) === 0}
          />

          <DataTable
            hideToolbar
            variant="standalone"
            selectedRowKey={inspectingVehRow?.vehicleId ?? null}
            onRowClick={(row) => setInspectingVehRow(row)}
            data={sortedVehiclesData}
            loading={vehicles.loading}
            pageNumber={vehicles.pageNumber}
            pageSize={vehicles.pageSize}
            search={vehicles.search}
            onSearchChange={vehicles.handleSearchChange}
            onPageChange={vehicles.setPageNumber}
            onPageSizeChange={vehicles.handlePageSizeChange}
            rowKey={(r) => r.vehicleId}
            columns={[
              { key: 'veh', header: 'Vehicle Number', render: (r) => <span className="font-mono font-semibold">{r.vehicleNumber}</span> },
              { key: 'mdl', header: 'Model', render: (r) => r.modelName || '-' },
              { key: 'jc', header: 'Jobs Count', render: (r) => r.jobsCount },
              { key: 'rev', header: 'Gross Revenue', render: (r) => <span className="text-success-text font-semibold tabular-nums">{formatCurrency(r.totalJobRevenue)}</span> },
              { key: 'exp', header: 'Expenses', render: (r) => <span className="text-danger-text font-semibold tabular-nums">{formatCurrency(r.totalExpenses)}</span> },
              { key: 'mnt', header: 'Services', render: (r) => r.maintenanceCount },
              {
                key: 'net',
                header: 'Net Profit',
                render: (r) => (
                  <Badge color={r.netProfit >= 0 ? 'green' : 'red'}>{formatCurrency(r.netProfit)}</Badge>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'drivers' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={drivers.search}
            searchPlaceholder="Search driver name or phone..."
            onSearchChange={drivers.handleSearchChange}
            sortValue={drvSortBy}
            onSortChange={setDrvSortBy}
            sortOptions={[
              { value: 'earnedDesc', label: 'Earned Wages: High to Low' },
              { value: 'jobsDesc', label: 'Completed Jobs: High to Low' },
              { value: 'nameAsc', label: 'Name (A–Z)' },
            ]}
            activeFilterCount={[drvSalaryFilter, drvJobsFilter, drvDeductionsFilter].filter(Boolean).length}
            onClearFilters={() => {
              setDrvSalaryFilter('');
              setDrvJobsFilter('');
              setDrvDeductionsFilter('');
            }}
            filterSlots={[
              {
                key: 'payBasis',
                label: 'Pay Config',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    searchable={false}
                    placeholder="All Pay Configs"
                    value={drvSalaryFilter}
                    translateOptions
                    onChange={(e) => setDrvSalaryFilter(e.target.value)}
                    options={driverSalaryTypeOptions}
                  />
                ),
              },
              {
                key: 'jobs',
                label: 'Completed Jobs',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    searchable={false}
                    placeholder="All Drivers"
                    value={drvJobsFilter}
                    translateOptions
                    onChange={(e) => setDrvJobsFilter(e.target.value)}
                    options={[
                      { value: 'withJobs', label: 'With Jobs (> 0)' },
                      { value: 'noJobs', label: 'No Completed Jobs' },
                    ]}
                  />
                ),
              },
              {
                key: 'deductions',
                label: 'Fines / Withdrawals',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    searchable={false}
                    placeholder="All Balances"
                    value={drvDeductionsFilter}
                    translateOptions
                    onChange={(e) => setDrvDeductionsFilter(e.target.value)}
                    options={[
                      { value: 'hasDeductions', label: 'Has Deductions (> 0)' },
                      { value: 'none', label: 'No Deductions' },
                    ]}
                  />
                ),
              },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-driver-payroll-report',
                sortedDriversData?.items ?? [],
                [
                  { header: 'Driver Name', value: (r) => r.driverName },
                  { header: 'Phone', value: (r) => r.phoneNo },
                  { header: 'Pay Config', value: (r) => r.configuredSalary ?? '' },
                  { header: 'Completed Jobs', value: (r) => r.completedJobs },
                  { header: 'Earned Job Wages', value: (r) => r.totalEarnedWages },
                  { header: 'Paid Salary & Bonus', value: (r) => r.totalPaidSalaryAndBonuses },
                  { header: 'Incentives', value: (r) => r.totalIncentives },
                  { header: 'Fines / Withdrawals', value: (r) => r.totalDeductions },
                ],
                { startNumber: (Math.max(1, drivers.pageNumber) - 1) * drivers.pageSize + 1 }
              )
            }
            exportDisabled={(sortedDriversData?.items?.length ?? 0) === 0}
          />

          <DataTable
            hideToolbar
            variant="standalone"
            selectedRowKey={inspectingDrvRow?.userId ?? null}
            onRowClick={(row) => setInspectingDrvRow(row)}
            data={sortedDriversData}
            loading={drivers.loading}
            pageNumber={drivers.pageNumber}
            pageSize={drivers.pageSize}
            search={drivers.search}
            onSearchChange={drivers.handleSearchChange}
            onPageChange={drivers.setPageNumber}
            onPageSizeChange={drivers.handlePageSizeChange}
            rowKey={(r) => r.userId}
            columns={[
              { key: 'name', header: 'Driver', render: (r) => <span className="font-medium text-ink">{r.driverName}</span> },
              { key: 'ph', header: 'Phone', render: (r) => r.phoneNo },
              { key: 'cfg', header: 'Pay Config', render: (r) => r.configuredSalary != null ? `${formatCurrency(r.configuredSalary)} / ${t((r.salaryType || '').replace(/_/g, ' '))}` : '-' },
              { key: 'jobs', header: 'Completed Jobs', render: (r) => r.completedJobs },
              { key: 'earned', header: 'Earned Job Wages', render: (r) => <span className="text-info-text font-semibold tabular-nums">{formatCurrency(r.totalEarnedWages)}</span> },
              { key: 'paid', header: 'Paid Salary & Bonus', render: (r) => <span className="text-success-text font-semibold tabular-nums">{formatCurrency(r.totalPaidSalaryAndBonuses)}</span> },
              { key: 'inc', header: 'Incentives', render: (r) => formatCurrency(r.totalIncentives) },
              { key: 'ded', header: 'Fines / Withdrawals', render: (r) => <span className="text-danger-text tabular-nums">{formatCurrency(r.totalDeductions)}</span> },
            ]}
          />
        </div>
      )}

      <RecordDetailModal
        isOpen={Boolean(inspectingFinRow)}
        onClose={() => setInspectingFinRow(null)}
        title="Financial Statement Details"
        profile={
          inspectingFinRow
            ? {
                modalTitle: 'Financial Statement Details',
                initials: 'FN',
                title: inspectingFinRow.jobKey,
                subtitle: formatDateTime(inspectingFinRow.jobDate),
                statusText: inspectingFinRow.settlementStatus,
                statusColor:
                  inspectingFinRow.settlementStatus === 'Fully Paid'
                    ? 'green'
                    : inspectingFinRow.settlementStatus === 'Partially Paid'
                      ? 'amber'
                      : 'red',
                sections: [
                  {
                    title: 'Job Settlement Breakdown',
                    icon: <IndianRupee className="w-4 h-4" />,
                    fields: [
                      { label: 'Job Key', value: <span className="font-mono">{inspectingFinRow.jobKey}</span> },
                      { label: 'Date', value: formatDateTime(inspectingFinRow.jobDate) },
                      { label: 'Vehicle', value: inspectingFinRow.vehicleNumber || '-' },
                      { label: 'Driver', value: inspectingFinRow.driverName || '-' },
                      { label: 'Job Amount', value: formatCurrency(inspectingFinRow.jobAmount) },
                      { label: 'Waiting Charges', value: formatCurrency(inspectingFinRow.waitingCharges) },
                      { label: 'Collected', value: formatCurrency(inspectingFinRow.collectedAmount) },
                      { label: 'Discount', value: formatCurrency(inspectingFinRow.discount) },
                      { label: 'Balance', value: formatCurrency(inspectingFinRow.balanceAmount) },
                    ],
                  },
                ],
              }
            : null
        }
      />

      <RecordDetailModal
        isOpen={Boolean(inspectingVehRow)}
        onClose={() => setInspectingVehRow(null)}
        title="Vehicle Utilization Details"
        profile={
          inspectingVehRow
            ? {
                modalTitle: 'Vehicle Utilization Details',
                initials: (inspectingVehRow.vehicleNumber || 'VH').slice(0, 2).toUpperCase(),
                title: inspectingVehRow.vehicleNumber,
                subtitle: inspectingVehRow.modelName || t('Vehicle Report'),
                statusText: formatCurrency(inspectingVehRow.netProfit),
                statusColor: inspectingVehRow.netProfit >= 0 ? 'green' : 'red',
                sections: [
                  {
                    title: 'Performance Metrics',
                    icon: <Truck className="w-4 h-4" />,
                    fields: [
                      { label: 'Vehicle Number', value: <span className="font-mono">{inspectingVehRow.vehicleNumber}</span> },
                      { label: 'Model', value: inspectingVehRow.modelName || '-' },
                      { label: 'Jobs Count', value: inspectingVehRow.jobsCount },
                      { label: 'Gross Revenue', value: formatCurrency(inspectingVehRow.totalJobRevenue) },
                      { label: 'Expenses', value: formatCurrency(inspectingVehRow.totalExpenses) },
                      { label: 'Maintenance Count', value: inspectingVehRow.maintenanceCount },
                      { label: 'Net Profit', value: formatCurrency(inspectingVehRow.netProfit) },
                    ],
                  },
                ],
              }
            : null
        }
      />

      <RecordDetailModal
        isOpen={Boolean(inspectingDrvRow)}
        onClose={() => setInspectingDrvRow(null)}
        title="Driver Payroll Report Details"
        profile={
          inspectingDrvRow
            ? {
                modalTitle: 'Driver Payroll Report Details',
                initials: (inspectingDrvRow.driverName || 'DR').slice(0, 2).toUpperCase(),
                title: inspectingDrvRow.driverName,
                subtitle: inspectingDrvRow.phoneNo,
                sections: [
                  {
                    title: 'Earnings & Deductions',
                    icon: <Wallet className="w-4 h-4" />,
                    fields: [
                      { label: 'Driver', value: inspectingDrvRow.driverName },
                      { label: 'Phone', value: inspectingDrvRow.phoneNo },
                      {
                        label: 'Pay Config',
                        value:
                          inspectingDrvRow.configuredSalary != null
                            ? `${formatCurrency(inspectingDrvRow.configuredSalary)} / ${t((inspectingDrvRow.salaryType || '').replace(/_/g, ' '))}`
                            : '-',
                      },
                      { label: 'Completed Jobs', value: inspectingDrvRow.completedJobs },
                      { label: 'Earned Job Wages', value: formatCurrency(inspectingDrvRow.totalEarnedWages) },
                      { label: 'Paid Salary & Bonus', value: formatCurrency(inspectingDrvRow.totalPaidSalaryAndBonuses) },
                      { label: 'Incentives', value: formatCurrency(inspectingDrvRow.totalIncentives) },
                      { label: 'Fines / Withdrawals', value: formatCurrency(inspectingDrvRow.totalDeductions) },
                    ],
                  },
                ],
              }
            : null
        }
      />
    </div>
  );
};
