import React, { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { CrudService } from '@/services/crud.service';
import { PaginationQuery } from '@/types';
import { useCreateDraft } from '@/hooks/useCreateDraft';
import { usePaginatedResource } from '@/hooks/usePaginatedResource';
import { useTranslation } from '@/hooks/useTranslation';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatIndianMobileInput,
  toApiDateOnly,
  toInputDateOnly,
  toInputDateTimeLocal,
  validateHttpUrl,
  validateIndianMobile,
} from '@/utils';
import { Alert } from '../feedback';
import { Button, ConfirmDialog, DatePicker, Input, Modal, MultiSelect, Select, Textarea } from '../ui';
import { ColumnDef, DataTable } from './DataTable';
import { DraftNoticeBanner } from './DraftNoticeBanner';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'password'
  | 'tel'
  | 'url'
  | 'date'
  | 'datetime'
  | 'select'
  | 'multiselect'
  | 'textarea'
  | 'checkbox'
  | 'toggle';

export interface FieldConfig {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  requiredWhen?: (form: Record<string, unknown>, isEdit: boolean) => boolean;
  placeholder?: string | ((form: Record<string, unknown>, isEdit: boolean) => string);
  maskable?: boolean;
  options?:
    | { value: string | number; label: string }[]
    | ((form: Record<string, unknown>, isEdit: boolean) => { value: string | number; label: string }[]);
  numericSelect?: boolean;
  defaultValue?: unknown;
  hideOnCreate?: boolean;
  hideOnEdit?: boolean;
  disabledOnEdit?: boolean;
  omitOnEdit?: boolean;
  disabledWhen?: (form: Record<string, unknown>, isEdit: boolean) => boolean;
  hiddenWhen?: (form: Record<string, unknown>, isEdit: boolean) => boolean;
  excludeFromPayload?: boolean;
  excludeFromDraft?: boolean;
  fullWidth?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  hint?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoCapitalize?: string;
  formatOnChange?: (value: string) => string;
  onChangeEffect?: (
    nextValue: unknown,
    nextForm: Record<string, unknown>,
    isEdit: boolean
  ) => Record<string, unknown>;
  onAsyncEffect?: (
    nextValue: unknown,
    nextForm: Record<string, unknown>,
    isEdit: boolean
  ) => Promise<
    | Record<string, unknown>
    | ((currentForm: Record<string, unknown>) => Record<string, unknown>)
    | void
  >;
  validate?: (
    value: unknown,
    form: Record<string, unknown>,
    isEdit: boolean
  ) => string | null;
  onCreateOption?: (inputText: string) => Promise<string | number | null | void>;
}

interface CrudPanelProps<T> {
  title?: string;
  addLabel?: string;
  service: CrudService<T, Record<string, unknown>, Record<string, unknown>>;
  columns: ColumnDef<T>[];
  rowKey: (row: T) => string | number;
  fields: FieldConfig[];
  searchPlaceholder?: string;
  cacheInvalidatePrefix?: string;
  draftKey?: string;
  enableDraft?: boolean;
  canWrite?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canEditRow?: (row: T) => boolean;
  canDeleteRow?: (row: T) => boolean;
  allowGlobalTenantToggle?: boolean;
  mapRowToForm?: (row: T) => Record<string, unknown>;
  buildPayload?: (form: Record<string, unknown>, isEdit: boolean) => Record<string, unknown>;
  onSaved?: (savedRecord?: T, isEdit?: boolean, message?: string) => void;
  filters?: React.ReactNode;
  extraQuery?: Partial<PaginationQuery>;
  headerExtra?: React.ReactNode;
}

