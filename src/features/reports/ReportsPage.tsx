import React, { useMemo, useState } from 'react';
import { DataTable } from '@/components/common';
import { Badge, Button, DatePicker, Tabs } from '@/components/ui';
import { usePaginatedResource, usePermittedTabs } from '@/hooks';
import { reportsService } from '@/services/modules.service';
import {
  DriverPayrollReportRowDto,
  FinancialReportRowDto,
  VehicleUtilizationReportRowDto,
} from '@/types';
import { formatCurrency, formatDateTime, toApiDateOnly } from '@/utils';

export const ReportsPage: React.FC = () => {
  const tabDefs = useMemo(
    () => [
      { key: 'financial', label: 'Financial Statement', menuKey: 'reports' },
      { key: 'vehicles', label: 'Vehicle Utilization', menuKey: 'vehicle_utilization_report' },
      { key: 'drivers', label: 'Driver Payroll', menuKey: 'driver_payroll_report' },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const financial = usePaginatedResource<FinancialReportRowDto>(reportsService.getFinancial);
  const vehicles = usePaginatedResource<VehicleUtilizationReportRowDto>(reportsService.getVehicleUtilization);
  const drivers = usePaginatedResource<DriverPayrollReportRowDto>(reportsService.getDriverPayroll);

  const applyDates = () => {
    financial.updateFilter({
      fromDate: toApiDateOnly(fromDate),
      toDate: toApiDateOnly(toDate),
    });
  };

  return (
    <div className="space-y-6">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'financial' && (
        <DataTable
          data={financial.data}
          loading={financial.loading}
          pageNumber={financial.pageNumber}
          pageSize={financial.pageSize}
          search={financial.search}
          searchPlaceholder="Search job key, vehicle, driver..."
          onSearchChange={financial.handleSearchChange}
          onPageChange={financial.setPageNumber}
          onPageSizeChange={financial.handlePageSizeChange}
          rowKey={(r) => r.jobKey}
          filters={
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-end gap-2 w-full sm:w-auto">
              <div className="w-full sm:w-40">
                <DatePicker
                  compact
                  placeholder="From date"
                  value={fromDate}
                  onChange={setFromDate}
                />
              </div>
              <div className="w-full sm:w-40">
                <DatePicker
                  compact
                  placeholder="To date"
                  value={toDate}
                  onChange={setToDate}
                />
              </div>
              <Button size="sm" variant="secondary" onClick={applyDates} className="w-full sm:w-auto min-h-[36px] sm:min-h-0">
                Apply Dates
              </Button>
            </div>
          }
          columns={[
            { key: 'key', header: 'Job Key', render: (r) => <span className="font-mono font-semibold">{r.jobKey}</span> },
            { key: 'dt', header: 'Date', render: (r) => formatDateTime(r.jobDate) },
            { key: 'veh', header: 'Vehicle', render: (r) => r.vehicleNumber || '-' },
            { key: 'drv', header: 'Driver', render: (r) => r.driverName || '-' },
            { key: 'amt', header: 'Job Amt', render: (r) => formatCurrency(r.jobAmount) },
            { key: 'wait', header: 'Waiting', render: (r) => formatCurrency(r.waitingCharges) },
            { key: 'col', header: 'Collected', render: (r) => <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{formatCurrency(r.collectedAmount)}</span> },
            { key: 'bal', header: 'Balance', render: (r) => <span className="text-rose-600 dark:text-rose-400 font-semibold">{formatCurrency(r.balanceAmount)}</span> },
            {
              key: 'st',
              header: 'Status',
              render: (r) => (
                <Badge color={r.settlementStatus === 'Fully Paid' ? 'green' : r.settlementStatus === 'Partially Paid' ? 'amber' : 'red'}>
                  {r.settlementStatus}
                </Badge>
              ),
            },
          ]}
        />
      )}

      {tab === 'vehicles' && (
        <DataTable
          data={vehicles.data}
          loading={vehicles.loading}
          pageNumber={vehicles.pageNumber}
          pageSize={vehicles.pageSize}
          search={vehicles.search}
          searchPlaceholder="Search vehicle number or model..."
          onSearchChange={vehicles.handleSearchChange}
          onPageChange={vehicles.setPageNumber}
          onPageSizeChange={vehicles.handlePageSizeChange}
          rowKey={(r) => r.vehicleId}
          columns={[
            { key: 'veh', header: 'Vehicle Number', render: (r) => <span className="font-mono font-semibold">{r.vehicleNumber}</span> },
            { key: 'mdl', header: 'Model', render: (r) => r.modelName || '-' },
            { key: 'jc', header: 'Jobs Count', render: (r) => r.jobsCount },
            { key: 'rev', header: 'Gross Revenue', render: (r) => <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{formatCurrency(r.totalJobRevenue)}</span> },
            { key: 'exp', header: 'Expenses', render: (r) => <span className="text-rose-600 dark:text-rose-400 font-semibold">{formatCurrency(r.totalExpenses)}</span> },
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
      )}

      {tab === 'drivers' && (
        <DataTable
          data={drivers.data}
          loading={drivers.loading}
          pageNumber={drivers.pageNumber}
          pageSize={drivers.pageSize}
          search={drivers.search}
          searchPlaceholder="Search driver name or phone..."
          onSearchChange={drivers.handleSearchChange}
          onPageChange={drivers.setPageNumber}
          onPageSizeChange={drivers.handlePageSizeChange}
          rowKey={(r) => r.userId}
          columns={[
            { key: 'name', header: 'Driver', render: (r) => <span className="font-medium text-ink">{r.driverName}</span> },
            { key: 'ph', header: 'Phone', render: (r) => r.phoneNo },
            { key: 'cfg', header: 'Pay Config', render: (r) => r.configuredSalary != null ? `${formatCurrency(r.configuredSalary)} / ${(r.salaryType || '').replace(/_/g, ' ')}` : '-' },
            { key: 'jobs', header: 'Completed Jobs', render: (r) => r.completedJobs },
            { key: 'earned', header: 'Earned Job Wages', render: (r) => <span className="text-sky-700 dark:text-sky-400 font-semibold">{formatCurrency(r.totalEarnedWages)}</span> },
            { key: 'paid', header: 'Paid Salary & Bonus', render: (r) => <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{formatCurrency(r.totalPaidSalaryAndBonuses)}</span> },
            { key: 'inc', header: 'Incentives', render: (r) => formatCurrency(r.totalIncentives) },
            { key: 'ded', header: 'Fines / Withdrawals', render: (r) => <span className="text-rose-600 dark:text-rose-400">{formatCurrency(r.totalDeductions)}</span> },
          ]}
        />
      )}
    </div>
  );
};
