import React, { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, Clock, Gauge, Layers, Plus, Trash2, Truck, Users } from 'lucide-react';
import { Alert } from '@/components/feedback';
import { CarLoader, DraftNoticeBanner, WorkspaceFrame } from '@/components/common';
import { Badge, Button, DatePicker, Input, Modal, Select, Textarea } from '@/components/ui';
import { useCreateDraft, useTranslation } from '@/hooks';
import { jobsService, salaryConfigsService } from '@/services/modules.service';
import { isDarkTheme, useCacheStore, usePreferencesStore, useToastStore } from '@/store';
import {
  ChargeType,
  CrewCandidateDropdownDto,
  CustomerDropdownDto,
  ImplementAssetDto,
  JobDto,
  JobMutationPayload,
  JobStatusType,
  JobVehicleSetupDto,
  RateCardDto,
  RoleDto,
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
  buildCrewRoleOptions,
  chargeTypeOptions,
  computeCrewEarnedPreview,
  DEFAULT_CREW_ROLE_ID,
  formatEnumLabel,
  inferWorkedUnitsForBasis,
  jobStatusOptions,
  resolveDefaultCrewRoleId,
  unitTypeOptions,
  withFallbackRoleOption,
} from './jobOptions';

interface BillingItemRow {
  jobBillingItemId?: number | null;
  chargeType: string;
  unitType: string;
  quantity: string;
  ratePerUnit: string;
  description: string;
}

interface WaitingChargeRow {
  waitingId?: number | null;
  waitingStartTime: string;
  waitingEndTime: string;
  amount: string;
  reason: string;
}

interface CrewRow {
  jobCrewId?: number | null;
  userId: string;
  roleId: string;
  roleName?: string | null;
  salaryConfigId?: number | null;
  earnedAmount: string;
  bataAllowance: string;
  matchTier?: string;
  resolvedBasisLabel?: string;
  resolvedBasis?: SalaryBasisType;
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
  showOptionalMeter?: boolean;
  remarks: string;
  billingItems: BillingItemRow[];
  waitingCharges: WaitingChargeRow[];
  crewAssignments: CrewRow[];
}

function getUnitInputCategory(unitTypeNum: number): 'km' | 'hours' | 'other' {
  if (unitTypeNum === UnitsType.Kilometers) return 'km';
  if (unitTypeNum === UnitsType.Hours) return 'hours';
  return 'other';
}

function computeRoundedDiff(startStr: string, endStr: string): number | null {
  if (startStr === '' || endStr === '') return null;
  const s = Number(startStr);
  const e = Number(endStr);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return null;
  return Math.round((e - s) * 100) / 100;
}

function computeClockHoursDiff(startIso: string, endIso: string): number | null {
  if (!startIso || !endIso) return null;
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return null;
  return Math.round(((e - s) / 3600000) * 100) / 100;
}

