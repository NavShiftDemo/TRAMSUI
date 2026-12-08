import React, { useCallback, useEffect, useState } from 'react';
import { CrudPanel, GeneratedCodeBanner } from '@/components/common';
import { Badge, Tabs } from '@/components/ui';
import {
  additionalJobsService,
  implementAssetsService,
  jobPaymentsService,
  jobsService,
  rateCardsService,
  usersService,
  vehiclesService,
} from '@/services/modules.service';
import {
  AdditionalJobDto,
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
import { useTranslation } from '@/hooks';
import { extractErrorMessage, formatCurrency, formatDateTime, formatVehicleOptionLabel } from '@/utils';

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
  const [tab, setTab] = useState('jobs');
  const getOrFetch = useCacheStore((s) => s.getOrFetch);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [implementsList, setImplementsList] = useState<ImplementAssetDto[]>([]);
  const [jobsList, setJobsList] = useState<JobDto[]>([]);
  const [lastCreatedJob, setLastCreatedJob] = useState<JobDto | null>(null);

  const loadLookups = useCallback(async () => {
    try {
      const [v, u, i, j] = await Promise.all([
        getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:impl-assets', () => implementAssetsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:jobs', () => jobsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      ]);
      setVehicles(v);
      setUsers(u);
      setImplementsList(i);
      setJobsList(j);
    } catch (err) {
      useToastStore.getState().error(extractErrorMessage(err, 'Could not load job lookup data.'));
    }
  }, [getOrFetch]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

  return (
    <div className="space-y-6">
      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'jobs', label: 'Jobs' },
          { key: 'waiting', label: 'Waiting Charges' },
          { key: 'rate-cards', label: 'Rate Cards' },
          { key: 'payments', label: 'Job Payments' },
        ]}
      />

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
                  Trip #{lastCreatedJob.jobId} • Client #{lastCreatedJob.customerId} • Vehicle:{' '}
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
            cacheInvalidatePrefix="lookup:jobs"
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
              { key: 'cust', header: 'Client', render: (r) => <span className="font-mono text-xs text-secondary">#{r.customerId}</span> },
              { key: 'rdg', header: 'Reading (From -> To)', render: (r) => `${r.from} → ${r.to ?? '-'}` },
              { key: 'amt', header: 'Job Amount', render: (r) => <span className="font-semibold text-ink">{formatCurrency(r.totalAmount)}</span> },
              { key: 'wait', header: 'Waiting', render: (r) => (r.waitingTotalAmount > 0 ? <Badge color="amber">{formatCurrency(r.waitingTotalAmount)}</Badge> : '-') },
            ]}
            fields={[
              { name: 'jobKey', label: 'Job Key', type: 'text', hideOnCreate: true, disabledOnEdit: true },
              {
                name: 'vehicleId',
                label: 'Vehicle',
                type: 'select',
                numericSelect: true,
                required: true,
                options: vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
              },
              {
                name: 'driverId',
                label: 'Driver / Operator',
                type: 'select',
                numericSelect: true,
                required: true,
                options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
              },
              {
                name: 'customerId',
                label: 'Customer ID / Client',
                type: 'number',
                required: true,
                defaultValue: 1,
                min: 1,
              },
              { name: 'from', label: 'Start Reading (From)', type: 'number', required: true, defaultValue: 0, min: 0 },
              {
                name: 'to',
                label: 'End Reading (To)',
                type: 'number',
                min: 0,
                validate: (value, form) => {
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
              { name: 'additionalDetails', label: 'Extra Units / Hours', type: 'number', min: 0 },
              { name: 'totalAmount', label: 'Total Amount', type: 'number', required: true, min: 0, max: 999999999999.99 },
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
              options: jobsList.map((j) => ({ value: j.jobId, label: `${j.jobKey} (${j.vehicleNumber || j.vehicleId})` })),
            },
            { name: 'amount', label: 'Waiting Charge Amount', type: 'number', required: true, min: 0, max: 999999999999.99 },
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
            { name: 'reason', label: 'Reason', type: 'textarea', maxLength: 255 },
          ]}
        />
      )}

      {tab === 'rate-cards' && (
        <CrudPanel<RateCardDto>
          title="Rate Cards"
          addLabel="Add Rate Card"
          service={rateCardsService}
          rowKey={(r) => r.rateCardId}
          columns={[
            { key: 'veh', header: 'Vehicle', render: (r) => <span className="font-mono font-semibold text-ink">{r.vehicleNumber || `#${r.vehicleId}`}</span> },
            { key: 'imp', header: 'Implement', render: (r) => r.implementCode || '-' },
            { key: 'u1', header: 'Primary Unit', render: (r) => <Badge color="lime">{r.calculationType1Label || UnitsType[r.calculationType_1]}</Badge> },
            { key: 'u2', header: 'Secondary Unit', render: (r) => r.calculationType2Label || '-' },
            { key: 'amt', header: 'Rate Amount', render: (r) => <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatCurrency(r.amount)}</span> },
            { key: 'wait', header: 'Waiting Charge', render: (r) => (r.waitingTimeCharge != null ? formatCurrency(r.waitingTimeCharge) : '-') },
          ]}
          fields={[
            {
              name: 'vehicleId',
              label: 'Vehicle',
              type: 'select',
              numericSelect: true,
              required: true,
              options: vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
            },
            {
              name: 'implementAssetId',
              label: 'Implement Asset (Optional)',
              type: 'select',
              numericSelect: true,
              options: implementsList.map((i) => ({ value: i.implementAssetId, label: `${i.implementCode} ${i.name || ''}` })),
            },
            { name: 'calculationType_1', label: 'Primary Unit', type: 'select', numericSelect: true, required: true, clearable: false, defaultValue: UnitsType.Hours, options: unitOptions },
            { name: 'calculationType_2', label: 'Secondary Unit', type: 'select', numericSelect: true, options: unitOptions },
            { name: 'amount', label: 'Standard Rate Amount', type: 'number', required: true, min: 0 },
            { name: 'waitingTimeCharge', label: 'Waiting Time Charge', type: 'number', min: 0 },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 500 },
          ]}
        />
      )}

      {tab === 'payments' && (
        <CrudPanel<JobPaymentDto>
          title="Job Payments"
          addLabel="Record Payment"
          service={jobPaymentsService}
          rowKey={(r) => r.jobPaymentId}
          columns={[
            { key: 'key', header: 'Job Key', render: (r) => <span className="font-mono font-semibold text-ink">{r.jobKey}</span> },
            { key: 'amt', header: 'Collected', render: (r) => <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatCurrency(r.collectedAmount)}</span> },
            { key: 'disc', header: 'Discount', render: (r) => (r.discount ? formatCurrency(r.discount) : '-') },
            {
              key: 'st',
              header: 'Settlement',
              render: (r) => (
                <Badge color={r.settlementStatus === SettlementType.Fully_Paid ? 'green' : 'amber'}>
                  {r.settlementStatus === SettlementType.Fully_Paid ? 'Fully Paid' : 'Partially Paid'}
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
            { name: 'collectedAmount', label: 'Collected Amount', type: 'number', required: true, min: 0 },
            { name: 'discount', label: 'Discount', type: 'number', min: 0 },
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
