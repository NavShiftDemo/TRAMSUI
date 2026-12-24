import React, { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ListFilter, PanelLeftClose, Pencil, Plus, PlusCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { CrudService } from '@/services/crud.service';
import { PaginationQuery } from '@/types';
import { useCreateDraft } from '@/hooks/useCreateDraft';
import { usePaginatedResource } from '@/hooks/usePaginatedResource';
import { useTranslation } from '@/hooks/useTranslation';
import { useCacheStore, useToastStore } from '@/store';
import {
  exportRowsToCsv,
  extractErrorMessage,
  formatIndianMobileInput,
  toApiDateOnly,
  toInputDateOnly,
  toInputDateTimeLocal,
  validateHttpUrl,
  validateIndianMobile,
  type CsvColumnSpec,
} from '@/utils';
import { Alert } from '../feedback';
import { Button, ConfirmDialog, DatePicker, Input, Modal, MultiSelect, Select, Textarea } from '../ui';
import { ColumnDef, DataTable } from './DataTable';
import { DraftNoticeBanner } from './DraftNoticeBanner';
import { ImageUploadField } from './ImageUploadField';
import {
  FilterToolbarCard,
  ModuleHeaderBar,
  type FilterToolbarCardProps,
  type StatusPillOption,
  type ToolbarFilterSlot,
} from './FilterToolbar';
import { InfoCalloutPair } from './WorkspaceLayout';
import {
  RecordDetailModal,
  type RecordDetailProfileConfig,
} from './RecordDetailModal';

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
  | 'toggle'
  | 'image';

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
  translateOptions?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  hint?: string;
  uploadFolder?: string;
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
  onCreateClick?: () => void;
  onSaved?: (savedRecord?: T, isEdit?: boolean, message?: string) => void;
  filters?: React.ReactNode;
  extraQuery?: Partial<PaginationQuery>;
  initialSearch?: string;
  headerExtra?: React.ReactNode;
  /** 'split' displays INDEXER Screen 2 side-by-side inline form + live table; 'modal' uses a dialog fallback. */
  layout?: 'split' | 'modal';
  formColumns?: 1 | 2;
  importantNotes?: string[];
  procedureSteps?: string[];
  selectedRowKey?: string | number | null;
  onRowClick?: (row: T) => void;
  getDetailProfile?: (row: T) => RecordDetailProfileConfig;
  enableDetailModal?: boolean;
  onInspectChange?: (row: T | null) => void;
  renderActions?: (row: T) => React.ReactNode;
  kpiStrip?: React.ReactNode;
  headerIcon?: React.ReactNode;
  useModuleHeader?: boolean;
  hideHeaderBar?: boolean;
  statusFilter?: {
    label?: string;
    variant?: 'segmented' | 'badges';
    pills: StatusPillOption[];
    getKey?: (row: T) => string;
    activeKey?: string;
    onChange?: (key: string) => void;
    includeCounts?: boolean;
  };
  sortOptions?: {
    value: string;
    label: string;
    compare: (a: T, b: T) => number;
  }[];
  filterSlots?: ToolbarFilterSlot[];
  filtersAlwaysOpen?: boolean;
  activeFilterCount?: number;
  onClearFilters?: () => void;
  quickSelect?: FilterToolbarCardProps['quickSelect'];
  csvFilename?: string;
  csvColumns?: CsvColumnSpec<T>[];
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
  onCreateClick,
  onSaved,
  filters,
  extraQuery,
  initialSearch = '',
  headerExtra,
  layout = 'modal',
  formColumns = 1,
  importantNotes,
  procedureSteps,
  selectedRowKey,
  onRowClick,
  getDetailProfile,
  enableDetailModal = true,
  onInspectChange,
  renderActions,
  kpiStrip,
  headerIcon,
  useModuleHeader = false,
  hideHeaderBar = false,
  statusFilter,
  sortOptions,
  filterSlots,
  filtersAlwaysOpen,
  activeFilterCount,
  onClearFilters,
  quickSelect,
  csvFilename,
  csvColumns,
}: CrudPanelProps<T>) {
  const { pathname } = useLocation();
  const formId = useId();
  const formCardRef = useRef<HTMLDivElement>(null);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const { t } = useTranslation();

  const resource = usePaginatedResource<T>(service.getAll, extraQuery, 10, true, initialSearch);

  const allowCreate = canCreate ?? canWrite;
  const allowEdit = canEdit ?? canWrite;
  const allowDelete = canDelete ?? canWrite;
  const isSplitMode = layout === 'split';
  const hasAnyWriteAction = allowCreate || allowEdit;

  const [modalOpen, setModalOpen] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [inspecting, setInspecting] = useState<T | null>(null);
  const onInspectChangeRef = useRef(onInspectChange);
  onInspectChangeRef.current = onInspectChange;

  useEffect(() => {
    onInspectChangeRef.current?.(inspecting);
  }, [inspecting]);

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

  const [formState, setFormState] = useState<Record<string, unknown>>(() => buildDefaultFormState());
  const formStateRef = useRef(formState);
  formStateRef.current = formState;
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<T | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [internalStatusKey, setInternalStatusKey] = useState<string>(
    () => statusFilter?.pills[0]?.key ?? 'all'
  );
  const [internalSortValue, setInternalSortValue] = useState<string>(
    () => sortOptions?.[0]?.value ?? ''
  );

  const effectiveStatusKey = statusFilter?.activeKey ?? internalStatusKey;

  const computedStatusPills = useMemo<StatusPillOption[] | undefined>(() => {
    if (!statusFilter) return undefined;
    const baseItems = resource.data?.items ?? [];
    if (!statusFilter.includeCounts || !statusFilter.getKey) {
      return statusFilter.pills;
    }
    const getter = statusFilter.getKey;
    return statusFilter.pills.map((pill) => {
      if (pill.count !== undefined) return pill;
      const count =
        pill.key === 'all'
          ? baseItems.length
          : baseItems.filter((item) => getter(item) === pill.key).length;
      return { ...pill, count };
    });
  }, [statusFilter, resource.data]);

  const processedTableData = useMemo(() => {
    if (!resource.data) return null;
    let items = resource.data.items;

    if (
      statusFilter?.getKey &&
      effectiveStatusKey &&
      effectiveStatusKey !== 'all'
    ) {
      const getter = statusFilter.getKey;
      items = items.filter((row) => getter(row) === effectiveStatusKey);
    }

    if (sortOptions && sortOptions.length > 0 && internalSortValue) {
      const sorter = sortOptions.find((s) => s.value === internalSortValue);
      if (sorter) {
        items = [...items].sort(sorter.compare);
      }
    }

    const baseLen = resource.data.items.length;
    const isSinglePageClientRefined =
      resource.data.totalCount === baseLen && items.length !== baseLen;

    return {
      ...resource.data,
      items,
      totalCount: isSinglePageClientRefined ? items.length : resource.data.totalCount,
    };
  }, [resource.data, statusFilter, effectiveStatusKey, sortOptions, internalSortValue]);

  const handleExportCsv = useCallback(() => {
    if (!csvFilename || !csvColumns || csvColumns.length === 0) return;
    exportRowsToCsv(csvFilename, processedTableData?.items ?? [], csvColumns, {
      startNumber: (Math.max(1, resource.pageNumber) - 1) * resource.pageSize + 1,
    });
  }, [csvFilename, csvColumns, processedTableData, resource.pageNumber, resource.pageSize]);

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

  const activeFormOpen = isSplitMode ? formVisible : modalOpen;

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
    isOpen: activeFormOpen,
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

  const serializedExtraQuery = JSON.stringify(extraQuery);
  const prevExtraQueryRef = useRef<string>(serializedExtraQuery);

  useEffect(() => {
    if (prevExtraQueryRef.current === serializedExtraQuery) return;
    prevExtraQueryRef.current = serializedExtraQuery;
    if (extraQuery) {
      resource.updateFilter(extraQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serializedExtraQuery]);

  const openCreate = () => {
    setEditing(null);
    setFieldErrors({});
    setFormError('');
    setFormState(getInitialCreateState());
    if (isSplitMode) {
      setFormVisible(true);
      formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      setModalOpen(true);
    }
  };

  const openEdit = (row: T) => {
    notifyEditOpen();
    setEditing(row);
    initForm(row);
    if (isSplitMode) {
      setFormVisible(true);
      setTimeout(() => {
        formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 40);
    } else {
      setModalOpen(true);
    }
  };

  const closeModal = () => {
    if (saving) return;
    flushOnClose(formState);
    setModalOpen(false);
    setFieldErrors({});
    setFormError('');
  };

  const handleInlineCancel = () => {
    if (saving) return;
    if (!editing) {
      flushOnClose(formState);
    }
    setEditing(null);
    setFieldErrors({});
    setFormError('');
    setFormState(buildDefaultFormState());
    setFormVisible(false);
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
      void field
        .onAsyncEffect(processedVal, currentSnapshot, isEdit)
        .then((result) => {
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
        })
        .catch(() => undefined);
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
        if (f.type === 'url' || f.type === 'image') {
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
        if (typeof val === 'string' && val) {
          const parsed = new Date(val);
          payload[f.name] = Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
        } else {
          payload[f.name] = null;
        }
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
        setEditing(null);
        setFormState(buildDefaultFormState());
        if (isSplitMode) {
          setFormVisible(false);
        } else {
          setModalOpen(false);
        }
        resource.refresh();
        onSaved?.(res.data, true, res.message);
      } else {
        const res = await service.create(payload);
        toastSuccess(res.message || 'Created successfully.');
        if (cacheInvalidatePrefix) invalidateCache(cacheInvalidatePrefix);
        clearDraft();
        setFormState(buildDefaultFormState());
        if (isSplitMode) {
          setFormVisible(false);
        } else {
          setModalOpen(false);
        }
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
      if (editing && rowKey(editing) === rowKey(deleting)) {
        setEditing(null);
        setFormState(allowCreate ? buildDefaultFormState() : {});
      }
      if (inspecting && rowKey(inspecting) === rowKey(deleting)) {
        setInspecting(null);
      }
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
    const spanClass =
      formColumns === 1
        ? ''
        : field.fullWidth || field.type === 'textarea' || field.type === 'image'
          ? 'sm:col-span-2'
          : '';
    const fieldId = `${formId}-${field.name}`;
    const err = fieldErrors[field.name];

    if (field.type === 'toggle') {
      const resolvedOptions =
        typeof field.options === 'function' ? field.options(formState, isEditMode) : field.options || [];
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <div className="w-full flex flex-col gap-1.5">
            {field.label && (
              <span className="text-[13px] font-medium text-ink leading-snug">
                <span>{t(field.label)}</span>
                {required && (
                  <span className="text-danger-text font-semibold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
                    *
                  </span>
                )}
              </span>
            )}
            <div
              id={fieldId}
              role="radiogroup"
              aria-label={t(field.label)}
              className="grid grid-cols-1 min-[420px]:grid-flow-col min-[420px]:auto-cols-fr gap-1.5 p-1 bg-subtle rounded-lg border border-line"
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
                    className={`min-h-[36px] px-3 py-1.5 text-[13px] rounded-md transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 ${
                      active
                        ? 'bg-accent text-accent-ink font-semibold'
                        : 'text-secondary hover:text-ink hover:bg-surface/70 font-medium'
                    }`}
                  >
                    {t(opt.label)}
                  </button>
                );
              })}
            </div>
            {err && <p className="text-xs text-danger-text">{t(err)}</p>}
            {!err && field.hint && <p className="text-xs text-secondary">{t(field.hint)}</p>}
          </div>
        </div>
      );
    }

    if (field.type === 'checkbox') {
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <label className="flex items-center gap-2.5 py-1.5 cursor-pointer">
            <input
              id={fieldId}
              type="checkbox"
              checked={Boolean(val)}
              disabled={disabled}
              onChange={(e) => updateFormField(field, e.target.checked)}
              className="w-4 h-4 shrink-0 rounded border-line-strong bg-surface accent-accent focus:ring-accent/30"
            />
            <span className="text-[13px] font-medium text-ink">{t(field.label)}</span>
          </label>
          {field.hint && <p className="text-xs text-secondary pl-6">{t(field.hint)}</p>}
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
            translateOptions={field.translateOptions}
            onCreateOption={field.onCreateOption}
            onChange={(e) => updateFormField(field, e.target.value)}
          />
          {!err && field.hint && <p className="text-xs text-secondary mt-1">{t(field.hint)}</p>}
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
            translateOptions={field.translateOptions}
            onChange={(nextValues) => updateFormField(field, nextValues)}
          />
          {!err && field.hint && <p className="text-xs text-secondary mt-1">{t(field.hint)}</p>}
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
          {!err && field.hint && <p className="text-xs text-secondary mt-1">{t(field.hint)}</p>}
        </div>
      );
    }

    if (field.type === 'image') {
      return (
        <div key={field.name} className={`min-w-0 ${spanClass}`}>
          <ImageUploadField
            id={fieldId}
            label={field.label}
            folder={field.uploadFolder}
            required={required}
            disabled={disabled}
            error={err}
            maxLength={field.maxLength}
            placeholder={resolvedPlaceholder}
            hint={field.hint}
            value={String(val ?? '')}
            onChange={(nextUrl) => updateFormField(field, nextUrl)}
          />
        </div>
      );
    }

    if (field.type === 'textarea') {
      const strVal = String(val ?? '');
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
            value={strVal}
            onChange={(e) => updateFormField(field, e.target.value)}
          />
          <div className="flex items-center justify-between gap-2 mt-1">
            {!err && field.hint ? (
              <p className="text-xs text-secondary">{t(field.hint)}</p>
            ) : (
              <span />
            )}
            {field.maxLength && (
              <span className="text-[11px] text-muted tabular-nums">
                {strVal.length}/{field.maxLength}
              </span>
            )}
          </div>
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

  const renderFormBody = (columnsCount: 1 | 2) => (
    <form id={formId} noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {!editing && (
        <DraftNoticeBanner
          visible={draftRestored}
          onDiscard={handleDiscardDraft}
          disabled={saving}
        />
      )}
      {formError && <Alert type="error" message={formError} />}

      <div className={`grid grid-cols-1 ${columnsCount === 2 ? 'sm:grid-cols-2' : ''} gap-3.5`}>
        {visibleFields.map(renderField)}
      </div>

      {!editing && allowGlobalTenantToggle && (
        <label className="flex items-start sm:items-center gap-2.5 px-3 py-2.5 rounded-lg bg-accent-soft border border-accent-border cursor-pointer">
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
  );

  const resolvedNotes = importantNotes ?? (hasRequiredFields ? ['Fields marked with * are compulsory.'] : []);
  const resolvedProcedures = procedureSteps ?? [];

  const effectiveSelectedRowKey =
    selectedRowKey ??
    (inspecting ? rowKey(inspecting) : editing ? rowKey(editing) : null);

  const handleTableRowClick =
    onRowClick ?? (enableDetailModal ? (row: T) => setInspecting(row) : undefined);

  const detailProfile = inspecting && getDetailProfile ? getDetailProfile(inspecting) : null;
  const detailFields =
    inspecting && !detailProfile
      ? columns.map((col) => ({
          label: col.header,
          value: col.render(inspecting),
        }))
      : [];
  const canEditInspected = Boolean(
    inspecting && allowEdit && (!canEditRow || canEditRow(inspecting))
  );
  const canDeleteInspected = Boolean(
    inspecting && allowDelete && (!canDeleteRow || canDeleteRow(inspecting))
  );

  const detailModalNode = (
    <RecordDetailModal
      isOpen={Boolean(inspecting)}
      onClose={() => setInspecting(null)}
      title={title ? `${title} Details` : 'Record Details'}
      profile={detailProfile}
      fields={detailFields}
      canEdit={canEditInspected}
      onEdit={
        canEditInspected && inspecting
          ? () => {
              const target = inspecting;
              setInspecting(null);
              openEdit(target);
            }
          : undefined
      }
      canDelete={canDeleteInspected}
      onDelete={
        canDeleteInspected && inspecting
          ? () => {
              const target = inspecting;
              setInspecting(null);
              setDeleting(target);
            }
          : undefined
      }
    />
  );

  if (isSplitMode) {
    const showLeftForm = hasAnyWriteAction && formVisible;
    return (
      <div className="space-y-5">
        <div className={`grid grid-cols-1 ${showLeftForm ? 'lg:grid-cols-12' : ''} gap-5 items-start`}>
          {showLeftForm && (
            <div
              ref={formCardRef}
              className="lg:col-span-5 xl:col-span-4 bg-surface border border-line rounded-xl shadow-card overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-surface flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {editing ? (
                    <Pencil className="w-4 h-4 text-accent-text shrink-0" />
                  ) : (
                    <PlusCircle className="w-4 h-4 text-accent-text shrink-0" />
                  )}
                  <h3 className="text-[15px] font-semibold text-heading truncate">
                    {editing ? `${t('Edit')} ${t(title || 'Record')}` : t(addLabel)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleInlineCancel}
                  className="p-1.5 rounded-md text-secondary hover:text-heading hover:bg-elevated transition-colors"
                  title={t('Hide Form')}
                  aria-label={t('Hide Form')}
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {renderFormBody(formColumns)}

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleInlineCancel}
                    disabled={saving}
                    className="w-full"
                  >
                    {t('Cancel')}
                  </Button>
                  <Button
                    type="submit"
                    form={formId}
                    isLoading={saving}
                    className="w-full"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {editing ? t('Save Changes') : t('Submit')}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div
            className={`${
              showLeftForm ? 'lg:col-span-7 xl:col-span-8' : ''
            } bg-surface border border-line rounded-xl shadow-card overflow-hidden min-w-0`}
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <ListFilter className="w-4 h-4 text-secondary shrink-0" />
                <h3 className="text-[15px] font-semibold text-heading truncate">
                  {title ? t(title) : t('Records')}
                </h3>
                {resource.data?.totalCount !== undefined && (
                  <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[11px] font-semibold text-secondary tabular-nums">
                    {resource.data.totalCount}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {headerExtra}
                {hasAnyWriteAction && !formVisible && allowCreate && (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="w-4 h-4" />
                    {t(addLabel)}
                    {hasSavedDraft && (
                      <span className="ml-1 px-1.5 py-0.5 text-[10px] leading-none rounded border border-current opacity-90">
                        Draft
                      </span>
                    )}
                  </Button>
                )}
              </div>
            </div>

            <DataTable
              flat
              variant={showLeftForm ? 'embedded' : 'standalone'}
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
              renderActions={renderActions}
              selectedRowKey={effectiveSelectedRowKey}
              onRowClick={handleTableRowClick}
            />
          </div>
        </div>

        {(resolvedNotes.length > 0 || resolvedProcedures.length > 0) && showLeftForm && (
          <InfoCalloutPair
            importantItems={resolvedNotes}
            procedureSteps={resolvedProcedures}
          />
        )}

        <ConfirmDialog
          isOpen={Boolean(deleting)}
          onClose={() => setDeleting(null)}
          onConfirm={() => void handleConfirmDelete()}
          isLoading={deleteLoading}
          message="Are you sure you want to delete this record? This action performs a soft-delete and logs an audit entry."
        />
        {detailModalNode}
      </div>
    );
  }

  const createActionButton = allowCreate ? (
    <Button size="sm" pill onClick={onCreateClick ?? openCreate} className="w-full sm:w-auto">
      <Plus className="w-4 h-4" />
      {t(addLabel)}
      {!onCreateClick && hasSavedDraft && (
        <span className="ml-1 px-1.5 py-0.5 text-[10px] leading-none rounded border border-current opacity-90">
          Draft
        </span>
      )}
    </Button>
  ) : null;

  return (
    <div className="space-y-4">
      {!hideHeaderBar && useModuleHeader && (title || allowCreate || headerExtra) && (
        <ModuleHeaderBar
          title={title || ''}
          icon={headerIcon}
          extra={headerExtra}
          action={createActionButton}
        />
      )}

      {kpiStrip}

      <FilterToolbarCard
        search={resource.search}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={resource.handleSearchChange}
        statusLabel={statusFilter?.label}
        statusPillVariant={statusFilter?.variant}
        statusPills={computedStatusPills}
        activeStatusKey={effectiveStatusKey}
        onStatusChange={(key) => {
          setInternalStatusKey(key);
          statusFilter?.onChange?.(key);
        }}
        filterSlots={filterSlots}
        filtersAlwaysOpen={filtersAlwaysOpen}
        activeFilterCount={activeFilterCount}
        onClearFilters={onClearFilters}
        quickSelect={quickSelect}
        sortOptions={
          sortOptions
            ? sortOptions.map((s) => ({ value: s.value, label: s.label }))
            : undefined
        }
        sortValue={internalSortValue}
        onSortChange={sortOptions ? setInternalSortValue : undefined}
        onExport={csvFilename && csvColumns && csvColumns.length > 0 ? handleExportCsv : undefined}
        exportDisabled={(processedTableData?.items?.length ?? 0) === 0}
        secondaryAction={!hideHeaderBar && !useModuleHeader ? headerExtra : undefined}
        primaryAction={!hideHeaderBar && !useModuleHeader ? createActionButton : undefined}
      />

      <DataTable
        variant="standalone"
        hideToolbar={!filters}
        data={processedTableData}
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
        renderActions={renderActions}
        selectedRowKey={effectiveSelectedRowKey}
        onRowClick={handleTableRowClick}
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
            <Button variant="secondary" onClick={closeModal} disabled={saving} className="w-full sm:w-auto">
              {t('Cancel')}
            </Button>
            <Button type="submit" form={formId} isLoading={saving} className="w-full sm:w-auto">
              {editing ? t('Save Changes') : t('Submit')}
            </Button>
          </>
        }
      >
        {renderFormBody(formColumns === 1 ? 2 : formColumns)}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={deleteLoading}
        message="Are you sure you want to delete this record? This action performs a soft-delete and logs an audit entry."
      />
      {detailModalNode}
    </div>
  );
}
