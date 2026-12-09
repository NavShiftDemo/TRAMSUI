import React, { useCallback, useEffect, useState } from 'react';
import { Receipt, Wallet } from 'lucide-react';
import { CrudPanel } from '@/components/common';
import { Badge, StatCard, Tabs } from '@/components/ui';
import {
  expenseCategoriesService,
  expensesService,
  maintenanceRecordsService,
  vehiclesService,
} from '@/services/modules.service';
import {
  ExpenseCategoryDto,
  ExpenseDto,
  ExpenseSummaryDto,
  VehicleDto,
  VehicleMaintenanceRecordDto,
} from '@/types';
import { useAuth, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatCurrency,
  formatUpperCodeInput,
  formatVehicleOptionLabel,
  todayInputDate,
  validateCurrencyAmount,
} from '@/utils';

export const ExpensesPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { t } = useTranslation();
  const isDeveloper = hasRole('Developer');
  const [tab, setTab] = useState('expenses');
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [categories, setCategories] = useState<ExpenseCategoryDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [maintRecords, setMaintRecords] = useState<VehicleMaintenanceRecordDto[]>([]);
  const [summary, setSummary] = useState<ExpenseSummaryDto | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [cats, vehs, mrs, sum] = await Promise.all([
        getOrFetch('lookup:exp-categories', () => expenseCategoriesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:maint-records', () => maintenanceRecordsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        expensesService.getSummary(),
      ]);
      setCategories(cats);
      setVehicles(vehs);
      setMaintRecords(mrs);
      setSummary(sum);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load expense lookups.'));
    }
  }, [getOrFetch, toastError]);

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

  useEffect(() => {
    void loadData();
  }, [loadData, tab]);

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            label="Total Expenses"
            value={formatCurrency(summary.totalAmount)}
            icon={<Receipt className="w-5 h-5" />}
            accent="danger"
            subtext={
              <>
                {summary.totalCount} {t('total vouchers')}
              </>
            }
          />
          <StatCard
            label="Top Spend Category"
            value={summary.byCategory[0]?.categoryName ? t(summary.byCategory[0].categoryName) : 'N/A'}
            icon={<Wallet className="w-5 h-5" />}
            accent="warning"
            subtext={summary.byCategory[0] ? formatCurrency(summary.byCategory[0].totalAmount) : 'No spend recorded'}
          />
          <div className="sm:col-span-2 lg:col-span-1">
            <StatCard
              label="Active Categories"
              value={categories.filter((c) => c.isActive).length}
              accent="lime"
              subtext={
                <>
                  {categories.length} {t('configured categories')}
                </>
              }
            />
          </div>
        </div>
      )}

      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'expenses', label: 'Expenses' },
          { key: 'categories', label: 'Expense Categories' },
        ]}
      />

      {tab === 'expenses' && (
        <CrudPanel<ExpenseDto>
          title="Expenses"
          addLabel="Record Expense"
          service={expensesService}
          rowKey={(r) => r.expenseId}
          onSaved={() => void loadData()}
          columns={[
            { key: 'title', header: 'Title', render: (r) => <span className="font-medium text-ink">{r.title}</span> },
            { key: 'cat', header: 'Category', render: (r) => <Badge color="lime">{r.categoryName || `#${r.expenseCategoryId}`}</Badge> },
            { key: 'veh', header: 'Scope', render: (r) => (r.isForVehicle ? <Badge color="amber">{r.vehicleNumber || 'Vehicle'}</Badge> : <Badge color="slate">General</Badge>) },
            { key: 'date', header: 'Date', render: (r) => r.expenseDate },
            { key: 'mode', header: 'Mode', render: (r) => r.paymentMode },
            { key: 'vendor', header: 'Vendor / Bill', render: (r) => [r.vendorName, r.billNumber].filter(Boolean).join(' • ') || '-' },
            { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-rose-600 dark:text-rose-400">{formatCurrency(r.amount)}</span> },
          ]}
          fields={[
            { name: 'title', label: 'Expense Title', type: 'text', required: true, maxLength: 150, placeholder: 'e.g. Diesel Refill - 50L' },
            {
              name: 'expenseCategoryId',
              label: 'Category',
              type: 'select',
              numericSelect: true,
              required: true,
              placeholder: 'Search or type new category...',
              onCreateOption: handleQuickCreateCategory,
              options: categories.map((c) => ({ value: c.expenseCategoryId, label: c.categoryName })),
            },
            { name: 'expenseDate', label: 'Expense Date', type: 'date', required: true, defaultValue: todayInputDate() },
            {
              name: 'amount',
              label: 'Amount',
              type: 'number',
              inputMode: 'decimal',
              required: true,
              min: 0.01,
              placeholder: 'e.g. 1500.00',
              validate: validateCurrencyAmount,
            },
            {
              name: 'paymentMode',
              label: 'Payment Mode',
              type: 'select',
              required: true,
              clearable: false,
              defaultValue: 'Cash',
              options: [
                { value: 'Cash', label: 'Cash' },
                { value: 'UPI', label: 'UPI' },
                { value: 'Bank Transfer', label: 'Bank Transfer' },
                { value: 'Card', label: 'Card' },
                { value: 'Credit', label: 'Credit' },
              ],
            },
            {
              name: 'isForVehicle',
              label: 'Vehicle Specific Expense',
              type: 'checkbox',
              defaultValue: true,
              hint: 'New expenses default to vehicle-specific on server; uncheck on edit for general expenses.',
              onChangeEffect: (nextValue) => (!nextValue ? { vehicleId: '', vehicleMaintenanceRecordId: '' } : {}),
            },
            {
              name: 'vehicleId',
              label: 'Vehicle',
              type: 'select',
              numericSelect: true,
              disabledWhen: (form) => !form.isForVehicle,
              options: vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
            },
            {
              name: 'vehicleMaintenanceRecordId',
              label: 'Maintenance Record (Optional)',
              type: 'select',
              numericSelect: true,
              disabledWhen: (form) => !form.isForVehicle,
              options: maintRecords.map((m) => {
                const matchedVehicle = vehicles.find((v) => v.vehicleId === m.vehicleId);
                const vehicleLabel = matchedVehicle
                  ? formatVehicleOptionLabel(matchedVehicle)
                  : m.vehicleNumber || String(m.vehicleId);
                return {
                  value: m.vehicleMaintenanceRecordId,
                  label: `#${m.vehicleMaintenanceRecordId} - ${vehicleLabel} (${m.serviceDate})`,
                };
              }),
            },
            { name: 'vendorName', label: 'Vendor Name', type: 'text', maxLength: 150, placeholder: 'e.g. IndianOil Fuel Station' },
            {
              name: 'billNumber',
              label: 'Bill / Invoice No.',
              type: 'text',
              maxLength: 100,
              autoCapitalize: 'characters',
              placeholder: 'e.g. INV-2026-001',
              formatOnChange: (v) => formatUpperCodeInput(v, false),
            },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 500, placeholder: 'e.g. Filled full tank prior to site dispatch' },
          ]}
        />
      )}

      {tab === 'categories' && (
        <CrudPanel<ExpenseCategoryDto>
          title="Expense Categories"
          addLabel="Add Category"
          service={expenseCategoriesService}
          rowKey={(r) => r.expenseCategoryId}
          cacheInvalidatePrefix="lookup:exp-categories"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => isDeveloper || r.tenantId !== 0}
          canDeleteRow={(r) => isDeveloper || r.tenantId !== 0}
          onSaved={() => void loadData()}
          columns={[
            { key: 'name', header: 'Category Name', render: (r) => <span className="font-medium text-ink">{r.categoryName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => <Badge color={r.tenantId === 0 ? 'lime' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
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
