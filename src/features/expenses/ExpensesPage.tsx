import React, { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Calendar,
  Info,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  Tag,
  Truck,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  CrudPanel,
  DataTable,
  DraftNoticeBanner,
  FilterToolbarCard,
  ModuleHeaderBar,
} from '@/components/common';
import { Alert } from '@/components/feedback';
import {
  Badge,
  Button,
  ConfirmDialog,
  DatePicker,
  Input,
  Modal,
  Select,
  StatCard,
  Textarea,
  Tabs,
} from '@/components/ui';
import {
  expenseCategoriesService,
  expensesService,
  implementAssetsService,
  maintenanceRecordsService,
  vehiclesService,
} from '@/services/modules.service';
import {
  AssetStatus,
  ExpenseCategoryDto,
  ExpenseDto,
  ExpenseMutationPayload,
  ExpenseSummaryDto,
  ImplementAssetDto,
  VehicleDto,
  VehicleMaintenanceRecordDto,
} from '@/types';
import { useAuth, useCreateDraft, usePaginatedResource, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  exportRowsToCsv,
  extractErrorMessage,
  formatCurrency,
  formatUpperCodeInput,
  formatVehicleOptionLabel,
  toApiDateOnly,
  toInputDateOnly,
  todayInputDate,
  validateCurrencyAmount,
} from '@/utils';

interface ExpenseFormState {
  title: string;
  expenseCategoryId: string;
  expenseDate: string;
  amount: string;
  paymentMode: string;
  isForVehicle: boolean;
  vehicleId: string;
  vehicleMaintenanceRecordId: string;
  implementAssetId: string;
  vendorName: string;
  billNumber: string;
  description: string;
}

const PAYMENT_MODE_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'Bank Transfer', label: 'Bank Transfer' },
  { value: 'Card', label: 'Card' },
  { value: 'Credit', label: 'Credit' },
];

function createDefaultExpenseForm(): ExpenseFormState {
  return {
    title: '',
    expenseCategoryId: '',
    expenseDate: todayInputDate(),
    amount: '',
    paymentMode: 'Cash',
    // Preserve server default: new expenses default to vehicle-specific
    isForVehicle: true,
    vehicleId: '',
    vehicleMaintenanceRecordId: '',
    implementAssetId: '',
    vendorName: '',
    billNumber: '',
    description: '',
  };
}

const EXPENSE_DRAFT_KEYS: readonly (keyof ExpenseFormState)[] = [
  'title',
  'expenseCategoryId',
  'expenseDate',
  'amount',
  'paymentMode',
  'isForVehicle',
  'vehicleId',
  'vehicleMaintenanceRecordId',
  'implementAssetId',
  'vendorName',
  'billNumber',
  'description',
];

function mapExpenseToForm(row: ExpenseDto): ExpenseFormState {
  const isForVehicle = Boolean(row.isForVehicle);
  return {
    title: row.title || '',
    expenseCategoryId: row.expenseCategoryId ? String(row.expenseCategoryId) : '',
    expenseDate: toInputDateOnly(row.expenseDate) || todayInputDate(),
    amount: row.amount !== undefined && row.amount !== null ? String(row.amount) : '',
    paymentMode: row.paymentMode || 'Cash',
    isForVehicle,
    vehicleId: isForVehicle && row.vehicleId ? String(row.vehicleId) : '',
    vehicleMaintenanceRecordId:
      isForVehicle && row.vehicleMaintenanceRecordId ? String(row.vehicleMaintenanceRecordId) : '',
    implementAssetId: '',
    vendorName: row.vendorName || '',
    billNumber: row.billNumber || '',
    description: row.description || '',
  };
}

function formatImplementOptionLabel(item: ImplementAssetDto): string {
  const namePart = item.name ? ` - ${item.name}` : '';
  const masterPart = item.implementationName ? ` (${item.implementationName})` : '';
  return `${item.implementCode}${namePart}${masterPart}`;
}

