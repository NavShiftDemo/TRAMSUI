import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Plus,
  XCircle,
} from 'lucide-react';
import {
  CrudPanel,
  ColumnDef,
  DataTable,
  FilterToolbarCard,
  GeneratedCodeBanner,
  RecordDetailModal,
} from '@/components/common';
import { Badge, Button, ConfirmDialog, DatePicker, Select, StatCard, Tabs } from '@/components/ui';
import {
  implementAssetsService,
  implementationMastersService,
  jobPaymentsService,
  jobsService,
  rateCardsService,
  rolesService,
  usersService,
  vehiclesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  CrewCandidateDropdownDto,
  CustomerDropdownDto,
  ImplementAssetDto,
  ImplementationMasterDto,
  JobDto,
  JobPaymentDto,
  JobStatusType,
  RateCardDto,
  RoleDto,
  SettlementType,
  VehicleDto,
  VehicleTypeDto,
} from '@/types';
import { useCacheStore, useToastStore } from '@/store';
import { usePaginatedResource, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import {
  exportRowsToCsv,
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  formatVehicleOptionLabel,
  parseApiDateMs,
  toIsoDateBoundary,
  validateCurrencyAmount,
} from '@/utils';
import {
  formatEnumLabel,
  getJobStatusBadgeColor,
  settlementOptions,
} from './jobOptions';
import { ClientPaymentModal } from './ClientPaymentModal';
import { JobFormModal } from './JobFormModal';
import { RateCardFormModal } from './RateCardFormModal';

const MakePaymentIcon: React.FC<{ className?: string }> = ({
  className = 'w-[18px] h-[18px]',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="8.5" y="2.5" width="11" height="14.5" rx="1.75" />
    <circle cx="14" cy="9.75" r="2.25" />
    <path d="M5.5 19.5V12.5a1.5 1.5 0 0 1 3 0V15h2.25a1.5 1.5 0 0 1 0 3H8.5" />
    <path d="M5.5 19.5H10a2 2 0 0 1 2 2H4.5a1 1 0 0 1-1-1v-.5a.5.5 0 0 1 .5-.5h1.5Z" />
  </svg>
);

export const JobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { canAction, canViewMenu } = usePermissions();
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const tabDefs = useMemo(
    () => [
      { key: 'jobs', label: 'Jobs', menuKey: 'jobs', icon: <ClipboardList className="w-4 h-4" /> },
      { key: 'rate-cards', label: 'Rate Cards', menuKey: 'rate_cards', icon: <Calculator className="w-4 h-4" /> },
      { key: 'payments', label: 'Job Payments', menuKey: 'job_payments', icon: <CreditCard className="w-4 h-4" /> },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeDto[]>([]);
  const [customers, setCustomers] = useState<CustomerDropdownDto[]>([]);
  const [crewCandidates, setCrewCandidates] = useState<CrewCandidateDropdownDto[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [implementMasters, setImplementMasters] = useState<ImplementationMasterDto[]>([]);
  const [implementsList, setImplementsList] = useState<ImplementAssetDto[]>([]);
  const [jobsList, setJobsList] = useState<JobDto[]>([]);
  const [rateCardsList, setRateCardsList] = useState<RateCardDto[]>([]);
  const [lastCreatedJob, setLastCreatedJob] = useState<JobDto | null>(null);

  // Jobs filters & modal state
  const [jobFilterVehicle, setJobFilterVehicle] = useState('');
  const [jobFilterImplement, setJobFilterImplement] = useState('');
  const [jobFilterDriver, setJobFilterDriver] = useState('');
  const [jobFilterCustomer, setJobFilterCustomer] = useState('');
  const [jobFilterStatus, setJobFilterStatus] = useState('');
  const [jobFilterFromDate, setJobFilterFromDate] = useState('');
  const [jobFilterToDate, setJobFilterToDate] = useState('');
  const [jobSortBy, setJobSortBy] = useState('newest');
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobDto | null>(null);
  const [inspectingJob, setInspectingJob] = useState<JobDto | null>(null);
  const [deletingJob, setDeletingJob] = useState<JobDto | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Rate card filters & modal state
  const [rateFilterVehicleTypeId, setRateFilterVehicleTypeId] = useState('');
  const [rateFilterVehicleId, setRateFilterVehicleId] = useState('');
  const [rateFilterImplementMasterId, setRateFilterImplementMasterId] = useState('');
  const [rateFilterImplementId, setRateFilterImplementId] = useState('');
  const [rateFilterStatus, setRateFilterStatus] = useState('');
  const [rateSortBy, setRateSortBy] = useState('nameAsc');
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [editingRateCard, setEditingRateCard] = useState<RateCardDto | null>(null);
  const [inspectingRateCard, setInspectingRateCard] = useState<RateCardDto | null>(null);
  const [deletingRateCard, setDeletingRateCard] = useState<RateCardDto | null>(null);

  // Payment filters & client batch modal state
  const [paymentFilterSettlement, setPaymentFilterSettlement] = useState('');
  const [paymentInitialSearch, setPaymentInitialSearch] = useState('');
  const [paymentPrefill, setPaymentPrefill] = useState<{ customerId: number; jobId: number } | null>(null);
  const [clientPaymentOpen, setClientPaymentOpen] = useState(false);
  const [paymentPanelKey, setPaymentPanelKey] = useState(0);

  const canOpenPaymentsTab = canViewMenu('job_payments');
  const canCreateJobPayment = canAction('job_payments', 'Create');

  const jobsResource = usePaginatedResource<JobDto>(jobsService.getAll);
  const rateCardsResource = usePaginatedResource<RateCardDto>(rateCardsService.getAll);

  const loadLookups = useCallback(async () => {
    try {
      const [v, vt, c, crew, rolesRes, im, impl, j, rc] = await Promise.all([
          getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as VehicleDto[]),
          getOrFetch('lookup:vehicleTypes', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as VehicleTypeDto[]),
          getOrFetch('lookup:users:customers', () => jobsService.getCustomers({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as CustomerDropdownDto[]),
          getOrFetch('lookup:crew-candidates', () => jobsService.getCrewCandidates()).catch(() => [] as CrewCandidateDropdownDto[]),
          getOrFetch('lookup:roles', () => rolesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as RoleDto[]),
          getOrFetch('lookup:impl-masters', () => implementationMastersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as ImplementationMasterDto[]),
          getOrFetch('lookup:impl-assets', () => implementAssetsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as ImplementAssetDto[]),
          getOrFetch('lookup:jobs', () => jobsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as JobDto[]),
          getOrFetch('lookup:rate-cards', () => rateCardsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as RateCardDto[]),
        ]);
      // Ensure non-empty fallback for user list cache warm
      void getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => []);
      setVehicles(v);
      setVehicleTypes(vt);
      setCustomers(c);
      setCrewCandidates(crew);
      setRoles(rolesRes);
      setImplementMasters(im);
      setImplementsList(impl);
      setJobsList(j);
      setRateCardsList(rc);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load job lookup data.'));
    }
  }, [getOrFetch, toastError]);

  useEffect(() => {
    if (tab === 'payments') {
      invalidateCache('lookup:jobs');
    }
    void loadLookups();
  }, [invalidateCache, loadLookups, tab]);

  // Sync Jobs filters into jobsResource (skip initial mount to avoid double fetch)
  const jobsFilterMountedRef = useRef(false);
  useEffect(() => {
    if (!jobsFilterMountedRef.current) {
      jobsFilterMountedRef.current = true;
      return;
    }
    jobsResource.updateFilter({
      vehicleId: jobFilterVehicle ? Number(jobFilterVehicle) : undefined,
      implementAssetId: jobFilterImplement ? Number(jobFilterImplement) : undefined,
      driverId: jobFilterDriver ? Number(jobFilterDriver) : undefined,
      customerId: jobFilterCustomer ? Number(jobFilterCustomer) : undefined,
      jobStatus: jobFilterStatus ? Number(jobFilterStatus) : undefined,
      fromDate: toIsoDateBoundary(jobFilterFromDate, false),
      toDate: toIsoDateBoundary(jobFilterToDate, true),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    jobFilterVehicle,
    jobFilterImplement,
    jobFilterDriver,
    jobFilterCustomer,
    jobFilterStatus,
    jobFilterFromDate,
    jobFilterToDate,
  ]);

  // Sync RateCard filters into rateCardsResource (skip initial mount to avoid double fetch)
  const rateFilterMountedRef = useRef(false);
  useEffect(() => {
    if (!rateFilterMountedRef.current) {
      rateFilterMountedRef.current = true;
      return;
    }
    rateCardsResource.updateFilter({
      vehicleTypeId: rateFilterVehicleTypeId ? Number(rateFilterVehicleTypeId) : undefined,
      vehicleId: rateFilterVehicleId ? Number(rateFilterVehicleId) : undefined,
      implementMasterId: rateFilterImplementMasterId ? Number(rateFilterImplementMasterId) : undefined,
      implementAssetId: rateFilterImplementId ? Number(rateFilterImplementId) : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rateFilterVehicleTypeId, rateFilterVehicleId, rateFilterImplementMasterId, rateFilterImplementId]);

  const paymentExtraQuery = useMemo(
    () => ({ settlementStatus: paymentFilterSettlement ? Number(paymentFilterSettlement) : undefined }),
    [paymentFilterSettlement]
  );

  const activeJobFilterCount = [
    jobFilterVehicle,
    jobFilterImplement,
    jobFilterDriver,
    jobFilterCustomer,
    jobFilterFromDate,
    jobFilterToDate,
  ].filter(Boolean).length;

  const clearJobFilters = () => {
    setJobFilterVehicle('');
    setJobFilterImplement('');
    setJobFilterDriver('');
    setJobFilterCustomer('');
    setJobFilterStatus('');
    setJobFilterFromDate('');
    setJobFilterToDate('');
  };

  const activeRateFilterCount = [
    rateFilterVehicleTypeId,
    rateFilterVehicleId,
    rateFilterImplementMasterId,
    rateFilterImplementId,
  ].filter(Boolean).length;

  const clearRateFilters = () => {
    setRateFilterVehicleTypeId('');
    setRateFilterVehicleId('');
    setRateFilterImplementMasterId('');
    setRateFilterImplementId('');
    setRateFilterStatus('');
  };

  const jobStats = useMemo(() => {
    const scheduled = jobsList.filter((j) => j.jobStatus === JobStatusType.Scheduled);
    const inProgress = jobsList.filter((j) => j.jobStatus === JobStatusType.In_Progress);
    const completed = jobsList.filter((j) => j.jobStatus === JobStatusType.Completed);
    const cancelled = jobsList.filter((j) => j.jobStatus === JobStatusType.Cancelled);
    const inProgressSum = inProgress.reduce((acc, j) => acc + Number(j.totalAmount || 0), 0);
    const completedSum = completed.reduce((acc, j) => acc + Number(j.totalAmount || 0), 0);
    return {
      total: jobsList.length,
      scheduledCount: scheduled.length,
      inProgressCount: inProgress.length,
      inProgressSum,
      completedCount: completed.length,
      completedSum,
      cancelledCount: cancelled.length,
    };
  }, [jobsList]);

  const sortedJobsData = useMemo(() => {
    if (!jobsResource.data) return null;
    const items = [...jobsResource.data.items].sort((a, b) => {
      if (jobSortBy === 'oldest') {
        return parseApiDateMs(a.createdAt) - parseApiDateMs(b.createdAt);
      }
      if (jobSortBy === 'amountDesc') {
        return Number(b.totalAmount || 0) - Number(a.totalAmount || 0);
      }
      if (jobSortBy === 'amountAsc') {
        return Number(a.totalAmount || 0) - Number(b.totalAmount || 0);
      }
      return parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt);
    });
    return { ...jobsResource.data, items };
  }, [jobsResource.data, jobSortBy]);

  const sortedRateCardsData = useMemo(() => {
    if (!rateCardsResource.data) return null;
    const filtered = rateCardsResource.data.items.filter((rc) => {
      if (rateFilterStatus === 'active') return rc.isActive;
      if (rateFilterStatus === 'inactive') return !rc.isActive;
      return true;
    });
    const items = [...filtered].sort((a, b) => {
      if (rateSortBy === 'waitDesc') {
        return Number(b.waitingChargePerHour || 0) - Number(a.waitingChargePerHour || 0);
      }
      if (rateSortBy === 'newest') {
        return parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt);
      }
      return (a.rateCardName || '').localeCompare(b.rateCardName || '');
    });
    if (rateFilterStatus) {
      return {
        ...rateCardsResource.data,
        items,
        totalCount: items.length,
        totalPages: 1,
        pageNumber: 1,
        hasPreviousPage: false,
        hasNextPage: false,
      };
    }
    return { ...rateCardsResource.data, items };
  }, [rateCardsResource.data, rateSortBy, rateFilterStatus]);

  const allVehicleOptions = useMemo(
    () => vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
    [vehicles]
  );

  const allImplementOptions = useMemo(
    () =>
      implementsList.map((i) => ({
        value: i.implementAssetId,
        label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
      })),
    [implementsList]
  );

  const allCustomerOptions = useMemo(
    () => customers.map((c) => ({ value: c.userId, label: `${c.name} (${c.phoneNo})` })),
    [customers]
  );

  const allCrewOptions = useMemo(
    () => crewCandidates.map((c) => ({ value: c.userId, label: `${c.name} (${c.phoneNo})` })),
    [crewCandidates]
  );

  const handleConfirmDeleteJob = async () => {
    if (!deletingJob) return;
    setDeletingBusy(true);
    try {
      await jobsService.remove(deletingJob.jobId);
      toastSuccess('Job deleted.');
      invalidateCache('lookup:jobs');
      invalidateCache('reports:');
      setDeletingJob(null);
      jobsResource.refresh();
      void loadLookups();
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to delete job.'));
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleConfirmDeleteRateCard = async () => {
    if (!deletingRateCard) return;
    setDeletingBusy(true);
    try {
      await rateCardsService.remove(deletingRateCard.rateCardId);
      toastSuccess('Rate card deleted.');
      invalidateCache('lookup:rate-cards');
      setDeletingRateCard(null);
      rateCardsResource.refresh();
      void loadLookups();
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to delete rate card.'));
    } finally {
      setDeletingBusy(false);
    }
  };

  const getJobPaymentMeta = (row: JobDto) => {
    if (row.jobStatus === JobStatusType.Cancelled) {
      return {
        kind: 'disabled' as const,
        className: 'border-line bg-subtle/60 text-muted/60',
        tooltip: t('Cancelled'),
      };
    }

    const total = Math.max(0, Number(row.totalAmount || 0));
    const paid = Math.max(0, Number(row.paidAmount ?? 0));
    const due = Math.max(0, Number(row.balanceAmount ?? Math.max(0, total - paid)));

    if (total > 0.01 && due <= 0.01) {
      const settledAmt = paid > 0.01 ? paid : total;
      return {
        kind: 'paid' as const,
        className: 'border-success/35 bg-success/15 text-success-text hover:bg-success/25',
        tooltip: `${t('Paid')} (${formatCurrency(settledAmt)}) — ${t('View Payments')}`,
      };
    }

    if (paid > 0.01 && due > 0.01) {
      return {
        kind: 'partial' as const,
        className: 'border-warning/45 bg-warning/15 text-warning-text hover:bg-warning/25',
        tooltip: `${t('Partially Paid')} (${formatCurrency(paid)} / ${formatCurrency(total)}) — ${t('Make Payment')}`,
      };
    }

    if (due > 0.01) {
      return {
        kind: 'unpaid' as const,
        className: 'border-danger/35 bg-danger/15 text-danger-text hover:bg-danger/25',
        tooltip: `${t('Unpaid')} (${formatCurrency(due)}) — ${t('Make Payment')}`,
      };
    }

    return {
      kind: 'disabled' as const,
      className: 'border-line bg-subtle/60 text-muted/60',
      tooltip: t('No balance due'),
    };
  };

  const handleJobPaymentClick = (row: JobDto) => {
    const meta = getJobPaymentMeta(row);
    if (meta.kind === 'disabled' || !canOpenPaymentsTab) return;
    setPaymentInitialSearch(row.jobKey);
    setPaymentPanelKey((k) => k + 1);
    if (meta.kind === 'paid' || !canCreateJobPayment) {
      setPaymentPrefill(null);
      setClientPaymentOpen(false);
    } else {
      setPaymentPrefill({ customerId: row.customerId, jobId: row.jobId });
      setClientPaymentOpen(true);
    }
    setTab('payments');
  };

  const handleTabChange = (nextTab: string) => {
    if (nextTab === 'payments') {
      setPaymentInitialSearch('');
      setPaymentPrefill(null);
      setClientPaymentOpen(false);
      setPaymentPanelKey((k) => k + 1);
    } else {
      setPaymentPrefill(null);
      setClientPaymentOpen(false);
    }
    setTab(nextTab);
  };

  const jobColumns: ColumnDef<JobDto>[] = [
    {
      key: 'key',
      header: 'Job Key',
      render: (r) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-ink">{r.jobKey}</span>
          {r.workLocation && <p className="text-[11px] text-secondary truncate md:max-w-[180px]">{r.workLocation}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge translate color={getJobStatusBadgeColor(r.jobStatus)}>
          {formatEnumLabel(r.jobStatusLabel, 'Scheduled')}
        </Badge>
      ),
    },
    {
      key: 'dates',
      header: 'Schedule',
      render: (r) => (
        <span className="font-mono text-xs text-secondary">
          {r.jobStartDate}
          {r.jobEndDate && r.jobEndDate !== r.jobStartDate ? ` → ${r.jobEndDate}` : ''}
        </span>
      ),
    },
    {
      key: 'vehCrew',
      header: 'Vehicles & Crew',
      render: (r) => (
        <div className="space-y-0.5 md:max-w-[240px]">
          <div className="flex flex-wrap items-center gap-1">
            <Badge color="blue">
              {r.vehicleSummary ? r.vehicleSummary : `${r.vehicleLogs?.length || 0} ${t('log(s)')}`}
            </Badge>
          </div>
          <p className="text-xs text-secondary truncate">{r.crewSummary || t('Unassigned Crew')}</p>
        </div>
      ),
    },
    {
      key: 'cust',
      header: 'Client',
      render: (r) => r.customerName || `#${r.customerId}`,
    },
    {
      key: 'sub',
      header: 'Work Subtotal',
      render: (r) => <span className="tabular-nums text-ink">{formatCurrency(r.subtotalAmount)}</span>,
    },
    {
      key: 'wait',
      header: 'Waiting',
      render: (r) =>
        r.additionalAmount > 0 ? <Badge color="amber">{formatCurrency(r.additionalAmount)}</Badge> : '-',
    },
    {
      key: 'tot',
      header: 'Total Amount',
      render: (r) => <span className="font-semibold text-ink tabular-nums">{formatCurrency(r.totalAmount)}</span>,
    },
    {
      key: 'payment',
      header: 'Payment',
      className: 'text-center whitespace-nowrap',
      render: (r) => {
        const meta = getJobPaymentMeta(r);
        const disabled = meta.kind === 'disabled' || !canOpenPaymentsTab;
        const labelText =
          meta.kind === 'paid'
            ? t('Paid')
            : meta.kind === 'partial'
              ? t('Partial')
              : meta.kind === 'unpaid'
                ? t('Unpaid')
                : '-';
        return (
          <div className="inline-flex items-center justify-center">
            <button
              type="button"
              disabled={disabled}
              title={meta.tooltip}
              aria-label={meta.tooltip}
              onClick={(e) => {
                e.stopPropagation();
                handleJobPaymentClick(r);
              }}
              className={`min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${meta.className} ${
                disabled ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <MakePaymentIcon className="w-4 h-4 shrink-0" />
              <span className="md:hidden">{labelText}</span>
            </button>
          </div>
        );
      },
    },
  ];

  const rateCardColumns: ColumnDef<RateCardDto>[] = [
    {
      key: 'name',
      header: 'Rate Card',
      render: (r) => (
        <div className="space-y-0.5">
          <p className="font-medium text-ink">{r.rateCardName}</p>
          {r.customerName && <p className="text-[11px] text-secondary">{t('Client')}: {r.customerName}</p>}
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Applies To',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.vehicleNumber && <Badge color="blue">{r.vehicleNumber}</Badge>}
          {r.vehicleTypeName && <Badge color="info">{r.vehicleTypeName}</Badge>}
          {r.implementationName && <Badge color="amber">{r.implementationName}</Badge>}
          {r.implementCode && <Badge color="slate">{r.implementCode}</Badge>}
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Multi-Unit Rates',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          {r.items && r.items.length > 0 ? (
            r.items.map((it) => (
              <span
                key={it.rateCardItemId}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-subtle border border-line text-xs tabular-nums"
              >
                <span className="text-secondary">{t(formatEnumLabel(it.unitTypeLabel))}:</span>
                <span className="font-semibold text-success-text tabular-nums">
                  {formatCurrency(it.unitRate)}
                </span>
              </span>
            ))
          ) : (
            <span className="text-xs text-muted">-</span>
          )}
        </div>
      ),
    },
    {
      key: 'wait',
      header: 'Waiting / Hr',
      render: (r) => (r.waitingChargePerHour != null ? formatCurrency(r.waitingChargePerHour) : '-'),
    },
    {
      key: 'act',
      header: 'Status',
      render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ];

  const createJobButton = canAction('jobs', 'Create') ? (
    <Button
      type="button"
      size="sm"
      pill
      onClick={() => {
        setEditingJob(null);
        setJobModalOpen(true);
      }}
    >
      <Plus className="w-4 h-4" />
      {t('Create Job')}
    </Button>
  ) : null;

  const createRateCardButton = canAction('rate_cards', 'Create') ? (
    <Button
      type="button"
      size="sm"
      pill
      onClick={() => {
        setEditingRateCard(null);
        setRateModalOpen(true);
      }}
    >
      <Plus className="w-4 h-4" />
      {t('Add Rate Card')}
    </Button>
  ) : null;

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={handleTabChange} tabs={visibleTabs} />

      {tab === 'jobs' && (
        <div className="space-y-4">
          {lastCreatedJob && (
            <GeneratedCodeBanner
              title="New Job Scheduled"
              code={lastCreatedJob.jobKey}
              copyLabel="Copy Job Key"
              copiedToastPrefix="Job Key copied:"
              details={
                <>
                  {t('Vehicles')}: {lastCreatedJob.vehicleSummary || '-'} • {t('Crew')}:{' '}
                  {lastCreatedJob.crewSummary || t('Unassigned')} • {t('Client')}:{' '}
                  {lastCreatedJob.customerName || `#${lastCreatedJob.customerId}`} • {t('Amount')}:{' '}
                  {formatCurrency(lastCreatedJob.totalAmount)}
                </>
              }
              onDismiss={() => setLastCreatedJob(null)}
            />
          )}

          {/* 4-Card KPI Strip (Jobs Screenshot Pattern) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <StatCard
              label="Total Jobs"
              value={jobStats.total}
              accent="slate"
              icon={<ClipboardList className="w-4 h-4" />}
              subtext={t('All scheduled & completed')}
              active={jobFilterStatus === ''}
              onClick={() => setJobFilterStatus('')}
            />
            <StatCard
              label="In Progress"
              value={jobStats.inProgressCount}
              accent="warning"
              icon={<Clock className="w-4 h-4" />}
              subtext={
                jobStats.inProgressSum > 0
                  ? `≈ ${formatCurrency(jobStats.inProgressSum)}`
                  : `${jobStats.scheduledCount} ${t('Scheduled')}`
              }
              active={jobFilterStatus === String(JobStatusType.In_Progress)}
              onClick={() =>
                setJobFilterStatus((prev) =>
                  prev === String(JobStatusType.In_Progress)
                    ? ''
                    : String(JobStatusType.In_Progress)
                )
              }
            />
            <StatCard
              label="Completed"
              value={jobStats.completedCount}
              accent="emerald"
              icon={<CheckCircle2 className="w-4 h-4" />}
              subtext={formatCurrency(jobStats.completedSum)}
              active={jobFilterStatus === String(JobStatusType.Completed)}
              onClick={() =>
                setJobFilterStatus((prev) =>
                  prev === String(JobStatusType.Completed)
                    ? ''
                    : String(JobStatusType.Completed)
                )
              }
            />
            <StatCard
              label="Cancelled"
              value={jobStats.cancelledCount}
              accent="danger"
              icon={<XCircle className="w-4 h-4" />}
              subtext={t('Excluded')}
              active={jobFilterStatus === String(JobStatusType.Cancelled)}
              onClick={() =>
                setJobFilterStatus((prev) =>
                  prev === String(JobStatusType.Cancelled)
                    ? ''
                    : String(JobStatusType.Cancelled)
                )
              }
            />
          </div>

          <FilterToolbarCard
            search={jobsResource.search}
            searchPlaceholder="Search job key, location, customer, or vehicle..."
            onSearchChange={jobsResource.handleSearchChange}
            statusPillVariant="badges"
            activeStatusKey={jobFilterStatus}
            onStatusChange={setJobFilterStatus}
            statusPills={[
              { key: '', label: 'All', count: jobStats.total, tone: 'dark' },
              {
                key: String(JobStatusType.Scheduled),
                label: 'Scheduled',
                count: jobStats.scheduledCount,
                tone: 'blue',
              },
              {
                key: String(JobStatusType.In_Progress),
                label: 'In Progress',
                count: jobStats.inProgressCount,
                tone: 'amber',
              },
              {
                key: String(JobStatusType.Completed),
                label: 'Completed',
                count: jobStats.completedCount,
                tone: 'green',
              },
              {
                key: String(JobStatusType.Cancelled),
                label: 'Cancelled',
                count: jobStats.cancelledCount,
                tone: 'red',
              },
            ]}
            sortValue={jobSortBy}
            onSortChange={setJobSortBy}
            sortOptions={[
              { value: 'newest', label: 'Date (Newest)' },
              { value: 'oldest', label: 'Date (Oldest)' },
              { value: 'amountDesc', label: 'Amount: High to Low' },
              { value: 'amountAsc', label: 'Amount: Low to High' },
            ]}
            activeFilterCount={activeJobFilterCount}
            onClearFilters={clearJobFilters}
            filterSlots={[
              {
                key: 'fromDate',
                label: 'From Date',
                node: (
                  <DatePicker
                    compact
                    pill
                    clearable
                    placeholder="From Date"
                    value={jobFilterFromDate}
                    onChange={setJobFilterFromDate}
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
                    placeholder="To Date"
                    value={jobFilterToDate}
                    onChange={setJobFilterToDate}
                  />
                ),
              },
              {
                key: 'customer',
                label: 'Customer',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Customers"
                    value={jobFilterCustomer}
                    onChange={(e) => setJobFilterCustomer(e.target.value)}
                    options={allCustomerOptions}
                  />
                ),
              },
              {
                key: 'vehicle',
                label: 'Vehicle',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Vehicles"
                    value={jobFilterVehicle}
                    onChange={(e) => setJobFilterVehicle(e.target.value)}
                    options={allVehicleOptions}
                  />
                ),
              },
              {
                key: 'implement',
                label: 'Implement',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Implements"
                    value={jobFilterImplement}
                    onChange={(e) => setJobFilterImplement(e.target.value)}
                    options={allImplementOptions}
                  />
                ),
              },
              {
                key: 'crew',
                label: 'Crew',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Crew"
                    value={jobFilterDriver}
                    onChange={(e) => setJobFilterDriver(e.target.value)}
                    options={allCrewOptions}
                  />
                ),
              },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-jobs',
                sortedJobsData?.items ?? [],
                [
                  { header: 'Job Key', value: (r) => r.jobKey },
                  { header: 'Status', value: (r) => formatEnumLabel(r.jobStatusLabel, 'Scheduled') },
                  { header: 'Start Date', value: (r) => r.jobStartDate },
                  { header: 'End Date', value: (r) => r.jobEndDate || '' },
                  { header: 'Location', value: (r) => r.workLocation || '' },
                  { header: 'Vehicles', value: (r) => r.vehicleSummary || '' },
                  { header: 'Crew', value: (r) => r.crewSummary || '' },
                  { header: 'Client', value: (r) => r.customerName || `#${r.customerId}` },
                  { header: 'Work Subtotal', value: (r) => r.subtotalAmount },
                  { header: 'Waiting', value: (r) => r.additionalAmount },
                  { header: 'Total Amount', value: (r) => r.totalAmount },
                ],
                {
                  startNumber:
                    (Math.max(1, jobsResource.pageNumber) - 1) * jobsResource.pageSize + 1,
                }
              )
            }
            exportDisabled={(sortedJobsData?.items?.length ?? 0) === 0}
            primaryAction={createJobButton}
          />

          <DataTable
            variant="standalone"
            hideToolbar
            selectedRowKey={inspectingJob?.jobId ?? editingJob?.jobId ?? null}
            onRowClick={(row) => setInspectingJob(row)}
            data={sortedJobsData}
            loading={jobsResource.loading}
            pageNumber={jobsResource.pageNumber}
            pageSize={jobsResource.pageSize}
            search={jobsResource.search}
            searchPlaceholder="Search job key, location, customer, or vehicle..."
            onSearchChange={jobsResource.handleSearchChange}
            onPageChange={jobsResource.setPageNumber}
            onPageSizeChange={jobsResource.handlePageSizeChange}
            rowKey={(r) => r.jobId}
            columns={jobColumns}
            onEdit={
              canAction('jobs', 'Edit')
                ? (row) => {
                  setEditingJob(row);
                  setJobModalOpen(true);
                }
                : undefined
            }
            onDelete={canAction('jobs', 'Delete') ? (row) => setDeletingJob(row) : undefined}
          />

          <JobFormModal
            isOpen={jobModalOpen}
            editing={editingJob}
            vehicles={vehicles}
            implementsList={implementsList}
            rateCards={rateCardsList}
            customers={customers}
            crewCandidates={crewCandidates}
            roles={roles}
            existingJobs={jobsList}
            onClose={() => setJobModalOpen(false)}
            onSaved={(saved, isEdit) => {
              if (!isEdit) setLastCreatedJob(saved);
              invalidateCache('lookup:jobs');
              invalidateCache('reports:');
              jobsResource.refresh();
              void loadLookups();
            }}
          />

          <ConfirmDialog
            isOpen={Boolean(deletingJob)}
            onClose={() => setDeletingJob(null)}
            onConfirm={() => void handleConfirmDeleteJob()}
            isLoading={deletingBusy}
            title="Delete Job Order"
            message={`${t('Are you sure you want to remove Job')} ${deletingJob?.jobKey || ''}?`}
          />

          <RecordDetailModal
            isOpen={Boolean(inspectingJob)}
            onClose={() => setInspectingJob(null)}
            title="Job Order Details"
            profile={
              inspectingJob
                ? {
                    modalTitle: 'Job Order Details',
                    initials: 'JB',
                    title: inspectingJob.jobKey,
                    subtitle: inspectingJob.customerName || `${t('Client')} #${inspectingJob.customerId}`,
                    statusText: formatEnumLabel(inspectingJob.jobStatusLabel, 'Scheduled'),
                    statusColor: getJobStatusBadgeColor(inspectingJob.jobStatus),
                    metaChips: [
                      {
                        label:
                          inspectingJob.jobEndDate && inspectingJob.jobEndDate !== inspectingJob.jobStartDate
                            ? `${inspectingJob.jobStartDate} → ${inspectingJob.jobEndDate}`
                            : inspectingJob.jobStartDate,
                        icon: <Clock className="w-3 h-3 text-secondary" />,
                      },
                      ...(inspectingJob.workLocation
                        ? [{ label: inspectingJob.workLocation }]
                        : []),
                    ],
                    sections: [
                      {
                        title: 'Dispatch & Schedule',
                        icon: <ClipboardList className="w-4 h-4" />,
                        fields: [
                          { label: 'Job Key', value: <span className="font-mono">{inspectingJob.jobKey}</span> },
                          { label: 'Client', value: inspectingJob.customerName || `#${inspectingJob.customerId}` },
                          {
                            label: 'Schedule',
                            value:
                              inspectingJob.jobEndDate && inspectingJob.jobEndDate !== inspectingJob.jobStartDate
                                ? `${inspectingJob.jobStartDate} → ${inspectingJob.jobEndDate}`
                                : inspectingJob.jobStartDate,
                          },
                          { label: 'Work Location', value: inspectingJob.workLocation || '-' },
                          {
                            label: 'Vehicles',
                            value: inspectingJob.vehicleSummary || `${inspectingJob.vehicleLogs?.length || 0} ${t('log(s)')}`,
                          },
                          { label: 'Crew', value: inspectingJob.crewSummary || t('Unassigned Crew') },
                        ],
                      },
                      {
                        title: 'Billing Summary',
                        icon: <CreditCard className="w-4 h-4" />,
                        fields: [
                          { label: 'Work Subtotal', value: formatCurrency(inspectingJob.subtotalAmount) },
                          { label: 'Waiting Charges', value: formatCurrency(inspectingJob.additionalAmount) },
                          { label: 'Total Amount', value: formatCurrency(inspectingJob.totalAmount) },
                          { label: 'Paid Amount', value: formatCurrency(inspectingJob.paidAmount ?? 0) },
                          {
                            label: 'Balance',
                            value: formatCurrency(
                              inspectingJob.balanceAmount ??
                                Math.max(0, inspectingJob.totalAmount - (inspectingJob.paidAmount ?? 0))
                            ),
                          },
                          { label: 'Created', value: formatDateTime(inspectingJob.createdAt) },
                          { label: 'Updated', value: inspectingJob.updatedAt ? formatDateTime(inspectingJob.updatedAt) : '-' },
                        ],
                        note: inspectingJob.notes || undefined,
                      },
                    ],
                    tables: [
                      {
                        title: 'Vehicle Work Logs, Billing & Crew',
                        emptyText: 'No vehicle logs recorded for this job.',
                        columns: [
                          { key: 'workDate', header: 'Work Date' },
                          { key: 'vehicle', header: 'Vehicle / Implement' },
                          { key: 'rateCard', header: 'Rate Card' },
                          { key: 'readings', header: 'Readings' },
                          { key: 'crew', header: 'Crew' },
                          { key: 'billing', header: 'Billing Items' },
                          { key: 'total', header: 'Line Total', align: 'right' },
                        ],
                        rows: (inspectingJob.vehicleLogs || []).map((log) => ({
                          workDate: <span className="font-mono text-xs">{log.workDate}</span>,
                          vehicle: (
                            <div className="space-y-0.5">
                              <span className="font-mono font-semibold text-ink">
                                {log.vehicleNumber || `#${log.vehicleId}`}
                              </span>
                              {log.implementCode && (
                                <p className="text-[11px] text-secondary">
                                  {log.implementCode}
                                  {log.implementName ? ` — ${log.implementName}` : ''}
                                </p>
                              )}
                            </div>
                          ),
                          rateCard: log.rateCardName || (log.rateCardId ? `#${log.rateCardId}` : '-'),
                          readings:
                            log.startReading != null || log.endReading != null
                              ? `${log.startReading ?? '-'} → ${log.endReading ?? '-'}`
                              : '-',
                          crew:
                            log.crewAssignments && log.crewAssignments.length > 0
                              ? log.crewAssignments
                                  .map(
                                    (c) =>
                                      `${c.userName || `#${c.userId}`}${c.roleName ? ` (${c.roleName})` : ''}`
                                  )
                                  .join(', ')
                              : '-',
                          billing:
                            log.billingItems && log.billingItems.length > 0
                              ? log.billingItems
                                  .map(
                                    (b) =>
                                      `${formatEnumLabel(b.unitTypeLabel)}: ${b.quantity} × ${formatCurrency(b.ratePerUnit)}`
                                  )
                                  .join('; ')
                              : '-',
                          total: <span className="font-semibold text-ink">{formatCurrency(log.lineTotalAmount)}</span>,
                        })),
                      },
                    ],
                  }
                : null
            }
            canEdit={canAction('jobs', 'Edit')}
            onEdit={() => {
              if (!inspectingJob) return;
              const target = inspectingJob;
              setInspectingJob(null);
              setEditingJob(target);
              setJobModalOpen(true);
            }}
            canDelete={canAction('jobs', 'Delete')}
            onDelete={() => {
              if (!inspectingJob) return;
              const target = inspectingJob;
              setInspectingJob(null);
              setDeletingJob(target);
            }}
          />
        </div>
      )}

      {tab === 'rate-cards' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={rateCardsResource.search}
            searchPlaceholder="Search rate card name, vehicle, or implement..."
            onSearchChange={rateCardsResource.handleSearchChange}
            statusLabel="Status"
            statusPillVariant="badges"
            activeStatusKey={rateFilterStatus}
            onStatusChange={setRateFilterStatus}
            statusPills={[
              { key: '', label: 'All', tone: 'dark' },
              { key: 'active', label: 'Active', tone: 'green' },
              { key: 'inactive', label: 'Inactive', tone: 'red' },
            ]}
            sortValue={rateSortBy}
            onSortChange={setRateSortBy}
            sortOptions={[
              { value: 'nameAsc', label: 'Name (A–Z)' },
              { value: 'waitDesc', label: 'Waiting Charge: High to Low' },
              { value: 'newest', label: 'Date (Newest)' },
            ]}
            activeFilterCount={activeRateFilterCount}
            onClearFilters={clearRateFilters}
            filterSlots={[
              {
                key: 'vehicleType',
                label: 'Vehicle Type',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Vehicle Types"
                    value={rateFilterVehicleTypeId}
                    onChange={(e) => setRateFilterVehicleTypeId(e.target.value)}
                    options={vehicleTypes.map((vt) => ({ value: vt.vehicleTypeId, label: vt.typeName }))}
                  />
                ),
              },
              {
                key: 'vehicle',
                label: 'Vehicle',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Vehicles"
                    value={rateFilterVehicleId}
                    onChange={(e) => setRateFilterVehicleId(e.target.value)}
                    options={allVehicleOptions}
                  />
                ),
              },
              {
                key: 'implementMaster',
                label: 'Implement Master',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Implement Masters"
                    value={rateFilterImplementMasterId}
                    onChange={(e) => setRateFilterImplementMasterId(e.target.value)}
                    options={implementMasters.map((m) => ({
                      value: m.implementationMasterId,
                      label: m.typeName ? `${m.implementationName} (${m.typeName})` : m.implementationName,
                    }))}
                  />
                ),
              },
              {
                key: 'implement',
                label: 'Implement Asset',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Implement Assets"
                    value={rateFilterImplementId}
                    onChange={(e) => setRateFilterImplementId(e.target.value)}
                    options={allImplementOptions}
                  />
                ),
              },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-rate-cards',
                sortedRateCardsData?.items ?? [],
                [
                  { header: 'Rate Card', value: (r) => r.rateCardName },
                  { header: 'Client', value: (r) => r.customerName || '' },
                  { header: 'Vehicle Type', value: (r) => r.vehicleTypeName || '' },
                  { header: 'Vehicle', value: (r) => r.vehicleNumber || '' },
                  { header: 'Implement Master', value: (r) => r.implementationName || '' },
                  { header: 'Implement Asset', value: (r) => r.implementCode || '' },
                  {
                    header: 'Rates',
                    value: (r) =>
                      (r.items || [])
                        .map((it) => `${formatEnumLabel(it.unitTypeLabel)}: ${it.unitRate}`)
                        .join('; '),
                  },
                  { header: 'Waiting / Hr', value: (r) => r.waitingChargePerHour ?? '' },
                  { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
                ],
                {
                  startNumber:
                    (Math.max(1, rateCardsResource.pageNumber) - 1) * rateCardsResource.pageSize + 1,
                }
              )
            }
            exportDisabled={(sortedRateCardsData?.items?.length ?? 0) === 0}
            primaryAction={createRateCardButton}
          />

          <DataTable
            variant="standalone"
            hideToolbar
            selectedRowKey={inspectingRateCard?.rateCardId ?? editingRateCard?.rateCardId ?? null}
            onRowClick={(row) => setInspectingRateCard(row)}
            data={sortedRateCardsData}
            loading={rateCardsResource.loading}
            pageNumber={rateCardsResource.pageNumber}
            pageSize={rateCardsResource.pageSize}
            search={rateCardsResource.search}
            searchPlaceholder="Search rate card name, vehicle, or implement..."
            onSearchChange={rateCardsResource.handleSearchChange}
            onPageChange={rateCardsResource.setPageNumber}
            onPageSizeChange={rateCardsResource.handlePageSizeChange}
            rowKey={(r) => r.rateCardId}
            columns={rateCardColumns}
            onEdit={
              canAction('rate_cards', 'Edit')
                ? (row) => {
                  setEditingRateCard(row);
                  setRateModalOpen(true);
                }
                : undefined
            }
            onDelete={canAction('rate_cards', 'Delete') ? (row) => setDeletingRateCard(row) : undefined}
          />

          <RateCardFormModal
            isOpen={rateModalOpen}
            editing={editingRateCard}
            vehicleTypes={vehicleTypes}
            vehicles={vehicles}
            implementMasters={implementMasters}
            implementsList={implementsList}
            customers={customers}
            onClose={() => {
              setEditingRateCard(null);
              setRateModalOpen(false);
            }}
            onSaved={() => {
              setEditingRateCard(null);
              rateCardsResource.refresh();
              void loadLookups();
            }}
          />

          <ConfirmDialog
            isOpen={Boolean(deletingRateCard)}
            onClose={() => setDeletingRateCard(null)}
            onConfirm={() => void handleConfirmDeleteRateCard()}
            isLoading={deletingBusy}
            title="Delete Rate Card"
            message={`${t('Are you sure you want to remove rate card')} "${deletingRateCard?.rateCardName || ''}"?`}
          />

          <RecordDetailModal
            isOpen={Boolean(inspectingRateCard)}
            onClose={() => setInspectingRateCard(null)}
            title="Rate Card Details"
            profile={
              inspectingRateCard
                ? {
                    modalTitle: 'Rate Card Details',
                    initials: 'RC',
                    title: inspectingRateCard.rateCardName,
                    subtitle: inspectingRateCard.customerName
                      ? `${t('Client')}: ${inspectingRateCard.customerName}`
                      : t('Standard Fleet Rate Card'),
                    statusText: inspectingRateCard.isActive ? 'Active' : 'Inactive',
                    statusColor: inspectingRateCard.isActive ? 'green' : 'red',
                    sections: [
                      {
                        title: 'Rate Card Configuration',
                        icon: <Calculator className="w-4 h-4" />,
                        fields: [
                          { label: 'Rate Card Name', value: inspectingRateCard.rateCardName },
                          { label: 'Client Contract', value: inspectingRateCard.customerName || t('All Customers') },
                          { label: 'Vehicle Type', value: inspectingRateCard.vehicleTypeName || '-' },
                          { label: 'Vehicle', value: inspectingRateCard.vehicleNumber || '-' },
                          { label: 'Implement Master', value: inspectingRateCard.implementationName || '-' },
                          { label: 'Implement Asset', value: inspectingRateCard.implementCode || '-' },
                          {
                            label: 'Waiting Charge / Hr',
                            value:
                              inspectingRateCard.waitingChargePerHour != null
                                ? formatCurrency(inspectingRateCard.waitingChargePerHour)
                                : '-',
                          },
                          { label: 'Created', value: formatDateTime(inspectingRateCard.createdAt) },
                        ],
                        note: inspectingRateCard.description || undefined,
                      },
                    ],
                    tables: [
                      {
                        title: 'Multi-Unit Rate Rules',
                        emptyText: 'No rate line items configured.',
                        columns: [
                          { key: 'chargeType', header: 'Charge Type' },
                          { key: 'unitType', header: 'Unit Type' },
                          { key: 'rate', header: 'Unit Rate', align: 'right' },
                          { key: 'minUnits', header: 'Min Units', align: 'right' },
                          { key: 'mandatory', header: 'Mandatory' },
                        ],
                        rows: (inspectingRateCard.items || []).map((it) => ({
                          chargeType: formatEnumLabel(it.chargeTypeLabel, 'Base Charge'),
                          unitType: formatEnumLabel(it.unitTypeLabel, 'Hours'),
                          rate: <span className="font-semibold text-success-text">{formatCurrency(it.unitRate)}</span>,
                          minUnits: it.minUnits ?? '-',
                          mandatory: it.isMandatory ? <Badge color="blue">Yes</Badge> : 'No',
                        })),
                      },
                    ],
                  }
                : null
            }
            canEdit={canAction('rate_cards', 'Edit')}
            onEdit={() => {
              if (!inspectingRateCard) return;
              const target = inspectingRateCard;
              setInspectingRateCard(null);
              setEditingRateCard(target);
              setRateModalOpen(true);
            }}
            canDelete={canAction('rate_cards', 'Delete')}
            onDelete={() => {
              if (!inspectingRateCard) return;
              const target = inspectingRateCard;
              setInspectingRateCard(null);
              setDeletingRateCard(target);
            }}
          />
        </div>
      )}

      {tab === 'payments' && (
        <>
          <CrudPanel<JobPaymentDto>
            key={paymentPanelKey}
            title="Job Payments"
            addLabel="Record Payment"
            service={jobPaymentsService}
            rowKey={(r) => r.jobPaymentId}
            canCreate={canAction('job_payments', 'Create')}
            canEdit={canAction('job_payments', 'Edit')}
            canDelete={canAction('job_payments', 'Delete')}
            cacheInvalidatePrefix="lookup:jobs"
            extraQuery={paymentExtraQuery}
            initialSearch={paymentInitialSearch}
            onCreateClick={() => {
              setPaymentPrefill(null);
              setClientPaymentOpen(true);
            }}
            onSaved={() => {
              jobsResource.refresh();
              void loadLookups();
            }}
            getDetailProfile={(payment) => ({
              modalTitle: 'Job Payment Details',
              initials: 'JP',
              title: payment.jobKey,
              subtitle: payment.customerName || (payment.customerId ? `#${payment.customerId}` : t('Client Payment')),
              statusText:
                payment.settlementStatus === SettlementType.Fully_Paid
                  ? 'Fully Paid'
                  : payment.settlementStatus === SettlementType.Partially_Paid
                    ? 'Partially Paid'
                    : undefined,
              statusColor:
                payment.settlementStatus === SettlementType.Fully_Paid
                  ? 'green'
                  : payment.settlementStatus === SettlementType.Partially_Paid
                    ? 'amber'
                    : 'slate',
              sections: [
                {
                  title: 'Payment & Settlement',
                  icon: <CreditCard className="w-4 h-4" />,
                  fields: [
                    { label: 'Job Key', value: <span className="font-mono">{payment.jobKey}</span> },
                    { label: 'Client', value: payment.customerName || (payment.customerId ? `#${payment.customerId}` : '-') },
                    { label: 'Job Total', value: payment.jobTotalAmount != null ? formatCurrency(payment.jobTotalAmount) : '-' },
                    { label: 'Collected Amount', value: <span className="text-success-text">{formatCurrency(payment.collectedAmount)}</span> },
                    { label: 'Discount', value: payment.discount ? formatCurrency(payment.discount) : '-' },
                    { label: 'Payment Method', value: payment.paymentType ? t(payment.paymentType) : '-' },
                    { label: 'Recorded At', value: formatDateTime(payment.createdAt) },
                    { label: 'Updated At', value: payment.updatedAt ? formatDateTime(payment.updatedAt) : '-' },
                  ],
                },
              ],
            })}
            statusFilter={{
              label: 'Settlement',
              variant: 'badges',
              activeKey: paymentFilterSettlement,
              onChange: setPaymentFilterSettlement,
              pills: [
                { key: '', label: 'All', tone: 'dark' },
                { key: String(SettlementType.Fully_Paid), label: 'Fully Paid', tone: 'green' },
                { key: String(SettlementType.Partially_Paid), label: 'Partially Paid', tone: 'amber' },
              ],
            }}
            sortOptions={[
              {
                value: 'newest',
                label: 'Date (Newest)',
                compare: (a, b) => parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt),
              },
              {
                value: 'collectedDesc',
                label: 'Collected: High to Low',
                compare: (a, b) => Number(b.collectedAmount || 0) - Number(a.collectedAmount || 0),
              },
            ]}
            csvFilename="trams-job-payments"
            csvColumns={[
              { header: 'Job Key', value: (r) => r.jobKey },
              { header: 'Client', value: (r) => r.customerName || '' },
              { header: 'Job Total', value: (r) => r.jobTotalAmount ?? '' },
              { header: 'Collected', value: (r) => r.collectedAmount },
              { header: 'Discount', value: (r) => r.discount ?? 0 },
              {
                header: 'Settlement',
                value: (r) =>
                  r.settlementStatus === SettlementType.Fully_Paid
                    ? 'Fully Paid'
                    : r.settlementStatus === SettlementType.Partially_Paid
                      ? 'Partially Paid'
                      : '',
              },
              { header: 'Payment Method', value: (r) => r.paymentType || '' },
            ]}
            columns={[
              { key: 'key', header: 'Job Key', render: (r) => <span className="font-mono font-semibold text-ink">{r.jobKey}</span> },
              { key: 'cust', header: 'Client', render: (r) => r.customerName || '-' },
              { key: 'tot', header: 'Job Total', render: (r) => (r.jobTotalAmount != null ? formatCurrency(r.jobTotalAmount) : '-') },
              { key: 'amt', header: 'Collected', render: (r) => <span className="font-semibold text-success-text tabular-nums">{formatCurrency(r.collectedAmount)}</span> },
              { key: 'disc', header: 'Discount', render: (r) => (r.discount ? formatCurrency(r.discount) : '-') },
              {
                key: 'st',
                header: 'Settlement',
                render: (r) => (
                  <Badge translate color={r.settlementStatus === SettlementType.Fully_Paid ? 'green' : r.settlementStatus === SettlementType.Partially_Paid ? 'amber' : 'slate'}>
                    {r.settlementStatus === SettlementType.Fully_Paid
                      ? 'Fully Paid'
                      : r.settlementStatus === SettlementType.Partially_Paid
                        ? 'Partially Paid'
                        : '-'}
                  </Badge>
                ),
              },
              { key: 'type', header: 'Payment Method', render: (r) => (r.paymentType ? t(r.paymentType) : '-') },
            ]}
            fields={[
              {
                name: 'jobId',
                label: 'Job Order',
                type: 'select',
                numericSelect: true,
                required: true,
                options: (form) =>
                  jobsList
                    .filter(
                      (j) =>
                        j.jobId === Number(form.jobId) ||
                        (j.jobStatus !== JobStatusType.Cancelled &&
                          Number(j.balanceAmount ?? j.totalAmount) > 0.01)
                    )
                    .map((j) => ({
                      value: j.jobId,
                      label: `${j.jobKey}${j.vehicleSummary ? ` • ${j.vehicleSummary}` : ''} (${formatCurrency(j.balanceAmount ?? j.totalAmount)} due)`,
                    })),
              },
              {
                name: 'collectedAmount',
                label: 'Collected Amount',
                type: 'number',
                inputMode: 'decimal',
                required: true,
                min: 0,
                max: 999999999999.99,
                placeholder: 'e.g. 1500.00',
                validate: validateCurrencyAmount,
              },
              {
                name: 'discount',
                label: 'Discount',
                type: 'number',
                inputMode: 'decimal',
                min: 0,
                max: 999999999999.99,
                placeholder: 'e.g. 100.00',
                validate: validateCurrencyAmount,
              },
              { name: 'settlementStatus', label: 'Settlement Status', type: 'select', numericSelect: true, translateOptions: true, defaultValue: SettlementType.Fully_Paid, options: settlementOptions },
              {
                name: 'paymentType',
                label: 'Payment Mode',
                type: 'select',
                translateOptions: true,
                defaultValue: 'UPI',
                options: [
                  { value: 'Cash', label: 'Cash' },
                  { value: 'UPI', label: 'UPI' },
                  { value: 'Bank Transfer', label: 'Bank Transfer' },
                  { value: 'Cheque', label: 'Cheque' },
                ],
              },
            ]}
          />

          <ClientPaymentModal
            isOpen={clientPaymentOpen}
            customers={customers}
            allJobs={jobsList}
            initialCustomerId={paymentPrefill?.customerId ?? null}
            initialJobId={paymentPrefill?.jobId ?? null}
            onClose={() => {
              setClientPaymentOpen(false);
              setPaymentPrefill(null);
            }}
            onSaved={() => {
              setPaymentPrefill(null);
              setPaymentPanelKey((k) => k + 1);
              jobsResource.refresh();
              invalidateCache('lookup:jobs');
              void loadLookups();
            }}
          />
        </>
      )}
    </div>
  );
};
