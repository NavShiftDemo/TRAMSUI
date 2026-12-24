import React, { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Calendar,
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
  RecordDetailModal,
  TableImageThumb,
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
  formatDateTime,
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
  linkToAsset: boolean;
  assetType: 'vehicle' | 'implement';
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
    // Vehicle/Implement association is optional unless the checkbox is ticked
    linkToAsset: false,
    assetType: 'vehicle',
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
  'linkToAsset',
  'assetType',
  'vehicleId',
  'vehicleMaintenanceRecordId',
  'implementAssetId',
  'vendorName',
  'billNumber',
  'description',
];

function mapExpenseToForm(row: ExpenseDto): ExpenseFormState {
  const hasVehicle = Boolean(row.isForVehicle || row.vehicleId);
  const hasImplement = Boolean(!hasVehicle && row.implementAssetId);
  return {
    title: row.title || '',
    expenseCategoryId: row.expenseCategoryId ? String(row.expenseCategoryId) : '',
    expenseDate: toInputDateOnly(row.expenseDate) || todayInputDate(),
    amount: row.amount !== undefined && row.amount !== null ? String(row.amount) : '',
    paymentMode: row.paymentMode || 'Cash',
    linkToAsset: hasVehicle || hasImplement,
    assetType: hasImplement ? 'implement' : 'vehicle',
    vehicleId: hasVehicle && row.vehicleId ? String(row.vehicleId) : '',
    vehicleMaintenanceRecordId:
      hasVehicle && row.vehicleMaintenanceRecordId ? String(row.vehicleMaintenanceRecordId) : '',
    implementAssetId: hasImplement && row.implementAssetId ? String(row.implementAssetId) : '',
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
      { key: 'expenses', label: 'Expenses', menuKey: 'expenses', icon: <Receipt className="w-4 h-4" /> },
      { key: 'categories', label: 'Expense Categories', menuKey: 'expense_categories', icon: <Tag className="w-4 h-4" /> },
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
  const allowDeleteExpense = canAction('expenses', 'Delete');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseDto | null>(null);
  const [inspectingExpense, setInspectingExpense] = useState<ExpenseDto | null>(null);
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

  // Implement Asset lookup state (when checkbox is ticked and Implement option is selected)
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

  const expenseFilterMountedRef = useRef(false);
  useEffect(() => {
    if (!expenseFilterMountedRef.current) {
      expenseFilterMountedRef.current = true;
      return;
    }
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

  // Fetch vehicles whenever Vehicle option is active inside the modal
  useEffect(() => {
    if (!modalOpen || !form.linkToAsset || form.assetType !== 'vehicle') return;
    void fetchActiveVehicles();
  }, [modalOpen, form.linkToAsset, form.assetType, activeTenantId, fetchActiveVehicles]);

  // Fetch implement assets whenever Implement option is active inside the modal
  useEffect(() => {
    if (!modalOpen || !form.linkToAsset || form.assetType !== 'implement') return;
    void fetchActiveImplements();
  }, [modalOpen, form.linkToAsset, form.assetType, activeTenantId, fetchActiveImplements]);

  // Fetch maintenance records strictly for the selected vehicle
  useEffect(() => {
    if (!modalOpen || !form.linkToAsset || form.assetType !== 'vehicle' || !form.vehicleId) {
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
  }, [modalOpen, form.linkToAsset, form.assetType, form.vehicleId, activeTenantId, fetchMaintenanceForVehicle]);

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

  const handleToggleAssetLink = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      linkToAsset: checked,
      vehicleId: checked ? prev.vehicleId : '',
      vehicleMaintenanceRecordId: checked ? prev.vehicleMaintenanceRecordId : '',
      implementAssetId: checked ? prev.implementAssetId : '',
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

  const handleSelectAssetType = (nextType: 'vehicle' | 'implement') => {
    setForm((prev) => ({
      ...prev,
      assetType: nextType,
      vehicleId: nextType === 'vehicle' ? prev.vehicleId : '',
      vehicleMaintenanceRecordId: nextType === 'vehicle' ? prev.vehicleMaintenanceRecordId : '',
      implementAssetId: nextType === 'implement' ? prev.implementAssetId : '',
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

  const implementOptions = useMemo(() => {
    const opts = implementAssets.map((item) => ({
      value: item.implementAssetId,
      label: formatImplementOptionLabel(item),
    }));
    if (
      editing &&
      !editing.isForVehicle &&
      editing.implementAssetId &&
      !implementAssets.some((i) => i.implementAssetId === editing.implementAssetId)
    ) {
      opts.unshift({
        value: editing.implementAssetId,
        label: editing.implementCode
          ? `${editing.implementCode}${editing.implementName ? ` - ${editing.implementName}` : ''}`
          : `#${editing.implementAssetId}`,
      });
    }
    return opts;
  }, [implementAssets, editing]);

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

    if (form.linkToAsset) {
      if (form.assetType === 'vehicle') {
        const vehNum = Number(form.vehicleId);
        if (!form.vehicleId || Number.isNaN(vehNum) || vehNum <= 0) {
          errors.vehicleId = 'Select an active vehicle for this expense.';
        }
      } else {
        const impNum = Number(form.implementAssetId);
        if (!form.implementAssetId || Number.isNaN(impNum) || impNum <= 0) {
          errors.implementAssetId = 'Select an implement asset for this expense.';
        }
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

    const isForVehicle = form.linkToAsset && form.assetType === 'vehicle';
    const isForImplement = form.linkToAsset && form.assetType === 'implement';

    const payload: ExpenseMutationPayload = {
      expenseCategoryId: Number(form.expenseCategoryId),
      isForVehicle,
      vehicleId: isForVehicle && form.vehicleId ? Number(form.vehicleId) : null,
      implementAssetId: isForImplement && form.implementAssetId ? Number(form.implementAssetId) : null,
      vehicleMaintenanceRecordId:
        isForVehicle && form.vehicleMaintenanceRecordId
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

  const recordExpenseButton = allowCreateExpense ? (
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
  ) : null;

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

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
                value={summary.byCategory[0]?.categoryName || t('N/A')}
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
                    translateOptions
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
                    translateOptions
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
              exportRowsToCsv(
                'trams-expenses',
                sortedExpensesData?.items ?? [],
                [
                  { header: 'Title', value: (r) => r.title },
                  { header: 'Category', value: (r) => r.categoryName || `#${r.expenseCategoryId}` },
                  {
                    header: 'Scope',
                    value: (r) =>
                      r.isForVehicle
                        ? r.vehicleNumber || 'Vehicle'
                        : r.implementAssetId
                          ? r.implementCode || `Implement #${r.implementAssetId}`
                          : 'General',
                  },
                  { header: 'Date', value: (r) => r.expenseDate },
                  { header: 'Payment Mode', value: (r) => r.paymentMode },
                  { header: 'Vendor', value: (r) => r.vendorName || '' },
                  { header: 'Bill Number', value: (r) => r.billNumber || '' },
                  { header: 'Amount', value: (r) => r.amount },
                  { header: 'Description', value: (r) => r.description || '' },
                ],
                {
                  startNumber:
                    (Math.max(1, expensesResource.pageNumber) - 1) * expensesResource.pageSize + 1,
                }
              )
            }
            exportDisabled={(sortedExpensesData?.items?.length ?? 0) === 0}
            primaryAction={recordExpenseButton}
          />

          <DataTable<ExpenseDto>
            variant="standalone"
            hideToolbar
            selectedRowKey={inspectingExpense?.expenseId ?? editing?.expenseId ?? null}
            onRowClick={(row) => setInspectingExpense(row)}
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
            onDelete={allowDeleteExpense ? (row) => setDeleting(row) : undefined}
            columns={[
              {
                key: 'title',
                header: 'Title',
                render: (r) => (
                  <div className="flex items-center gap-2">
                    <TableImageThumb images={[{ label: 'Bill / Receipt Image', url: r.billImageUrl }]} />
                    <span className="font-medium text-ink">{r.title}</span>
                  </div>
                ),
              },
              { key: 'cat', header: 'Category', render: (r) => <Badge color="blue">{r.categoryName || `#${r.expenseCategoryId}`}</Badge> },
              {
                key: 'veh',
                header: 'Scope',
                render: (r) =>
                  r.isForVehicle ? (
                    <Badge color="amber">{r.vehicleNumber || t('Vehicle')}</Badge>
                  ) : r.implementAssetId ? (
                    <Badge color="blue">
                      {r.implementCode
                        ? r.implementName
                          ? `${r.implementCode} - ${r.implementName}`
                          : r.implementCode
                        : `${t('Implement')} #${r.implementAssetId}`}
                    </Badge>
                  ) : (
                    <Badge translate color="slate">General</Badge>
                  ),
              },
              { key: 'date', header: 'Date', render: (r) => r.expenseDate },
              { key: 'mode', header: 'Mode', render: (r) => t(r.paymentMode) },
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
                      htmlFor="expense-link-to-asset"
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                        form.linkToAsset
                          ? 'bg-accent-soft border-accent-border'
                          : 'bg-elevated border-line hover:border-line-strong'
                      }`}
                    >
                      <input
                        id="expense-link-to-asset"
                        type="checkbox"
                        checked={form.linkToAsset}
                        onChange={(e) => handleToggleAssetLink(e.target.checked)}
                        className="mt-0.5 w-4 h-4 shrink-0 rounded border-line-strong bg-surface accent-accent focus:ring-accent/40"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-heading">
                            {t('Vehicle / Implement Specific Expense')}
                          </span>
                          <Badge color={form.linkToAsset ? 'blue' : 'slate'}>
                            {form.linkToAsset
                              ? form.assetType === 'implement'
                                ? t('Implement')
                                : t('Vehicle')
                              : t('General Expense')}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                          {form.linkToAsset
                            ? t('Checked: Choose either Vehicle or Implement Asset for this expense.')
                            : t('Optional: Leave unchecked for general expenses without linking a vehicle or implement.')}
                        </p>
                      </div>
                    </label>

                    {form.linkToAsset && (
                      <div className="space-y-3 rounded-xl border border-line bg-elevated/60 p-3">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                            {t('Expense For')}
                            <span className="text-danger-text font-bold text-sm leading-none ml-0.5" title={t('Required')} aria-hidden="true">
                              *
                            </span>
                          </span>
                          <div
                            role="radiogroup"
                            aria-label={t('Expense For')}
                            className="grid grid-cols-2 gap-1.5 p-1 bg-subtle rounded-xl border border-line"
                          >
                            {(
                              [
                                { value: 'vehicle', label: 'Vehicle' },
                                { value: 'implement', label: 'Implement' },
                              ] as const
                            ).map((opt) => {
                              const active = form.assetType === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => handleSelectAssetType(opt.value)}
                                  className={`min-h-[36px] px-3 py-1.5 text-xs rounded-lg transition-all flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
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
                        </div>

                        {form.assetType === 'vehicle' ? (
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
                          <div className="min-w-0 space-y-1.5">
                            <Select
                              id="expense-implement-asset"
                              label="Implement Asset"
                              required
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
                        )}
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

          <RecordDetailModal
            isOpen={Boolean(inspectingExpense)}
            onClose={() => setInspectingExpense(null)}
            title="Expense Details"
            profile={
              inspectingExpense
                ? {
                    modalTitle: 'Expense Details',
                    initials: (inspectingExpense.categoryName || inspectingExpense.title || 'EX')
                      .slice(0, 2)
                      .toUpperCase(),
                    title: inspectingExpense.title,
                    subtitle: inspectingExpense.categoryName || `#${inspectingExpense.expenseCategoryId}`,
                    statusText: formatCurrency(inspectingExpense.amount),
                    statusColor: 'amber',
                    metaChips: [
                      { label: inspectingExpense.expenseDate, icon: <Calendar className="w-3 h-3 text-secondary" /> },
                      { label: inspectingExpense.paymentMode, icon: <Wallet className="w-3 h-3 text-secondary" /> },
                    ],
                    sections: [
                      {
                        title: 'Voucher & Asset Scope',
                        icon: <Receipt className="w-4 h-4" />,
                        fields: [
                          { label: 'Category', value: inspectingExpense.categoryName || `#${inspectingExpense.expenseCategoryId}` },
                          {
                            label: 'Scope',
                            value: inspectingExpense.isForVehicle
                              ? inspectingExpense.vehicleNumber || 'Vehicle'
                              : inspectingExpense.implementAssetId
                                ? inspectingExpense.implementCode
                                  ? inspectingExpense.implementName
                                    ? `${inspectingExpense.implementCode} - ${inspectingExpense.implementName}`
                                    : inspectingExpense.implementCode
                                  : `Implement #${inspectingExpense.implementAssetId}`
                                : 'General',
                          },
                          { label: 'Date', value: inspectingExpense.expenseDate },
                          { label: 'Payment Mode', value: inspectingExpense.paymentMode },
                          {
                            label: 'Amount',
                            value: (
                              <span className="text-danger-text font-semibold">
                                {formatCurrency(inspectingExpense.amount)}
                              </span>
                            ),
                          },
                        ],
                      },
                      {
                        title: 'Vendor & Billing',
                        icon: <Wrench className="w-4 h-4" />,
                        fields: [
                          { label: 'Vendor Name', value: inspectingExpense.vendorName || '-' },
                          { label: 'Bill Number', value: inspectingExpense.billNumber || '-' },
                          {
                            label: 'Maintenance Record',
                            value: inspectingExpense.vehicleMaintenanceRecordId
                              ? `#${inspectingExpense.vehicleMaintenanceRecordId}`
                              : '-',
                          },
                          { label: 'Created', value: formatDateTime(inspectingExpense.createdAt) },
                        ],
                        note: inspectingExpense.description || undefined,
                      },
                    ],
                    images: [{ label: 'Bill / Receipt Image', url: inspectingExpense.billImageUrl }],
                  }
                : null
            }
            canEdit={allowEditExpense}
            onEdit={() => {
              if (!inspectingExpense) return;
              const target = inspectingExpense;
              setInspectingExpense(null);
              openEditModal(target);
            }}
            canDelete={allowDeleteExpense}
            onDelete={() => {
              if (!inspectingExpense) return;
              const target = inspectingExpense;
              setInspectingExpense(null);
              setDeleting(target);
            }}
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
          getDetailProfile={(cat) => ({
            modalTitle: 'Expense Category Details',
            initials: (cat.categoryName || 'EC').slice(0, 2).toUpperCase(),
            title: cat.categoryName,
            subtitle: t('Expense Classification'),
            statusText: cat.isActive ? 'Active' : 'Inactive',
            statusColor: cat.isActive ? 'green' : 'red',
            metaChips: [
              {
                label: cat.tenantId === 0 ? 'All Tenants' : 'Organization',
                icon: <Tag className="w-3 h-3 text-secondary" />,
              },
            ],
            sections: [
              {
                title: 'Category Information',
                icon: <Tag className="w-4 h-4" />,
                fields: [
                  { label: 'Category Name', value: cat.categoryName },
                  {
                    label: 'Scope',
                    value: (
                      <Badge translate color={cat.tenantId === 0 ? 'blue' : 'slate'}>
                        {cat.tenantId === 0 ? 'All Tenants' : 'Organization'}
                      </Badge>
                    ),
                  },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={cat.isActive ? 'green' : 'red'}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                  { label: 'Created', value: formatDateTime(cat.createdAt) },
                ],
                note: cat.description || undefined,
              },
            ],
          })}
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
            { key: 'scope', header: 'Scope', render: (r) => <Badge translate color={r.tenantId === 0 ? 'blue' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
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