export function CrudPanel<T>({
  title,
  addLabel = 'Add New',
  service,
  columns,
  rowKey,
  fields,
  searchPlaceholder = 'Search...',
  cacheInvalidatePrefix,
  draftKey,
  enableDraft = true,
  canWrite = true,
  canCreate,
  canEdit,
  canDelete,
  canEditRow,
  canDeleteRow,
  allowGlobalTenantToggle = false,
  mapRowToForm,
  buildPayload,
  onSaved,
  filters,
  extraQuery,
  headerExtra,
}: CrudPanelProps<T>) {
  const { pathname } = useLocation();
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const { t } = useTranslation();

  const resource = usePaginatedResource<T>(service.getAll, extraQuery);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const formStateRef = useRef(formState);
  formStateRef.current = formState;
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<T | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const buildDefaultFormState = useCallback((): Record<string, unknown> => {
    const defaults: Record<string, unknown> = {};
    fields.forEach((f) => {
      defaults[f.name] =
        f.defaultValue ??
        (f.type === 'checkbox' ? false : f.type === 'multiselect' ? [] : '');
    });
    if (allowGlobalTenantToggle) {
      defaults.__shareGlobal = false;
    }
    return defaults;
  }, [fields, allowGlobalTenantToggle]);

  const draftAllowedKeys = useMemo(() => {
    const names = fields
      .filter((f) => !f.hideOnCreate && !f.excludeFromDraft && f.type !== 'password' && !f.maskable)
      .map((f) => f.name);
    if (allowGlobalTenantToggle) {
      names.push('__shareGlobal');
    }
    return names;
  }, [fields, allowGlobalTenantToggle]);

  const resolvedDraftScope =
    draftKey ??
    `${pathname}:${title || 'record'}:${addLabel}:${fields.map((f) => f.name).join('_')}`;

  const {
    hasSavedDraft,
    draftRestored,
    getInitialCreateState,
    notifyEditOpen,
    flushOnClose,
    clearDraft,
    discardDraft,
  } = useCreateDraft<Record<string, unknown>>({
    scope: resolvedDraftScope,
    enabled: enableDraft,
    isOpen: modalOpen,
    isEdit: Boolean(editing),
    formState,
    getDefaultState: buildDefaultFormState,
    allowedKeys: draftAllowedKeys,
  });

  const initForm = (row: T | null) => {
    setFieldErrors({});
    setFormError('');
    if (row) {
      if (mapRowToForm) {
        setFormState(mapRowToForm(row));
        return;
      }
      const mapped: Record<string, unknown> = {};
      const record = row as unknown as Record<string, unknown>;
      fields.forEach((f) => {
        const raw = record[f.name];
        if (f.type === 'date') {
          mapped[f.name] = toInputDateOnly(typeof raw === 'string' ? raw : '');
        } else if (f.type === 'datetime') {
          mapped[f.name] = toInputDateTimeLocal(typeof raw === 'string' ? raw : '');
        } else if (f.type === 'checkbox') {
          mapped[f.name] = Boolean(raw ?? f.defaultValue ?? false);
        } else if (f.type === 'multiselect') {
          mapped[f.name] = Array.isArray(raw) ? raw : [];
        } else {
          mapped[f.name] = f.required ? raw ?? f.defaultValue ?? '' : raw ?? '';
        }
      });
      setFormState(mapped);
    } else {
      setFormState(buildDefaultFormState());
    }
  };

  useEffect(() => {
    if (extraQuery) {
      resource.updateFilter(extraQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(extraQuery)]);

  const openCreate = () => {
    setEditing(null);
    setFieldErrors({});
    setFormError('');
    setFormState(getInitialCreateState());
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    notifyEditOpen();
    setEditing(row);
    initForm(row);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    flushOnClose(formState);
    setModalOpen(false);
    setFieldErrors({});
    setFormError('');
  };

  const handleDiscardDraft = () => {
    setFormState(discardDraft());
    setFieldErrors({});
    setFormError('');
  };

  const updateFormField = (field: FieldConfig, nextVal: unknown) => {
    const isEdit = Boolean(editing);
    let processedVal = nextVal;
    if (typeof nextVal === 'string') {
      if (field.formatOnChange) {
        processedVal = field.formatOnChange(nextVal);
      } else if (field.type === 'tel') {
        processedVal = formatIndianMobileInput(nextVal);
      }
    }
    let snapshotForm: Record<string, unknown> | null = null;
    setFormState((prev) => {
      const next = { ...prev, [field.name]: processedVal };
      if (field.onChangeEffect) {
        Object.assign(next, field.onChangeEffect(processedVal, next, isEdit));
      }
      snapshotForm = next;
      return next;
    });
    setFieldErrors((prev) => {
      const cleared = { ...prev };
      delete cleared[field.name];
      if (field.onChangeEffect) {
        Object.keys(cleared).forEach((k) => {
          if (k !== field.name) delete cleared[k];
        });
      }
      return cleared;
    });
    if (formError) setFormError('');

    if (field.onAsyncEffect) {
      const currentSnapshot = snapshotForm ?? { ...formStateRef.current, [field.name]: processedVal };
      void field.onAsyncEffect(processedVal, currentSnapshot, isEdit).then((result) => {
        if (!result) return;
        const latest = formStateRef.current;
        if (String(latest[field.name] ?? '') !== String(processedVal ?? '')) {
          return;
        }
        const patch = typeof result === 'function' ? result(latest) : result;
        const patchedKeys = Object.keys(patch);
        if (patchedKeys.length === 0) return;

        setFormState((curr) => {
          if (String(curr[field.name] ?? '') !== String(processedVal ?? '')) {
            return curr;
          }
          return { ...curr, ...patch };
        });
        setFieldErrors((prev) => {
          const nextErrs = { ...prev };
          patchedKeys.forEach((k) => delete nextErrs[k]);
          return nextErrs;
        });
      });
    }
  };

  const validateFields = (
    fieldsToValidate: FieldConfig[],
    form: Record<string, unknown>,
    isEdit: boolean
  ): Record<string, string> => {
    const errors: Record<string, string> = {};
    for (const f of fieldsToValidate) {
      if (f.disabledWhen?.(form, isEdit) || f.hiddenWhen?.(form, isEdit)) continue;
      if (f.type === 'checkbox') continue;

      const raw = form[f.name];

      if (f.type === 'multiselect') {
        const arr = Array.isArray(raw) ? raw : [];
        if (f.required && arr.length === 0) {
          errors[f.name] = 'Select at least one option.';
          continue;
        }
        if (f.validate) {
          const customErr = f.validate(arr, form, isEdit);
          if (customErr) errors[f.name] = customErr;
        }
        continue;
      }

      const strVal = typeof raw === 'string' ? raw.trim() : raw === undefined || raw === null ? '' : String(raw).trim();
      const isEmpty = strVal === '';
      const isRequired = Boolean(f.required || f.requiredWhen?.(form, isEdit));

      if (isRequired && isEmpty) {
        errors[f.name] = 'This field is required.';
        continue;
      }

      if (!isEmpty) {
        if (f.type === 'email' && !EMAIL_REGEX.test(strVal)) {
          errors[f.name] = 'Enter a valid email address.';
          continue;
        }
        if (f.type === 'tel') {
          const telErr = validateIndianMobile(strVal);
          if (telErr) {
            errors[f.name] = telErr;
            continue;
          }
        }
        if (f.type === 'url') {
          const urlErr = validateHttpUrl(strVal);
          if (urlErr) {
            errors[f.name] = urlErr;
            continue;
          }
        }
        if (f.minLength !== undefined && strVal.length < f.minLength) {
          errors[f.name] = `${t('Must be at least')} ${f.minLength} ${t('characters.')}`;
          continue;
        }
        if (f.maxLength !== undefined && strVal.length > f.maxLength) {
          errors[f.name] = `${t('Must be at most')} ${f.maxLength} ${t('characters.')}`;
          continue;
        }
        if (f.type === 'number') {
          const num = Number(raw);
          if (!Number.isFinite(num)) {
            errors[f.name] = 'Enter a valid number.';
            continue;
          }
          if (f.min !== undefined && num < f.min) {
            errors[f.name] = `${t('Must be at least')} ${f.min}.`;
            continue;
          }
          if (f.max !== undefined && num > f.max) {
            errors[f.name] = `${t('Must be at most')} ${f.max}.`;
            continue;
          }
        }
        if (f.type === 'select' && f.numericSelect && isRequired) {
          const num = Number(raw);
          if (Number.isNaN(num) || (f.min !== undefined && num < f.min)) {
            errors[f.name] = 'This field is required.';
            continue;
          }
        }
      }

      if (f.validate) {
        const customErr = f.validate(raw, form, isEdit);
        if (customErr) {
          errors[f.name] = customErr;
        }
      }
    }
    return errors;
  };

  const defaultPayloadBuilder = (form: Record<string, unknown>, isEdit: boolean) => {
    const payload: Record<string, unknown> = {};
    fields.forEach((f) => {
      if (f.excludeFromPayload) return;
      if (isEdit && (f.hideOnEdit || f.omitOnEdit)) return;
      if (!isEdit && f.hideOnCreate) return;
      if (f.disabledWhen?.(form, isEdit) || f.hiddenWhen?.(form, isEdit)) {
        payload[f.name] = null;
        return;
      }
      const val = form[f.name];
      if (f.type === 'number') {
        payload[f.name] = val === '' || val === undefined || val === null ? null : Number(val);
      } else if (f.type === 'select' && f.numericSelect) {
        payload[f.name] = val === '' || val === undefined || val === null ? null : Number(val);
      } else if (f.type === 'multiselect') {
        const arr = Array.isArray(val) ? val : [];
        payload[f.name] = f.numericSelect
          ? arr.map((item) => Number(item)).filter((n) => Number.isFinite(n))
          : arr;
      } else if (f.type === 'date') {
        payload[f.name] = toApiDateOnly(typeof val === 'string' ? val : undefined) ?? null;
      } else if (f.type === 'datetime') {
        payload[f.name] = typeof val === 'string' && val ? new Date(val).toISOString() : null;
      } else if (f.type === 'checkbox') {
        payload[f.name] = Boolean(val);
      } else {
        payload[f.name] = val === '' ? null : typeof val === 'string' ? val.trim() : val;
      }
    });
    if (!isEdit && allowGlobalTenantToggle && Boolean(form.__shareGlobal)) {
      payload.tenantId = 0;
    }
    return payload;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(editing);
    const currentVisibleFields = fields.filter(
      (f) => (isEdit ? !f.hideOnEdit : !f.hideOnCreate) && !f.hiddenWhen?.(formState, isEdit)
    );
    const errors = validateFields(currentVisibleFields, formState, isEdit);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please fill in all compulsory fields and fix highlighted errors.');
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSaving(true);
    try {
      const payload = buildPayload ? buildPayload(formState, isEdit) : defaultPayloadBuilder(formState, isEdit);

      if (editing) {
        const res = await service.update(rowKey(editing), payload);
        toastSuccess(res.message || 'Updated successfully.');
        if (cacheInvalidatePrefix) invalidateCache(cacheInvalidatePrefix);
        setModalOpen(false);
        resource.refresh();
        onSaved?.(res.data, true, res.message);
      } else {
        const res = await service.create(payload);
        toastSuccess(res.message || 'Created successfully.');
        if (cacheInvalidatePrefix) invalidateCache(cacheInvalidatePrefix);
        clearDraft();
        setFormState(buildDefaultFormState());
        setModalOpen(false);
        resource.refresh();
        onSaved?.(res.data, false, res.message);
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save changes.');
      setFormError(msg);
      toastError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      const res = await service.remove(rowKey(deleting));
      toastSuccess(res.message || 'Deleted successfully.');
      if (cacheInvalidatePrefix) invalidateCache(cacheInvalidatePrefix);
      setDeleting(null);
      resource.refresh();
      onSaved?.();
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to delete record.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const isEditMode = Boolean(editing);
  const allowCreate = canCreate ?? canWrite;
  const allowEdit = canEdit ?? canWrite;
  const allowDelete = canDelete ?? canWrite;
  const visibleFields = fields.filter(
    (f) => (isEditMode ? !f.hideOnEdit : !f.hideOnCreate) && !f.hiddenWhen?.(formState, isEditMode)
  );
  const hasRequiredFields = visibleFields.some((f) => Boolean(f.required || f.requiredWhen?.(formState, isEditMode)));

  const renderField = (field: FieldConfig) => {
    const val = formState[field.name];
    const disabled = Boolean((isEditMode && field.disabledOnEdit) || field.disabledWhen?.(formState, isEditMode));
    const required = Boolean(field.required || field.requiredWhen?.(formState, isEditMode));
    const resolvedPlaceholder =
      typeof field.placeholder === 'function' ? field.placeholder(formState, isEditMode) : field.placeholder;
    const spanClass = field.fullWidth || field.type === 'textarea' ? 'sm:col-span-2' : '';
    const fieldId = `crud-field-${field.name}`;
    const err = fieldErrors[field.name];

    if (field.type === 'toggle') {
      const resolvedOptions =
        typeof field.options === 'function' ? field.options(formState, isEditMode) : field.options || [];
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <div className="w-full flex flex-col gap-1.5">
            {field.label && (
              <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                <span>{t(field.label)}</span>
                {required && (
                  <span className="text-rose-600 font-bold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
                    *
                  </span>
                )}
              </span>
            )}
            <div
              id={fieldId}
              role="radiogroup"
              aria-label={t(field.label)}
              className="grid grid-cols-1 min-[420px]:grid-flow-col min-[420px]:auto-cols-fr gap-1.5 p-1 bg-subtle rounded-xl border border-line"
            >
              {resolvedOptions.map((opt) => {
                const active = String(val ?? '') === String(opt.value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled}
                    onClick={() => updateFormField(field, opt.value)}
                    className={`min-h-[38px] px-3 py-2 text-xs rounded-lg transition-all flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 ${
                      active
                        ? 'bg-accent text-accent-ink font-semibold shadow-sm'
                        : 'text-secondary hover:text-ink hover:bg-surface/50 font-medium'
                    }`}
                  >
                    {t(opt.label)}
                  </button>
                );
              })}
            </div>
            {err && <p className="text-xs text-rose-600">{t(err)}</p>}
            {!err && field.hint && <p className="text-[11px] text-secondary">{t(field.hint)}</p>}
          </div>
        </div>
      );
    }

    if (field.type === 'checkbox') {
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <label className="flex items-center gap-2.5 py-2 cursor-pointer">
            <input
              id={fieldId}
              type="checkbox"
              checked={Boolean(val)}
              disabled={disabled}
              onChange={(e) => updateFormField(field, e.target.checked)}
              className="w-4 h-4 shrink-0 rounded border-line-strong bg-surface accent-accent focus:ring-accent/40"
            />
            <span className="text-sm font-medium text-ink">{t(field.label)}</span>
          </label>
          {field.hint && <p className="text-[11px] text-secondary pl-6">{t(field.hint)}</p>}
        </div>
      );
    }

    if (field.type === 'select') {
      const resolvedOptions =
        typeof field.options === 'function' ? field.options(formState, isEditMode) : field.options || [];
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <Select
            id={fieldId}
            label={field.label}
            required={required}
            disabled={disabled}
            error={err}
            searchable={field.searchable ?? true}
            clearable={field.clearable ?? !required}
            placeholder={resolvedPlaceholder || `${t('Select')} ${t(field.label)}`}
            value={val === undefined || val === null ? '' : String(val)}
            options={resolvedOptions}
            onCreateOption={field.onCreateOption}
            onChange={(e) => updateFormField(field, e.target.value)}
          />
          {!err && field.hint && <p className="text-[11px] text-secondary mt-1">{t(field.hint)}</p>}
        </div>
      );
    }

    if (field.type === 'multiselect') {
      const resolvedOptions =
        typeof field.options === 'function' ? field.options(formState, isEditMode) : field.options || [];
      const selectedValues = Array.isArray(val) ? (val as (string | number)[]) : [];
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <MultiSelect
            id={fieldId}
            name={field.name}
            label={field.label}
            required={required}
            disabled={disabled}
            error={err}
            searchable={field.searchable ?? true}
            clearable={field.clearable ?? true}
            placeholder={resolvedPlaceholder || `${t('Select')} ${t(field.label)}`}
            value={selectedValues}
            options={resolvedOptions}
            onChange={(nextValues) => updateFormField(field, nextValues)}
          />
          {!err && field.hint && <p className="text-[11px] text-secondary mt-1">{t(field.hint)}</p>}
        </div>
      );
    }

    if (field.type === 'date') {
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <DatePicker
            id={fieldId}
            label={field.label}
            required={required}
            disabled={disabled}
            error={err}
            placeholder={resolvedPlaceholder || `${t('Select')} ${t(field.label)}`}
            value={String(val ?? '')}
            onChange={(nextIso) => updateFormField(field, nextIso)}
          />
          {!err && field.hint && <p className="text-[11px] text-secondary mt-1">{t(field.hint)}</p>}
        </div>
      );
    }

    if (field.type === 'textarea') {
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <Textarea
            id={fieldId}
            label={field.label}
            required={required}
            disabled={disabled}
            error={err}
            minLength={field.minLength}
            maxLength={field.maxLength}
            placeholder={resolvedPlaceholder}
            value={String(val ?? '')}
            onChange={(e) => updateFormField(field, e.target.value)}
          />
          {!err && field.hint && <p className="text-[11px] text-secondary mt-1">{t(field.hint)}</p>}
        </div>
      );
    }

    return (
      <div key={field.name} className={`min-w-0 ${spanClass}`}>
        <Input
          id={fieldId}
          label={field.label}
          type={field.type === 'datetime' ? 'datetime-local' : field.type}
          maskable={field.maskable}
          inputMode={
            field.inputMode ??
            (field.type === 'tel' ? 'numeric' : field.type === 'url' ? 'url' : undefined)
          }
          autoCapitalize={field.autoCapitalize}
          step={field.type === 'number' ? 'any' : undefined}
          min={field.min}
          max={field.max}
          minLength={field.minLength}
          maxLength={field.maxLength}
          hint={field.hint}
          required={required}
          disabled={disabled}
          error={err}
          placeholder={resolvedPlaceholder}
          value={String(val ?? '')}
          onChange={(e) => updateFormField(field, e.target.value)}
        />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {(title || allowCreate || headerExtra) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {title ? <h2 className="text-base font-semibold text-ink">{t(title)}</h2> : <div />}
          <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2">
            {headerExtra}
            {allowCreate && (
              <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
                <Plus className="w-4 h-4" />
                {t(addLabel)}
                {hasSavedDraft && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] leading-none rounded-full border border-current opacity-90">
                    Draft
                  </span>
                )}
              </Button>
            )}
          </div>
        </div>
      )}

      <DataTable
        data={resource.data}
        columns={columns}
        rowKey={rowKey}
        loading={resource.loading}
        pageNumber={resource.pageNumber}
        pageSize={resource.pageSize}
        search={resource.search}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={resource.handleSearchChange}
        onPageChange={resource.setPageNumber}
        onPageSizeChange={resource.handlePageSizeChange}
        filters={filters}
        onEdit={allowEdit ? openEdit : undefined}
        onDelete={allowDelete ? (row) => setDeleting(row) : undefined}
        canEditRow={canEditRow}
        canDeleteRow={canDeleteRow}
      />

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        closeOnBackdropClick={!saving}
        title={editing ? `${t('Edit')} ${t(title || 'Record')}` : `${t('Add')} ${t(title || 'Record')}`}
        subtitle={hasRequiredFields ? t('* Compulsory fields') : undefined}
        size="lg"
        isLoading={saving}
        loadingLabel={editing ? t('Saving changes...') : t('Creating record...')}
        footer={
          <>
            <Button variant="outline" onClick={closeModal} disabled={saving} className="w-full sm:w-auto">
              {t('Cancel')}
            </Button>
            <Button type="submit" form="crud-panel-form" isLoading={saving} className="w-full sm:w-auto">
              {editing ? t('Save Changes') : t('Create')}
            </Button>
          </>
        }
      >
        <form id="crud-panel-form" noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {!editing && (
            <DraftNoticeBanner
              visible={draftRestored}
              onDiscard={handleDiscardDraft}
              disabled={saving}
            />
          )}
          {formError && <Alert type="error" message={formError} />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleFields.map(renderField)}
          </div>

          {!editing && allowGlobalTenantToggle && (
            <label className="flex items-start sm:items-center gap-2.5 px-3 py-2.5 rounded-xl bg-accent-soft border border-accent-border cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formState.__shareGlobal)}
                onChange={(e) => setFormState((s) => ({ ...s, __shareGlobal: e.target.checked }))}
                className="mt-0.5 sm:mt-0 w-4 h-4 shrink-0 rounded border-accent-border accent-accent focus:ring-accent/40"
              />
              <div className="min-w-0">
                <span className="text-xs font-semibold text-ink block">
                  {t('Share Globally with All Tenants (Tenant ID: 0)')}
                </span>
                <span className="text-[11px] text-accent-text block">
                  {t('Leave unchecked to save exclusively for your current organization.')}
                </span>
              </div>
            </label>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={deleteLoading}
        message="Are you sure you want to delete this record? This action performs a soft-delete and logs an audit entry."
      />
    </div>
  );
}
