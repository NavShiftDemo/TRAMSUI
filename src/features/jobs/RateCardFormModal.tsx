import React, { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, PanelLeftClose, Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { Alert } from '@/components/feedback';
import { DraftNoticeBanner } from '@/components/common';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { useCreateDraft, useTranslation } from '@/hooks';
import { rateCardsService } from '@/services/modules.service';
import { useCacheStore, useToastStore } from '@/store';
import {
  ChargeType,
  CustomerDropdownDto,
  ImplementAssetDto,
  ImplementationMasterDto,
  RateCardDto,
  RateCardMutationPayload,
  UnitsType,
  VehicleDto,
  VehicleTypeDto,
} from '@/types';
import { extractErrorMessage, formatVehicleOptionLabel } from '@/utils';
import { chargeTypeOptions, unitTypeOptions } from './jobOptions';

type TargetMode = 'vehicleType' | 'vehicle' | 'implementAsset' | 'implementMaster';

interface RateItemRow {
  rateCardItemId?: number | null;
  chargeType: string;
  unitType: string;
  unitRate: string;
  minUnits: string;
  isMandatory: boolean;
}

interface RateCardFormState {
  targetMode: TargetMode;
  rateCardName: string;
  vehicleTypeId: string;
  vehicleId: string;
  implementMasterId: string;
  implementAssetId: string;
  customerId: string;
  waitingChargePerHour: string;
  isActive: boolean;
  description: string;
  items: RateItemRow[];
}

const DRAFT_KEYS = [
  'targetMode',
  'rateCardName',
  'vehicleTypeId',
  'vehicleId',
  'implementMasterId',
  'implementAssetId',
  'customerId',
  'waitingChargePerHour',
  'isActive',
  'description',
  'items',
] as const;

const createEmptyItem = (): RateItemRow => ({
  rateCardItemId: null,
  chargeType: String(ChargeType.Base_Vehicle_Charge),
  unitType: String(UnitsType.Hours),
  unitRate: '',
  minUnits: '0',
  isMandatory: true,
});

const getDefaultState = (): RateCardFormState => ({
  targetMode: 'vehicleType',
  rateCardName: '',
  vehicleTypeId: '',
  vehicleId: '',
  implementMasterId: '',
  implementAssetId: '',
  customerId: '',
  waitingChargePerHour: '',
  isActive: true,
  description: '',
  items: [createEmptyItem()],
});

interface RateCardFormModalProps {
  isOpen: boolean;
  inline?: boolean;
  editing: RateCardDto | null;
  vehicleTypes: VehicleTypeDto[];
  vehicles: VehicleDto[];
  implementMasters: ImplementationMasterDto[];
  implementsList: ImplementAssetDto[];
  customers: CustomerDropdownDto[];
  onClose: () => void;
  onSaved: () => void;
}

export const RateCardFormModal: React.FC<RateCardFormModalProps> = ({
  isOpen,
  inline = false,
  editing,
  vehicleTypes,
  vehicles,
  implementMasters,
  implementsList,
  customers,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation();
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const isEdit = Boolean(editing);

  const [form, setForm] = useState<RateCardFormState>(getDefaultState);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    draftRestored,
    getInitialCreateState,
    notifyEditOpen,
    flushOnClose,
    clearDraft,
    discardDraft,
  } = useCreateDraft<RateCardFormState>({
    scope: 'jobs:rate-cards:add',
    isOpen,
    isEdit,
    formState: form,
    getDefaultState: useCallback(getDefaultState, []),
    allowedKeys: DRAFT_KEYS,
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editing) {
      notifyEditOpen();
      const targetMode: TargetMode = editing.implementAssetId
        ? 'implementAsset'
        : editing.implementMasterId
          ? 'implementMaster'
          : editing.vehicleId
            ? 'vehicle'
            : 'vehicleType';
      setForm({
        targetMode,
        rateCardName: editing.rateCardName || '',
        vehicleTypeId: editing.vehicleTypeId ? String(editing.vehicleTypeId) : '',
        vehicleId: editing.vehicleId ? String(editing.vehicleId) : '',
        implementMasterId: editing.implementMasterId ? String(editing.implementMasterId) : '',
        implementAssetId: editing.implementAssetId ? String(editing.implementAssetId) : '',
        customerId: editing.customerId ? String(editing.customerId) : '',
        waitingChargePerHour: editing.waitingChargePerHour != null ? String(editing.waitingChargePerHour) : '',
        isActive: editing.isActive,
        description: editing.description || '',
        items:
          editing.items && editing.items.length > 0
            ? editing.items.map((it) => ({
                rateCardItemId: it.rateCardItemId,
                chargeType: String(it.chargeType),
                unitType: String(it.unitType),
                unitRate: String(it.unitRate),
                minUnits: it.minUnits != null ? String(it.minUnits) : '0',
                isMandatory: it.isMandatory,
              }))
            : [createEmptyItem()],
      });
    } else {
      const initial = getInitialCreateState();
      const normalizedMode: TargetMode =
        (initial.targetMode as string) === 'implement' ? 'implementAsset' : initial.targetMode;
      setForm({ ...initial, targetMode: normalizedMode });
    }
  }, [isOpen, editing, notifyEditOpen, getInitialCreateState]);

  const handleClose = () => {
    if (saving) return;
    flushOnClose(form);
    onClose();
  };

  const handleTargetModeChange = (mode: TargetMode) => {
    setForm((prev) => ({
      ...prev,
      targetMode: mode,
      vehicleTypeId: mode === 'vehicleType' ? prev.vehicleTypeId : '',
      vehicleId: mode === 'vehicle' ? prev.vehicleId : '',
      implementMasterId: mode === 'implementMaster' ? prev.implementMasterId : '',
      implementAssetId: mode === 'implementAsset' ? prev.implementAssetId : '',
    }));
  };

  const updateItem = (idx: number, patch: Partial<RateItemRow>) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }));
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          rateCardItemId: null,
          chargeType: String(ChargeType.Extra_Unit_Charge),
          unitType: String(UnitsType.Ton),
          unitRate: '',
          minUnits: '0',
          isMandatory: false,
        },
      ],
    }));
  };

  const removeItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.length <= 1 ? prev.items : prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.rateCardName.trim()) {
      setErrorMsg('Rate card name is required.');
      return;
    }
    if (form.targetMode === 'vehicleType' && !form.vehicleTypeId) {
      setErrorMsg('Select a Vehicle Type.');
      return;
    }
    if (form.targetMode === 'vehicle' && !form.vehicleId) {
      setErrorMsg('Select a Vehicle.');
      return;
    }
    if (form.targetMode === 'implementMaster' && !form.implementMasterId) {
      setErrorMsg('Select an Implement Master.');
      return;
    }
    if (form.targetMode === 'implementAsset' && !form.implementAssetId) {
      setErrorMsg('Select an Implement Asset.');
      return;
    }
    if (form.items.length === 0) {
      setErrorMsg('Add at least one rate unit line.');
      return;
    }
    for (let i = 0; i < form.items.length; i++) {
      const rate = Number(form.items[i].unitRate);
      if (!form.items[i].unitRate || Number.isNaN(rate) || rate < 0) {
        setErrorMsg(`Unit line #${i + 1} needs a valid rate.`);
        return;
      }
    }

    const payload: RateCardMutationPayload = {
      rateCardName: form.rateCardName.trim(),
      vehicleTypeId: form.targetMode === 'vehicleType' && form.vehicleTypeId ? Number(form.vehicleTypeId) : null,
      vehicleId: form.targetMode === 'vehicle' && form.vehicleId ? Number(form.vehicleId) : null,
      implementMasterId:
        form.targetMode === 'implementMaster' && form.implementMasterId ? Number(form.implementMasterId) : null,
      implementAssetId:
        form.targetMode === 'implementAsset' && form.implementAssetId ? Number(form.implementAssetId) : null,
      customerId: form.customerId ? Number(form.customerId) : null,
      waitingChargePerHour: form.waitingChargePerHour !== '' ? Number(form.waitingChargePerHour) : null,
      isActive: form.isActive,
      description: form.description.trim() || null,
      items: form.items.map((it) => ({
        rateCardItemId: isEdit ? it.rateCardItemId ?? null : null,
        chargeType: Number(it.chargeType) as ChargeType,
        unitType: Number(it.unitType) as UnitsType,
        unitRate: Number(it.unitRate),
        minUnits: it.minUnits !== '' ? Number(it.minUnits) : 0,
        isMandatory: it.isMandatory,
      })),
    };

    setSaving(true);
    try {
      if (isEdit && editing) {
        await rateCardsService.update(editing.rateCardId, payload);
        toastSuccess('Rate card updated.');
      } else {
        await rateCardsService.create(payload);
        clearDraft();
        toastSuccess('Rate card created.');
      }
      invalidateCache('lookup:rate-cards');
      invalidateCache('reports:');
      if (inline && !isEdit) {
        setForm(getDefaultState());
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to save rate card.'));
    } finally {
      setSaving(false);
    }
  };

  const formBody = (
      <form id="rate-card-v2-form" onSubmit={handleSubmit} className="space-y-4">
        {!isEdit && (
          <DraftNoticeBanner
            visible={draftRestored}
            onDiscard={() => setForm(discardDraft())}
            disabled={saving}
          />
        )}
        {errorMsg && <Alert type="error" message={errorMsg} />}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 min-w-0">
            <Input
              label="Rate Card Name"
              required
              maxLength={150}
              placeholder="e.g. Lorry KM + Ton Rate"
              value={form.rateCardName}
              onChange={(e) => setForm((p) => ({ ...p, rateCardName: e.target.value }))}
            />
          </div>
          <div className="md:col-span-7 min-w-0">
            <label className="block text-[13px] font-medium text-ink mb-1.5">{t('Applies To Scope')}</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-lg bg-subtle border border-line">
              {([
                ['vehicleType', 'Vehicle Type'],
                ['vehicle', 'Vehicle'],
                ['implementAsset', 'Implement Asset'],
                ['implementMaster', 'Implement Master'],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleTargetModeChange(mode)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium leading-snug text-center transition-colors ${
                    form.targetMode === mode
                      ? 'bg-surface text-ink font-semibold shadow-sm'
                      : 'text-secondary hover:text-ink'
                  }`}
                >
                  {t(label)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {form.targetMode === 'vehicleType' && (
            <div className="min-w-0">
              <Select
                label="Vehicle Type"
                required
                searchable
                value={form.vehicleTypeId}
                onChange={(e) => setForm((p) => ({ ...p, vehicleTypeId: e.target.value }))}
                options={vehicleTypes.map((vt) => ({ value: vt.vehicleTypeId, label: vt.typeName }))}
              />
            </div>
          )}
          {form.targetMode === 'vehicle' && (
            <div className="min-w-0">
              <Select
                label="Specific Vehicle"
                required
                searchable
                value={form.vehicleId}
                onChange={(e) => setForm((p) => ({ ...p, vehicleId: e.target.value }))}
                options={vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) }))}
              />
            </div>
          )}
          {form.targetMode === 'implementAsset' && (
            <div className="min-w-0">
              <Select
                label="Implement Asset"
                required
                searchable
                value={form.implementAssetId}
                onChange={(e) => setForm((p) => ({ ...p, implementAssetId: e.target.value }))}
                options={implementsList.map((i) => ({
                  value: i.implementAssetId,
                  label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
                }))}
              />
            </div>
          )}
          {form.targetMode === 'implementMaster' && (
            <div className="min-w-0">
              <Select
                label="Implement Master"
                required
                searchable
                value={form.implementMasterId}
                onChange={(e) => setForm((p) => ({ ...p, implementMasterId: e.target.value }))}
                options={implementMasters
                  .filter((m) => m.isActive || String(m.implementationMasterId) === form.implementMasterId)
                  .map((m) => ({
                    value: m.implementationMasterId,
                    label: m.typeName ? `${m.implementationName} (${m.typeName})` : m.implementationName,
                  }))}
              />
            </div>
          )}

          <div className="min-w-0">
            <Select
              label="Customer Override (Optional)"
              clearable
              searchable
              placeholder="All Customers (Standard Rate)"
              value={form.customerId}
              onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}
              options={customers.map((c) => ({ value: c.userId, label: `${c.name} (${c.phoneNo})` }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div className="min-w-0">
            <Input
              label="Waiting Charge / Hour (Optional)"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              enableVoice={false}
              leftIcon={<span className="text-xs font-semibold text-secondary select-none">₹</span>}
              className="tabular-nums font-medium"
              placeholder="e.g. 200.00"
              value={form.waitingChargePerHour}
              onChange={(e) => setForm((p) => ({ ...p, waitingChargePerHour: e.target.value }))}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-ink pt-1 sm:pt-5 cursor-pointer min-w-0">
            <input
              type="checkbox"
              className="rounded border-line text-accent focus:ring-accent shrink-0"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            <span>{t('Active Rate Card')}</span>
          </label>
        </div>

        {/* Dynamic Rate Items */}
        <div className="space-y-3 pt-2 border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-ink">{t('Billing Rate Lines')}</h4>
            <Button type="button" size="sm" variant="outline" onClick={addItem} className="shrink-0">
              <Plus className="w-3.5 h-3.5" />
              {t('Add Unit Line')}
            </Button>
          </div>

          <div className="space-y-3">
            {form.items.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-line bg-elevated space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-7 min-w-0">
                    <Select
                      compact
                      clearable={false}
                      label="Charge Type"
                      value={item.chargeType}
                      translateOptions
                      onChange={(e) => updateItem(idx, { chargeType: e.target.value })}
                      options={chargeTypeOptions}
                    />
                  </div>
                  <div className="sm:col-span-5 min-w-0">
                    <Select
                      compact
                      clearable={false}
                      label="Unit"
                      value={item.unitType}
                      translateOptions
                      onChange={(e) => updateItem(idx, { unitType: e.target.value })}
                      options={unitTypeOptions}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-5 min-w-0">
                    <Input
                      compact
                      label="Rate"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      required
                      enableVoice={false}
                      leftIcon={<span className="text-xs font-semibold text-secondary select-none">₹</span>}
                      className="tabular-nums font-medium"
                      placeholder="0.00"
                      value={item.unitRate}
                      onChange={(e) => updateItem(idx, { unitRate: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-4 min-w-0">
                    <Input
                      compact
                      label="Min Units"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      enableVoice={false}
                      className="tabular-nums"
                      placeholder="0"
                      value={item.minUnits}
                      onChange={(e) => updateItem(idx, { minUnits: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-3 flex items-center justify-between gap-2 pb-1.5 min-w-0">
                    <label
                      title={t('Mandatory line')}
                      className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        className="rounded border-line text-accent focus:ring-accent shrink-0"
                        checked={item.isMandatory}
                        onChange={(e) => updateItem(idx, { isMandatory: e.target.checked })}
                      />
                      <span>{t('Mandatory')}</span>
                    </label>
                    <button
                      type="button"
                      disabled={form.items.length <= 1}
                      onClick={() => removeItem(idx)}
                      className="p-1.5 rounded-lg text-muted hover:text-danger-text hover:bg-danger/10 disabled:opacity-30 transition-colors shrink-0"
                      title={t('Remove line')}
                      aria-label={t('Remove line')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Textarea
          label="Description (Optional)"
          maxLength={500}
          placeholder="Notes about this rate card..."
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
        />
      </form>
  );

  if (inline) {
    if (!isOpen) return null;
    return (
      <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-surface flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isEdit ? (
              <Pencil className="w-4 h-4 text-accent-text shrink-0" />
            ) : (
              <PlusCircle className="w-4 h-4 text-accent-text shrink-0" />
            )}
            <h3 className="text-[15px] font-semibold text-heading truncate">
              {isEdit ? t('Edit Multi-Unit Rate Card') : t('Add Rate Card')}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-md text-secondary hover:text-heading hover:bg-elevated transition-colors"
            title={t('Hide Form')}
            aria-label={t('Hide Form')}
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-5 space-y-4">
          {formBody}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              disabled={saving}
              className="w-full"
            >
              {t('Cancel')}
            </Button>
            <Button type="submit" form="rate-card-v2-form" isLoading={saving} className="w-full">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {isEdit ? t('Save Changes') : t('Submit')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEdit ? 'Edit Multi-Unit Rate Card' : 'Create Multi-Unit Rate Card'}
      size="xl"
      isLoading={saving}
      loadingLabel={isEdit ? 'Updating rate card...' : 'Saving rate card...'}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={handleClose} disabled={saving} className="w-full sm:w-auto">
            {t('Cancel')}
          </Button>
          <Button type="submit" form="rate-card-v2-form" isLoading={saving} className="w-full sm:w-auto">
            {isEdit ? t('Save Changes') : t('Create Rate Card')}
          </Button>
        </>
      }
    >
      {formBody}
    </Modal>
  );
};