export const ExpensesPage: React.FC = () => {
  const { hasRole, activeTenantId } = useAuth();
  const { canAction } = usePermissions();
  const { t } = useTranslation();
  const isDeveloper = hasRole('Developer');
  const tabDefs = useMemo(
    () => [
      { key: 'expenses', label: 'Expenses', menuKey: 'expenses' },
      { key: 'categories', label: 'Expense Categories', menuKey: 'expense_categories' },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [categories, setCategories] = useState<ExpenseCategoryDto[]>([]);
  const [summary, setSummary] = useState<ExpenseSummaryDto | null>(null);
  const [allVehiclesLookup, setAllVehiclesLookup] = useState<VehicleDto[]>([]);
  const [expenseSnapshot, setExpenseSnapshot] = useState<ExpenseDto[]>([]);

  // Expenses toolbar filter state
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterPaymentMode, setFilterPaymentMode] = useState('');
  const [filterIsForVehicle, setFilterIsForVehicle] = useState('');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');
  const [expenseSortBy, setExpenseSortBy] = useState('dateDesc');

  // Paginated expenses list
  const expensesResource = usePaginatedResource<ExpenseDto>(expensesService.getAll);

  const allowCreateExpense = canAction('expenses', 'Create');
  const allowEditExpense = canAction('expenses', 'Edit');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseDto | null>(null);
  const [form, setForm] = useState<ExpenseFormState>(createDefaultExpenseForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const {
    hasSavedDraft,
    draftRestored,
    getInitialCreateState,
    notifyEditOpen,
    flushOnClose,
    clearDraft,
    discardDraft,
  } = useCreateDraft<ExpenseFormState>({
    scope: 'expenses:create-expense',
    isOpen: modalOpen,
    isEdit: Boolean(editing),
    formState: form,
    getDefaultState: createDefaultExpenseForm,
    allowedKeys: EXPENSE_DRAFT_KEYS,
  });

  // Delete confirmation state
  const [deleting, setDeleting] = useState<ExpenseDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Vehicle lookup state (for Vehicle Specific Expense = TRUE)
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [vehiclesError, setVehiclesError] = useState('');

  // Filtered Vehicle Maintenance Records lookup state
  const [maintRecords, setMaintRecords] = useState<VehicleMaintenanceRecordDto[]>([]);
  const [loadingMaintRecords, setLoadingMaintRecords] = useState(false);
  const [maintError, setMaintError] = useState('');
  const maintReqSeqRef = useRef(0);

  // Implement Asset lookup state (for Vehicle Specific Expense = FALSE)
  const [implementAssets, setImplementAssets] = useState<ImplementAssetDto[]>([]);
  const [loadingImplements, setLoadingImplements] = useState(false);
  const [implementsError, setImplementsError] = useState('');

  const loadSummaryAndCategories = useCallback(async () => {
    try {
      const [cats, sum, vehs, snap] = await Promise.all([
        getOrFetch('lookup:exp-categories', () =>
          expenseCategoriesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ),
        expensesService.getSummary(),
        getOrFetch('lookup:vehicles', () =>
          vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
        ).catch(() => [] as VehicleDto[]),
        expensesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items).catch(() => [] as ExpenseDto[]),
      ]);
      setCategories(cats);
      setSummary(sum);
      setAllVehiclesLookup(vehs);
      setExpenseSnapshot(snap);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load expense lookups.'));
    }
  }, [getOrFetch, toastError]);

  const fetchActiveVehicles = useCallback(async () => {
    setLoadingVehicles(true);
    setVehiclesError('');
    try {
      const res = await vehiclesService.getAll({ pageNumber: 1, pageSize: 100 });
      const activeOnly = (res.items || []).filter(
        (v) => v.vehicleStatus !== AssetStatus.Inactive
      );
      setVehicles(activeOnly);
    } catch (err) {
      setVehicles([]);
      setVehiclesError(extractErrorMessage(err, 'Could not load active vehicles.'));
    } finally {
      setLoadingVehicles(false);
    }
  }, []);

  const fetchActiveImplements = useCallback(async () => {
    setLoadingImplements(true);
    setImplementsError('');
    try {
      const res = await implementAssetsService.getAllByFilter({ pageNumber: 1, pageSize: 100 });
      const activeOnly = (res.items || []).filter(
        (item) => item.status !== AssetStatus.Inactive
      );
      setImplementAssets(activeOnly);
    } catch (err) {
      setImplementAssets([]);
      setImplementsError(extractErrorMessage(err, 'Could not load active implement assets.'));
    } finally {
      setLoadingImplements(false);
    }
  }, []);

  const fetchMaintenanceForVehicle = useCallback(async (vehicleIdNum: number) => {
    const seq = ++maintReqSeqRef.current;
    setLoadingMaintRecords(true);
    setMaintError('');
    try {
      const res = await maintenanceRecordsService.getByVehicle(vehicleIdNum);
      if (maintReqSeqRef.current !== seq) return;
      const filtered = (res.items || []).filter((m) => m.vehicleId === vehicleIdNum);
      setMaintRecords(filtered);
    } catch (err) {
      if (maintReqSeqRef.current !== seq) return;
      setMaintRecords([]);
      setMaintError(extractErrorMessage(err, 'Could not load maintenance records for this vehicle.'));
    } finally {
      if (maintReqSeqRef.current === seq) {
        setLoadingMaintRecords(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadSummaryAndCategories();
  }, [loadSummaryAndCategories, tab, activeTenantId]);

  useEffect(() => {
    expensesResource.updateFilter({
      ExpenseCategoryId: filterCategoryId ? Number(filterCategoryId) : undefined,
      VehicleId: filterVehicleId ? Number(filterVehicleId) : undefined,
      PaymentMode: filterPaymentMode || undefined,
      IsForVehicle:
        filterIsForVehicle === 'true'
          ? true
          : filterIsForVehicle === 'false'
            ? false
            : undefined,
      FromDate: toApiDateOnly(filterFromDate),
      ToDate: toApiDateOnly(filterToDate),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filterCategoryId,
    filterVehicleId,
    filterPaymentMode,
    filterIsForVehicle,
    filterFromDate,
    filterToDate,
  ]);

  const activeExpenseFilterCount = [
    filterVehicleId,
    filterPaymentMode,
    filterIsForVehicle,
    filterFromDate,
    filterToDate,
  ].filter(Boolean).length;

  const clearExpenseFilters = () => {
    setFilterVehicleId('');
    setFilterPaymentMode('');
    setFilterIsForVehicle('');
    setFilterFromDate('');
    setFilterToDate('');
  };

  const expenseKpis = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth() + 1;
    const curYear = now.getFullYear();
    let thisMonthTotal = 0;
    let thisMonthCount = 0;
    let vehicleTotal = 0;
    let vehicleCount = 0;

    expenseSnapshot.forEach((item) => {
      if (item.isForVehicle) {
        vehicleTotal += Number(item.amount || 0);
        vehicleCount += 1;
      }
      const iso = toInputDateOnly(item.expenseDate);
      if (iso) {
        const [y, m] = iso.split('-').map(Number);
        if (y === curYear && m === curMonth) {
          thisMonthTotal += Number(item.amount || 0);
          thisMonthCount += 1;
        }
      }
    });

    return { thisMonthTotal, thisMonthCount, vehicleTotal, vehicleCount };
  }, [expenseSnapshot]);

  const sortedExpensesData = useMemo(() => {
    if (!expensesResource.data) return null;
    const items = [...expensesResource.data.items].sort((a, b) => {
      if (expenseSortBy === 'amountDesc') {
        return Number(b.amount || 0) - Number(a.amount || 0);
      }
      if (expenseSortBy === 'amountAsc') {
        return Number(a.amount || 0) - Number(b.amount || 0);
      }
      if (expenseSortBy === 'titleAsc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      const da = toInputDateOnly(a.expenseDate);
      const db = toInputDateOnly(b.expenseDate);
      return db.localeCompare(da);
    });
    return { ...expensesResource.data, items };
  }, [expensesResource.data, expenseSortBy]);

  const categoryChipOptions = useMemo(() => {
    if (!summary) return [];
    return [
      { key: '', label: 'All Expenses', count: summary.totalCount },
      ...summary.byCategory.map((cat) => ({
        key: String(cat.expenseCategoryId),
        label: cat.categoryName,
        count: cat.count,
      })),
    ];
  }, [summary]);

  // Fetch vehicles whenever Vehicle Specific mode is active inside the modal
  useEffect(() => {
    if (!modalOpen || !form.isForVehicle) return;
    void fetchActiveVehicles();
  }, [modalOpen, form.isForVehicle, activeTenantId, fetchActiveVehicles]);

  // Fetch implement assets whenever Implement mode is active inside the modal
  useEffect(() => {
    if (!modalOpen || form.isForVehicle) return;
    void fetchActiveImplements();
  }, [modalOpen, form.isForVehicle, activeTenantId, fetchActiveImplements]);

  // Fetch maintenance records strictly for the selected vehicle
  useEffect(() => {
    if (!modalOpen || !form.isForVehicle || !form.vehicleId) {
      maintReqSeqRef.current += 1;
      setMaintRecords([]);
      setMaintError('');
      setLoadingMaintRecords(false);
      return;
    }

    const numericVehicleId = Number(form.vehicleId);
    if (!Number.isFinite(numericVehicleId) || numericVehicleId <= 0) {
      setMaintRecords([]);
      return;
    }

    void fetchMaintenanceForVehicle(numericVehicleId);
  }, [modalOpen, form.isForVehicle, form.vehicleId, activeTenantId, fetchMaintenanceForVehicle]);

  const handleQuickCreateCategory = async (categoryName: string): Promise<number | undefined> => {
    try {
      const res = await expenseCategoriesService.create({ categoryName });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:exp-categories');
      setCategories((prev) => [...prev, created]);
      toastSuccess(`Expense category "${created.categoryName}" added.`);
      return created.expenseCategoryId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create expense category.'));
      return undefined;
    }
  };

  const openEditModal = (row: ExpenseDto) => {
    notifyEditOpen();
    setEditing(row);
    setForm(mapExpenseToForm(row));
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const handleCancelInline = () => {
    if (saving) return;
    if (!editing) {
      flushOnClose(form);
    }
    setEditing(null);
    setFieldErrors({});
    setFormError('');
    setForm(createDefaultExpenseForm());
    setModalOpen(false);
  };

  const handleDiscardDraft = () => {
    setForm(discardDraft());
    setFieldErrors({});
    setFormError('');
  };

  const clearFieldError = (name: string) => {
    setFieldErrors((prev) => {
      if (!(name in prev)) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    if (formError) setFormError('');
  };

  const handleToggleVehicleMode = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      isForVehicle: checked,
      vehicleId: checked ? prev.vehicleId : '',
      vehicleMaintenanceRecordId: checked ? prev.vehicleMaintenanceRecordId : '',
      implementAssetId: checked ? '' : prev.implementAssetId,
    }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.vehicleId;
      delete next.vehicleMaintenanceRecordId;
      delete next.implementAssetId;
      return next;
    });
    setFormError('');
  };

  const handleVehicleChange = (nextVehicleId: string) => {
    setForm((prev) => ({
      ...prev,
      vehicleId: nextVehicleId,
      // Always clear previously selected maintenance record when vehicle changes
      vehicleMaintenanceRecordId: prev.vehicleId !== nextVehicleId ? '' : prev.vehicleMaintenanceRecordId,
    }));
    clearFieldError('vehicleId');
    clearFieldError('vehicleMaintenanceRecordId');
  };

  const vehicleOptions = useMemo(() => {
    const opts = vehicles.map((v) => ({
      value: v.vehicleId,
      label: formatVehicleOptionLabel(v),
    }));
    // Preserve saved option on edit even if vehicle is outside active page/status
    if (
      editing?.isForVehicle &&
      editing.vehicleId &&
      !vehicles.some((v) => v.vehicleId === editing.vehicleId)
    ) {
      opts.unshift({
        value: editing.vehicleId,
        label: editing.vehicleNumber || `#${editing.vehicleId}`,
      });
    }
    return opts;
  }, [vehicles, editing]);

  const maintenanceOptions = useMemo(() => {
    const opts = maintRecords.map((m) => ({
      value: m.vehicleMaintenanceRecordId,
      label: `#${m.vehicleMaintenanceRecordId} - ${m.maintenanceName || 'Service'} (${m.serviceDate})`,
    }));
    // Preserve saved maintenance record if editing an older entry beyond pageSize=100
    if (
      editing?.isForVehicle &&
      editing.vehicleId &&
      String(editing.vehicleId) === form.vehicleId &&
      editing.vehicleMaintenanceRecordId &&
      !maintRecords.some(
        (m) => m.vehicleMaintenanceRecordId === editing.vehicleMaintenanceRecordId
      )
    ) {
      opts.unshift({
        value: editing.vehicleMaintenanceRecordId,
        label: `#${editing.vehicleMaintenanceRecordId} - ${editing.vehicleNumber || `Vehicle #${editing.vehicleId}`}`,
      });
    }
    return opts;
  }, [maintRecords, editing, form.vehicleId]);

  const implementOptions = useMemo(
    () =>
      implementAssets.map((item) => ({
        value: item.implementAssetId,
        label: formatImplementOptionLabel(item),
      })),
    [implementAssets]
  );

  const validateExpenseForm = (): boolean => {
    const errors: Record<string, string> = {};

    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      errors.title = 'This field is required.';
    } else if (trimmedTitle.length > 150) {
      errors.title = `${t('Must be at most')} 150 ${t('characters.')}`;
    }

    const catNum = Number(form.expenseCategoryId);
    if (!form.expenseCategoryId || Number.isNaN(catNum) || catNum <= 0) {
      errors.expenseCategoryId = 'This field is required.';
    }

    if (!form.expenseDate.trim()) {
      errors.expenseDate = 'This field is required.';
    }

    const amountStr = form.amount.trim();
    if (!amountStr) {
      errors.amount = 'This field is required.';
    } else {
      const amountNum = Number(amountStr);
      if (!Number.isFinite(amountNum) || amountNum < 0.01) {
        errors.amount = `${t('Must be at least')} 0.01.`;
      } else {
        const decErr = validateCurrencyAmount(amountStr);
        if (decErr) errors.amount = decErr;
      }
    }

    if (!form.paymentMode.trim()) {
      errors.paymentMode = 'This field is required.';
    }

    if (form.isForVehicle) {
      const vehNum = Number(form.vehicleId);
      if (!form.vehicleId || Number.isNaN(vehNum) || vehNum <= 0) {
        errors.vehicleId = 'Select an active vehicle for this expense.';
      }
    } else {
      const isEditingExistingGeneral = Boolean(editing && !editing.isForVehicle && !form.implementAssetId);
      if (!isEditingExistingGeneral && !form.implementAssetId) {
        errors.implementAssetId = 'Select an implement asset.';
      }
    }

    if (form.vendorName.trim().length > 150) {
      errors.vendorName = `${t('Must be at most')} 150 ${t('characters.')}`;
    }
    if (form.billNumber.trim().length > 100) {
      errors.billNumber = `${t('Must be at most')} 100 ${t('characters.')}`;
    }
    if (form.description.trim().length > 500) {
      errors.description = `${t('Must be at most')} 500 ${t('characters.')}`;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please fill in all compulsory fields and fix highlighted errors.');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');

    if (!validateExpenseForm()) return;

    // Backend API limitation check:
    // POST /api/expenses & PUT /api/expenses/{id} only support vehicleId and vehicleMaintenanceRecordId.
    // Implement-specific expense associations cannot be persisted yet; do not fake success.
    const isEditingLegacyGeneralExpense = Boolean(
      editing && !editing.isForVehicle && !form.implementAssetId
    );
    if (!form.isForVehicle && !isEditingLegacyGeneralExpense) {
      const unsupportedMsg =
        'Cannot save implement-specific expense: the current backend expense API (/api/expenses) does not support Implement Asset or Implement Maintenance associations yet. Enable "Vehicle Specific Expense" to log a vehicle expense.';
      setFormError(unsupportedMsg);
      toastError(unsupportedMsg);
      return;
    }

    const payload: ExpenseMutationPayload = {
      expenseCategoryId: Number(form.expenseCategoryId),
      isForVehicle: form.isForVehicle,
      vehicleId: form.isForVehicle && form.vehicleId ? Number(form.vehicleId) : null,
      vehicleMaintenanceRecordId:
        form.isForVehicle && form.vehicleMaintenanceRecordId
          ? Number(form.vehicleMaintenanceRecordId)
          : null,
      expenseDate: toApiDateOnly(form.expenseDate) ?? form.expenseDate,
      title: form.title.trim(),
      amount: Number(form.amount),
      paymentMode: form.paymentMode,
      vendorName: form.vendorName.trim() || null,
      billNumber: form.billNumber.trim() || null,
      description: form.description.trim() || null,
    };

    setSaving(true);
    try {
      if (editing) {
        const res = await expensesService.update(editing.expenseId, payload);
        toastSuccess(res.message || 'Updated successfully.');
        setEditing(null);
        setForm(createDefaultExpenseForm());
        setModalOpen(false);
      } else {
        const res = await expensesService.create(payload);
        toastSuccess(res.message || 'Created successfully.');
        clearDraft();
        setForm(createDefaultExpenseForm());
        setModalOpen(false);
      }
      expensesResource.refresh();
      void loadSummaryAndCategories();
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
      const res = await expensesService.remove(deleting.expenseId);
      toastSuccess(res.message || 'Deleted successfully.');
      setDeleting(null);
      expensesResource.refresh();
      void loadSummaryAndCategories();
    } catch (err) {
      toastError(extractErrorMessage(err, 'Failed to delete record.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <ModuleHeaderBar
        title="Expenses"
        icon={<Receipt className="w-6 h-6" />}
        action={
          tab === 'expenses' && allowCreateExpense ? (
            <Button
              size="sm"
              pill
              onClick={() => {
                setEditing(null);
                setForm(getInitialCreateState());
                setFieldErrors({});
                setFormError('');
                setModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              {t('Record Expense')}
              {hasSavedDraft && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] leading-none rounded border border-current opacity-90">
                  Draft
                </span>
              )}
            </Button>
          ) : undefined
        }
      />

      <div className="bg-surface border border-line rounded-xl px-4 pt-2 shadow-card">
        <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />
      </div>

      {tab === 'expenses' && (
        <div className="space-y-4">
          {summary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <StatCard
                label="Total Expenses"
                value={formatCurrency(summary.totalAmount)}
                icon={<Receipt className="w-4 h-4" />}
                accent="warning"
                active={!filterCategoryId && !filterIsForVehicle}
                onClick={() => {
                  setFilterCategoryId('');
                  setFilterIsForVehicle('');
                }}
                subtext={
                  <>
                    {summary.totalCount} {t('total vouchers')}
                  </>
                }
              />
              <StatCard
                label="This Month"
                value={formatCurrency(expenseKpis.thisMonthTotal)}
                icon={<Calendar className="w-4 h-4" />}
                accent="danger"
                subtext={
                  <>
                    {expenseKpis.thisMonthCount} {t('vouchers this month')}
                  </>
                }
              />
              <StatCard
                label="Vehicle Expenses"
                value={formatCurrency(expenseKpis.vehicleTotal)}
                icon={<Truck className="w-4 h-4" />}
                accent="blue"
                active={filterIsForVehicle === 'true'}
                onClick={() =>
                  setFilterIsForVehicle((prev) => (prev === 'true' ? '' : 'true'))
                }
                subtext={
                  <>
                    {expenseKpis.vehicleCount} {t('vehicle vouchers')}
                  </>
                }
              />
              <StatCard
                label="Top Spend Category"
                value={summary.byCategory[0]?.categoryName ? t(summary.byCategory[0].categoryName) : t('N/A')}
                icon={<Wallet className="w-4 h-4" />}
                accent="emerald"
                active={Boolean(
                  summary.byCategory[0] &&
                    filterCategoryId === String(summary.byCategory[0].expenseCategoryId)
                )}
                onClick={() => {
                  const topCat = summary.byCategory[0];
                  if (!topCat) return;
                  const topId = String(topCat.expenseCategoryId);
                  setFilterCategoryId((prev) => (prev === topId ? '' : topId));
                }}
                subtext={
                  summary.byCategory[0]
                    ? formatCurrency(summary.byCategory[0].totalAmount)
                    : `${categories.filter((c) => c.isActive).length} ${t('Active')}`
                }
              />
            </div>
          )}

          <FilterToolbarCard
            search={expensesResource.search}
            searchPlaceholder="Search title, vendor, category, or vehicle..."
            onSearchChange={expensesResource.handleSearchChange}
            categoryChips={categoryChipOptions}
            activeCategoryKey={filterCategoryId}
            onCategoryChange={setFilterCategoryId}
            sortValue={expenseSortBy}
            onSortChange={setExpenseSortBy}
            sortOptions={[
              { value: 'dateDesc', label: 'Date (Newest)' },
              { value: 'amountDesc', label: 'Amount: High to Low' },
              { value: 'amountAsc', label: 'Amount: Low to High' },
              { value: 'titleAsc', label: 'Title (A–Z)' },
            ]}
            activeFilterCount={activeExpenseFilterCount}
            onClearFilters={clearExpenseFilters}
            filterSlots={[
              {
                key: 'vehicle',
                label: 'Vehicle',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Vehicles"
                    value={filterVehicleId}
                    onChange={(e) => setFilterVehicleId(e.target.value)}
                    options={allVehiclesLookup.map((v) => ({
                      value: v.vehicleId,
                      label: formatVehicleOptionLabel(v),
                    }))}
                  />
                ),
              },
              {
                key: 'paymentMode',
                label: 'Payment Mode',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Modes"
                    value={filterPaymentMode}
                    onChange={(e) => setFilterPaymentMode(e.target.value)}
                    options={PAYMENT_MODE_OPTIONS}
                  />
                ),
              },
              {
                key: 'scope',
                label: 'Scope',
                node: (
                  <Select
                    compact
                    pill
                    clearable
                    placeholder="All Scopes"
                    value={filterIsForVehicle}
                    onChange={(e) => setFilterIsForVehicle(e.target.value)}
                    options={[
                      { value: 'true', label: 'Vehicle Specific' },
                      { value: 'false', label: 'General' },
                    ]}
                  />
                ),
              },
              {
                key: 'fromDate',
                label: 'From Date',
                node: (
                  <DatePicker
                    compact
                    pill
                    clearable
                    placeholder="From Date"
                    value={filterFromDate}
                    onChange={setFilterFromDate}
                  />
                ),
              },
              {
                key: 'toDate',
                label: 'To Date',
                node: (
                  <DatePicker
                    compact
                    pill
                    clearable
                    placeholder="To Date"
                    value={filterToDate}
                    onChange={setFilterToDate}
                  />
                ),
              },
            ]}
            onExport={() =>
              exportRowsToCsv('trams-expenses', sortedExpensesData?.items ?? [], [
                { header: 'Title', value: (r) => r.title },
                { header: 'Category', value: (r) => r.categoryName || `#${r.expenseCategoryId}` },
                { header: 'Scope', value: (r) => (r.isForVehicle ? r.vehicleNumber || 'Vehicle' : 'General') },
                { header: 'Date', value: (r) => r.expenseDate },
                { header: 'Payment Mode', value: (r) => r.paymentMode },
                { header: 'Vendor', value: (r) => r.vendorName || '' },
                { header: 'Bill Number', value: (r) => r.billNumber || '' },
                { header: 'Amount', value: (r) => r.amount },
                { header: 'Description', value: (r) => r.description || '' },
              ])
            }
            exportDisabled={(sortedExpensesData?.items?.length ?? 0) === 0}
          />

          <DataTable<ExpenseDto>
            variant="standalone"
            hideToolbar
            selectedRowKey={editing?.expenseId ?? null}
            data={sortedExpensesData}
            rowKey={(r) => r.expenseId}
            loading={expensesResource.loading}
            pageNumber={expensesResource.pageNumber}
            pageSize={expensesResource.pageSize}
            search={expensesResource.search}
            onSearchChange={expensesResource.handleSearchChange}
            onPageChange={expensesResource.setPageNumber}
            onPageSizeChange={expensesResource.handlePageSizeChange}
            onEdit={allowEditExpense ? openEditModal : undefined}
            onDelete={canAction('expenses', 'Delete') ? (row) => setDeleting(row) : undefined}
            columns={[
              { key: 'title', header: 'Title', render: (r) => <span className="font-medium text-ink">{r.title}</span> },
              { key: 'cat', header: 'Category', render: (r) => <Badge color="blue">{r.categoryName || `#${r.expenseCategoryId}`}</Badge> },
              {
                key: 'veh',
                header: 'Scope',
                render: (r) =>
                  r.isForVehicle ? (
                    <Badge color="amber">{r.vehicleNumber || 'Vehicle'}</Badge>
                  ) : (
                    <Badge color="slate">General</Badge>
                  ),
              },
              { key: 'date', header: 'Date', render: (r) => r.expenseDate },
              { key: 'mode', header: 'Mode', render: (r) => r.paymentMode },
              { key: 'vendor', header: 'Vendor / Bill', render: (r) => [r.vendorName, r.billNumber].filter(Boolean).join(' • ') || '-' },
              { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-danger-text tabular-nums">{formatCurrency(r.amount)}</span> },
            ]}
          />

          <Modal
            isOpen={modalOpen}
            onClose={handleCancelInline}
            closeOnBackdropClick={!saving}
            title={editing ? t('Edit Expense') : t('Record Expense')}
            subtitle={t('* Compulsory fields')}
            size="lg"
            isLoading={saving}
            loadingLabel={editing ? t('Saving changes...') : t('Creating record...')}
            footer={
              <>
                <Button variant="secondary" onClick={handleCancelInline} disabled={saving} className="w-full sm:w-auto">
                  {t('Cancel')}
                </Button>
                <Button type="submit" form="trams-expense-form" isLoading={saving} className="w-full sm:w-auto">
                  {editing ? t('Save Changes') : t('Submit')}
                </Button>
              </>
            }
          >
            <form id="trams-expense-form" noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                    {!editing && (
                      <DraftNoticeBanner
                        visible={draftRestored}
                        onDiscard={handleDiscardDraft}
                        disabled={saving}
                      />
                    )}
                    {formError && <Alert type="error" message={formError} />}

                    <Input
                      id="expense-title"
                      label="Expense Title"
                      required
                      maxLength={150}
                      placeholder="e.g. Diesel Refill - 50L"
                      error={fieldErrors.title}
                      value={form.title}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, title: e.target.value }));
                        clearFieldError('title');
                      }}
                    />

                    <Select
                      id="expense-category"
                      label="Category"
                      required
                      searchable
                      clearable={false}
                      placeholder={t('Search or type new category...')}
                      error={fieldErrors.expenseCategoryId}
                      value={form.expenseCategoryId}
                      options={categories.map((c) => ({
                        value: c.expenseCategoryId,
                        label: c.categoryName,
                      }))}
                      onCreateOption={handleQuickCreateCategory}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, expenseCategoryId: e.target.value }));
                        clearFieldError('expenseCategoryId');
                      }}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <DatePicker
                        id="expense-date"
                        label="Expense Date"
                        required
                        error={fieldErrors.expenseDate}
                        value={form.expenseDate}
                        onChange={(nextIso) => {
                          setForm((prev) => ({ ...prev, expenseDate: nextIso }));
                          clearFieldError('expenseDate');
                        }}
                      />
                      <Input
                        id="expense-amount"
                        label="Amount"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={0.01}
                        required
                        placeholder="e.g. 1500.00"
                        error={fieldErrors.amount}
                        value={form.amount}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, amount: e.target.value }));
                          clearFieldError('amount');
                        }}
                      />
                    </div>

                    <Select
                      id="expense-payment-mode"
                      label="Payment Mode"
                      required
                      searchable
                      clearable={false}
                      error={fieldErrors.paymentMode}
                      value={form.paymentMode}
                      options={PAYMENT_MODE_OPTIONS}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, paymentMode: e.target.value }));
                        clearFieldError('paymentMode');
                      }}
                    />

                    <label
                      htmlFor="expense-is-for-vehicle"
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                        form.isForVehicle
                          ? 'bg-accent-soft border-accent-border'
                          : 'bg-elevated border-line hover:border-line-strong'
                      }`}
                    >
                      <input
                        id="expense-is-for-vehicle"
                        type="checkbox"
                        checked={form.isForVehicle}
                        onChange={(e) => handleToggleVehicleMode(e.target.checked)}
                        className="mt-0.5 w-4 h-4 shrink-0 rounded border-line-strong bg-surface accent-accent focus:ring-accent/40"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-heading">
                            {t('Vehicle Specific Expense')}
                          </span>
                          <Badge color={form.isForVehicle ? 'blue' : 'slate'}>
                            {form.isForVehicle ? t('Vehicle & Maintenance') : t('Implement Mode')}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                          {form.isForVehicle
                            ? t('Checked: Link this expense to an active vehicle and an optional maintenance record.')
                            : t('Unchecked: Switch to implement asset association instead of a vehicle.')}
                        </p>
                      </div>
                    </label>

                    {form.isForVehicle ? (
                      <div className="space-y-3">
                        <div className="min-w-0 space-y-1.5">
                          <Select
                            id="expense-vehicle"
                            label="Vehicle"
                            required
                            searchable
                            clearable
                            disabled={loadingVehicles}
                            placeholder={
                              loadingVehicles ? t('Loading vehicles...') : t('Select Vehicle')
                            }
                            error={fieldErrors.vehicleId}
                            value={form.vehicleId}
                            options={vehicleOptions}
                            onChange={(e) => handleVehicleChange(e.target.value)}
                          />
                          {loadingVehicles && (
                            <p className="flex items-center gap-1.5 text-[11px] text-secondary">
                              <Loader2 className="w-3 h-3 animate-spin text-accent-text shrink-0" />
                              <span>{t('Fetching active vehicles...')}</span>
                            </p>
                          )}
                          {!loadingVehicles && vehiclesError && (
                            <div className="flex items-center justify-between gap-2 text-[11px] text-danger-text">
                              <span>{vehiclesError}</span>
                              <button
                                type="button"
                                onClick={() => void fetchActiveVehicles()}
                                className="inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
                              >
                                <RefreshCw className="w-3 h-3" />
                                {t('Retry')}
                              </button>
                            </div>
                          )}
                          {!loadingVehicles && !vehiclesError && vehicleOptions.length === 0 && (
                            <p className="flex items-center gap-1.5 text-[11px] text-secondary">
                              <Truck className="w-3 h-3 shrink-0" />
                              <span>{t('No active vehicles found for this organization.')}</span>
                            </p>
                          )}
                        </div>

                        <div className="min-w-0 space-y-1.5">
                          <Select
                            id="expense-vehicle-maintenance"
                            label="Maintenance Record (Optional)"
                            searchable
                            clearable
                            disabled={!form.vehicleId || loadingMaintRecords}
                            placeholder={
                              !form.vehicleId
                                ? t('Select a vehicle first...')
                                : loadingMaintRecords
                                  ? t('Loading maintenance records...')
                                  : maintenanceOptions.length === 0
                                    ? t('No maintenance records found')
                                    : t('Select Maintenance Record (Optional)')
                            }
                            error={fieldErrors.vehicleMaintenanceRecordId}
                            value={form.vehicleMaintenanceRecordId}
                            options={maintenanceOptions}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                vehicleMaintenanceRecordId: e.target.value,
                              }));
                              clearFieldError('vehicleMaintenanceRecordId');
                            }}
                          />
                          {loadingMaintRecords && (
                            <p className="flex items-center gap-1.5 text-[11px] text-secondary">
                              <Loader2 className="w-3 h-3 animate-spin text-accent-text shrink-0" />
                              <span>{t('Fetching maintenance records for selected vehicle...')}</span>
                            </p>
                          )}
                          {!loadingMaintRecords && maintError && (
                            <div className="flex items-center justify-between gap-2 text-[11px] text-danger-text">
                              <span>{maintError}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  form.vehicleId && void fetchMaintenanceForVehicle(Number(form.vehicleId))
                                }
                                className="inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
                              >
                                <RefreshCw className="w-3 h-3" />
                                {t('Retry')}
                              </button>
                            </div>
                          )}
                          {!loadingMaintRecords &&
                            !maintError &&
                            Boolean(form.vehicleId) &&
                            maintenanceOptions.length === 0 && (
                              <p className="flex items-center gap-1.5 text-[11px] text-secondary">
                                <Wrench className="w-3 h-3 shrink-0" />
                                <span>{t('No maintenance records found for the selected vehicle.')}</span>
                              </p>
                            )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="min-w-0 space-y-1.5">
                          <Select
                            id="expense-implement-asset"
                            label="Implement Asset"
                            required={!editing || editing.isForVehicle}
                            searchable
                            clearable
                            disabled={loadingImplements}
                            placeholder={
                              loadingImplements
                                ? t('Loading implement assets...')
                                : implementOptions.length === 0
                                  ? t('No active implement assets found')
                                  : t('Select Implement Asset')
                            }
                            error={fieldErrors.implementAssetId}
                            value={form.implementAssetId}
                            options={implementOptions}
                            onChange={(e) => {
                              setForm((prev) => ({ ...prev, implementAssetId: e.target.value }));
                              clearFieldError('implementAssetId');
                            }}
                          />
                          {!loadingImplements && implementsError && (
                            <div className="flex items-center justify-between gap-2 text-[11px] text-danger-text">
                              <span>{implementsError}</span>
                              <button
                                type="button"
                                onClick={() => void fetchActiveImplements()}
                                className="inline-flex items-center gap-1 font-semibold hover:underline shrink-0"
                              >
                                <RefreshCw className="w-3 h-3" />
                                {t('Retry')}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="rounded-lg border border-line bg-elevated px-3 py-2 text-xs text-secondary flex items-start gap-2">
                          <Info className="w-3.5 h-3.5 text-accent-text shrink-0 mt-0.5" />
                          <span>{t('The backend does not expose implement maintenance records yet. No implement maintenance dropdown is available.')}</span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        id="expense-vendor"
                        label="Vendor Name"
                        maxLength={150}
                        placeholder="e.g. IndianOil Fuel Station"
                        error={fieldErrors.vendorName}
                        value={form.vendorName}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, vendorName: e.target.value }));
                          clearFieldError('vendorName');
                        }}
                      />
                      <Input
                        id="expense-bill-number"
                        label="Bill / Invoice No."
                        maxLength={100}
                        autoCapitalize="characters"
                        placeholder="e.g. INV-2026-001"
                        error={fieldErrors.billNumber}
                        value={form.billNumber}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            billNumber: formatUpperCodeInput(e.target.value, false),
                          }));
                          clearFieldError('billNumber');
                        }}
                      />
                    </div>

                    <Textarea
                      id="expense-description"
                      label="Description"
                      maxLength={500}
                      placeholder="e.g. Filled full tank prior to site dispatch"
                      error={fieldErrors.description}
                      value={form.description}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, description: e.target.value }));
                        clearFieldError('description');
                      }}
                    />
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
      )}

      {tab === 'categories' && (
        <CrudPanel<ExpenseCategoryDto>
          title="Expense Categories"
          headerIcon={<Tag className="w-5 h-5" />}
          addLabel="Add Category"
          service={expenseCategoriesService}
          rowKey={(r) => r.expenseCategoryId}
          canCreate={canAction('expense_categories', 'Create')}
          canEdit={canAction('expense_categories', 'Edit')}
          canDelete={canAction('expense_categories', 'Delete')}
          cacheInvalidatePrefix="lookup:exp-categories"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => isDeveloper || r.tenantId !== 0}
          canDeleteRow={(r) => isDeveloper || r.tenantId !== 0}
          onSaved={() => void loadSummaryAndCategories()}
          statusFilter={{
            variant: 'segmented',
            includeCounts: true,
            getKey: (r) => (r.isActive ? 'active' : 'inactive'),
            pills: [
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'inactive', label: 'Inactive' },
            ],
          }}
          sortOptions={[
            {
              value: 'nameAsc',
              label: 'Name (A–Z)',
              compare: (a, b) => (a.categoryName || '').localeCompare(b.categoryName || ''),
            },
          ]}
          csvFilename="trams-expense-categories"
          csvColumns={[
            { header: 'Category Name', value: (r) => r.categoryName },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Description', value: (r) => r.description || '' },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            { key: 'name', header: 'Category Name', render: (r) => <span className="font-medium text-ink">{r.categoryName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => <Badge color={r.tenantId === 0 ? 'blue' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'categoryName', label: 'Category Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Fuel / Spare Parts' },
            { name: 'isActive', label: 'Active', type: 'checkbox', hideOnCreate: true, defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Daily diesel, grease, and replacement parts' },
          ]}
        />
      )}
    </div>
  );
};
