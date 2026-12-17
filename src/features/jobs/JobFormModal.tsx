import React, { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Plus, Sparkles, Trash2, Truck, Users } from 'lucide-react';
import { Alert } from '@/components/feedback';
import { CarLoader, DraftNoticeBanner, WorkspaceFrame } from '@/components/common';
import { Badge, Button, DatePicker, Input, Modal, Select, Textarea } from '@/components/ui';
import { useCreateDraft, useTranslation } from '@/hooks';
import { jobsService, salaryConfigsService } from '@/services/modules.service';
import { isDarkTheme, useCacheStore, usePreferencesStore, useToastStore } from '@/store';
import {
  ChargeType,
  CrewCandidateDropdownDto,
  CrewRoleType,
  CustomerDropdownDto,
  ImplementAssetDto,
  JobDto,
  JobMutationPayload,
  JobStatusType,
  JobVehicleSetupDto,
  RateCardDto,
  SalaryBasisType,
  UnitsType,
  VehicleDto,
} from '@/types';
import {
  extractErrorMessage,
  formatCurrency,
  formatVehicleOptionLabel,
  toApiDateOnly,
  toInputDateOnly,
  toInputDateTimeLocal,
  todayInputDate,
} from '@/utils';
import {
  chargeTypeOptions,
  computeCrewEarnedPreview,
  crewRoleOptions,
  formatEnumLabel,
  inferWorkedUnitsForBasis,
  jobStatusOptions,
  unitTypeOptions,
} from './jobOptions';

interface BillingItemRow {
  jobBillingItemId?: number | null;
  chargeType: string;
  unitType: string;
  quantity: string;
  ratePerUnit: string;
  description: string;
}

interface CrewRow {
  jobCrewId?: number | null;
  userId: string;
  crewRoleType: string;
  salaryConfigId?: number | null;
  earnedAmount: string;
  bataAllowance: string;
  matchTier?: string;
  resolvedBasisLabel?: string;
  resolvedRate?: number | null;
}

interface VehicleLogRow {
  jobVehicleLogId?: number | null;
  workDate: string;
  vehicleId: string;
  implementAssetId: string;
  rateCardId: string;
  startReading: string;
  endReading: string;
  startTime: string;
  endTime: string;
  remarks: string;
  billingItems: BillingItemRow[];
  crewAssignments: CrewRow[];
}

interface JobFormState {
  customerId: string;
  jobStartDate: string;
  jobEndDate: string;
  workLocation: string;
  jobStatus: string;
  notes: string;
  vehicleLogs: VehicleLogRow[];
}

const DRAFT_KEYS = [
  'customerId',
  'jobStartDate',
  'jobEndDate',
  'workLocation',
  'jobStatus',
  'notes',
  'vehicleLogs',
] as const;

const createEmptyBillingItem = (): BillingItemRow => ({
  jobBillingItemId: null,
  chargeType: String(ChargeType.Base_Vehicle_Charge),
  unitType: String(UnitsType.Hours),
  quantity: '1',
  ratePerUnit: '',
  description: '',
});

const createEmptyCrewRow = (): CrewRow => ({
  jobCrewId: null,
  userId: '',
  crewRoleType: String(CrewRoleType.Driver),
  salaryConfigId: null,
  earnedAmount: '0',
  bataAllowance: '0',
  matchTier: '',
  resolvedBasisLabel: '',
  resolvedRate: null,
});

const createEmptyVehicleLog = (workDate?: string): VehicleLogRow => ({
  jobVehicleLogId: null,
  workDate: workDate || todayInputDate(),
  vehicleId: '',
  implementAssetId: '',
  rateCardId: '',
  startReading: '',
  endReading: '',
  startTime: '',
  endTime: '',
  remarks: '',
  billingItems: [createEmptyBillingItem()],
  crewAssignments: [],
});

const getDefaultJobState = (): JobFormState => ({
  customerId: '',
  jobStartDate: todayInputDate(),
  jobEndDate: '',
  workLocation: '',
  jobStatus: String(JobStatusType.Scheduled),
  notes: '',
  vehicleLogs: [createEmptyVehicleLog(todayInputDate())],
});

interface JobFormModalProps {
  isOpen: boolean;
  inline?: boolean;
  editing: JobDto | null;
  vehicles: VehicleDto[];
  implementsList: ImplementAssetDto[];
  rateCards: RateCardDto[];
  customers: CustomerDropdownDto[];
  crewCandidates: CrewCandidateDropdownDto[];
  onClose: () => void;
  onSaved: (saved: JobDto, isEdit: boolean) => void;
}

