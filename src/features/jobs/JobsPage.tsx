import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CrudPanel, GeneratedCodeBanner } from '@/components/common';
import { Badge, Button, DatePicker, Select, Tabs } from '@/components/ui';
import {
  additionalJobsService,
  driversService,
  implementAssetsService,
  jobPaymentsService,
  jobsService,
  rateCardsService,
  usersService,
  vehiclesService,
} from '@/services/modules.service';
import {
  AdditionalJobDto,
  AssetStatus,
  CustomerDropdownDto,
  DriverOperatorDto,
  ImplementAssetDto,
  JobDto,
  JobPaymentDto,
  RateCardDto,
  SettlementType,
  UnitsType,
  UserDto,
  VehicleDto,
} from '@/types';
import { useCacheStore, useToastStore } from '@/store';
import { useTranslation, usePermissions, usePermittedTabs } from '@/hooks';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  formatVehicleOptionLabel,
  toIsoDateBoundary,
  validateCurrencyAmount,
  validateWholeNumber,
} from '@/utils';

const unitOptions = [
  { value: UnitsType.Hours, label: 'Hours' },
  { value: UnitsType.Kilometers, label: 'Kilometers' },
  { value: UnitsType.Days, label: 'Days' },
  { value: UnitsType.Feet, label: 'Feet' },
  { value: UnitsType.Back, label: 'Back / Trips' },
];

const settlementOptions = [
  { value: SettlementType.Fully_Paid, label: 'Fully Paid' },
  { value: SettlementType.Partially_Paid, label: 'Partially Paid' },
];