function deriveLogWorkDate(log: Pick<VehicleLogRow, 'startTime' | 'endTime' | 'workDate'>): string {
  if (log.startTime && /^\d{4}-\d{2}-\d{2}/.test(log.startTime)) {
    return log.startTime.slice(0, 10);
  }
  if (log.endTime && /^\d{4}-\d{2}-\d{2}/.test(log.endTime)) {
    return log.endTime.slice(0, 10);
  }
  return log.workDate || todayInputDate();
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

const createEmptyWaitingCharge = (): WaitingChargeRow => ({
  waitingId: null,
  waitingStartTime: '',
  waitingEndTime: '',
  amount: '',
  reason: '',
});

const createEmptyCrewRow = (defaultRoleId = String(DEFAULT_CREW_ROLE_ID)): CrewRow => ({
  jobCrewId: null,
  userId: '',
  roleId: defaultRoleId,
  roleName: null,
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
  showOptionalMeter: false,
  remarks: '',
  billingItems: [createEmptyBillingItem()],
  waitingCharges: [],
  crewAssignments: [],
});

const getDefaultJobState = (): JobFormState => ({
  customerId: '',
  jobStartDate: todayInputDate(),
  jobEndDate: '',
  workLocation: '',
  jobStatus: String(JobStatusType.Completed),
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
  roles?: RoleDto[];
  existingJobs?: JobDto[];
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
  roles = [],
  existingJobs = [],
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const isEdit = Boolean(editing);

  const crewRoleOptions = useMemo(() => buildCrewRoleOptions(roles), [roles]);
  const defaultCrewRoleId = useMemo(() => resolveDefaultCrewRoleId(roles), [roles]);

  const [form, setForm] = useState<JobFormState>(getDefaultJobState);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [scheduleConflictPopup, setScheduleConflictPopup] = useState('');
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
    async (
      vehicleId: number,
      implementAssetId?: number | null,
      customerId?: number | null
    ): Promise<JobVehicleSetupDto | null> => {
      const key = `${vehicleId}:${implementAssetId || ''}:${customerId || ''}`;
      if (setupCache[key]) return setupCache[key];
      try {
        const setup = await jobsService.getVehicleSetup(vehicleId, implementAssetId, customerId);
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
    setScheduleConflictPopup('');
    if (editing) {
      notifyEditOpen();
      const loadedLogs: VehicleLogRow[] =
        editing.vehicleLogs && editing.vehicleLogs.length > 0
          ? editing.vehicleLogs.map((vl) => {
            const firstUnit = Number(vl.billingItems?.[0]?.unitType || UnitsType.Hours);
            const unitCategory = getUnitInputCategory(firstUnit);
            const hasReadings = vl.startReading != null || vl.endReading != null;
            const hasTimes = Boolean(vl.startTime || vl.endTime);
            return {
              jobVehicleLogId: vl.jobVehicleLogId,
              workDate: toInputDateOnly(vl.workDate) || toInputDateOnly(editing.jobStartDate) || todayInputDate(),
              vehicleId: String(vl.vehicleId),
              implementAssetId: vl.implementAssetId ? String(vl.implementAssetId) : '',
              rateCardId: vl.rateCardId ? String(vl.rateCardId) : '',
              startReading: vl.startReading != null ? String(vl.startReading) : '',
              endReading: vl.endReading != null ? String(vl.endReading) : '',
              startTime: toInputDateTimeLocal(vl.startTime),
              endTime: toInputDateTimeLocal(vl.endTime),
              showOptionalMeter: unitCategory === 'other' && (hasReadings || hasTimes),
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
              waitingCharges: (vl.waitingCharges || []).map((wc) => ({
                waitingId: wc.waitingId,
                waitingStartTime: toInputDateTimeLocal(wc.waitingStartTime),
                waitingEndTime: toInputDateTimeLocal(wc.waitingEndTime),
                amount: String(wc.amount ?? 0),
                reason: wc.reason || '',
              })),
              crewAssignments: (vl.crewAssignments || []).map((ca) => ({
                jobCrewId: ca.jobCrewId,
                userId: String(ca.userId),
                roleId: ca.roleId ? String(ca.roleId) : String(defaultCrewRoleId),
                roleName: ca.roleName ?? null,
                salaryConfigId: ca.salaryConfigId ?? null,
                earnedAmount: String(ca.earnedAmount ?? 0),
                bataAllowance: String(ca.bataAllowance ?? 0),
                matchTier: ca.salaryConfigId ? 'Matched' : '',
                resolvedBasisLabel: '',
                resolvedRate: null,
              })),
            };
          })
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
          void fetchVehicleSetup(
            Number(vl.vehicleId),
            vl.implementAssetId ? Number(vl.implementAssetId) : null,
            editing.customerId
          );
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

  const getFilteredRateCardPool = useCallback(
    (
      vehicleIdNum: number,
      implementAssetIdNum: number | null,
      customerIdNum: number | null,
      setup?: JobVehicleSetupDto
    ): RateCardDto[] => {
      const vehicle = vehicles.find((v) => v.vehicleId === vehicleIdNum);
      const vehicleTypeId = setup?.vehicleTypeId ?? vehicle?.vehicleTypeId ?? null;
      const selectedImpl = implementAssetIdNum
        ? setup?.implements.find((i) => i.implementAssetId === implementAssetIdNum) ||
        implementsList.find((i) => i.implementAssetId === implementAssetIdNum)
        : undefined;
      const implementMasterIdNum = selectedImpl?.implementMasterId ?? null;

      const deduped: RateCardDto[] = [];
      const seen = new Set<number>();
      for (const rc of [...(setup?.rateCards || []), ...rateCards]) {
        if (!rc.isActive || seen.has(rc.rateCardId)) continue;
        seen.add(rc.rateCardId);
        if (rc.customerId && rc.customerId !== customerIdNum) continue;
        if (rc.implementAssetId && rc.implementAssetId !== implementAssetIdNum) continue;
        if (rc.implementMasterId && rc.implementMasterId !== implementMasterIdNum) continue;
        if (rc.vehicleId && rc.vehicleId !== vehicleIdNum) continue;
        if (rc.vehicleTypeId && rc.vehicleTypeId !== vehicleTypeId) continue;
        deduped.push(rc);
      }

      const sortByCustomerDesc = (cards: RateCardDto[]) =>
        [...cards].sort((a, b) => {
          const aCust = customerIdNum && a.customerId === customerIdNum ? 1 : 0;
          const bCust = customerIdNum && b.customerId === customerIdNum ? 1 : 0;
          if (aCust !== bCust) return bCust - aCust;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

      if (implementAssetIdNum) {
        const implAssetCards = deduped.filter((rc) => rc.implementAssetId === implementAssetIdNum);
        if (implAssetCards.length > 0) return sortByCustomerDesc(implAssetCards);

        if (implementMasterIdNum) {
          const implMasterCards = deduped.filter(
            (rc) => rc.implementMasterId === implementMasterIdNum && !rc.implementAssetId
          );
          if (implMasterCards.length > 0) return sortByCustomerDesc(implMasterCards);
        }
      }

      const vehicleScoped = deduped.filter((rc) => !rc.implementAssetId && !rc.implementMasterId);
      return [...vehicleScoped].sort((a, b) => {
        const aCust = customerIdNum && a.customerId === customerIdNum ? 1 : 0;
        const bCust = customerIdNum && b.customerId === customerIdNum ? 1 : 0;
        if (aCust !== bCust) return bCust - aCust;
        const aVeh = a.vehicleId === vehicleIdNum ? 2 : 1;
        const bVeh = b.vehicleId === vehicleIdNum ? 2 : 1;
        if (aVeh !== bVeh) return bVeh - aVeh;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    },
    [vehicles, implementsList, rateCards]
  );

  const findBestRateCard = useCallback(
    (
      vehicleIdNum: number,
      implementAssetIdNum: number | null,
      customerIdNum: number | null,
      setup?: JobVehicleSetupDto
    ): RateCardDto | undefined => {
      return getFilteredRateCardPool(vehicleIdNum, implementAssetIdNum, customerIdNum, setup)[0];
    },
    [getFilteredRateCardPool]
  );

  const resolveWaitingRatePerHour = useCallback(
    (log: VehicleLogRow, setup?: JobVehicleSetupDto): number | null => {
      const cardIdNum = Number(log.rateCardId);
      if (cardIdNum) {
        const card =
          setup?.rateCards.find((r) => r.rateCardId === cardIdNum) ||
          rateCards.find((r) => r.rateCardId === cardIdNum);
        if (card?.waitingChargePerHour != null && card.waitingChargePerHour > 0) {
          return card.waitingChargePerHour;
        }
      }
      if (log.vehicleId) {
        const best = findBestRateCard(
          Number(log.vehicleId),
          log.implementAssetId ? Number(log.implementAssetId) : null,
          form.customerId ? Number(form.customerId) : null,
          setup
        );
        if (best?.waitingChargePerHour != null && best.waitingChargePerHour > 0) {
          return best.waitingChargePerHour;
        }
      }
      return null;
    },
    [rateCards, findBestRateCard, form.customerId]
  );

  const recalcWaitingChargesForRate = (
    waitingList: WaitingChargeRow[] | undefined,
    waitingRatePerHour: number | null
  ): WaitingChargeRow[] => {
    const list = waitingList || [];
    if (!(waitingRatePerHour != null && waitingRatePerHour > 0)) return list;
    return list.map((wc) => {
      const hrs = computeClockHoursDiff(wc.waitingStartTime, wc.waitingEndTime);
      if (hrs === null) return wc;
      const computed = Math.round(hrs * waitingRatePerHour * 100) / 100;
      return { ...wc, amount: String(computed) };
    });
  };

  const applyRateCardItemsToLog = (card: RateCardDto, currLog: VehicleLogRow): BillingItemRow[] => {
    if (!card.items || card.items.length === 0) return currLog.billingItems;
    const meterDiff = computeRoundedDiff(currLog.startReading, currLog.endReading);
    const clockDiff = computeClockHoursDiff(currLog.startTime, currLog.endTime);
    return card.items.map((item, idx) => {
      const itemCat = getUnitInputCategory(Number(item.unitType));
      let qty: number;
      if (idx === 0 && itemCat === 'km' && meterDiff !== null) {
        qty = Math.max(meterDiff, item.minUnits ?? 0);
      } else if (idx === 0 && itemCat === 'hours') {
        const diffVal = meterDiff ?? clockDiff;
        qty = diffVal !== null
          ? Math.max(diffVal, item.minUnits ?? 0)
          : item.minUnits && item.minUnits > 0
            ? item.minUnits
            : 1;
      } else {
        qty = item.minUnits && item.minUnits > 0 ? item.minUnits : 1;
      }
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

  const refreshCrewPreviewsForBilling = (
    crewList: CrewRow[],
    billingItems: BillingItemRow[]
  ): CrewRow[] => {
    if (crewList.length === 0) return crewList;
    const parsedBilling = billingItems.map((bi) => ({
      unitType: Number(bi.unitType),
      quantity: Number(bi.quantity) || 0,
      ratePerUnit: Number(bi.ratePerUnit) || 0,
    }));
    const currentLineTotal = parsedBilling.reduce(
      (sum, bi) => sum + Math.round(bi.quantity * bi.ratePerUnit * 100) / 100,
      0
    );
    return crewList.map((crew) => {
      if (!crew.salaryConfigId || crew.resolvedBasis == null || crew.resolvedRate == null) {
        return crew;
      }
      const inferredUnits = inferWorkedUnitsForBasis(crew.resolvedBasis, parsedBilling);
      const earned = computeCrewEarnedPreview(
        crew.resolvedBasis,
        crew.resolvedRate,
        inferredUnits,
        currentLineTotal
      );
      return { ...crew, earnedAmount: String(earned) };
    });
  };

  const getMinUnitsForPrimaryLine = (currLog: VehicleLogRow): number => {
    if (!currLog.rateCardId) return 0;
    const custKey = form.customerId || '';
    const setupKey = `${currLog.vehicleId}:${currLog.implementAssetId || ''}:${custKey}`;
    const setup =
      setupCache[setupKey] || setupCache[`${currLog.vehicleId}:${currLog.implementAssetId || ''}:`];
    const fromSetup = setup?.rateCards.find(
      (r) => r.rateCardId === Number(currLog.rateCardId)
    );
    const card = fromSetup || rateCards.find((r) => r.rateCardId === Number(currLog.rateCardId));
    return card?.items?.[0]?.minUnits ?? 0;
  };

  const findScheduledVehicleConflict = useCallback(
    (
      vehicleIdStr: string,
      scheduledDate: string,
      logIdx?: number,
      logsOverride?: VehicleLogRow[]
    ): string | null => {
      if (!vehicleIdStr || !scheduledDate) return null;
      const vId = Number(vehicleIdStr);
      const veh = vehicles.find((v) => v.vehicleId === vId);
      const vehLabel = veh?.vehicleNumber || `Vehicle #${vehicleIdStr}`;

      const logsToCheck = logsOverride ?? form.vehicleLogs;
      const dupInForm = logsToCheck.some(
        (l, idx) => idx !== logIdx && l.vehicleId === vehicleIdStr && (l.workDate || scheduledDate) === scheduledDate
      );
      if (dupInForm) {
        return `Vehicle ${vehLabel} is already scheduled on ${scheduledDate}.`;
      }

      const conflictJob = existingJobs.find((j) => {
        if (isEdit && editing && j.jobId === editing.jobId) return false;
        if (j.jobStatus !== JobStatusType.Scheduled && j.jobStatus !== JobStatusType.In_Progress) {
          return false;
        }
        return (j.vehicleLogs || []).some(
          (vl) => vl.vehicleId === vId && toInputDateOnly(vl.workDate) === scheduledDate
        );
      });

      if (conflictJob) {
        return `Vehicle ${vehLabel} is already scheduled on ${scheduledDate} (${conflictJob.jobKey}).`;
      }

      return null;
    },
    [vehicles, form.vehicleLogs, existingJobs, isEdit, editing]
  );

  const handleVehicleChange = async (logIdx: number, vehicleIdStr: string) => {
    const selectedVeh = vehicles.find((v) => v.vehicleId === Number(vehicleIdStr));
    if (Number(form.jobStatus) === JobStatusType.Scheduled && vehicleIdStr && form.jobStartDate) {
      const conflictMsg = findScheduledVehicleConflict(vehicleIdStr, form.jobStartDate, logIdx);
      if (conflictMsg) {
        setScheduleConflictPopup(conflictMsg);
      }
    }
    updateLog(logIdx, (curr) => ({
      ...curr,
      vehicleId: vehicleIdStr,
      implementAssetId: '',
      rateCardId: '',
      startReading: selectedVeh?.currentKilometers != null ? String(selectedVeh.currentKilometers) : '',
      endReading: '',
      startTime: '',
      endTime: '',
    }));

    const vId = Number(vehicleIdStr);
    if (!vId) return;

    const custId = form.customerId ? Number(form.customerId) : null;
    const setup = await fetchVehicleSetup(vId, null, custId);
    if (!setup) return;

    const suggestedCard = findBestRateCard(vId, null, custId, setup);

    setForm((prev) => ({
      ...prev,
      vehicleLogs: prev.vehicleLogs.map((curr, idx) => {
        if (idx !== logIdx || Number(curr.vehicleId) !== vId) return curr;
        const primaryCardUnit = Number(suggestedCard?.items?.[0]?.unitType || curr.billingItems[0]?.unitType || UnitsType.Hours);
        const cardCat = getUnitInputCategory(primaryCardUnit);
        const nextStart =
          cardCat === 'km' || cardCat === 'hours'
            ? String(setup.lastEndReading ?? setup.currentKilometers ?? 0)
            : '';
        const nextLog: VehicleLogRow = {
          ...curr,
          startReading: nextStart,
          endReading: '',
          rateCardId: suggestedCard ? String(suggestedCard.rateCardId) : '',
        };
        if (suggestedCard) {
          nextLog.billingItems = applyRateCardItemsToLog(suggestedCard, nextLog);
          nextLog.waitingCharges = recalcWaitingChargesForRate(
            nextLog.waitingCharges,
            suggestedCard.waitingChargePerHour != null && suggestedCard.waitingChargePerHour > 0
              ? suggestedCard.waitingChargePerHour
              : null
          );
          nextLog.crewAssignments = refreshCrewPreviewsForBilling(
            nextLog.crewAssignments,
            nextLog.billingItems
          );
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

    const implNum = implIdStr ? Number(implIdStr) : null;
    const custId = form.customerId ? Number(form.customerId) : null;
    const setup = await fetchVehicleSetup(vId, implNum, custId);
    const bestCard = findBestRateCard(vId, implNum, custId, setup ?? undefined);

    updateLog(logIdx, (curr) => {
      if (Number(curr.vehicleId) !== vId || curr.implementAssetId !== implIdStr) return curr;
      const primaryCardUnit = Number(bestCard?.items?.[0]?.unitType || curr.billingItems[0]?.unitType || UnitsType.Hours);
      const cardCat = getUnitInputCategory(primaryCardUnit);
      const suggestedStart =
        setup?.lastEndReading != null
          ? String(setup.lastEndReading)
          : cardCat === 'km'
            ? String(setup?.currentKilometers ?? curr.startReading ?? 0)
            : curr.startReading;
      const next: VehicleLogRow = {
        ...curr,
        startReading: cardCat === 'other' ? '' : suggestedStart,
        endReading: '',
        rateCardId: bestCard ? String(bestCard.rateCardId) : '',
      };
      if (bestCard) {
        next.billingItems = applyRateCardItemsToLog(bestCard, next);
        next.waitingCharges = recalcWaitingChargesForRate(
          next.waitingCharges,
          bestCard.waitingChargePerHour != null && bestCard.waitingChargePerHour > 0
            ? bestCard.waitingChargePerHour
            : null
        );
        next.crewAssignments = refreshCrewPreviewsForBilling(next.crewAssignments, next.billingItems);
      }
      return next;
    });
  };

  const handleRateCardSelect = (logIdx: number, rateCardIdStr: string) => {
    updateLog(logIdx, (curr) => {
      if (!rateCardIdStr) return { ...curr, rateCardId: '' };
      const custKey = form.customerId || '';
      const setup =
        setupCache[`${curr.vehicleId}:${curr.implementAssetId || ''}:${custKey}`] ||
        setupCache[`${curr.vehicleId}:${curr.implementAssetId || ''}:`];
      const fromSetup = setup?.rateCards.find((r) => r.rateCardId === Number(rateCardIdStr));
      const card = fromSetup || rateCards.find((r) => r.rateCardId === Number(rateCardIdStr));
      const next: VehicleLogRow = { ...curr, rateCardId: rateCardIdStr };
      if (card) {
        next.billingItems = applyRateCardItemsToLog(card, next);
        next.waitingCharges = recalcWaitingChargesForRate(
          next.waitingCharges,
          card.waitingChargePerHour != null && card.waitingChargePerHour > 0
            ? card.waitingChargePerHour
            : null
        );
        next.crewAssignments = refreshCrewPreviewsForBilling(next.crewAssignments, next.billingItems);
      }
      return next;
    });
  };

  const handleCustomerChange = (customerIdStr: string) => {
    const custId = customerIdStr ? Number(customerIdStr) : null;
    if (!isEdit) {
      form.vehicleLogs.forEach((curr) => {
        const vId = Number(curr.vehicleId);
        if (!vId) return;
        const implNum = curr.implementAssetId ? Number(curr.implementAssetId) : null;
        void fetchVehicleSetup(vId, implNum, custId);
      });
    }
    setForm((prev) => ({
      ...prev,
      customerId: customerIdStr,
      vehicleLogs: isEdit
        ? prev.vehicleLogs
        : prev.vehicleLogs.map((curr) => {
          if (!curr.vehicleId) return curr;
          const setup =
            setupCache[`${curr.vehicleId}:${curr.implementAssetId || ''}:${custId || ''}`] ||
            setupCache[`${curr.vehicleId}:${curr.implementAssetId || ''}:`] ||
            setupCache[`${curr.vehicleId}::`];
          const bestCard = findBestRateCard(
            Number(curr.vehicleId),
            curr.implementAssetId ? Number(curr.implementAssetId) : null,
            custId,
            setup
          );
          if (!bestCard || String(bestCard.rateCardId) === curr.rateCardId) return curr;
          const next = {
            ...curr,
            rateCardId: String(bestCard.rateCardId),
          };
          next.billingItems = applyRateCardItemsToLog(bestCard, next);
          next.crewAssignments = refreshCrewPreviewsForBilling(
            next.crewAssignments,
            next.billingItems
          );
          return next;
        }),
    }));
  };

  const handleReadingChange = (
    logIdx: number,
    field: 'startReading' | 'endReading',
    value: string
  ) => {
    updateLog(logIdx, (curr) => {
      const next: VehicleLogRow = { ...curr, [field]: value };
      const primaryUnit = Number(curr.billingItems[0]?.unitType || UnitsType.Hours);
      const unitCat = getUnitInputCategory(primaryUnit);
      const shouldAutoCalc = unitCat === 'km' || unitCat === 'hours';

      if (!shouldAutoCalc || curr.billingItems.length === 0) return next;

      const meterDiffVal = computeRoundedDiff(next.startReading, next.endReading);
      const fallbackClock =
        unitCat === 'hours' ? computeClockHoursDiff(next.startTime, next.endTime) : null;
      const diff = meterDiffVal ?? fallbackClock;

      if (diff !== null) {
        const minUnits = getMinUnitsForPrimaryLine(next);
        const computedQty = minUnits > 0 ? Math.max(diff, minUnits) : diff;
        const nextItems = curr.billingItems.map((it, i) =>
          i === 0 ? { ...it, quantity: String(computedQty) } : it
        );
        return {
          ...next,
          billingItems: nextItems,
          crewAssignments: refreshCrewPreviewsForBilling(next.crewAssignments, nextItems),
        };
      }
      return next;
    });
  };

  const handleTimeChange = (
    logIdx: number,
    field: 'startTime' | 'endTime',
    value: string
  ) => {
    updateLog(logIdx, (curr) => {
      const updated: VehicleLogRow = { ...curr, [field]: value };
      const next: VehicleLogRow = { ...updated, workDate: deriveLogWorkDate(updated) };
      const primaryUnit = Number(curr.billingItems[0]?.unitType || UnitsType.Hours);
      const unitCat = getUnitInputCategory(primaryUnit);

      if (unitCat !== 'hours' || curr.billingItems.length === 0) return next;

      const clockDiffVal = computeClockHoursDiff(next.startTime, next.endTime);
      const fallbackMeter = computeRoundedDiff(next.startReading, next.endReading);
      const diff = clockDiffVal ?? fallbackMeter;

      if (diff !== null) {
        const minUnits = getMinUnitsForPrimaryLine(next);
        const computedQty = minUnits > 0 ? Math.max(diff, minUnits) : diff;
        const nextItems = curr.billingItems.map((it, i) =>
          i === 0 ? { ...it, quantity: String(computedQty) } : it
        );
        return {
          ...next,
          billingItems: nextItems,
          crewAssignments: refreshCrewPreviewsForBilling(next.crewAssignments, nextItems),
        };
      }
      return next;
    });
  };

  const resolveCrewWage = useCallback(
    async (logIdx: number, crewIdx: number, userIdStr: string, roleIdStr: string) => {
      const log = form.vehicleLogs[logIdx];
      if (!log || !userIdStr) return;

      try {
        const res = await salaryConfigsService.resolveRule({
          userId: Number(userIdStr),
          vehicleId: log.vehicleId ? Number(log.vehicleId) : undefined,
          implementAssetId: log.implementAssetId ? Number(log.implementAssetId) : undefined,
          roleId: Number(roleIdStr) || defaultCrewRoleId,
          workDate: toApiDateOnly(deriveLogWorkDate(log)),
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
                if (cIdx !== crewIdx || c.userId !== userIdStr || (c.roleId || String(defaultCrewRoleId)) !== roleIdStr) {
                  return c;
                }
                if (!res.matched) {
                  return {
                    ...c,
                    salaryConfigId: null,
                    earnedAmount: '0',
                    bataAllowance: '0',
                    matchTier: 'None',
                    resolvedBasisLabel: '',
                    resolvedBasis: undefined,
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
                  resolvedBasis: res.salaryBasis,
                  resolvedRate: res.rateApplied,
                };
              }),
            };
          }),
        }));
      } catch {
        // Fallback to manual editable wage if salary rule lookup fails
        setForm((prev) => ({
          ...prev,
          vehicleLogs: prev.vehicleLogs.map((l, lIdx) =>
            lIdx !== logIdx
              ? l
              : {
                ...l,
                crewAssignments: l.crewAssignments.map((c, cIdx) =>
                  cIdx === crewIdx && c.userId === userIdStr && (c.roleId || String(defaultCrewRoleId)) === roleIdStr
                    ? {
                      ...c,
                      salaryConfigId: null,
                      matchTier: 'None',
                      resolvedBasisLabel: '',
                      resolvedBasis: undefined,
                      resolvedRate: null,
                    }
                    : c
                ),
              }
          ),
        }));
      }
    },
    [form.vehicleLogs, defaultCrewRoleId]
  );

  const handleCrewFieldChange = (
    logIdx: number,
    crewIdx: number,
    patch: Partial<CrewRow>,
    shouldResolve = false
  ) => {
    const currentCrew = form.vehicleLogs[logIdx]?.crewAssignments[crewIdx];
    const nextUserId = patch.userId ?? currentCrew?.userId ?? '';
    let nextRoleId = patch.roleId ?? currentCrew?.roleId ?? String(defaultCrewRoleId);

    if (patch.userId && patch.roleId === undefined) {
      const cand = crewCandidates.find((c) => c.userId === Number(patch.userId));
      if (cand) {
        nextRoleId = String(cand.suggestedRoleId || defaultCrewRoleId);
        patch.roleId = nextRoleId;
        patch.roleName = cand.suggestedRoleName ?? null;
      }
    }

    updateLog(logIdx, (curr) => ({
      ...curr,
      crewAssignments: curr.crewAssignments.map((c, i) => (i === crewIdx ? { ...c, ...patch } : c)),
    }));

    if (shouldResolve && nextUserId) {
      void resolveCrewWage(logIdx, crewIdx, nextUserId, nextRoleId);
    }
  };

  const logTotals = useMemo(
    () =>
      form.vehicleLogs.map((log) => {
        const billingSum = log.billingItems.reduce((sum, it) => {
          const q = Number(it.quantity) || 0;
          const r = Number(it.ratePerUnit) || 0;
          return sum + Math.round(q * r * 100) / 100;
        }, 0);
        const waitingSum = (log.waitingCharges || []).reduce(
          (sum, wc) => sum + (Math.round((Number(wc.amount) || 0) * 100) / 100),
          0
        );
        return billingSum + waitingSum;
      }),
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
    if (form.vehicleLogs.length === 0) {
      setErrorMsg('Add at least one Vehicle Work Log.');
      return;
    }

    const isScheduledStatus = Number(form.jobStatus) === JobStatusType.Scheduled;
    const isCompletedStatus = Number(form.jobStatus) === JobStatusType.Completed;
    const isCancelledStatus = Number(form.jobStatus) === JobStatusType.Cancelled;
    const cancelledDateVal = form.jobEndDate || form.jobStartDate;

    if (isScheduledStatus && !form.jobStartDate) {
      setErrorMsg('Select a Scheduled Date.');
      return;
    }
    if (
      isScheduledStatus &&
      form.jobStartDate < todayInputDate() &&
      (!isEdit || form.jobStartDate !== toInputDateOnly(editing?.jobStartDate))
    ) {
      setErrorMsg('Scheduled Date cannot be earlier than today.');
      return;
    }
    if (isCancelledStatus && !cancelledDateVal) {
      setErrorMsg('Select a Cancelled Date.');
      return;
    }

    const derivedLogsWithDates = form.vehicleLogs.map((log) => ({
      log,
      derivedWorkDate: isScheduledStatus
        ? form.jobStartDate || deriveLogWorkDate(log)
        : isCancelledStatus
          ? cancelledDateVal || deriveLogWorkDate(log)
          : deriveLogWorkDate(log),
    }));

    const startTimeDates = form.vehicleLogs
      .map((l) => (l.startTime && /^\d{4}-\d{2}-\d{2}/.test(l.startTime) ? l.startTime.slice(0, 10) : ''))
      .filter(Boolean)
      .sort();

    const endTimeDates = form.vehicleLogs
      .map((l) => (l.endTime && /^\d{4}-\d{2}-\d{2}/.test(l.endTime) ? l.endTime.slice(0, 10) : ''))
      .filter(Boolean)
      .sort();

    const fallbackDates = derivedLogsWithDates.map((x) => x.derivedWorkDate).filter(Boolean).sort();
    let computedJobStartDate = isScheduledStatus
      ? form.jobStartDate
      : isCancelledStatus
        ? cancelledDateVal
        : startTimeDates[0] || fallbackDates[0] || form.jobStartDate || todayInputDate();

    const computedJobEndDate =
      isCompletedStatus && endTimeDates.length > 0
        ? endTimeDates[endTimeDates.length - 1]
        : isCancelledStatus
          ? cancelledDateVal
          : null;

    if (computedJobEndDate && computedJobEndDate < computedJobStartDate) {
      computedJobStartDate = computedJobEndDate;
    }

    const seenVehicleDatesInForm = new Set<string>();
    for (let i = 0; i < form.vehicleLogs.length; i++) {
      const log = form.vehicleLogs[i];
      const derivedWorkDate = derivedLogsWithDates[i].derivedWorkDate;
      if (!log.vehicleId) {
        setErrorMsg(`Vehicle Log #${i + 1}: select a Vehicle.`);
        return;
      }
      const logVehicle = vehicles.find((v) => v.vehicleId === Number(log.vehicleId));
      if (isScheduledStatus) {
        const vehDateKey = `${log.vehicleId}:${derivedWorkDate}`;
        const vehLabel = logVehicle?.vehicleNumber || `Vehicle #${log.vehicleId}`;
        if (seenVehicleDatesInForm.has(vehDateKey)) {
          const msg = `Vehicle ${vehLabel} is already scheduled on ${derivedWorkDate}.`;
          setErrorMsg(msg);
          setScheduleConflictPopup(msg);
          return;
        }
        seenVehicleDatesInForm.add(vehDateKey);

        const conflictJob = existingJobs.find((j) => {
          if (isEdit && editing && j.jobId === editing.jobId) return false;
          if (j.jobStatus !== JobStatusType.Scheduled && j.jobStatus !== JobStatusType.In_Progress) {
            return false;
          }
          return (j.vehicleLogs || []).some(
            (vl) =>
              vl.vehicleId === Number(log.vehicleId) &&
              toInputDateOnly(vl.workDate) === derivedWorkDate
          );
        });
        if (conflictJob) {
          const msg = `Vehicle ${vehLabel} is already scheduled on ${derivedWorkDate} (${conflictJob.jobKey}).`;
          setErrorMsg(msg);
          setScheduleConflictPopup(msg);
          return;
        }
      }
      const logSetup =
        setupCache[`${log.vehicleId}:${log.implementAssetId || ''}:${form.customerId || ''}`] ||
        setupCache[`${log.vehicleId}:${log.implementAssetId || ''}:`] ||
        setupCache[`${log.vehicleId}::`];
      if ((logSetup?.isImplement ?? logVehicle?.isImplement) && !log.implementAssetId) {
        setErrorMsg(`Vehicle Log #${i + 1}: select an Implement.`);
        return;
      }
      const primaryUnitCat = getUnitInputCategory(Number(log.billingItems[0]?.unitType || UnitsType.Hours));
      const checkReadings =
        primaryUnitCat === 'km' ||
        primaryUnitCat === 'hours' ||
        (primaryUnitCat === 'other' && Boolean(log.showOptionalMeter));
      const checkTimes =
        primaryUnitCat === 'hours' ||
        (primaryUnitCat === 'other' && Boolean(log.showOptionalMeter));

      if (checkReadings && log.startReading !== '' && log.endReading !== '' && Number(log.endReading) < Number(log.startReading)) {
        setErrorMsg(`Vehicle Log #${i + 1}: End reading must be >= Start reading.`);
        return;
      }
      if (checkTimes && log.startTime && log.endTime && new Date(log.endTime).getTime() < new Date(log.startTime).getTime()) {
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
          setErrorMsg(`Vehicle Log #${i + 1}, Billing Line #${b + 1}: select a Rate Card or enter valid Duration and Rate.`);
          return;
        }
      }
      const waitingList = log.waitingCharges || [];
      for (let w = 0; w < waitingList.length; w++) {
        const wc = waitingList[w];
        if (!wc.waitingStartTime || !wc.waitingEndTime) {
          setErrorMsg(`Vehicle Log #${i + 1}, Waiting Charge #${w + 1}: enter Waiting Start Time and End Time.`);
          return;
        }
        if (new Date(wc.waitingEndTime).getTime() < new Date(wc.waitingStartTime).getTime()) {
          setErrorMsg(`Vehicle Log #${i + 1}, Waiting Charge #${w + 1}: Waiting End Time must be on or after Start Time.`);
          return;
        }
        if (wc.amount === '' || Number(wc.amount) < 0 || Number.isNaN(Number(wc.amount))) {
          setErrorMsg(`Vehicle Log #${i + 1}, Waiting Charge #${w + 1}: enter a valid Waiting Charge Amount.`);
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
      jobStartDate: toApiDateOnly(computedJobStartDate)!,
      jobEndDate: computedJobEndDate ? toApiDateOnly(computedJobEndDate)! : null,
      workLocation: form.workLocation.trim() || null,
      jobStatus: Number(form.jobStatus) as JobStatusType,
      notes: form.notes.trim() || null,
      vehicleLogs: derivedLogsWithDates.map(({ log, derivedWorkDate }) => {
        const logVehicle = vehicles.find((v) => v.vehicleId === Number(log.vehicleId));
        const logSetup =
          setupCache[`${log.vehicleId}:${log.implementAssetId || ''}:${form.customerId || ''}`] ||
          setupCache[`${log.vehicleId}:${log.implementAssetId || ''}:`] ||
          setupCache[`${log.vehicleId}::`];
        const supportsImplement = Boolean(logSetup?.isImplement ?? logVehicle?.isImplement);
        const primaryUnitCat = getUnitInputCategory(Number(log.billingItems[0]?.unitType || UnitsType.Hours));
        const useReadings =
          primaryUnitCat === 'km' ||
          primaryUnitCat === 'hours' ||
          (primaryUnitCat === 'other' && Boolean(log.showOptionalMeter));
        const useTimes =
          primaryUnitCat === 'hours' ||
          (primaryUnitCat === 'other' && Boolean(log.showOptionalMeter));
        const hasCompleteTimes = Boolean(useTimes && log.startTime && log.endTime);
        const sendReadings =
          useReadings &&
          !(primaryUnitCat === 'hours' && log.endReading === '' && (hasCompleteTimes || log.startReading === '0'));

        return {
          jobVehicleLogId: isEdit ? log.jobVehicleLogId ?? null : null,
          workDate: toApiDateOnly(derivedWorkDate)!,
          vehicleId: Number(log.vehicleId),
          implementAssetId: supportsImplement && log.implementAssetId ? Number(log.implementAssetId) : null,
          rateCardId: log.rateCardId ? Number(log.rateCardId) : null,
          startReading: sendReadings && log.startReading !== '' ? Number(log.startReading) : null,
          endReading: sendReadings && log.endReading !== '' ? Number(log.endReading) : null,
          startTime: useTimes && log.startTime ? new Date(log.startTime).toISOString() : null,
          endTime: useTimes && log.endTime ? new Date(log.endTime).toISOString() : null,
          remarks: log.remarks.trim() || null,
          billingItems: log.billingItems.map((bi) => ({
            jobBillingItemId: isEdit ? bi.jobBillingItemId ?? null : null,
            chargeType: Number(bi.chargeType) as ChargeType,
            unitType: Number(bi.unitType) as UnitsType,
            quantity: Number(bi.quantity) || 0,
            ratePerUnit: Number(bi.ratePerUnit) || 0,
            description: bi.description.trim() || null,
          })),
          waitingCharges: (log.waitingCharges || []).map((wc) => ({
            waitingId: isEdit ? wc.waitingId ?? null : null,
            waitingStartTime: new Date(wc.waitingStartTime).toISOString(),
            waitingEndTime: new Date(wc.waitingEndTime).toISOString(),
            amount: wc.amount !== '' ? Number(wc.amount) : null,
            reason: wc.reason.trim() || null,
          })),
          crewAssignments: log.crewAssignments.map((ca) => ({
            jobCrewId: isEdit ? ca.jobCrewId ?? null : null,
            userId: Number(ca.userId),
            roleId: Number(ca.roleId || defaultCrewRoleId),
            salaryConfigId: ca.salaryConfigId ?? null,
            earnedAmount: (ca.earnedAmount ?? '') !== '' ? Number(ca.earnedAmount) : null,
            bataAllowance: (ca.bataAllowance ?? '') !== '' ? Number(ca.bataAllowance) : null,
          })),
        };
      }),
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
      const msg = extractErrorMessage(err, 'Failed to save job order.');
      setErrorMsg(msg);
      if (/already scheduled/i.test(msg)) {
        setScheduleConflictPopup(msg);
      }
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
              onChange={(e) => handleCustomerChange(e.target.value)}
              options={customerOptions}
            />
          </div>
          <div className="min-w-0">
            <Select
              label="Job Status"
              required
              clearable={false}
              value={form.jobStatus}
              onChange={(e) => {
                const nextStatus = e.target.value;
                const today = todayInputDate();
                const isNextScheduled = Number(nextStatus) === JobStatusType.Scheduled;
                const effectiveScheduledDate =
                  isNextScheduled && (!form.jobStartDate || form.jobStartDate < today)
                    ? today
                    : form.jobStartDate;
                setForm((p) => ({
                  ...p,
                  jobStatus: nextStatus,
                  jobStartDate: isNextScheduled ? effectiveScheduledDate : p.jobStartDate,
                  jobEndDate:
                    Number(nextStatus) === JobStatusType.Cancelled
                      ? p.jobEndDate || p.jobStartDate || today
                      : p.jobEndDate,
                  vehicleLogs: isNextScheduled
                    ? p.vehicleLogs.map((vl) => ({ ...vl, workDate: effectiveScheduledDate }))
                    : p.vehicleLogs,
                }));
                if (isNextScheduled && effectiveScheduledDate) {
                  for (let idx = 0; idx < form.vehicleLogs.length; idx++) {
                    const vIdStr = form.vehicleLogs[idx]?.vehicleId;
                    if (!vIdStr) continue;
                    const msg = findScheduledVehicleConflict(vIdStr, effectiveScheduledDate, idx);
                    if (msg) {
                      setScheduleConflictPopup(msg);
                      break;
                    }
                  }
                }
              }}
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
          {Number(form.jobStatus) === JobStatusType.Scheduled && (
            <div className="min-w-0">
              <DatePicker
                label="Scheduled Date"
                required
                minDate={todayInputDate()}
                value={form.jobStartDate}
                onChange={(d) => {
                  const nextLogs = form.vehicleLogs.map((vl) => ({ ...vl, workDate: d || vl.workDate }));
                  setForm((p) => ({
                    ...p,
                    jobStartDate: d,
                    vehicleLogs: nextLogs,
                  }));
                  if (d) {
                    for (let idx = 0; idx < nextLogs.length; idx++) {
                      const vIdStr = nextLogs[idx]?.vehicleId;
                      if (!vIdStr) continue;
                      const msg = findScheduledVehicleConflict(vIdStr, d, idx, nextLogs);
                      if (msg) {
                        setScheduleConflictPopup(msg);
                        break;
                      }
                    }
                  }
                }}
              />
            </div>
          )}
          {Number(form.jobStatus) === JobStatusType.Cancelled && (
            <div className="min-w-0">
              <DatePicker
                label="Cancelled Date"
                required
                value={form.jobEndDate || form.jobStartDate}
                onChange={(d) =>
                  setForm((p) => ({
                    ...p,
                    jobEndDate: d,
                    jobStartDate: d || p.jobStartDate,
                    vehicleLogs: p.vehicleLogs.map((vl) => ({ ...vl, workDate: d || vl.workDate })),
                  }))
                }
              />
            </div>
          )}
          <div
            className={
              Number(form.jobStatus) === JobStatusType.Scheduled ||
                Number(form.jobStatus) === JobStatusType.Cancelled
                ? 'sm:col-span-1 lg:col-span-3 min-w-0'
                : 'sm:col-span-2 lg:col-span-4 min-w-0'
            }
          >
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
                vehicleLogs: [
                  ...p.vehicleLogs,
                  createEmptyVehicleLog(
                    Number(p.jobStatus) === JobStatusType.Scheduled ? p.jobStartDate : undefined
                  ),
                ],
              }))
            }
          >
            <Plus className="w-3.5 h-3.5" />
            {t('Add Vehicle / Day Log')}
          </Button>
        </div>

        {form.vehicleLogs.map((log, logIdx) => {
          const custIdNum = form.customerId ? Number(form.customerId) : null;
          const setup =
            setupCache[`${log.vehicleId}:${log.implementAssetId || ''}:${custIdNum || ''}`] ||
            setupCache[`${log.vehicleId}:${log.implementAssetId || ''}:`] ||
            (log.vehicleId ? setupCache[`${log.vehicleId}::`] : undefined);

          const selectedVehicle = vehicles.find((v) => v.vehicleId === Number(log.vehicleId));
          const supportsImplement = Boolean(log.vehicleId && (setup?.isImplement ?? selectedVehicle?.isImplement));

          const implementOpts = setup?.implements.length
            ? setup.implements.map((i) => ({
              value: i.implementAssetId,
              label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
            }))
            : implementsList.map((i) => ({
              value: i.implementAssetId,
              label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
            }));

          const cardPool = log.vehicleId
            ? getFilteredRateCardPool(
              Number(log.vehicleId),
              log.implementAssetId ? Number(log.implementAssetId) : null,
              custIdNum,
              setup
            )
            : rateCards.filter((rc) => rc.isActive && (!rc.customerId || rc.customerId === custIdNum));

          const rateCardOpts = cardPool.map((rc) => ({
            value: rc.rateCardId,
            label: `${rc.rateCardName} (${rc.items.map((x) => `${formatEnumLabel(x.unitTypeLabel)} ₹${x.unitRate}`).join(', ')})`,
          }));

          const primaryUnit = Number(log.billingItems[0]?.unitType || UnitsType.Hours);
          const unitMode = getUnitInputCategory(primaryUnit);
          const minUnitsPrimary = getMinUnitsForPrimaryLine(log);
          const meterDiff = computeRoundedDiff(log.startReading, log.endReading);
          const clockDiff = computeClockHoursDiff(log.startTime, log.endTime);
          const activeHoursDiff = meterDiff ?? clockDiff;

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

              {/* Vehicle, Conditional Implement, Rate Card */}
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${supportsImplement ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-3`}>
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
                {supportsImplement && (
                  <div className="min-w-0">
                    <Select
                      label="Implement"
                      required
                      clearable
                      searchable
                      placeholder="Select Implement"
                      value={log.implementAssetId}
                      onChange={(e) => void handleImplementChange(logIdx, e.target.value)}
                      options={implementOpts}
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <Select
                    label="Rate Card"
                    clearable
                    searchable
                    placeholder={
                      rateCardOpts.length > 0 ? 'Auto-matched / Choose Card' : 'Manual Rate Entry'
                    }
                    value={log.rateCardId}
                    onChange={(e) => handleRateCardSelect(logIdx, e.target.value)}
                    options={rateCardOpts}
                  />
                </div>
              </div>

              {/* Dynamic Unit-Driven Readings & Time */}
              {unitMode === 'km' && (
                <div className="p-3 rounded-xl bg-elevated/60 border border-line space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
                      <Gauge className="w-3.5 h-3.5 text-accent-text shrink-0" />
                      <span>{t('Kilometer Reading')}</span>
                    </span>
                    {meterDiff !== null ? (
                      <Badge color="green">
                        {t('Distance')}: {meterDiff} km
                        {minUnitsPrimary > meterDiff ? ` (${t('Min')}: ${minUnitsPrimary})` : ''}
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-secondary">
                        {t('Enter Start & End Km to auto-calculate')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      compact
                      label="Start Km"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      enableVoice={false}
                      className="tabular-nums"
                      placeholder="0"
                      value={log.startReading}
                      onChange={(e) => handleReadingChange(logIdx, 'startReading', e.target.value)}
                    />
                    <Input
                      compact
                      label="End Km"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      enableVoice={false}
                      className="tabular-nums"
                      placeholder="0"
                      value={log.endReading}
                      onChange={(e) => handleReadingChange(logIdx, 'endReading', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {unitMode === 'hours' && (
                <div className="p-3 rounded-xl bg-elevated/60 border border-line space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
                      <Clock className="w-3.5 h-3.5 text-accent-text shrink-0" />
                      <span>{t('Hours Entry')}</span>
                    </span>

                    {activeHoursDiff !== null ? (
                      <Badge color="green">
                        {t('Duration')}: {activeHoursDiff} hrs
                        {minUnitsPrimary > activeHoursDiff ? ` (${t('Min')}: ${minUnitsPrimary})` : ''}
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-secondary">
                        {t('Enter Start/End Hrs or Start/End Time to auto-calculate')}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <Input
                      compact
                      label="Start Hrs"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      enableVoice={false}
                      className="tabular-nums"
                      placeholder="0"
                      value={log.startReading}
                      onChange={(e) => handleReadingChange(logIdx, 'startReading', e.target.value)}
                    />
                    <Input
                      compact
                      label="End Hrs"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      enableVoice={false}
                      className="tabular-nums"
                      placeholder="0"
                      value={log.endReading}
                      onChange={(e) => handleReadingChange(logIdx, 'endReading', e.target.value)}
                    />
                    <Input
                      compact
                      label="Start Time"
                      type="datetime-local"
                      value={log.startTime}
                      onChange={(e) => handleTimeChange(logIdx, 'startTime', e.target.value)}
                    />
                    <Input
                      compact
                      label="End Time"
                      type="datetime-local"
                      value={log.endTime}
                      onChange={(e) => handleTimeChange(logIdx, 'endTime', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {unitMode === 'other' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-secondary">
                      <Layers className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('Quantity-based unit selected — Duration and Rate are auto-filled from Rate Card.')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLog(logIdx, (c) => ({
                          ...c,
                          showOptionalMeter: !c.showOptionalMeter,
                        }))
                      }
                      className="text-xs font-medium text-accent-text hover:underline"
                    >
                      {log.showOptionalMeter ? t('Hide Meter / Time') : t('+ Log Meter / Time (Optional)')}
                    </button>
                  </div>

                  {log.showOptionalMeter && (
                    <div className="p-3 rounded-xl bg-elevated/60 border border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <Input
                        compact
                        label="Start Reading"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        enableVoice={false}
                        className="tabular-nums"
                        placeholder="0"
                        value={log.startReading}
                        onChange={(e) => updateLog(logIdx, (c) => ({ ...c, startReading: e.target.value }))}
                      />
                      <Input
                        compact
                        label="End Reading"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        enableVoice={false}
                        className="tabular-nums"
                        placeholder="0"
                        value={log.endReading}
                        onChange={(e) => updateLog(logIdx, (c) => ({ ...c, endReading: e.target.value }))}
                      />
                      <Input
                        compact
                        label="Start Time"
                        type="datetime-local"
                        value={log.startTime}
                        onChange={(e) => handleTimeChange(logIdx, 'startTime', e.target.value)}
                      />
                      <Input
                        compact
                        label="End Time"
                        type="datetime-local"
                        value={log.endTime}
                        onChange={(e) => handleTimeChange(logIdx, 'endTime', e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}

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
                        waitingCharges: [...(c.waitingCharges || []), createEmptyWaitingCharge()],
                      }))
                    }
                  >
                    <Plus className="w-3 h-3" />
                    {t('Add Charge')}
                  </Button>
                </div>

                {log.billingItems.map((bi, bIdx) => {
                  const lineAmt = Math.round((Number(bi.quantity) || 0) * (Number(bi.ratePerUnit) || 0) * 100) / 100;
                  const activeCard =
                    cardPool.find((rc) => rc.rateCardId === Number(log.rateCardId)) ||
                    rateCards.find((rc) => rc.rateCardId === Number(log.rateCardId));
                  const isFirstWorkedRow = bIdx === 0;
                  return (
                    <div key={bIdx} className="space-y-2.5 pt-2.5 border-t border-line/60 first:pt-0 first:border-t-0">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-7 min-w-0">
                          <Select
                            compact
                            disabled={isFirstWorkedRow}
                            clearable={false}
                            label="Charge Type"
                            value={bi.chargeType}
                            translateOptions
                            onChange={
                              !isFirstWorkedRow
                                ? (e) =>
                                  updateLog(logIdx, (c) => {
                                    const nextChargeType = e.target.value;
                                    const matchingCardItem = activeCard?.items.find(
                                      (ri) => String(ri.chargeType) === nextChargeType
                                    );
                                    const nextItems = c.billingItems.map((row, idx) => {
                                      if (idx !== bIdx) return row;
                                      if (!matchingCardItem) {
                                        return { ...row, chargeType: nextChargeType };
                                      }
                                      const itemCat = getUnitInputCategory(Number(matchingCardItem.unitType));
                                      const mDiff = computeRoundedDiff(c.startReading, c.endReading);
                                      const cDiff = computeClockHoursDiff(c.startTime, c.endTime);
                                      let qty = matchingCardItem.minUnits && matchingCardItem.minUnits > 0 ? matchingCardItem.minUnits : 1;
                                      if (idx === 0 && itemCat === 'km' && mDiff !== null) {
                                        qty = Math.max(mDiff, matchingCardItem.minUnits ?? 0);
                                      } else if (idx === 0 && itemCat === 'hours') {
                                        const diffVal = mDiff ?? cDiff;
                                        if (diffVal !== null) {
                                          qty = Math.max(diffVal, matchingCardItem.minUnits ?? 0);
                                        }
                                      }
                                      return {
                                        ...row,
                                        chargeType: nextChargeType,
                                        unitType: String(matchingCardItem.unitType),
                                        ratePerUnit: String(matchingCardItem.unitRate),
                                        quantity: String(qty),
                                      };
                                    });
                                    return {
                                      ...c,
                                      billingItems: nextItems,
                                      crewAssignments: refreshCrewPreviewsForBilling(c.crewAssignments, nextItems),
                                    };
                                  })
                                : undefined
                            }
                            options={chargeTypeOptions}
                          />
                        </div>
                        <div className="sm:col-span-5 min-w-0">
                          <Select
                            compact
                            disabled={isFirstWorkedRow}
                            clearable={false}
                            label="Unit"
                            value={bi.unitType}
                            translateOptions
                            onChange={
                              !isFirstWorkedRow
                                ? (e) =>
                                  updateLog(logIdx, (c) => {
                                    const nextItems = c.billingItems.map((row, idx) =>
                                      idx === bIdx ? { ...row, unitType: e.target.value } : row
                                    );
                                    return {
                                      ...c,
                                      billingItems: nextItems,
                                      crewAssignments: refreshCrewPreviewsForBilling(
                                        c.crewAssignments,
                                        nextItems
                                      ),
                                    };
                                  })
                                : undefined
                            }
                            options={unitTypeOptions}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="col-span-1 sm:col-span-3 min-w-0">
                          <Input
                            compact
                            readOnly={isFirstWorkedRow}
                            label="Duration"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            enableVoice={false}
                            className={
                              isFirstWorkedRow
                                ? 'tabular-nums cursor-default opacity-80'
                                : 'tabular-nums'
                            }
                            value={bi.quantity}
                            onChange={
                              !isFirstWorkedRow
                                ? (e) =>
                                  updateLog(logIdx, (c) => {
                                    const nextItems = c.billingItems.map((row, idx) =>
                                      idx === bIdx ? { ...row, quantity: e.target.value } : row
                                    );
                                    return {
                                      ...c,
                                      billingItems: nextItems,
                                      crewAssignments: refreshCrewPreviewsForBilling(
                                        c.crewAssignments,
                                        nextItems
                                      ),
                                    };
                                  })
                                : undefined
                            }
                          />
                        </div>
                        <div className="col-span-1 sm:col-span-5 min-w-0">
                          <Input
                            compact
                            readOnly={isFirstWorkedRow}
                            label="Rate"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            required
                            enableVoice={false}
                            leftIcon={<span className="text-xs font-semibold text-secondary select-none">₹</span>}
                            className={
                              isFirstWorkedRow
                                ? 'tabular-nums font-medium cursor-default opacity-80'
                                : 'tabular-nums font-medium'
                            }
                            placeholder="0.00"
                            value={bi.ratePerUnit}
                            onChange={
                              !isFirstWorkedRow
                                ? (e) =>
                                  updateLog(logIdx, (c) => {
                                    const nextItems = c.billingItems.map((row, idx) =>
                                      idx === bIdx ? { ...row, ratePerUnit: e.target.value } : row
                                    );
                                    return {
                                      ...c,
                                      billingItems: nextItems,
                                      crewAssignments: refreshCrewPreviewsForBilling(
                                        c.crewAssignments,
                                        nextItems
                                      ),
                                    };
                                  })
                                : undefined
                            }
                          />
                        </div>
                        <div className="col-span-1 sm:col-span-3 text-right pb-2 text-xs font-semibold tabular-nums text-ink min-w-0">
                          {formatCurrency(lineAmt)}
                        </div>
                        <div className="col-span-1 sm:col-span-1 flex justify-end pb-1">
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
                    </div>
                  );
                })}
              </div>

              {/* Waiting Charges (added via + Add Charge) */}
              {(log.waitingCharges || []).length > 0 && (() => {
                const waitingRatePerHour = resolveWaitingRatePerHour(log, setup);
                const hasAutoWaitingRate = waitingRatePerHour != null && waitingRatePerHour > 0;
                return (
                  <div className="p-3 rounded-xl bg-elevated border border-line space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-warning-text shrink-0" />
                        <span className="text-[13px] font-semibold text-heading">
                          {t('Waiting Charges')} ({(log.waitingCharges || []).length})
                        </span>
                        {hasAutoWaitingRate ? (
                          <Badge color="amber">
                            {t('Auto-rate')}: {formatCurrency(waitingRatePerHour)}/hr
                          </Badge>
                        ) : (
                          <Badge color="slate">{t('Manual Waiting Rate')}</Badge>
                        )}
                      </div>
                    </div>

                    {(log.waitingCharges || []).map((wc, wIdx) => {
                      const waitingHrs = computeClockHoursDiff(wc.waitingStartTime, wc.waitingEndTime);
                      return (
                        <div
                          key={wIdx}
                          className="p-3 rounded-xl bg-surface border border-line space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-ink">
                                {t('Waiting Charge')} #{wIdx + 1}
                              </span>
                              {waitingHrs !== null && (
                                <Badge color="info">{waitingHrs} hrs</Badge>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateLog(logIdx, (c) => ({
                                  ...c,
                                  waitingCharges: (c.waitingCharges || []).filter(
                                    (_, idx) => idx !== wIdx
                                  ),
                                }))
                              }
                              className="p-1 rounded-lg text-muted hover:text-danger"
                              title={t('Remove waiting charge')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                              compact
                              required
                              label="Waiting Start Time"
                              type="datetime-local"
                              value={wc.waitingStartTime}
                              onChange={(e) => {
                                const nextStart = e.target.value;
                                updateLog(logIdx, (c) => ({
                                  ...c,
                                  waitingCharges: (c.waitingCharges || []).map((row, idx) => {
                                    if (idx !== wIdx) return row;
                                    const updated = { ...row, waitingStartTime: nextStart };
                                    if (hasAutoWaitingRate && waitingRatePerHour) {
                                      const hrs = computeClockHoursDiff(
                                        updated.waitingStartTime,
                                        updated.waitingEndTime
                                      );
                                      if (hrs !== null) {
                                        updated.amount = String(
                                          Math.round(hrs * waitingRatePerHour * 100) / 100
                                        );
                                      }
                                    }
                                    return updated;
                                  }),
                                }));
                              }}
                            />
                            <Input
                              compact
                              required
                              label="Waiting End Time"
                              type="datetime-local"
                              value={wc.waitingEndTime}
                              onChange={(e) => {
                                const nextEnd = e.target.value;
                                updateLog(logIdx, (c) => ({
                                  ...c,
                                  waitingCharges: (c.waitingCharges || []).map((row, idx) => {
                                    if (idx !== wIdx) return row;
                                    const updated = { ...row, waitingEndTime: nextEnd };
                                    if (hasAutoWaitingRate && waitingRatePerHour) {
                                      const hrs = computeClockHoursDiff(
                                        updated.waitingStartTime,
                                        updated.waitingEndTime
                                      );
                                      if (hrs !== null) {
                                        updated.amount = String(
                                          Math.round(hrs * waitingRatePerHour * 100) / 100
                                        );
                                      }
                                    }
                                    return updated;
                                  }),
                                }));
                              }}
                            />
                            <Input
                              compact
                              required
                              readOnly={hasAutoWaitingRate}
                              enableVoice={false}
                              label="Waiting Charge Amount"
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step="0.01"
                              leftIcon={<span className="text-xs font-semibold text-secondary select-none">₹</span>}
                              className={
                                hasAutoWaitingRate
                                  ? 'tabular-nums font-medium cursor-default opacity-80'
                                  : 'tabular-nums font-medium'
                              }
                              placeholder={hasAutoWaitingRate ? 'Auto-calculated from time' : 'e.g. 300.00'}
                              value={wc.amount}
                              onChange={
                                !hasAutoWaitingRate
                                  ? (e) =>
                                    updateLog(logIdx, (c) => ({
                                      ...c,
                                      waitingCharges: (c.waitingCharges || []).map((row, idx) =>
                                        idx === wIdx ? { ...row, amount: e.target.value } : row
                                      ),
                                    }))
                                  : undefined
                              }
                            />
                            <Textarea
                              label="Reason"
                              rows={1}
                              maxLength={255}
                              placeholder="e.g. Site loading / unloading delay"
                              value={wc.reason}
                              onChange={(e) =>
                                updateLog(logIdx, (c) => ({
                                  ...c,
                                  waitingCharges: (c.waitingCharges || []).map((row, idx) =>
                                    idx === wIdx ? { ...row, reason: e.target.value } : row
                                  ),
                                }))
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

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
                        crewAssignments: [
                          ...c.crewAssignments,
                          createEmptyCrewRow(String(defaultCrewRoleId)),
                        ],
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
                    const isEarnedEditable =
                      Boolean(crew.userId) &&
                      (crew.matchTier === 'None' || !crew.salaryConfigId);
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
                              value={crew.roleId || String(defaultCrewRoleId)}
                              onChange={(e) =>
                                handleCrewFieldChange(
                                  logIdx,
                                  cIdx,
                                  { roleId: e.target.value, roleName: null },
                                  true
                                )
                              }
                              options={withFallbackRoleOption(
                                crewRoleOptions,
                                Number(crew.roleId),
                                crew.roleName
                              )}
                            />
                          </div>
                          <div className="lg:col-span-2 min-w-0">
                            <Input
                              compact
                              readOnly={!isEarnedEditable}
                              enableVoice={isEarnedEditable}
                              label="Earned Wage"
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step="0.01"
                              className={
                                isEarnedEditable
                                  ? 'tabular-nums'
                                  : 'tabular-nums cursor-default opacity-80'
                              }
                              value={crew.earnedAmount ?? '0'}
                              onChange={(e) =>
                                handleCrewFieldChange(logIdx, cIdx, { earnedAmount: e.target.value })
                              }
                            />
                          </div>
                          <div className="lg:col-span-2 min-w-0">
                            <Input
                              compact
                              readOnly
                              enableVoice={false}
                              label="Bata"
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step="0.01"
                              className="tabular-nums cursor-default opacity-80"
                              value={crew.bataAllowance ?? '0'}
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
                              <Badge translate color={tierColor}>{formatEnumLabel(crew.matchTier)}</Badge>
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
                                  void resolveCrewWage(
                                    logIdx,
                                    cIdx,
                                    crew.userId,
                                    crew.roleId || String(defaultCrewRoleId)
                                  )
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

  const conflictPopupModal = (
    <Modal
      isOpen={Boolean(scheduleConflictPopup)}
      onClose={() => setScheduleConflictPopup('')}
      title="Vehicle Already Scheduled"
      size="sm"
      footer={
        <Button type="button" onClick={() => setScheduleConflictPopup('')} className="w-full sm:w-auto">
          {t('OK')}
        </Button>
      }
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-warning/15 text-warning-text shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-ink leading-relaxed">{scheduleConflictPopup}</p>
      </div>
    </Modal>
  );

  if (inline) {
    if (!isOpen) return null;
    return (
      <>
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
                  label={t(isEdit ? 'Updating job order...' : 'Saving job order...')}
                />
              </div>
            )}
            {jobFormElement}
          </div>
          <div className="pt-4 border-t border-line">{footerContent}</div>
        </WorkspaceFrame>
        {conflictPopupModal}
      </>
    );
  }

  return (
    <>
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
      {conflictPopupModal}
    </>
  );
};
