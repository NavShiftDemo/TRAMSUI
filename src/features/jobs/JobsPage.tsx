import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { CrudPanel, ColumnDef, DataTable, GeneratedCodeBanner } from '@/components/common';
import { Badge, Button, ConfirmDialog, DatePicker, Select, Tabs } from '@/components/ui';
import {
  additionalJobsService,
  implementAssetsService,
  jobPaymentsService,
  jobsService,
  rateCardsService,
  usersService,
  vehiclesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  AdditionalJobDto,
  CrewCandidateDropdownDto,
  CustomerDropdownDto,
  ImplementAssetDto,
  JobDto,
  JobPaymentDto,
  RateCardDto,
  SettlementType,
  VehicleDto,
  VehicleTypeDto,
} from '@/types';
import { useCacheStore, useToastStore } from '@/store';
import { usePaginatedResource, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  formatVehicleOptionLabel,
  toIsoDateBoundary,
  validateCurrencyAmount,
} from '@/utils';
import {
  formatEnumLabel,
  getJobStatusBadgeColor,
  jobStatusOptions,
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
      { key: 'jobs', label: 'Jobs', menuKey: 'jobs' },
      { key: 'waiting', label: 'Waiting Charges', menuKey: 'waiting_charges' },
      { key: 'rate-cards', label: 'Rate Cards', menuKey: 'rate_cards' },
      { key: 'payments', label: 'Job Payments', menuKey: 'job_payments' },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeDto[]>([]);
  const [customers, setCustomers] = useState<CustomerDropdownDto[]>([]);
  const [crewCandidates, setCrewCandidates] = useState<CrewCandidateDropdownDto[]>([]);
  const [implementsList, setImplementsList] = useState<ImplementAssetDto[]>([]);
  const [jobsList, setJobsList] = useState<JobDto[]>([]);
  const [rateCardsList, setRateCardsList] = useState<RateCardDto[]>([]);
  const [lastCreatedJob, setLastCreatedJob] = useState<JobDto | null>(null);

  // Jobs filters & modal state
  const [jobFilterVehicle, setJobFilterVehicle] = useState('');
  const [jobFilterDriver, setJobFilterDriver] = useState('');
  const [jobFilterCustomer, setJobFilterCustomer] = useState('');
  const [jobFilterStatus, setJobFilterStatus] = useState('');
  const [jobFilterFromDate, setJobFilterFromDate] = useState('');
  const [jobFilterToDate, setJobFilterToDate] = useState('');
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobDto | null>(null);
  const [deletingJob, setDeletingJob] = useState<JobDto | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Rate card filters & modal state
  const [rateFilterVehicleTypeId, setRateFilterVehicleTypeId] = useState('');
  const [rateFilterVehicleId, setRateFilterVehicleId] = useState('');
  const [rateFilterImplementId, setRateFilterImplementId] = useState('');
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [editingRateCard, setEditingRateCard] = useState<RateCardDto | null>(null);
  const [deletingRateCard, setDeletingRateCard] = useState<RateCardDto | null>(null);

  // Waiting & Payment filters
  const [waitingFilterJobId, setWaitingFilterJobId] = useState('');
  const [paymentFilterSettlement, setPaymentFilterSettlement] = useState('');

  const jobsResource = usePaginatedResource<JobDto>(jobsService.getAll);
  const rateCardsResource = usePaginatedResource<RateCardDto>(rateCardsService.getAll);

  const loadLookups = useCallback(async () => {
    try {
      const [v, vt, c, crew, impl, j, rc] = await Promise.all([
        getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:vehicleTypes', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as VehicleTypeDto[]),
        getOrFetch('lookup:users:customers', () => jobsService.getCustomers({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)).catch(() => [] as CustomerDropdownDto[]),
        getOrFetch('lookup:crew-candidates', () => jobsService.getCrewCandidates()).catch(() => [] as CrewCandidateDropdownDto[]),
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

  // Sync Jobs filters into jobsResource
  useEffect(() => {
    jobsResource.updateFilter({
      vehicleId: jobFilterVehicle ? Number(jobFilterVehicle) : undefined,
      driverId: jobFilterDriver ? Number(jobFilterDriver) : undefined,
      customerId: jobFilterCustomer ? Number(jobFilterCustomer) : undefined,
      jobStatus: jobFilterStatus ? Number(jobFilterStatus) : undefined,
      fromDate: toIsoDateBoundary(jobFilterFromDate, false),
      toDate: toIsoDateBoundary(jobFilterToDate, true),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobFilterVehicle, jobFilterDriver, jobFilterCustomer, jobFilterStatus, jobFilterFromDate, jobFilterToDate]);

  // Sync RateCard filters into rateCardsResource
  useEffect(() => {
    rateCardsResource.updateFilter({
      vehicleTypeId: rateFilterVehicleTypeId ? Number(rateFilterVehicleTypeId) : undefined,
      vehicleId: rateFilterVehicleId ? Number(rateFilterVehicleId) : undefined,
      implementAssetId: rateFilterImplementId ? Number(rateFilterImplementId) : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rateFilterVehicleTypeId, rateFilterVehicleId, rateFilterImplementId]);

  const waitingExtraQuery = useMemo(
    () => ({ jobId: waitingFilterJobId ? Number(waitingFilterJobId) : undefined }),
    [waitingFilterJobId]
  );

  const paymentExtraQuery = useMemo(
    () => ({ settlementStatus: paymentFilterSettlement ? Number(paymentFilterSettlement) : undefined }),
    [paymentFilterSettlement]
  );

  const hasJobFilters = Boolean(
    jobFilterVehicle || jobFilterDriver || jobFilterCustomer || jobFilterStatus || jobFilterFromDate || jobFilterToDate
  );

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
            <Badge color="lime">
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
          {r.vehicleNumber && <Badge color="lime">{r.vehicleNumber}</Badge>}
          {r.vehicleTypeName && <Badge color="info">{r.vehicleTypeName}</Badge>}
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
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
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

  return (
    <div className="space-y-6">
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

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-ink tracking-tight">{t('Dispatch Jobs & Multi-Day Orders')}</h2>
              <p className="text-xs text-secondary">
                {t('Manage multi-vehicle / multi-day work logs, multi-unit billing lines, and crew wage assignments.')}
              </p>
            </div>
            {canAction('jobs', 'Create') && (
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={() => {
                  setEditingJob(null);
                  setJobModalOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                {t('Create Job')}
              </Button>
            )}
          </div>

          <DataTable
            data={jobsResource.data}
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
            filters={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:flex-wrap items-end gap-2 w-full xl:w-auto">
                <div className="w-full xl:w-44 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Vehicles"
                    value={jobFilterVehicle}
                    onChange={(e) => setJobFilterVehicle(e.target.value)}
                    options={allVehicleOptions}
                  />
                </div>
                <div className="w-full xl:w-40 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Crew"
                    value={jobFilterDriver}
                    onChange={(e) => setJobFilterDriver(e.target.value)}
                    options={allCrewOptions}
                  />
                </div>
                <div className="w-full xl:w-44 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Customers"
                    value={jobFilterCustomer}
                    onChange={(e) => setJobFilterCustomer(e.target.value)}
                    options={allCustomerOptions}
                  />
                </div>
                <div className="w-full xl:w-40 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Statuses"
                    value={jobFilterStatus}
                    onChange={(e) => setJobFilterStatus(e.target.value)}
                    options={jobStatusOptions}
                  />
                </div>
                <div className="w-full xl:w-40 min-w-0">
                  <DatePicker
                    compact
                    clearable
                    placeholder="From Date"
                    value={jobFilterFromDate}
                    onChange={setJobFilterFromDate}
                  />
                </div>
                <div className="w-full xl:w-40 min-w-0">
                  <DatePicker
                    compact
                    clearable
                    placeholder="To Date"
                    value={jobFilterToDate}
                    onChange={setJobFilterToDate}
                  />
                </div>
                {hasJobFilters && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      setJobFilterVehicle('');
                      setJobFilterDriver('');
                      setJobFilterCustomer('');
                      setJobFilterStatus('');
                      setJobFilterFromDate('');
                      setJobFilterToDate('');
                    }}
                  >
                    {t('Clear Filters')}
                  </Button>
                )}
              </div>
            }
          />

          <JobFormModal
            isOpen={jobModalOpen}
            editing={editingJob}
            vehicles={vehicles}
            implementsList={implementsList}
            rateCards={rateCardsList}
            customers={customers}
            crewCandidates={crewCandidates}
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
          onSaved={() => {
            jobsResource.refresh();
            void loadLookups();
          }}
          filters={
            <div className="w-full sm:w-56">
              <Select
                compact
                clearable
                placeholder="All Jobs"
                value={waitingFilterJobId}
                onChange={(e) => setWaitingFilterJobId(e.target.value)}
                options={jobsList.map((j) => ({
                  value: j.jobId,
                  label: `${j.jobKey}${j.vehicleSummary ? ` (${j.vehicleSummary})` : ''}`,
                }))}
              />
            </div>
          }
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
            { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-amber-700 dark:text-amber-400">{formatCurrency(r.amount)}</span> },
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-ink tracking-tight">{t('Multi-Unit Rate Cards')}</h2>
              <p className="text-xs text-secondary">
                {t('Configure composite billing cards across Vehicle Types, Vehicles, Implements, and Customers.')}
              </p>
            </div>
            {canAction('rate_cards', 'Create') && (
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={() => {
                  setEditingRateCard(null);
                  setRateModalOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                {t('Add Rate Card')}
              </Button>
            )}
          </div>

          <DataTable
            data={rateCardsResource.data}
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
            filters={
              <div className="grid grid-cols-1 sm:grid-cols-3 xl:flex xl:flex-wrap items-center gap-2 w-full xl:w-auto">
                <div className="w-full xl:w-44 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Vehicle Types"
                    value={rateFilterVehicleTypeId}
                    onChange={(e) => setRateFilterVehicleTypeId(e.target.value)}
                    options={vehicleTypes.map((vt) => ({ value: vt.vehicleTypeId, label: vt.typeName }))}
                  />
                </div>
                <div className="w-full xl:w-44 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Vehicles"
                    value={rateFilterVehicleId}
                    onChange={(e) => setRateFilterVehicleId(e.target.value)}
                    options={allVehicleOptions}
                  />
                </div>
                <div className="w-full xl:w-44 min-w-0">
                  <Select
                    compact
                    clearable
                    placeholder="All Implements"
                    value={rateFilterImplementId}
                    onChange={(e) => setRateFilterImplementId(e.target.value)}
                    options={allImplementOptions}
                  />
                </div>
              </div>
            }
          />

          <RateCardFormModal
            isOpen={rateModalOpen}
            editing={editingRateCard}
            vehicleTypes={vehicleTypes}
            vehicles={vehicles}
            implementsList={implementsList}
            customers={customers}
            onClose={() => setRateModalOpen(false)}
            onSaved={() => {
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
          extraQuery={paymentExtraQuery}
          filters={
            <div className="w-full sm:w-48">
              <Select
                compact
                clearable
                placeholder="All Settlements"
                value={paymentFilterSettlement}
                onChange={(e) => setPaymentFilterSettlement(e.target.value)}
                options={settlementOptions}
              />
            </div>
          }
          columns={[
            { key: 'key', header: 'Job Key', render: (r) => <span className="font-mono font-semibold text-ink">{r.jobKey}</span> },
            { key: 'tot', header: 'Job Total', render: (r) => (r.jobTotalAmount != null ? formatCurrency(r.jobTotalAmount) : '-') },
            { key: 'amt', header: 'Collected', render: (r) => <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatCurrency(r.collectedAmount)}</span> },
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
              options: jobsList.map((j) => ({
                value: j.jobId,
                label: `${j.jobKey}${j.vehicleSummary ? ` • ${j.vehicleSummary}` : ''} (${formatCurrency(j.totalAmount)})`,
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
