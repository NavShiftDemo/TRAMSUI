import React, { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
  RateCardDto,
  RateCardMutationPayload,
  UnitsType,
  VehicleDto,
  VehicleTypeDto,
} from '@/types';
import { extractErrorMessage, formatVehicleOptionLabel } from '@/utils';
import { chargeTypeOptions, unitTypeOptions } from './jobOptions';

type TargetMode = 'vehicleType' | 'vehicle' | 'implement';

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
  implementAssetId: '',
  customerId: '',
  waitingChargePerHour: '',
  isActive: true,
  description: '',
  items: [createEmptyItem()],
});

interface RateCardFormModalProps {
  isOpen: boolean;
  editing: RateCardDto | null;
  vehicleTypes: VehicleTypeDto[];
  vehicles: VehicleDto[];
  implementsList: ImplementAssetDto[];
  customers: CustomerDropdownDto[];
  onClose: () => void;
  onSaved: () => void;
}

export const RateCardFormModal: React.FC<RateCardFormModalProps> = ({
  isOpen,
  editing,
  vehicleTypes,
  vehicles,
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
        ? 'implement'
        : editing.vehicleId
          ? 'vehicle'
          : 'vehicleType';
      setForm({
        targetMode,
        rateCardName: editing.rateCardName || '',
        vehicleTypeId: editing.vehicleTypeId ? String(editing.vehicleTypeId) : '',
        vehicleId: editing.vehicleId ? String(editing.vehicleId) : '',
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
      setForm(getInitialCreateState());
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
      implementAssetId: mode === 'implement' ? prev.implementAssetId : '',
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
    if (form.targetMode === 'implement' && !form.implementAssetId) {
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
      implementAssetId:
        form.targetMode === 'implement' && form.implementAssetId ? Number(form.implementAssetId) : null,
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
      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to save rate card.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEdit ? 'Edit Multi-Unit Rate Card' : 'Create Multi-Unit Rate Card'}
      subtitle="Combine multiple billing units under one rate card (e.g., KM + Ton, Acre + Bag + Loaders)."
      size="lg"
      isLoading={saving}
      loadingLabel={isEdit ? 'Updating rate card...' : 'Saving rate card...'}
      footer={
        <>
          <Button type="button" variant="outline" onClick={handleClose} disabled={saving} className="w-full sm:w-auto">
            {t('Cancel')}
          </Button>
          <Button type="submit" form="rate-card-v2-form" isLoading={saving} className="w-full sm:w-auto">
            {isEdit ? t('Save Changes') : t('Create Rate Card')}
          </Button>
        </>
      }
    >
      <form id="rate-card-v2-form" onSubmit={handleSubmit} className="space-y-4">
        {!isEdit && (
          <DraftNoticeBanner
            visible={draftRestored}
            onDiscard={() => setForm(discardDraft())}
            disabled={saving}
          />
        )}
        {errorMsg && <Alert type="error" message={errorMsg} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <Input
              label="Rate Card Name"
              required
              maxLength={150}
              placeholder="e.g. Lorry KM + Ton Rate"
              value={form.rateCardName}
              onChange={(e) => setForm((p) => ({ ...p, rateCardName: e.target.value }))}
            />
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-medium text-secondary mb-1.5">{t('Applies To Scope')}</label>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-1 p-1 rounded-xl bg-subtle border border-line">
              {([
                ['vehicleType', 'Vehicle Type'],
                ['vehicle', 'Vehicle'],
                ['implement', 'Implement'],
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
          {form.targetMode === 'implement' && (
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
        <div className="space-y-2.5 pt-2 border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-semibold text-ink">{t('Billing Rate Lines')}</h4>
              <p className="text-xs text-secondary">{t('Add one or more unit rates applied together during job billing.')}</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={addItem} className="w-full min-[420px]:w-auto">
              <Plus className="w-3.5 h-3.5" />
              {t('Add Unit Line')}
            </Button>
          </div>

          <div className="space-y-2">
            {form.items.map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-line bg-elevated grid grid-cols-2 md:grid-cols-12 gap-2.5 items-end"
              >
                <div className="col-span-2 md:col-span-4 min-w-0">
                  <Select
                    compact
                    clearable={false}
                    label="Charge Type"
                    value={item.chargeType}
                    onChange={(e) => updateItem(idx, { chargeType: e.target.value })}
                    options={chargeTypeOptions}
                  />
                </div>
                <div className="col-span-1 md:col-span-3 min-w-0">
                  <Select
                    compact
                    clearable={false}
                    label="Unit"
                    value={item.unitType}
                    onChange={(e) => updateItem(idx, { unitType: e.target.value })}
                    options={unitTypeOptions}
                  />
                </div>
                <div className="col-span-1 md:col-span-2 min-w-0">
                  <Input
                    compact
                    label="Rate"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    required
                    placeholder="Rate"
                    value={item.unitRate}
                    onChange={(e) => updateItem(idx, { unitRate: e.target.value })}
                  />
                </div>
                <div className="col-span-1 md:col-span-2 min-w-0">
                  <Input
                    compact
                    label="Min Units"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    placeholder="0"
                    value={item.minUnits}
                    onChange={(e) => updateItem(idx, { minUnits: e.target.value })}
                  />
                </div>
                <div className="col-span-1 md:col-span-1 flex items-center justify-end gap-2 pb-1 min-w-0">
                  <label title={t('Mandatory line')} className="inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.isMandatory}
                      onChange={(e) => updateItem(idx, { isMandatory: e.target.checked })}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={form.items.length <= 1}
                    onClick={() => removeItem(idx)}
                    className="p-1.5 rounded-lg text-muted hover:text-danger disabled:opacity-30"
                    title={t('Remove line')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
    </Modal>
  );
};