export const JobsPage: React.FC = () => {
  const { t } = useTranslation();
  const { canAction } = usePermissions();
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
  const getOrFetch = useCacheStore((s) => s.getOrFetch);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [customers, setCustomers] = useState<CustomerDropdownDto[]>([]);
  const [drivers, setDrivers] = useState<DriverOperatorDto[]>([]);
  const [implementsList, setImplementsList] = useState<ImplementAssetDto[]>([]);
  const [jobsList, setJobsList] = useState<JobDto[]>([]);
  const [rateCards, setRateCards] = useState<RateCardDto[]>([]);
  const [lastCreatedJob, setLastCreatedJob] = useState<JobDto | null>(null);

  // Table filters
  const [jobFilterVehicle, setJobFilterVehicle] = useState('');
  const [jobFilterDriver, setJobFilterDriver] = useState('');
  const [jobFilterCustomer, setJobFilterCustomer] = useState('');
  const [jobFilterFromDate, setJobFilterFromDate] = useState('');
  const [jobFilterToDate, setJobFilterToDate] = useState('');
  const [waitingFilterJobId, setWaitingFilterJobId] = useState('');
  const [rateFilterVehicleId, setRateFilterVehicleId] = useState('');
  const [rateFilterImplementId, setRateFilterImplementId] = useState('');
  const [paymentFilterSettlement, setPaymentFilterSettlement] = useState('');

  const loadLookups = useCallback(async () => {
    try {
      const [v, u, c, d, i, j, rc] = await Promise.all([
        getOrFetch('lookup:vehicles', () =>
          vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ),
        getOrFetch('lookup:users', () =>
          usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ).catch(() => [] as UserDto[]),
        getOrFetch('lookup:users:customers', () =>
          jobsService.getCustomers({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ).catch(() => [] as CustomerDropdownDto[]),
        getOrFetch('lookup:drivers', () =>
          driversService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ).catch(() => [] as DriverOperatorDto[]),
        getOrFetch('lookup:impl-assets', () =>
          implementAssetsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ).catch(() => [] as ImplementAssetDto[]),
        getOrFetch('lookup:jobs', () =>
          jobsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ),
        getOrFetch('lookup:rate-cards', () =>
          rateCardsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ).catch(() => [] as RateCardDto[]),
      ]);
      setVehicles(v);
      setUsers(u);
      setCustomers(c);
      setDrivers(d);
      setImplementsList(i);
      setJobsList(j);
      setRateCards(rc);
    } catch (err) {
      useToastStore.getState().error(extractErrorMessage(err, 'Could not load job lookup data.'));
    }
  }, [getOrFetch]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

  const activeDriverOptions = useMemo(() => {
    const userById = new Map<number, UserDto>(users.map((u) => [u.userId, u]));
    const inactiveDriverUserIds = new Set(drivers.filter((d) => !d.isActive).map((d) => d.userId));
    const optionsMap = new Map<number, { value: number; label: string }>();

    drivers
      .filter((d) => d.isActive)
      .forEach((d) => {
        const linkedUser = userById.get(d.userId);
        const name = d.driverName || linkedUser?.name || `Driver #${d.userId}`;
        const phone = d.driverPhone || linkedUser?.phoneNo;
        const spec = d.specialization ? ` — ${d.specialization}` : '';
        optionsMap.set(d.userId, {
          value: d.userId,
          label: `${name}${phone ? ` (${phone})` : ''}${spec}`,
        });
      });

    users
      .filter(
        (u) =>
          u.isActive &&
          !inactiveDriverUserIds.has(u.userId) &&
          !optionsMap.has(u.userId) &&
          u.roles.some((r) => /driver|operator/i.test(r.roleName))
      )
      .forEach((u) => {
        optionsMap.set(u.userId, {
          value: u.userId,
          label: `${u.name}${u.phoneNo ? ` (${u.phoneNo})` : ''}`,
        });
      });

    return Array.from(optionsMap.values());
  }, [drivers, users]);

  const driverFilterOptions = useMemo(() => {
    const optionsMap = new Map<number, { value: number; label: string }>(
      activeDriverOptions.map((opt) => [opt.value, opt])
    );
    drivers
      .filter((d) => !d.isActive && !optionsMap.has(d.userId))
      .forEach((d) => {
        optionsMap.set(d.userId, {
          value: d.userId,
          label: `${d.driverName || `Driver #${d.userId}`} (${t('Inactive')})`,
        });
      });
    return Array.from(optionsMap.values());
  }, [activeDriverOptions, drivers, t]);

  const getDriverFieldOptions = useCallback(
    (form: Record<string, unknown>, isEdit: boolean) => {
      if (!isEdit || form.driverId === undefined || form.driverId === null || form.driverId === '') {
        return activeDriverOptions;
      }
      const currentId = Number(form.driverId);
      if (Number.isNaN(currentId) || activeDriverOptions.some((o) => o.value === currentId)) {
        return activeDriverOptions;
      }
      const dMatch = drivers.find((d) => d.userId === currentId);
      const uMatch = users.find((u) => u.userId === currentId);
      const jMatch = jobsList.find((j) => j.driverId === currentId);
      const fallbackName =
        dMatch?.driverName || uMatch?.name || jMatch?.driverName || `Driver #${currentId}`;
      return [
        ...activeDriverOptions,
        { value: currentId, label: `${fallbackName} (${t('Inactive')})` },
      ];
    },
    [activeDriverOptions, drivers, users, jobsList, t]
  );

  const activeVehicleOptions = useMemo(
    () =>
      vehicles
        .filter((v) => v.vehicleStatus !== AssetStatus.Inactive)
        .map((v) => ({
          value: v.vehicleId,
          label:
            v.vehicleStatus === AssetStatus.Maintenance
              ? `${formatVehicleOptionLabel(v)} (${t('Maintenance')})`
              : formatVehicleOptionLabel(v),
        })),
    [vehicles, t]
  );

  const allVehicleOptions = useMemo(
    () => vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
    [vehicles]
  );

  const getVehicleFieldOptions = useCallback(
    (form: Record<string, unknown>, isEdit: boolean) => {
      if (!isEdit || form.vehicleId === undefined || form.vehicleId === null || form.vehicleId === '') {
        return activeVehicleOptions;
      }
      const currentId = Number(form.vehicleId);
      if (Number.isNaN(currentId) || activeVehicleOptions.some((o) => o.value === currentId)) {
        return activeVehicleOptions;
      }
      const match = vehicles.find((v) => v.vehicleId === currentId);
      const jMatch = jobsList.find((j) => j.vehicleId === currentId);
      const fallbackLabel = match
        ? formatVehicleOptionLabel(match)
        : jMatch?.vehicleNumber || `#${currentId}`;
      return [
        ...activeVehicleOptions,
        { value: currentId, label: `${fallbackLabel} (${t('Inactive')})` },
      ];
    },
    [activeVehicleOptions, vehicles, jobsList, t]
  );

  const activeImplementOptions = useMemo(
    () =>
      implementsList
        .filter((i) => i.status !== AssetStatus.Inactive)
        .map((i) => ({
          value: i.implementAssetId,
          label: `${i.implementCode} ${i.name || ''}`.trim(),
        })),
    [implementsList]
  );

  const allImplementOptions = useMemo(
    () =>
      implementsList.map((i) => ({
        value: i.implementAssetId,
        label: `${i.implementCode} ${i.name || ''}`.trim(),
      })),
    [implementsList]
  );

  const getImplementFieldOptions = useCallback(
    (form: Record<string, unknown>, isEdit: boolean) => {
      if (
        !isEdit ||
        form.implementAssetId === undefined ||
        form.implementAssetId === null ||
        form.implementAssetId === ''
      ) {
        return activeImplementOptions;
      }
      const currentId = Number(form.implementAssetId);
      if (Number.isNaN(currentId) || activeImplementOptions.some((o) => o.value === currentId)) {
        return activeImplementOptions;
      }
      const match = implementsList.find((i) => i.implementAssetId === currentId);
      const fallbackLabel = match ? `${match.implementCode} ${match.name || ''}`.trim() : `#${currentId}`;
      return [
        ...activeImplementOptions,
        { value: currentId, label: `${fallbackLabel} (${t('Inactive')})` },
      ];
    },
    [activeImplementOptions, implementsList, t]
  );

  const applyRateSuggestion = useCallback(
    (nextForm: Record<string, unknown>, isEdit: boolean): Record<string, unknown> => {
      if (isEdit) return {};
      const vId = Number(nextForm.vehicleId);
      if (!vId) return {};
      const card =
        rateCards.find((rc) => rc.vehicleId === vId && !rc.implementAssetId) ||
        rateCards.find((rc) => rc.vehicleId === vId);
      if (!card) return {};

      if (nextForm.to === '' || nextForm.to === null || nextForm.to === undefined) return {};
      const fromNum = Number(nextForm.from);
      const toNum = Number(nextForm.to);
      if (Number.isNaN(fromNum) || Number.isNaN(toNum) || toNum <= fromNum) return {};

      const suggested = Number(((toNum - fromNum) * card.amount).toFixed(2));
      const prevTotal = nextForm.totalAmount;
      const prevAuto = nextForm.__autoTotalAmount;
      if (
        prevTotal === '' ||
        prevTotal === undefined ||
        prevTotal === null ||
        String(prevTotal) === String(prevAuto)
      ) {
        return { totalAmount: suggested, __autoTotalAmount: suggested };
      }
      return {};
    },
    [rateCards]
  );

  const customerNameMap = useMemo(() => {
    const map = new Map<number, string>();
    users.forEach((u) => map.set(u.userId, u.name));
    customers.forEach((c) => map.set(c.userId, c.name));
    return map;
  }, [users, customers]);

  const activeCustomerOptions = useMemo(
    () =>
      customers.map((c) => ({
        value: c.userId,
        label: c.phoneNo ? `${c.name} (${c.phoneNo})` : c.name,
      })),
    [customers]
  );

  const customerFilterOptions = useMemo(() => {
    const optionsMap = new Map<number, { value: number; label: string }>(
      activeCustomerOptions.map((opt) => [opt.value, opt])
    );
    jobsList.forEach((j) => {
      if (j.customerId && !optionsMap.has(j.customerId)) {
        const labelName = j.customerName || customerNameMap.get(j.customerId);
        if (labelName) {
          optionsMap.set(j.customerId, {
            value: j.customerId,
            label: `${labelName} (${t('Inactive')})`,
          });
        }
      }
    });
    return Array.from(optionsMap.values());
  }, [activeCustomerOptions, jobsList, customerNameMap, t]);

  const getCustomerFieldOptions = useCallback(
    (form: Record<string, unknown>, isEdit: boolean) => {
      if (!isEdit || form.customerId === undefined || form.customerId === null || form.customerId === '') {
        return activeCustomerOptions;
      }
      const currentId = Number(form.customerId);
      if (Number.isNaN(currentId) || activeCustomerOptions.some((o) => o.value === currentId)) {
        return activeCustomerOptions;
      }
      const jMatch = jobsList.find((j) => j.customerId === currentId);
      const fallbackName = jMatch?.customerName || customerNameMap.get(currentId) || `Client #${currentId}`;
      return [
        ...activeCustomerOptions,
        { value: currentId, label: `${fallbackName} (${t('Inactive')})` },
      ];
    },
    [activeCustomerOptions, jobsList, customerNameMap, t]
  );

  const jobExtraQuery = useMemo(
    () => ({
      vehicleId: jobFilterVehicle || '',
      driverId: jobFilterDriver || '',
      customerId: jobFilterCustomer || '',
      fromDate: toIsoDateBoundary(jobFilterFromDate, false) || '',
      toDate: toIsoDateBoundary(jobFilterToDate, true) || '',
    }),
    [jobFilterVehicle, jobFilterDriver, jobFilterCustomer, jobFilterFromDate, jobFilterToDate]
  );

  const waitingExtraQuery = useMemo(
    () => ({ jobId: waitingFilterJobId || '' }),
    [waitingFilterJobId]
  );

  const rateExtraQuery = useMemo(
    () => ({
      vehicleId: rateFilterVehicleId || '',
      implementAssetId: rateFilterImplementId || '',
    }),
    [rateFilterVehicleId, rateFilterImplementId]
  );

  const paymentExtraQuery = useMemo(
    () => ({ settlementStatus: paymentFilterSettlement || '' }),
    [paymentFilterSettlement]
  );

  const hasJobFilters = Boolean(
    jobFilterVehicle || jobFilterDriver || jobFilterCustomer || jobFilterFromDate || jobFilterToDate
  );

  return (
    <div className="space-y-6">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'jobs' && (
        <div className="space-y-4">
          {lastCreatedJob && (
            <GeneratedCodeBanner
              title="Job created — share this Job Key for Client / Trip reference:"
              code={lastCreatedJob.jobKey}
              copyLabel="Copy Job Key"
              copiedToastPrefix="Copied Job Key"
              details={
                <>
                  Trip #{lastCreatedJob.jobId} • {t('Client')}:{' '}
                  <span className="font-semibold">
                    {lastCreatedJob.customerName ||
                      customerNameMap.get(lastCreatedJob.customerId) ||
                      `#${lastCreatedJob.customerId}`}
                  </span>{' '}
                  • Vehicle:{' '}
                  <span className="font-semibold">
                    {lastCreatedJob.vehicleNumber || `#${lastCreatedJob.vehicleId}`}
                  </span>{' '}
                  • {t('Driver')}:{' '}
                  <span className="font-semibold">
                    {lastCreatedJob.driverName ? t(lastCreatedJob.driverName) : `#${lastCreatedJob.driverId}`}
                  </span>{' '}
                  • {t('Amount')}: <span className="font-semibold tabular-nums">{formatCurrency(lastCreatedJob.totalAmount)}</span>
                </>
              }
              onDismiss={() => setLastCreatedJob(null)}
            />
          )}

          <CrudPanel<JobDto>
            title="Jobs"
            addLabel="Create Job"
            service={jobsService}
            rowKey={(r) => r.jobId}
            canCreate={canAction('jobs', 'Create')}
            canEdit={canAction('jobs', 'Edit')}
            canDelete={canAction('jobs', 'Delete')}
            searchPlaceholder="Search job key, vehicle, driver, or customer..."
            cacheInvalidatePrefix="lookup:jobs"
            extraQuery={jobExtraQuery}
            filters={
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <div className="w-full sm:w-44">
                  <Select
                    compact
                    clearable
                    placeholder="All Vehicles"
                    value={jobFilterVehicle}
                    onChange={(e) => setJobFilterVehicle(e.target.value)}
                    options={allVehicleOptions}
                  />
                </div>
                <div className="w-full sm:w-44">
                  <Select
                    compact
                    clearable
                    placeholder="All Drivers"
                    value={jobFilterDriver}
                    onChange={(e) => setJobFilterDriver(e.target.value)}
                    options={driverFilterOptions}
                  />
                </div>
                <div className="w-full sm:w-44">
                  <Select
                    compact
                    clearable
                    placeholder="All Customers"
                    value={jobFilterCustomer}
                    onChange={(e) => setJobFilterCustomer(e.target.value)}
                    options={customerFilterOptions}
                  />
                </div>
                <div className="w-full sm:w-36">
                  <DatePicker
                    compact
                    clearable
                    placeholder="From date"
                    value={jobFilterFromDate}
                    onChange={setJobFilterFromDate}
                  />
                </div>
                <div className="w-full sm:w-36">
                  <DatePicker
                    compact
                    clearable
                    placeholder="To date"
                    value={jobFilterToDate}
                    onChange={setJobFilterToDate}
                  />
                </div>
                {hasJobFilters && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setJobFilterVehicle('');
                      setJobFilterDriver('');
                      setJobFilterCustomer('');
                      setJobFilterFromDate('');
                      setJobFilterToDate('');
                    }}
                    className="w-full sm:w-auto"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            }
            onSaved={(saved, isEdit) => {
              if (!isEdit && saved) {
                setLastCreatedJob(saved);
              }
              void loadLookups();
            }}
            columns={[
              { key: 'key', header: 'Job Key', render: (r) => <span className="font-mono font-semibold text-ink">{r.jobKey}</span> },
              { key: 'veh', header: 'Vehicle', render: (r) => <Badge color="lime">{r.vehicleNumber || `#${r.vehicleId}`}</Badge> },
              { key: 'drv', header: 'Driver', render: (r) => r.driverName || `#${r.driverId}` },
              { key: 'cust', header: 'Client', render: (r) => r.customerName || customerNameMap.get(r.customerId) || `#${r.customerId}` },
              { key: 'rdg', header: 'Reading (From -> To)', render: (r) => `${r.from} → ${r.to ?? '-'}` },
              { key: 'amt', header: 'Job Amount', render: (r) => <span className="font-semibold text-ink">{formatCurrency(r.totalAmount)}</span> },
              { key: 'wait', header: 'Waiting', render: (r) => (r.waitingTotalAmount > 0 ? <Badge color="amber">{formatCurrency(r.waitingTotalAmount)}</Badge> : '-') },
            ]}
            fields={[
              { name: 'jobKey', label: 'Job Key', type: 'text', hideOnCreate: true, disabledOnEdit: true, omitOnEdit: true },
              {
                name: 'vehicleId',
                label: 'Vehicle',
                type: 'select',
                numericSelect: true,
                required: true,
                onChangeEffect: (_val, nextForm, isEdit) => applyRateSuggestion(nextForm, isEdit),
                options: getVehicleFieldOptions,
              },
              {
                name: 'driverId',
                label: 'Driver / Operator',
                type: 'select',
                numericSelect: true,
                required: true,
                placeholder:
                  activeDriverOptions.length === 0
                    ? 'No active drivers — add in Drivers page'
                    : 'Select Driver / Operator',
                options: getDriverFieldOptions,
              },
              {
                name: 'customerId',
                label: 'Customer / Client',
                type: 'select',
                numericSelect: true,
                required: true,
                placeholder:
                  activeCustomerOptions.length === 0
                    ? 'No active customers — assign Customer/Client role in Users'
                    : 'Select Customer / Client',
                options: getCustomerFieldOptions,
              },
              {
                name: 'from',
                label: 'Start Reading (From)',
                type: 'number',
                inputMode: 'numeric',
                required: true,
                defaultValue: 0,
                min: 0,
                placeholder: 'e.g. 1200',
                validate: validateWholeNumber,
                onChangeEffect: (_val, nextForm, isEdit) => applyRateSuggestion(nextForm, isEdit),
              },
              {
                name: 'to',
                label: 'End Reading (To)',
                type: 'number',
                inputMode: 'numeric',
                min: 0,
                placeholder: 'e.g. 1250',
                onChangeEffect: (_val, nextForm, isEdit) => applyRateSuggestion(nextForm, isEdit),
                validate: (value, form) => {
                  const intErr = validateWholeNumber(value);
                  if (intErr) return intErr;
                  if (value === '' || value === null || value === undefined) return null;
                  const fromVal = form.from;
                  if (fromVal === '' || fromVal === null || fromVal === undefined) return null;
                  const toNum = Number(value);
                  const fromNum = Number(fromVal);
                  if (!Number.isNaN(toNum) && !Number.isNaN(fromNum) && toNum < fromNum) {
                    return 'End reading must be greater than or equal to start reading.';
                  }
                  return null;
                },
              },
              { name: 'additionalDetails', label: 'Extra Units / Hours', type: 'number', inputMode: 'numeric', min: 0, placeholder: 'e.g. 2', validate: validateWholeNumber },
              {
                name: 'totalAmount',
                label: 'Total Amount',
                type: 'number',
                inputMode: 'decimal',
                required: true,
                min: 0,
                max: 999999999999.99,
                placeholder: 'e.g. 2500.00',
                hint: 'Auto-suggested from matching vehicle Rate Card when readings are entered (editable).',
                validate: validateCurrencyAmount,
              },
            ]}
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
          onSaved={() => void loadLookups()}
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
                  label: `${j.jobKey} (${j.vehicleNumber || j.vehicleId})`,
                }))}
              />
            </div>
          }
          columns={[
            { key: 'job', header: 'Job Key', render: (r) => <span className="font-mono font-semibold text-ink">{r.jobKey || `Job #${r.jobId}`}</span> },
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
              options: jobsList.map((j) => ({ value: j.jobId, label: `${j.jobKey} (${j.vehicleNumber || j.vehicleId})` })),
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
        <CrudPanel<RateCardDto>
          title="Rate Cards"
          addLabel="Add Rate Card"
          service={rateCardsService}
          rowKey={(r) => r.rateCardId}
          canCreate={canAction('rate_cards', 'Create')}
          canEdit={canAction('rate_cards', 'Edit')}
          canDelete={canAction('rate_cards', 'Delete')}
          cacheInvalidatePrefix="lookup:rate-cards"
          extraQuery={rateExtraQuery}
          onSaved={() => void loadLookups()}
          mapRowToForm={(row) => ({
            rateCardFor: row.implementAssetId && !row.vehicleId ? 'implement' : 'vehicle',
            vehicleId: row.vehicleId ?? '',
            implementAssetId: row.implementAssetId ?? '',
            calculationType_1: row.calculationType_1 ?? UnitsType.Hours,
            calculationType_2: row.calculationType_2 ?? '',
            amount: row.amount ?? '',
            waitingTimeCharge: row.waitingTimeCharge ?? '',
            description: row.description ?? '',
          })}
          filters={
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <div className="w-full sm:w-52">
                <Select
                  compact
                  clearable
                  placeholder="All Vehicles"
                  value={rateFilterVehicleId}
                  onChange={(e) => setRateFilterVehicleId(e.target.value)}
                  options={allVehicleOptions}
                />
              </div>
              <div className="w-full sm:w-52">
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
          columns={[
            {
              key: 'veh',
              header: 'Vehicle',
              render: (r) =>
                r.vehicleId ? (
                  <span className="font-mono font-semibold text-ink">{r.vehicleNumber || `#${r.vehicleId}`}</span>
                ) : (
                  '-'
                ),
            },
            {
              key: 'imp',
              header: 'Implement',
              render: (r) =>
                r.implementCode || r.implementAssetId ? (
                  <span className="font-mono font-semibold text-ink">{r.implementCode || `#${r.implementAssetId}`}</span>
                ) : (
                  '-'
                ),
            },
            { key: 'u1', header: 'Primary Unit', render: (r) => <Badge color="lime">{r.calculationType1Label || UnitsType[r.calculationType_1]}</Badge> },
            { key: 'u2', header: 'Secondary Unit', render: (r) => r.calculationType2Label || '-' },
            { key: 'amt', header: 'Rate Amount', render: (r) => <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatCurrency(r.amount)}</span> },
            { key: 'wait', header: 'Waiting Charge', render: (r) => (r.waitingTimeCharge != null ? formatCurrency(r.waitingTimeCharge) : '-') },
          ]}
          fields={[
            {
              name: 'rateCardFor',
              label: 'Rate Card For',
              type: 'toggle',
              fullWidth: true,
              excludeFromPayload: true,
              defaultValue: 'vehicle',
              options: [
                { value: 'vehicle', label: 'Vehicle' },
                { value: 'implement', label: 'Implements' },
              ],
              onChangeEffect: (nextValue) =>
                nextValue === 'implement' ? { vehicleId: '' } : { implementAssetId: '' },
            },
            {
              name: 'vehicleId',
              label: 'Vehicle',
              type: 'select',
              numericSelect: true,
              required: true,
              fullWidth: true,
              hiddenWhen: (form) => form.rateCardFor === 'implement',
              options: getVehicleFieldOptions,
            },
            {
              name: 'implementAssetId',
              label: 'Implement Asset',
              type: 'select',
              numericSelect: true,
              required: true,
              fullWidth: true,
              hiddenWhen: (form) => form.rateCardFor !== 'implement',
              options: getImplementFieldOptions,
            },
            { name: 'calculationType_1', label: 'Primary Unit', type: 'select', numericSelect: true, required: true, clearable: false, defaultValue: UnitsType.Hours, options: unitOptions },
            { name: 'calculationType_2', label: 'Secondary Unit', type: 'select', numericSelect: true, options: unitOptions },
            {
              name: 'amount',
              label: 'Standard Rate Amount',
              type: 'number',
              inputMode: 'decimal',
              required: true,
              min: 0,
              max: 999999999999.99,
              placeholder: 'e.g. 1200.00',
              validate: validateCurrencyAmount,
            },
            {
              name: 'waitingTimeCharge',
              label: 'Waiting Time Charge',
              type: 'number',
              inputMode: 'decimal',
              min: 0,
              max: 999999999999.99,
              placeholder: 'e.g. 200.00',
              validate: validateCurrencyAmount,
            },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 500, placeholder: 'e.g. Standard hourly operating rate' },
          ]}
        />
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
              name: 'jobKey',
              label: 'Job Key',
              type: 'select',
              required: true,
              options: jobsList.map((j) => ({ value: j.jobKey, label: `${j.jobKey} (${formatCurrency(j.totalAmount)})` })),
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
