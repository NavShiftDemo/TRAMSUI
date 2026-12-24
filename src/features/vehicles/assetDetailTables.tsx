import { TableImageThumb, type DetailChildTable } from '@/components/common/WorkspaceLayout';
import { Badge } from '@/components/ui';
import {
  ExpenseDto,
  JobDto,
  RateCardDto,
  VehicleMaintenanceRecordDto,
} from '@/types';
import { formatCurrency } from '@/utils';
import {
  formatEnumLabel,
  getJobStatusBadgeColor,
  jobStatusOptions,
} from '../jobs/jobOptions';

export interface BuildAssetRelatedTablesParams {
  mode: 'vehicle' | 'implement';
  assetId: number;
  loading: boolean;
  canJobsView: boolean;
  jobs: JobDto[];
  canMaintView: boolean;
  maintenance: VehicleMaintenanceRecordDto[];
  canRateCardsView: boolean;
  rateCards: RateCardDto[];
  canExpensesView?: boolean;
  expenses?: ExpenseDto[];
}

export function buildAssetRelatedTables({
  mode,
  assetId,
  loading,
  canJobsView,
  jobs,
  canMaintView,
  maintenance,
  canRateCardsView,
  rateCards,
  canExpensesView = false,
  expenses = [],
}: BuildAssetRelatedTablesParams): DetailChildTable[] {
  const tables: DetailChildTable[] = [];

  if (canJobsView) {
    tables.push({
      title: 'Recent Job Orders',
      loading,
      emptyText:
        mode === 'vehicle'
          ? 'No job orders recorded for this vehicle.'
          : 'No job orders recorded for this implement.',
      columns: [
        { key: 'jobKey', header: 'Job Key' },
        { key: 'schedule', header: 'Schedule' },
        { key: 'client', header: 'Client' },
        {
          key: 'counterpartCrew',
          header: mode === 'vehicle' ? 'Implement / Crew' : 'Vehicle / Crew',
        },
        { key: 'total', header: 'Total', align: 'right' },
        { key: 'status', header: 'Status' },
      ],
      rows: jobs.map((job) => {
        const matchedLogs = (job.vehicleLogs || []).filter((log) =>
          mode === 'vehicle'
            ? log.vehicleId === assetId
            : log.implementAssetId === assetId
        );
        const counterpartText =
          mode === 'vehicle'
            ? matchedLogs
                .map((log) =>
                  log.implementCode
                    ? `${log.implementCode}${log.implementName ? ` — ${log.implementName}` : ''}`
                    : null
                )
                .filter(Boolean)
                .join(', ')
            : matchedLogs
                .map((log) => log.vehicleNumber || `#${log.vehicleId}`)
                .filter(Boolean)
                .join(', ') || job.vehicleSummary || '';
        const crewList = matchedLogs
          .flatMap((log) => log.crewAssignments || [])
          .map((c) => `${c.userName || `#${c.userId}`}${c.roleName ? ` (${c.roleName})` : ''}`);
        const crewText =
          crewList.length > 0
            ? Array.from(new Set(crewList)).join(', ')
            : job.crewSummary || '';
        const statusFallback =
          jobStatusOptions.find((opt) => opt.value === job.jobStatus)?.label || 'Scheduled';

        return {
          jobKey: <span className="font-mono font-semibold text-ink">{job.jobKey}</span>,
          schedule: (
            <span className="font-mono text-xs">
              {job.jobEndDate && job.jobEndDate !== job.jobStartDate
                ? `${job.jobStartDate} → ${job.jobEndDate}`
                : job.jobStartDate}
            </span>
          ),
          client: job.customerName || `#${job.customerId}`,
          counterpartCrew: (
            <div className="space-y-0.5">
              {counterpartText ? (
                <p className="text-xs font-medium text-ink">{counterpartText}</p>
              ) : null}
              <p className="text-[11px] text-secondary">{crewText || '-'}</p>
            </div>
          ),
          total: <span className="font-semibold text-ink">{formatCurrency(job.totalAmount)}</span>,
          status: (
            <Badge translate color={getJobStatusBadgeColor(job.jobStatus)}>
              {formatEnumLabel(job.jobStatusLabel, statusFallback)}
            </Badge>
          ),
        };
      }),
    });
  }

  if (canMaintView) {
    tables.push({
      title: 'Maintenance History',
      loading,
      emptyText:
        mode === 'vehicle'
          ? 'No maintenance records found for this vehicle.'
          : 'No maintenance records found for this implement.',
      columns: [
        { key: 'serviceDate', header: 'Service Date' },
        { key: 'serviceType', header: 'Service Type' },
        { key: 'reading', header: 'Reading' },
        { key: 'nextReading', header: 'Next Reading' },
        { key: 'provider', header: 'Provider / By' },
      ],
      rows: maintenance.map((rec) => ({
        serviceDate: <span className="font-mono text-xs">{rec.serviceDate}</span>,
        serviceType: (
          <div className="flex items-center gap-2">
            <TableImageThumb
              size="sm"
              images={[{ label: 'Service Invoice', url: rec.invoiceUrl }]}
            />
            <span className="font-medium text-ink">
              {rec.maintenanceName || `#${rec.maintenanceTypeId}`}
            </span>
          </div>
        ),
        reading: rec.serviceReading != null ? rec.serviceReading.toLocaleString() : '-',
        nextReading:
          rec.nextServiceReading != null ? rec.nextServiceReading.toLocaleString() : '-',
        provider:
          [rec.serviceProviderName, rec.servicePerformedBy].filter(Boolean).join(' • ') || '-',
      })),
    });
  }

  if (canRateCardsView) {
    tables.push({
      title: 'Rate Cards',
      loading,
      emptyText:
        mode === 'vehicle'
          ? 'No vehicle-specific rate cards configured.'
          : 'No implement-specific rate cards configured.',
      columns: [
        { key: 'rateCard', header: 'Rate Card' },
        { key: 'client', header: 'Client' },
        { key: 'waitingCharge', header: 'Waiting / Hr', align: 'right' },
        { key: 'status', header: 'Status' },
      ],
      rows: rateCards.map((rc) => ({
        rateCard: (
          <div className="space-y-0.5">
            <span className="font-semibold text-ink">{rc.rateCardName}</span>
            {rc.items && rc.items.length > 0 ? (
              <p className="text-[11px] text-secondary">
                {rc.items
                  .map(
                    (it) =>
                      `${formatEnumLabel(it.unitTypeLabel, formatEnumLabel(it.chargeTypeLabel))}: ${formatCurrency(it.unitRate)}`
                  )
                  .join(', ')}
              </p>
            ) : null}
          </div>
        ),
        client: rc.customerName || 'All Customers',
        waitingCharge:
          rc.waitingChargePerHour != null ? formatCurrency(rc.waitingChargePerHour) : '-',
        status: (
          <Badge translate color={rc.isActive ? 'green' : 'red'}>
            {rc.isActive ? 'Active' : 'Inactive'}
          </Badge>
        ),
      })),
    });
  }

  if (canExpensesView) {
    tables.push({
      title: mode === 'vehicle' ? 'Vehicle Expenses' : 'Implement Expenses',
      loading,
      emptyText:
        mode === 'vehicle'
          ? 'No expenses recorded for this vehicle.'
          : 'No expenses recorded for this implement.',
      columns: [
        { key: 'date', header: 'Date' },
        { key: 'title', header: 'Title' },
        { key: 'category', header: 'Category' },
        { key: 'mode', header: 'Mode' },
        { key: 'amount', header: 'Amount', align: 'right' },
      ],
      rows: expenses.map((exp) => ({
        date: <span className="font-mono text-xs">{exp.expenseDate}</span>,
        title: (
          <div className="flex items-center gap-2">
            <TableImageThumb
              size="sm"
              images={[{ label: 'Bill / Receipt Image', url: exp.billImageUrl }]}
            />
            <div className="space-y-0.5">
              <span className="font-medium text-ink">{exp.title}</span>
              {exp.vendorName ? (
                <p className="text-[11px] text-secondary">{exp.vendorName}</p>
              ) : null}
            </div>
          </div>
        ),
        category: exp.categoryName || `#${exp.expenseCategoryId}`,
        mode: exp.paymentMode || '-',
        amount: <span className="font-semibold text-ink">{formatCurrency(exp.amount)}</span>,
      })),
    });
  }

  return tables;
}