export const JobFormModal: React.FC<JobFormModalProps> = ({
  isOpen,
  inline = false,
  editing,
  vehicles,
  implementsList,
  rateCards,
  customers,
  crewCandidates,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const isEdit = Boolean(editing);

  const [form, setForm] = useState<JobFormState>(getDefaultJobState);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [setupCache, setSetupCache] = useState<Record<string, JobVehicleSetupDto>>({});

  const {
    draftRestored,
    getInitialCreateState,
    notifyEditOpen,
    flushOnClose,
    clearDraft,
    discardDraft,
  } = useCreateDraft<JobFormState>({
    scope: 'jobs:orders:add',
    isOpen,
    isEdit,
    formState: form,
    getDefaultState: useCallback(getDefaultJobState, []),
    allowedKeys: DRAFT_KEYS,
  });

  const fetchVehicleSetup = useCallback(
    async (vehicleId: number, implementAssetId?: number | null): Promise<JobVehicleSetupDto | null> => {
      const key = `${vehicleId}:${implementAssetId || ''}`;
      if (setupCache[key]) return setupCache[key];
      try {
        const setup = await jobsService.getVehicleSetup(vehicleId, implementAssetId);
        setSetupCache((prev) => ({ ...prev, [key]: setup }));
        return setup;
      } catch {
        return null;
      }
    },
    [setupCache]
  );

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editing) {
      notifyEditOpen();
      const loadedLogs: VehicleLogRow[] =
        editing.vehicleLogs && editing.vehicleLogs.length > 0
          ? editing.vehicleLogs.map((vl) => ({
              jobVehicleLogId: vl.jobVehicleLogId,
              workDate: toInputDateOnly(vl.workDate) || toInputDateOnly(editing.jobStartDate) || todayInputDate(),
              vehicleId: String(vl.vehicleId),
              implementAssetId: vl.implementAssetId ? String(vl.implementAssetId) : '',
              rateCardId: vl.rateCardId ? String(vl.rateCardId) : '',
              startReading: vl.startReading != null ? String(vl.startReading) : '',
              endReading: vl.endReading != null ? String(vl.endReading) : '',
              startTime: toInputDateTimeLocal(vl.startTime),
              endTime: toInputDateTimeLocal(vl.endTime),
              remarks: vl.remarks || '',
              billingItems:
                vl.billingItems && vl.billingItems.length > 0
                  ? vl.billingItems.map((bi) => ({
                      jobBillingItemId: bi.jobBillingItemId,
                      chargeType: String(bi.chargeType),
                      unitType: String(bi.unitType),
                      quantity: String(bi.quantity),
                      ratePerUnit: String(bi.ratePerUnit),
                      description: bi.description || '',
                    }))
                  : [createEmptyBillingItem()],
              crewAssignments: (vl.crewAssignments || []).map((ca) => ({
                jobCrewId: ca.jobCrewId,
                userId: String(ca.userId),
                crewRoleType: String(ca.crewRoleType),
                salaryConfigId: ca.salaryConfigId ?? null,
                earnedAmount: String(ca.earnedAmount ?? 0),
                bataAllowance: String(ca.bataAllowance ?? 0),
                matchTier: ca.salaryConfigId ? 'Matched' : '',
                resolvedBasisLabel: '',
                resolvedRate: null,
              })),
            }))
          : [createEmptyVehicleLog(toInputDateOnly(editing.jobStartDate))];

      setForm({
        customerId: String(editing.customerId),
        jobStartDate: toInputDateOnly(editing.jobStartDate) || todayInputDate(),
        jobEndDate: toInputDateOnly(editing.jobEndDate),
        workLocation: editing.workLocation || '',
        jobStatus: String(editing.jobStatus),
        notes: editing.notes || '',
        vehicleLogs: loadedLogs,
      });

      loadedLogs.forEach((vl) => {
        if (vl.vehicleId) {
          void fetchVehicleSetup(Number(vl.vehicleId), vl.implementAssetId ? Number(vl.implementAssetId) : null);
        }
      });
    } else {
      setForm(getInitialCreateState());
    }
  }, [isOpen, editing, notifyEditOpen, getInitialCreateState]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    if (saving) return;
    flushOnClose(form);
    onClose();
  };

  const updateLog = (logIdx: number, updater: (curr: VehicleLogRow) => VehicleLogRow) => {
    setForm((prev) => ({
      ...prev,
      vehicleLogs: prev.vehicleLogs.map((row, idx) => (idx === logIdx ? updater(row) : row)),
    }));
  };

  const applyRateCardItemsToLog = (card: RateCardDto, currLog: VehicleLogRow): BillingItemRow[] => {
    if (!card.items || card.items.length === 0) return currLog.billingItems;
    const start = Number(currLog.startReading);
    const end = Number(currLog.endReading);
    const diff = !Number.isNaN(start) && !Number.isNaN(end) && end > start ? end - start : null;

    return card.items.map((item, idx) => {
      const isMeterUnit = item.unitType === UnitsType.Hours || item.unitType === UnitsType.Kilometers;
      const qty =
        idx === 0 && isMeterUnit && diff !== null
          ? Math.max(diff, item.minUnits ?? 0)
          : item.minUnits && item.minUnits > 0
            ? item.minUnits
            : 1;
      return {
        jobBillingItemId: null,
        chargeType: String(item.chargeType),
        unitType: String(item.unitType),
        quantity: String(qty),
        ratePerUnit: String(item.unitRate),
        description: '',
      };
    });
  };

  const handleVehicleChange = async (logIdx: number, vehicleIdStr: string) => {
    updateLog(logIdx, (curr) => ({
      ...curr,
      vehicleId: vehicleIdStr,
      implementAssetId: '',
      rateCardId: '',
    }));

    const vId = Number(vehicleIdStr);
    if (!vId) return;

    const setup = await fetchVehicleSetup(vId, null);
    if (!setup) return;

    setForm((prev) => ({
      ...prev,
      vehicleLogs: prev.vehicleLogs.map((curr, idx) => {
        if (idx !== logIdx || Number(curr.vehicleId) !== vId) return curr;
        const suggestedCard = setup.rateCards[0];
        const nextStart =
          !isEdit && !curr.startReading
            ? String(setup.lastEndReading ?? setup.currentKilometers ?? 0)
            : curr.startReading;
        const nextLog: VehicleLogRow = {
          ...curr,
          startReading: nextStart,
          rateCardId: suggestedCard ? String(suggestedCard.rateCardId) : curr.rateCardId,
        };
        if (suggestedCard && !isEdit) {
          nextLog.billingItems = applyRateCardItemsToLog(suggestedCard, nextLog);
        }
        return nextLog;
      }),
    }));
  };

  const handleImplementChange = async (logIdx: number, implIdStr: string) => {
    const targetLog = form.vehicleLogs[logIdx];
    updateLog(logIdx, (curr) => ({ ...curr, implementAssetId: implIdStr }));
    const vId = Number(targetLog?.vehicleId);
    if (!vId) return;
    const setup = await fetchVehicleSetup(vId, implIdStr ? Number(implIdStr) : null);
    if (!setup || setup.rateCards.length === 0) return;

    const implCard = implIdStr
      ? setup.rateCards.find((rc) => rc.implementAssetId === Number(implIdStr))
      : setup.rateCards[0];
    if (!implCard) return;

    updateLog(logIdx, (curr) => {
      const next = { ...curr, rateCardId: String(implCard.rateCardId) };
      if (!isEdit) {
        next.billingItems = applyRateCardItemsToLog(implCard, next);
      }
      return next;
    });
  };

  const handleRateCardSelect = (logIdx: number, rateCardIdStr: string) => {
    updateLog(logIdx, (curr) => {
      if (!rateCardIdStr) return { ...curr, rateCardId: '' };
      const setupKey = `${curr.vehicleId}:${curr.implementAssetId || ''}`;
      const fromSetup = setupCache[setupKey]?.rateCards.find((r) => r.rateCardId === Number(rateCardIdStr));
      const card = fromSetup || rateCards.find((r) => r.rateCardId === Number(rateCardIdStr));
      const next: VehicleLogRow = { ...curr, rateCardId: rateCardIdStr };
      if (card) {
        next.billingItems = applyRateCardItemsToLog(card, next);
      }
      return next;
    });
  };

  const syncReadingDiffToBilling = (logIdx: number) => {
    updateLog(logIdx, (curr) => {
      const start = Number(curr.startReading);
      const end = Number(curr.endReading);
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start || curr.billingItems.length === 0) {
        return curr;
      }
      const diff = Math.round((end - start) * 100) / 100;
      const nextItems = curr.billingItems.map((it, i) => (i === 0 ? { ...it, quantity: String(diff) } : it));
      return { ...curr, billingItems: nextItems };
    });
  };

  const resolveCrewWage = useCallback(
    async (logIdx: number, crewIdx: number, userIdStr: string, crewRoleStr: string) => {
      const log = form.vehicleLogs[logIdx];
      if (!log || !userIdStr) return;

      try {
        const res = await salaryConfigsService.resolveRule({
          userId: Number(userIdStr),
          vehicleId: log.vehicleId ? Number(log.vehicleId) : undefined,
          implementAssetId: log.implementAssetId ? Number(log.implementAssetId) : undefined,
          crewRoleType: Number(crewRoleStr) as CrewRoleType,
          workDate: toApiDateOnly(log.workDate),
        });
        setForm((prev) => ({
          ...prev,
          vehicleLogs: prev.vehicleLogs.map((l, lIdx) => {
            if (lIdx !== logIdx) return l;
            const parsedBilling = l.billingItems.map((bi) => ({
              unitType: Number(bi.unitType),
              quantity: Number(bi.quantity) || 0,
              ratePerUnit: Number(bi.ratePerUnit) || 0,
            }));
            const currentLineTotal = parsedBilling.reduce(
              (sum, bi) => sum + Math.round(bi.quantity * bi.ratePerUnit * 100) / 100,
              0
            );
            const inferredUnits = inferWorkedUnitsForBasis(res.salaryBasis, parsedBilling);
            const autoEarned = computeCrewEarnedPreview(
              res.salaryBasis,
              res.rateApplied,
              inferredUnits,
              currentLineTotal
            );

            return {
              ...l,
              crewAssignments: l.crewAssignments.map((c, cIdx) => {
                if (cIdx !== crewIdx || c.userId !== userIdStr || c.crewRoleType !== crewRoleStr) {
                  return c;
                }
                if (!res.matched) {
                  return {
                    ...c,
                    salaryConfigId: null,
                    matchTier: 'None',
                    resolvedBasisLabel: '',
                    resolvedRate: null,
                  };
                }
                return {
                  ...c,
                  salaryConfigId: res.salaryConfigId ?? null,
                  earnedAmount: String(autoEarned),
                  bataAllowance: String(res.defaultBata ?? 0),
                  matchTier: res.matchTier,
                  resolvedBasisLabel: formatEnumLabel(
                    res.salaryBasisLabel || SalaryBasisType[res.salaryBasis]
                  ),
                  resolvedRate: res.rateApplied,
                };
              }),
            };
          }),
        }));
      } catch {
        // Ignore transient resolve failures; server re-resolves on save anyway
      }
    },
    [form.vehicleLogs]
  );

  const handleCrewFieldChange = (
    logIdx: number,
    crewIdx: number,
    patch: Partial<CrewRow>,
    shouldResolve = false
  ) => {
    const currentCrew = form.vehicleLogs[logIdx]?.crewAssignments[crewIdx];
    const nextUserId = patch.userId ?? currentCrew?.userId ?? '';
    let nextRole = patch.crewRoleType ?? currentCrew?.crewRoleType ?? String(CrewRoleType.Driver);

    if (patch.userId && patch.crewRoleType === undefined) {
      const cand = crewCandidates.find((c) => c.userId === Number(patch.userId));
      if (cand) {
        nextRole = String(cand.suggestedCrewRole);
        patch.crewRoleType = nextRole;
      }
    }

    updateLog(logIdx, (curr) => ({
      ...curr,
      crewAssignments: curr.crewAssignments.map((c, i) => (i === crewIdx ? { ...c, ...patch } : c)),
    }));

    if (shouldResolve && nextUserId) {
      void resolveCrewWage(logIdx, crewIdx, nextUserId, nextRole);
    }
  };

  const logTotals = useMemo(
    () =>
      form.vehicleLogs.map((log) =>
        log.billingItems.reduce((sum, it) => {
          const q = Number(it.quantity) || 0;
          const r = Number(it.ratePerUnit) || 0;
          return sum + Math.round(q * r * 100) / 100;
        }, 0)
      ),
    [form.vehicleLogs]
  );

  const subtotalAmount = useMemo(
    () => logTotals.reduce((acc, n) => acc + n, 0),
    [logTotals]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.customerId) {
      setErrorMsg('Select a Customer / Client.');
      return;
    }
    if (!form.jobStartDate) {
      setErrorMsg('Job Start Date is required.');
      return;
    }
    if (form.jobEndDate && form.jobEndDate < form.jobStartDate) {
      setErrorMsg('Job End Date cannot be earlier than Job Start Date.');
      return;
    }
    if (form.vehicleLogs.length === 0) {
      setErrorMsg('Add at least one Vehicle Work Log.');
      return;
    }

    for (let i = 0; i < form.vehicleLogs.length; i++) {
      const log = form.vehicleLogs[i];
      if (!log.vehicleId) {
        setErrorMsg(`Vehicle Log #${i + 1}: select a Vehicle.`);
        return;
      }
      if (!log.workDate) {
        setErrorMsg(`Vehicle Log #${i + 1}: Work Date is required.`);
        return;
      }
      if (log.startReading !== '' && log.endReading !== '' && Number(log.endReading) < Number(log.startReading)) {
        setErrorMsg(`Vehicle Log #${i + 1}: End reading must be >= Start reading.`);
        return;
      }
      if (log.startTime && log.endTime && new Date(log.endTime).getTime() < new Date(log.startTime).getTime()) {
        setErrorMsg(`Vehicle Log #${i + 1}: End time must be on or after Start time.`);
        return;
      }
      if (log.billingItems.length === 0) {
        setErrorMsg(`Vehicle Log #${i + 1}: add at least one Billing Item.`);
        return;
      }
      for (let b = 0; b < log.billingItems.length; b++) {
        const bi = log.billingItems[b];
        if (Number(bi.quantity) < 0 || Number(bi.ratePerUnit) < 0 || bi.ratePerUnit === '') {
          setErrorMsg(`Vehicle Log #${i + 1}, Billing Line #${b + 1}: enter valid Quantity and Rate.`);
          return;
        }
      }
      for (let c = 0; c < log.crewAssignments.length; c++) {
        const ca = log.crewAssignments[c];
        if (!ca.userId) {
          setErrorMsg(`Vehicle Log #${i + 1}, Crew #${c + 1}: select Staff member.`);
          return;
        }
      }
    }

    const payload: JobMutationPayload = {
      customerId: Number(form.customerId),
      jobStartDate: toApiDateOnly(form.jobStartDate)!,
      jobEndDate: form.jobEndDate ? toApiDateOnly(form.jobEndDate)! : null,
      workLocation: form.workLocation.trim() || null,
      jobStatus: Number(form.jobStatus) as JobStatusType,
      notes: form.notes.trim() || null,
      vehicleLogs: form.vehicleLogs.map((log) => ({
        jobVehicleLogId: isEdit ? log.jobVehicleLogId ?? null : null,
        workDate: toApiDateOnly(log.workDate)!,
        vehicleId: Number(log.vehicleId),
        implementAssetId: log.implementAssetId ? Number(log.implementAssetId) : null,
        rateCardId: log.rateCardId ? Number(log.rateCardId) : null,
        startReading: log.startReading !== '' ? Number(log.startReading) : null,
        endReading: log.endReading !== '' ? Number(log.endReading) : null,
        startTime: log.startTime ? new Date(log.startTime).toISOString() : null,
        endTime: log.endTime ? new Date(log.endTime).toISOString() : null,
        remarks: log.remarks.trim() || null,
        billingItems: log.billingItems.map((bi) => ({
          jobBillingItemId: isEdit ? bi.jobBillingItemId ?? null : null,
          chargeType: Number(bi.chargeType) as ChargeType,
          unitType: Number(bi.unitType) as UnitsType,
          quantity: Number(bi.quantity) || 0,
          ratePerUnit: Number(bi.ratePerUnit) || 0,
          description: bi.description.trim() || null,
        })),
        crewAssignments: log.crewAssignments.map((ca) => ({
          jobCrewId: isEdit ? ca.jobCrewId ?? null : null,
          userId: Number(ca.userId),
          crewRoleType: Number(ca.crewRoleType) as CrewRoleType,
          salaryConfigId: ca.salaryConfigId ?? null,
          earnedAmount: (ca.earnedAmount ?? '') !== '' ? Number(ca.earnedAmount) : null,
          bataAllowance: (ca.bataAllowance ?? '') !== '' ? Number(ca.bataAllowance) : null,
        })),
      })),
    };

    setSaving(true);
    try {
      const res =
        isEdit && editing
          ? await jobsService.update(editing.jobId, payload)
          : await jobsService.create(payload);
      const saved = res.data;

      if (!isEdit) {
        clearDraft();
        toastSuccess(saved.jobKey, 'Created successfully.');
      } else {
        toastSuccess(saved.jobKey, 'Updated successfully.');
      }
      invalidateCache('lookup:jobs');
      invalidateCache('lookup:vehicles');
      invalidateCache('reports:');
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to save job order.'));
    } finally {
      setSaving(false);
    }
  };

  const vehicleOptions = useMemo(
    () => vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
    [vehicles]
  );
  const customerOptions = useMemo(
    () => customers.map((c) => ({ value: c.userId, label: `${c.name} (${c.phoneNo})` })),
    [customers]
  );
  const crewOptions = useMemo(
    () =>
      crewCandidates.map((c) => ({
        value: c.userId,
        label: `${c.name} (${c.phoneNo})${c.roles.length ? ` — ${c.roles.join(', ')}` : ''}`,
      })),
    [crewCandidates]
  );

  const jobFormElement = (
      <form id="job-v2-form" onSubmit={handleSubmit} className="space-y-5">
        {!isEdit && (
          <DraftNoticeBanner
            visible={draftRestored}
            onDiscard={() => setForm(discardDraft())}
            disabled={saving}
          />
        )}
        {errorMsg && <Alert type="error" message={errorMsg} />}

        {/* Order Header */}
        <div className="p-4 rounded-xl border border-line bg-elevated space-y-3">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-heading">
            <Calendar className="w-3.5 h-3.5" />
            <span>{t('Order Header')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2 min-w-0">
              <Select
                label="Customer / Client"
                required
                searchable
                placeholder="Select Customer / Client"
                value={form.customerId}
                onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}
                options={customerOptions}
              />
            </div>
            <div className="min-w-0">
              <Select
                label="Job Status"
                required
                clearable={false}
                value={form.jobStatus}
                onChange={(e) => setForm((p) => ({ ...p, jobStatus: e.target.value }))}
                options={jobStatusOptions}
              />
            </div>
            <div className="min-w-0">
              <Input
                label="Work Location / Route"
                maxLength={255}
                placeholder="e.g. Farm A -> Rice Mill"
                value={form.workLocation}
                onChange={(e) => setForm((p) => ({ ...p, workLocation: e.target.value }))}
              />
            </div>
            <div className="min-w-0">
              <DatePicker
                label="Job Start Date"
                required
                value={form.jobStartDate}
                onChange={(d) => setForm((p) => ({ ...p, jobStartDate: d }))}
              />
            </div>
            <div className="min-w-0">
              <DatePicker
                label="Job End Date (Optional)"
                clearable
                value={form.jobEndDate}
                onChange={(d) => setForm((p) => ({ ...p, jobEndDate: d }))}
              />
            </div>
            <div className="sm:col-span-2 min-w-0">
              <Textarea
                label="Order Notes"
                rows={1}
                maxLength={500}
                placeholder="Optional site notes or special instructions..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
        </div>

        {/* Vehicle Work Logs */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-ink">{t('Vehicle Work Logs & Multi-Day Entries')}</h4>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  vehicleLogs: [...p.vehicleLogs, createEmptyVehicleLog(p.jobStartDate)],
                }))
              }
            >
              <Plus className="w-3.5 h-3.5" />
              {t('Add Vehicle / Day Log')}
            </Button>
          </div>

          {form.vehicleLogs.map((log, logIdx) => {
            const setupKey = `${log.vehicleId}:${log.implementAssetId || ''}`;
            const setup = setupCache[setupKey] || (log.vehicleId ? setupCache[`${log.vehicleId}:`] : undefined);

            const implementOpts = setup?.implements.length
              ? setup.implements.map((i) => ({
                  value: i.implementAssetId,
                  label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
                }))
              : implementsList.map((i) => ({
                  value: i.implementAssetId,
                  label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
                }));

            const rateCardOpts = (setup?.rateCards.length ? setup.rateCards : rateCards).map((rc) => ({
              value: rc.rateCardId,
              label: `${rc.rateCardName} (${rc.items.map((x) => `${formatEnumLabel(x.unitTypeLabel)} ₹${x.unitRate}`).join(', ')})`,
            }));

            const startNum = Number(log.startReading);
            const endNum = Number(log.endReading);
            const meterDiff =
              log.startReading !== '' && log.endReading !== '' && !Number.isNaN(startNum) && !Number.isNaN(endNum) && endNum >= startNum
                ? Math.round((endNum - startNum) * 100) / 100
                : null;

            const logLineTotal = logTotals[logIdx] ?? 0;

            return (
              <div key={logIdx} className="rounded-xl border border-line bg-surface p-4 space-y-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-accent-text" />
                    <span className="text-sm font-semibold text-ink">
                      {t('Vehicle Log')} #{logIdx + 1}
                    </span>
                    <Badge color="blue">{formatCurrency(logLineTotal)}</Badge>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={form.vehicleLogs.length <= 1}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        vehicleLogs:
                          p.vehicleLogs.length <= 1
                            ? p.vehicleLogs
                            : p.vehicleLogs.filter((_, i) => i !== logIdx),
                      }))
                    }
                  >
                    <Trash2 className="w-3.5 h-3.5 text-danger" />
                    <span>{t('Remove Log')}</span>
                  </Button>
                </div>

                {/* Vehicle, Date, Implement, Rate Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="min-w-0">
                    <DatePicker
                      label="Work Date"
                      required
                      value={log.workDate}
                      onChange={(d) => updateLog(logIdx, (c) => ({ ...c, workDate: d }))}
                    />
                  </div>
                  <div className="min-w-0">
                    <Select
                      label="Vehicle"
                      required
                      searchable
                      value={log.vehicleId}
                      onChange={(e) => void handleVehicleChange(logIdx, e.target.value)}
                      options={vehicleOptions}
                    />
                  </div>
                  <div className="min-w-0">
                    <Select
                      label={
                        setup?.isImplement || vehicles.find((v) => v.vehicleId === Number(log.vehicleId))?.isImplement
                          ? 'Implement'
                          : 'Implement (Optional)'
                      }
                      required={Boolean(
                        setup?.isImplement || vehicles.find((v) => v.vehicleId === Number(log.vehicleId))?.isImplement
                      )}
                      clearable
                      searchable
                      placeholder="Select Implement"
                      value={log.implementAssetId}
                      onChange={(e) => void handleImplementChange(logIdx, e.target.value)}
                      options={implementOpts}
                    />
                  </div>
                  <div className="min-w-0">
                    <Select
                      label="Apply Rate Card"
                      clearable
                      searchable
                      placeholder="Manual / Choose Rate Card"
                      value={log.rateCardId}
                      onChange={(e) => handleRateCardSelect(logIdx, e.target.value)}
                      options={rateCardOpts}
                    />
                  </div>
                </div>

                {/* Readings & Times */}
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-2 min-w-0">
                    <Input
                      label="Start Reading"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      placeholder="0"
                      value={log.startReading}
                      onChange={(e) => updateLog(logIdx, (c) => ({ ...c, startReading: e.target.value }))}
                    />
                  </div>
                  <div className="lg:col-span-2 min-w-0">
                    <Input
                      label="End Reading"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      placeholder="0"
                      value={log.endReading}
                      onChange={(e) => updateLog(logIdx, (c) => ({ ...c, endReading: e.target.value }))}
                    />
                  </div>
                  <div className="min-[420px]:col-span-2 lg:col-span-2 min-w-0">
                    {meterDiff !== null && meterDiff > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => syncReadingDiffToBilling(logIdx)}
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('Use Diff')}: {meterDiff}</span>
                      </Button>
                    ) : (
                      <div className="text-[11px] text-muted pb-2">{t('Enter readings to compute diff')}</div>
                    )}
                  </div>
                  <div className="lg:col-span-3 min-w-0">
                    <Input
                      label="Start Time"
                      type="datetime-local"
                      value={log.startTime}
                      onChange={(e) => updateLog(logIdx, (c) => ({ ...c, startTime: e.target.value }))}
                    />
                  </div>
                  <div className="lg:col-span-3 min-w-0">
                    <Input
                      label="End Time"
                      type="datetime-local"
                      value={log.endTime}
                      onChange={(e) => updateLog(logIdx, (c) => ({ ...c, endTime: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Billing Items */}
                <div className="p-3 rounded-xl bg-elevated border border-line space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-heading">
                      {t('Billing Unit Lines')} ({log.billingItems.length})
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full min-[420px]:w-auto"
                      onClick={() =>
                        updateLog(logIdx, (c) => ({
                          ...c,
                          billingItems: [
                            ...c.billingItems,
                            {
                              jobBillingItemId: null,
                              chargeType: String(ChargeType.Extra_Unit_Charge),
                              unitType: String(UnitsType.Ton),
                              quantity: '1',
                              ratePerUnit: '',
                              description: '',
                            },
                          ],
                        }))
                      }
                    >
                      <Plus className="w-3 h-3" />
                      {t('Add Unit Charge')}
                    </Button>
                  </div>

                  {log.billingItems.map((bi, bIdx) => {
                    const lineAmt = Math.round((Number(bi.quantity) || 0) * (Number(bi.ratePerUnit) || 0) * 100) / 100;
                    return (
                      <div key={bIdx} className="grid grid-cols-2 lg:grid-cols-12 gap-2 items-end pt-2 border-t border-line/60 first:pt-0 first:border-t-0">
                        <div className="col-span-2 lg:col-span-3 min-w-0">
                          <Select
                            compact
                            clearable={false}
                            label="Charge Type"
                            value={bi.chargeType}
                            onChange={(e) =>
                              updateLog(logIdx, (c) => ({
                                ...c,
                                billingItems: c.billingItems.map((row, idx) =>
                                  idx === bIdx ? { ...row, chargeType: e.target.value } : row
                                ),
                              }))
                            }
                            options={chargeTypeOptions}
                          />
                        </div>
                        <div className="col-span-1 lg:col-span-2 min-w-0">
                          <Select
                            compact
                            clearable={false}
                            label="Unit"
                            value={bi.unitType}
                            onChange={(e) =>
                              updateLog(logIdx, (c) => ({
                                ...c,
                                billingItems: c.billingItems.map((row, idx) =>
                                  idx === bIdx ? { ...row, unitType: e.target.value } : row
                                ),
                              }))
                            }
                            options={unitTypeOptions}
                          />
                        </div>
                        <div className="col-span-1 lg:col-span-2 min-w-0">
                          <Input
                            compact
                            label="Qty"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            value={bi.quantity}
                            onChange={(e) =>
                              updateLog(logIdx, (c) => ({
                                ...c,
                                billingItems: c.billingItems.map((row, idx) =>
                                  idx === bIdx ? { ...row, quantity: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="col-span-1 lg:col-span-2 min-w-0">
                          <Input
                            compact
                            label="Rate"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            required
                            placeholder="0.00"
                            value={bi.ratePerUnit}
                            onChange={(e) =>
                              updateLog(logIdx, (c) => ({
                                ...c,
                                billingItems: c.billingItems.map((row, idx) =>
                                  idx === bIdx ? { ...row, ratePerUnit: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="col-span-1 lg:col-span-2 text-right pb-2 text-xs font-semibold tabular-nums text-ink min-w-0">
                          {formatCurrency(lineAmt)}
                        </div>
                        <div className="col-span-2 lg:col-span-1 flex justify-end pb-1">
                          <button
                            type="button"
                            disabled={log.billingItems.length <= 1}
                            onClick={() =>
                              updateLog(logIdx, (c) => ({
                                ...c,
                                billingItems:
                                  c.billingItems.length <= 1
                                    ? c.billingItems
                                    : c.billingItems.filter((_, idx) => idx !== bIdx),
                              }))
                            }
                            className="p-1.5 rounded-lg text-muted hover:text-danger disabled:opacity-30"
                            title={t('Remove line')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Crew Assignments */}
                <div className="p-3 rounded-xl bg-elevated border border-line space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Users className="w-3.5 h-3.5 text-secondary shrink-0" />
                      <span className="text-[13px] font-semibold text-heading">
                        {t('Crew & Manpower Wages')} ({log.crewAssignments.length})
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full min-[420px]:w-auto"
                      onClick={() =>
                        updateLog(logIdx, (c) => ({
                          ...c,
                          crewAssignments: [...c.crewAssignments, createEmptyCrewRow()],
                        }))
                      }
                    >
                      <Plus className="w-3 h-3" />
                      {t('Assign Crew')}
                    </Button>
                  </div>

                  {log.crewAssignments.length === 0 ? (
                    <p className="text-xs text-muted">
                      {t('No crew attached yet. Add Driver, Operator, Helper, Conductor, or Loaders.')}
                    </p>
                  ) : (
                    log.crewAssignments.map((crew, cIdx) => {
                      const earned = Number(crew.earnedAmount) || 0;
                      const tierColor =
                        crew.matchTier === 'TemporaryOverride'
                          ? 'amber'
                          : crew.matchTier === 'None' || !crew.matchTier
                            ? 'slate'
                            : 'green';

                      return (
                        <div key={cIdx} className="p-3 rounded-xl bg-surface border border-line space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
                            <div className="sm:col-span-2 lg:col-span-4 min-w-0">
                              <Select
                                compact
                                label="Staff Member"
                                searchable
                                required
                                value={crew.userId}
                                onChange={(e) =>
                                  handleCrewFieldChange(logIdx, cIdx, { userId: e.target.value }, true)
                                }
                                options={crewOptions}
                              />
                            </div>
                            <div className="sm:col-span-2 lg:col-span-3 min-w-0">
                              <Select
                                compact
                                clearable={false}
                                label="Crew Role"
                                value={crew.crewRoleType}
                                onChange={(e) =>
                                  handleCrewFieldChange(logIdx, cIdx, { crewRoleType: e.target.value }, true)
                                }
                                options={crewRoleOptions}
                              />
                            </div>
                            <div className="lg:col-span-2 min-w-0">
                              <Input
                                compact
                                label="Earned Wage"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="0.01"
                                value={crew.earnedAmount ?? '0'}
                                onChange={(e) =>
                                  handleCrewFieldChange(logIdx, cIdx, { earnedAmount: e.target.value })
                                }
                              />
                            </div>
                            <div className="lg:col-span-2 min-w-0">
                              <Input
                                compact
                                label="Bata"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="0.01"
                                value={crew.bataAllowance ?? '0'}
                                onChange={(e) =>
                                  handleCrewFieldChange(logIdx, cIdx, { bataAllowance: e.target.value })
                                }
                              />
                            </div>
                            <div className="sm:col-span-2 lg:col-span-1 flex justify-end pb-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateLog(logIdx, (c) => ({
                                    ...c,
                                    crewAssignments: c.crewAssignments.filter((_, i) => i !== cIdx),
                                  }))
                                }
                                className="p-1.5 rounded-lg text-muted hover:text-danger"
                                title={t('Remove crew')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-line/60">
                            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                              {crew.matchTier && (
                                <Badge color={tierColor}>{formatEnumLabel(crew.matchTier)}</Badge>
                              )}
                              {crew.resolvedBasisLabel && (
                                <span className="text-secondary">
                                  {t(crew.resolvedBasisLabel)} ({formatCurrency(crew.resolvedRate ?? 0)})
                                </span>
                              )}
                              {crew.userId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void resolveCrewWage(logIdx, cIdx, crew.userId, crew.crewRoleType)
                                  }
                                  className="text-accent hover:underline font-medium"
                                >
                                  {t('Auto-fill from rule')}
                                </button>
                              )}
                            </div>
                            <span className="font-semibold text-ink tabular-nums">
                              {t('Wage')}: {formatCurrency(earned)}
                              {Number(crew.bataAllowance) > 0
                                ? ` + ${formatCurrency(Number(crew.bataAllowance))} ${t('bata')}`
                                : ''}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <Input
                  label="Log Remarks (Optional)"
                  maxLength={500}
                  placeholder="Optional work note for this vehicle / date..."
                  value={log.remarks}
                  onChange={(e) => updateLog(logIdx, (c) => ({ ...c, remarks: e.target.value }))}
                />
              </div>
            );
          })}
        </div>
      </form>
  );

  const footerContent = (
    <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="text-left min-w-0">
        <span className="text-xs text-secondary">{t('Calculated Subtotal')}: </span>
        <span className="text-base font-bold text-heading tabular-nums">{formatCurrency(subtotalAmount)}</span>
        {isEdit && editing && editing.additionalAmount > 0 && (
          <span className="text-xs text-warning-text ml-2">
            +{formatCurrency(editing.additionalAmount)} {t('waiting')}
          </span>
        )}
      </div>
      <div className="flex flex-col-reverse sm:flex-row gap-2 w-full sm:w-auto">
        <Button type="button" variant="secondary" onClick={handleClose} disabled={saving} className="w-full sm:w-auto">
          {t('Cancel')}
        </Button>
        <Button type="submit" form="job-v2-form" isLoading={saving} className="w-full sm:w-auto">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {isEdit ? t('Save Changes') : t('Create Job')}
        </Button>
      </div>
    </div>
  );

  if (inline) {
    if (!isOpen) return null;
    return (
      <WorkspaceFrame
        title={isEdit && editing ? `${t('Edit Dispatch Job')} — ${editing.jobKey}` : 'Create Dispatch Job'}
        onBack={handleClose}
      >
        <div className="relative">
          {saving && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-surface/90 p-4">
              <CarLoader
                dark={isDark}
                accentColor="rgb(var(--trams-accent))"
                speed={1.15}
                label={t(isEdit ? 'Updating job order...' : 'Saving job order...')}
              />
            </div>
          )}
          {jobFormElement}
        </div>
        <div className="pt-4 border-t border-line">{footerContent}</div>
      </WorkspaceFrame>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEdit && editing ? `${t('Edit Job')} — ${editing.jobKey}` : 'Create Multi-Unit Job Order'}
      size="xl"
      isLoading={saving}
      loadingLabel={isEdit ? 'Updating job order...' : 'Saving job order...'}
      footer={footerContent}
    >
      {jobFormElement}
    </Modal>
  );
};
