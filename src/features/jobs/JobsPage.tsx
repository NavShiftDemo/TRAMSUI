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
} from '@/components/common';
import { Badge, Button, ConfirmDialog, DatePicker, Select, StatCard, Tabs } from '@/components/ui';
import {
  implementAssetsService,
  implementationMastersService,
  jobPaymentsService,
  jobsService,
  rateCardsService,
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
import { JobFormModal } from './JobFormModal';
import { RateCardFormModal } from './RateCardFormModal';

export const JobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { canAction } = usePermissions();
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
  const [deletingJob, setDeletingJob] = useState<JobDto | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Rate card filters & modal state
  const [rateFilterVehicleTypeId, setRateFilterVehicleTypeId] = useState('');
  const [rateFilterVehicleId, setRateFilterVehicleId] = useState('');
  const [rateFilterImplementMasterId, setRateFilterImplementMasterId] = useState('');
  const [rateFilterImplementId, setRateFilterImplementId] = useState('');
  const [rateSortBy, setRateSortBy] = useState('nameAsc');
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [editingRateCard, setEditingRateCard] = useState<RateCardDto | null>(null);
  const [deletingRateCard, setDeletingRateCard] = useState<RateCardDto | null>(null);

  // Payment filters
  const [paymentFilterSettlement, setPaymentFilterSettlement] = useState('');

  const jobsResource = usePaginatedResource<JobDto>(jobsService.getAll);
  const rateCardsResource = usePaginatedResource<RateCardDto>(rateCardsService.getAll);

  const loadLookups = useCallback(async () => {
    try {
      const [v, vt, c, crew, im, impl, j, rc] = await Promise.all([
        getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      const [v, vt, c, crew, impl, j, rc] = await Promise.all([
          getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as VehicleDto[]),
          getOrFetch('lookup:vehicleTypes', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as VehicleTypeDto[]),
          getOrFetch('lookup:users:customers', () => jobsService.getCustomers({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as CustomerDropdownDto[]),
          getOrFetch('lookup:crew-candidates', () => jobsService.getCrewCandidates()).catch(() => [] as CrewCandidateDropdownDto[]),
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
      setImplementMasters(im);
      setImplementsList(impl);
      setJobsList(j);
      setRateCardsList(rc);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load job lookup data.'));
    }
  }, [getOrFetch, toastError]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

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
    const items = [...rateCardsResource.data.items].sort((a, b) => {
      if (rateSortBy === 'waitDesc') {
        return Number(b.waitingChargePerHour || 0) - Number(a.waitingChargePerHour || 0);
      }
      if (rateSortBy === 'newest') {
        return parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt);
      }
      return (a.rateCardName || '').localeCompare(b.rateCardName || '');
    });
    return { ...rateCardsResource.data, items };
  }, [rateCardsResource.data, rateSortBy]);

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
        <Badge color={getJobStatusBadgeColor(r.jobStatus)}>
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
                <span className="text-secondary">{formatEnumLabel(it.unitTypeLabel)}:</span>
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
      render: (r) => <Badge color={r.isActive ? 'green' : 'slate'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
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
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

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
              exportRowsToCsv('trams-jobs', sortedJobsData?.items ?? [], [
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
              ])
            }
            exportDisabled={(sortedJobsData?.items?.length ?? 0) === 0}
            primaryAction={createJobButton}
          />

          <DataTable
            variant="standalone"
            hideToolbar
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
            existingJobs={jobsList}
            onClose={() => setJobModalOpen(false)}
            onSaved={(saved, isEdit) => {
              if (!isEdit) setLastCreatedJob(saved);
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
        </div>
      )}

      {tab === 'waiting' && (
        <CrudPanel<AdditionalJobDto>
          title="Waiting & Additional Charges"
          addLabel="Add Waiting Charge"
          service={additionalJobsService}
          rowKey={(r) => r.waitingId}
          canCreate={canAction('waiting_charges', 'Create')}
          canEdit={canAction('waiting_charges', 'Edit')}
          canDelete={canAction('waiting_charges', 'Delete')}
          cacheInvalidatePrefix="lookup:jobs"
          extraQuery={waitingExtraQuery}
          importantNotes={[
            'Waiting end time must be on or after waiting start time.',
            'Attach an optional Vehicle Log entry when a job involves multiple vehicles or dates.',
          ]}
          procedureSteps={[
            'Select the scheduled Job Key and enter start/end timestamps.',
            'Enter the waiting charge amount and brief operational reason.',
            'Submit to update job waiting totals automatically.',
          ]}
          onSaved={() => {
            jobsResource.refresh();
            void loadLookups();
          }}
          filterSlots={[
            {
              key: 'jobId',
              label: 'Job Order',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Jobs"
                  value={waitingFilterJobId}
                  onChange={(e) => setWaitingFilterJobId(e.target.value)}
                  options={jobsList.map((j) => ({
                    value: j.jobId,
                    label: `${j.jobKey}${j.vehicleSummary ? ` (${j.vehicleSummary})` : ''}`,
                  }))}
                />
              ),
            },
          ]}
          activeFilterCount={waitingFilterJobId ? 1 : 0}
          onClearFilters={() => setWaitingFilterJobId('')}
          sortOptions={[
            {
              value: 'newest',
              label: 'Date (Newest)',
              compare: (a, b) => parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt),
            },
            {
              value: 'amountDesc',
              label: 'Amount: High to Low',
              compare: (a, b) => Number(b.amount || 0) - Number(a.amount || 0),
            },
          ]}
          csvFilename="trams-waiting-charges"
          csvColumns={[
            { header: 'Job Key', value: (r) => r.jobKey || `Job #${r.jobId}` },
            { header: 'Vehicle', value: (r) => r.vehicleNumber || '' },
            { header: 'Work Date', value: (r) => r.workDate || '' },
            { header: 'Start Time', value: (r) => formatDateTime(r.waitingStartTime) },
            { header: 'End Time', value: (r) => formatDateTime(r.waitingEndTime) },
            { header: 'Amount', value: (r) => r.amount },
            { header: 'Reason', value: (r) => r.reason || '' },
          ]}
          columns={[
            { key: 'job', header: 'Job Key', render: (r) => <span className="font-mono font-semibold text-ink">{r.jobKey || `Job #${r.jobId}`}</span> },
            {
              key: 'log',
              header: 'Vehicle / Date',
              render: (r) =>
                r.vehicleNumber ? (
                  <span className="text-xs text-ink">
                    {r.vehicleNumber}
                    {r.workDate ? ` • ${r.workDate}` : ''}
                  </span>
                ) : (
                  '-'
                ),
            },
            { key: 'start', header: 'Start Time', render: (r) => formatDateTime(r.waitingStartTime) },
            { key: 'end', header: 'End Time', render: (r) => formatDateTime(r.waitingEndTime) },
            { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-warning-text tabular-nums">{formatCurrency(r.amount)}</span> },
            { key: 'reason', header: 'Reason', render: (r) => r.reason || '-' },
          ]}
          fields={[
            {
              name: 'jobId',
              label: 'Job',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              omitOnEdit: true,
              onChangeEffect: () => ({ jobVehicleLogId: '' }),
              options: jobsList.map((j) => ({
                value: j.jobId,
                label: `${j.jobKey}${j.vehicleSummary ? ` (${j.vehicleSummary})` : ''}`,
              })),
            },
            {
              name: 'jobVehicleLogId',
              label: 'Vehicle Log (Optional)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              placeholder: 'Specific Vehicle / Date Log',
              options: (form) => {
                const job = jobsList.find((j) => j.jobId === Number(form.jobId));
                return (job?.vehicleLogs || []).map((vl) => ({
                  value: vl.jobVehicleLogId,
                  label: `${vl.workDate} — ${vl.vehicleNumber || `#${vl.vehicleId}`}`,
                }));
              },
            },
            {
              name: 'amount',
              label: 'Waiting Charge Amount',
              type: 'number',
              inputMode: 'decimal',
              required: true,
              min: 0,
              max: 999999999999.99,
              placeholder: 'e.g. 300.00',
              validate: validateCurrencyAmount,
            },
            { name: 'waitingStartTime', label: 'Waiting Start Time', type: 'datetime', required: true },
            {
              name: 'waitingEndTime',
              label: 'Waiting End Time',
              type: 'datetime',
              required: true,
              validate: (value, form) => {
                if (!value || !form.waitingStartTime) return null;
                const startMs = new Date(String(form.waitingStartTime)).getTime();
                const endMs = new Date(String(value)).getTime();
                if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs < startMs) {
                  return 'Waiting end time must be on or after start time.';
                }
                return null;
              },
            },
            { name: 'reason', label: 'Reason', type: 'textarea', maxLength: 255, placeholder: 'e.g. Site loading / unloading delay' },
          ]}
        />
      )}

      {tab === 'rate-cards' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={rateCardsResource.search}
            searchPlaceholder="Search rate card name, vehicle, or implement..."
            onSearchChange={rateCardsResource.handleSearchChange}
            statusPillVariant="badges"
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
              exportRowsToCsv('trams-rate-cards', sortedRateCardsData?.items ?? [], [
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
              ])
            }
            exportDisabled={(sortedRateCardsData?.items?.length ?? 0) === 0}
            primaryAction={createRateCardButton}
          />

          <DataTable
            variant="standalone"
            hideToolbar
            selectedRowKey={editingRateCard?.rateCardId ?? null}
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
        </div>
      )}

      {tab === 'payments' && (
        <CrudPanel<JobPaymentDto>
          title="Job Payments"
          addLabel="Record Payment"
          service={jobPaymentsService}
          rowKey={(r) => r.jobPaymentId}
          canCreate={canAction('job_payments', 'Create')}
          canEdit={canAction('job_payments', 'Edit')}
          canDelete={canAction('job_payments', 'Delete')}
          cacheInvalidatePrefix="lookup:jobs"
          extraQuery={paymentExtraQuery}
          onSaved={() => {
            jobsResource.refresh();
            void loadLookups();
          }}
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
            { key: 'tot', header: 'Job Total', render: (r) => (r.jobTotalAmount != null ? formatCurrency(r.jobTotalAmount) : '-') },
            { key: 'amt', header: 'Collected', render: (r) => <span className="font-semibold text-success-text tabular-nums">{formatCurrency(r.collectedAmount)}</span> },
            { key: 'disc', header: 'Discount', render: (r) => (r.discount ? formatCurrency(r.discount) : '-') },
            {
              key: 'st',
              header: 'Settlement',
              render: (r) => (
                <Badge color={r.settlementStatus === SettlementType.Fully_Paid ? 'green' : r.settlementStatus === SettlementType.Partially_Paid ? 'amber' : 'slate'}>
                  {r.settlementStatus === SettlementType.Fully_Paid
                    ? 'Fully Paid'
                    : r.settlementStatus === SettlementType.Partially_Paid
                      ? 'Partially Paid'
                      : '-'}
                </Badge>
              ),
            },
            { key: 'type', header: 'Payment Method', render: (r) => r.paymentType || '-' },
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
            { name: 'settlementStatus', label: 'Settlement Status', type: 'select', numericSelect: true, defaultValue: SettlementType.Fully_Paid, options: settlementOptions },
            {
              name: 'paymentType',
              label: 'Payment Mode',
              type: 'select',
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
      )}
    </div>
  );
};
