import React, { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { CrudService } from '@/services/crud.service';
import { PaginationQuery } from '@/types';
import { usePaginatedResource } from '@/hooks/usePaginatedResource';
import { useTranslation } from '@/hooks/useTranslation';
import { useCacheStore, useToastStore } from '@/store';
import { extractErrorMessage, toApiDateOnly, toInputDateOnly } from '@/utils';
import { Button, ConfirmDialog, DatePicker, Input, Modal, Select, Textarea } from '../ui';
import { ColumnDef, DataTable } from './DataTable';

export type FieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'password'
  | 'date'
  | 'datetime'
  | 'select'
  | 'textarea'
  | 'checkbox';

export interface FieldConfig {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { value: string | number; label: string }[];
  numericSelect?: boolean;
  defaultValue?: unknown;
  hideOnCreate?: boolean;
  hideOnEdit?: boolean;
  disabledOnEdit?: boolean;
  fullWidth?: boolean;
  searchable?: boolean;
  clearable?: boolean;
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
  canWrite?: boolean;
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
  canWrite = true,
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
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const { t } = useTranslation();

  const resource = usePaginatedResource<T>(service.getAll, extraQuery);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<T | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const initForm = (row: T | null) => {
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
        } else if (f.type === 'datetime' && typeof raw === 'string') {
          mapped[f.name] = raw.slice(0, 16);
        } else {
          mapped[f.name] = raw ?? f.defaultValue ?? (f.type === 'checkbox' ? false : '');
        }
      });
      setFormState(mapped);
    } else {
      const defaults: Record<string, unknown> = {};
      fields.forEach((f) => {
        defaults[f.name] = f.defaultValue ?? (f.type === 'checkbox' ? false : '');
      });
      setFormState(defaults);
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
    initForm(null);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    setEditing(row);
    initForm(row);
    setModalOpen(true);
  };

  const defaultPayloadBuilder = (form: Record<string, unknown>, isEdit: boolean) => {
    const payload: Record<string, unknown> = {};
    fields.forEach((f) => {
      if (isEdit && f.hideOnEdit) return;
      if (!isEdit && f.hideOnCreate) return;
      const val = form[f.name];
      if (f.type === 'number') {
        payload[f.name] = val === '' || val === undefined || val === null ? null : Number(val);
      } else if (f.type === 'select' && f.numericSelect) {
        payload[f.name] = val === '' || val === undefined || val === null ? null : Number(val);
      } else if (f.type === 'date') {
        payload[f.name] = toApiDateOnly(typeof val === 'string' ? val : undefined) ?? null;
      } else if (f.type === 'datetime') {
        payload[f.name] = typeof val === 'string' && val ? new Date(val).toISOString() : null;
      } else if (f.type === 'checkbox') {
        payload[f.name] = Boolean(val);
      } else {
        payload[f.name] = val === '' ? null : val;
      }
    });
    if (!isEdit && allowGlobalTenantToggle && Boolean(form.__shareGlobal)) {
      payload.tenantId = 0;
    }
    return payload;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(editing);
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
        setModalOpen(false);
        resource.refresh();
        onSaved?.(res.data, false, res.message);
      }
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to save changes.'));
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

  const visibleFields = fields.filter((f) => (editing ? !f.hideOnEdit : !f.hideOnCreate));

  return (
    <div className="space-y-4">
      {(title || canWrite || headerExtra) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title ? <h2 className="text-base font-semibold text-ink">{t(title)}</h2> : <div />}
          <div className="flex flex-wrap items-center gap-2">
            {headerExtra}
            {canWrite && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                {t(addLabel)}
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
        onEdit={canWrite ? openEdit : undefined}
        onDelete={canWrite ? (row) => setDeleting(row) : undefined}
        canEditRow={canEditRow}
        canDeleteRow={canDeleteRow}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `${t('Edit')} ${t(title || 'Record')}` : `${t('Add')} ${t(title || 'Record')}`}
        size="lg"
        isLoading={saving}
        loadingLabel={editing ? t('Saving changes...') : t('Creating record...')}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving} className="w-full sm:w-auto">
              {t('Cancel')}
            </Button>
            <Button type="submit" form="crud-panel-form" isLoading={saving} className="w-full sm:w-auto">
              {editing ? t('Save Changes') : t('Create')}
            </Button>
          </>
        }
      >
        <form id="crud-panel-form" onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleFields.map((field) => {
            const val = formState[field.name];
            const disabled = Boolean(editing && field.disabledOnEdit);
            const spanClass = field.fullWidth || field.type === 'textarea' ? 'sm:col-span-2' : '';

            if (field.type === 'checkbox') {
              return (
                <label key={field.name} className={`flex items-center gap-2.5 pt-2 cursor-pointer ${spanClass}`}>
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    disabled={disabled}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.checked }))}
                    className="w-4 h-4 rounded border-line-strong bg-surface accent-[#C4F000] focus:ring-accent/40"
                  />
                  <span className="text-sm font-medium text-ink">{t(field.label)}</span>
                </label>
              );
            }

            if (field.type === 'select') {
              return (
                <div key={field.name} className={spanClass}>
                  <Select
                    label={field.label}
                    required={field.required}
                    disabled={disabled}
                    searchable={field.searchable ?? true}
                    clearable={field.clearable ?? !field.required}
                    placeholder={field.placeholder ? t(field.placeholder) : `${t('Select')} ${t(field.label)}`}
                    value={val === undefined || val === null ? '' : String(val)}
                    options={field.options || []}
                    onCreateOption={field.onCreateOption}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                  />
                </div>
              );
            }

            if (field.type === 'date') {
              return (
                <div key={field.name} className={spanClass}>
                  <DatePicker
                    label={field.label}
                    required={field.required}
                    disabled={disabled}
                    placeholder={field.placeholder ? t(field.placeholder) : `${t('Select')} ${t(field.label)}`}
                    value={String(val ?? '')}
                    onChange={(nextIso) => setFormState((s) => ({ ...s, [field.name]: nextIso }))}
                  />
                </div>
              );
            }

            if (field.type === 'textarea') {
              return (
                <div key={field.name} className={spanClass}>
                  <Textarea
                    label={field.label}
                    required={field.required}
                    disabled={disabled}
                    placeholder={field.placeholder}
                    value={String(val ?? '')}
                    onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                  />
                </div>
              );
            }

            return (
              <div key={field.name} className={spanClass}>
                <Input
                  label={field.label}
                  type={field.type === 'datetime' ? 'datetime-local' : field.type}
                  step={field.type === 'number' ? 'any' : undefined}
                  required={field.required}
                  disabled={disabled}
                  placeholder={field.placeholder}
                  value={String(val ?? '')}
                  onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                />
              </div>
            );
          })}
          {!editing && allowGlobalTenantToggle && (
            <label className="sm:col-span-2 flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-accent-soft border border-accent-border cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formState.__shareGlobal)}
                onChange={(e) => setFormState((s) => ({ ...s, __shareGlobal: e.target.checked }))}
                className="w-4 h-4 rounded border-accent-border accent-[#C4F000] focus:ring-accent/40"
              />
              <div>
                <span className="text-xs font-semibold text-ink block">
                  Share Globally with All Tenants (Tenant ID: 0)
                </span>
                <span className="text-[11px] text-accent-text block">
                  Leave unchecked to save exclusively for your current organization.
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
