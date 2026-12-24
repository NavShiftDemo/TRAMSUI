import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Calculator, CheckCircle2, Clock, IndianRupee, Landmark, TrendingDown } from 'lucide-react';
import { CrudPanel } from '@/components/common';
import { Spinner } from '@/components/feedback';
import { Badge, Button, Input, Modal, Select, StatCard, Tabs } from '@/components/ui';
import {
  accountNumbersService,
  amountTalliesService,
  implementAssetsService,
  rolesService,
  salaryConfigsService,
  usersService,
  vehiclesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  AccountNumberDto,
  AmountTallyDto,
  ImplementAssetDto,
  MonthlyPayrollSummaryDto,
  RoleDto,
  SalaryBasisType,
  SalaryConfigDto,
  TransactionType,
  UnsettledCrewAssignmentDto,
  UserDto,
  VehicleDto,
  VehicleTypeDto,
} from '@/types';
import {
  buildCrewRoleOptions,
  buildRoleNameMap,
  resolveDefaultCrewRoleId,
} from '../jobs/jobOptions';
import { usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  formatDigitsInput,
  formatUpperCodeInput,
  parseApiDateMs,
  formatVehicleOptionLabel,
  todayInputDate,
  validateBankAccountNo,
  validateCurrencyAmount,
  validateIfscCode,
} from '@/utils';

function formatMaskedAccountNo(accountNo?: string | null, nonencrypted?: number): string {
  const raw = (accountNo || '').trim();
  if (raw.includes('*') || raw.includes('#')) {
    return raw;
  }
  if (/^\d{4,}$/.test(raw)) {
    return `${'*'.repeat(Math.max(4, raw.length - 4))}${raw.slice(-4)}`;
  }
  if (nonencrypted !== undefined && nonencrypted !== null && nonencrypted > 0) {
    return `********${String(nonencrypted).padStart(4, '0')}`;
  }
  return raw || '-';
}

const txTypeOptions = [
  { value: TransactionType.Salary, label: 'Salary' },
  { value: TransactionType.Bonus, label: 'Bonus' },
  { value: TransactionType.Investment, label: 'Investment' },
  { value: TransactionType.Withdrawal, label: 'Withdrawal' },
  { value: TransactionType.Fine, label: 'Fine / Deduction' },
  { value: TransactionType.Other, label: 'Other' },
];

const salaryBasisOptions = [
  { value: SalaryBasisType.Monthly_Fixed, label: 'Monthly Fixed' },
  { value: SalaryBasisType.Daily_Wage, label: 'Daily Wage' },
  { value: SalaryBasisType.Per_Hour, label: 'Per Hour' },
  { value: SalaryBasisType.Per_Km, label: 'Per KM' },
  { value: SalaryBasisType.Per_Trip, label: 'Per Trip' },
  { value: SalaryBasisType.Per_Ton, label: 'Per Ton' },
  { value: SalaryBasisType.Per_Bag, label: 'Per Bag' },
  { value: SalaryBasisType.Per_Acre, label: 'Per Acre' },
  { value: SalaryBasisType.Percentage_Of_Job_Amount, label: '% of Job Amount' },
  { value: SalaryBasisType.Fixed_Per_Job, label: 'Fixed Per Job' },
];

function formatEnumLabel(value?: string | null, fallback = '-'): string {
  if (!value) return fallback;
  return value.replace(/_/g, ' ');
}

export const FinancialsPage: React.FC = () => {
  const { t } = useTranslation();
  const { canAction } = usePermissions();
  const tabDefs = useMemo(
    () => [
      { key: 'tallies', label: 'Amount Tallies', menuKey: 'financials', icon: <IndianRupee className="w-4 h-4" /> },
      { key: 'salaries', label: 'Salary Configs', menuKey: 'salary_configs', icon: <Calculator className="w-4 h-4" /> },
      { key: 'accounts', label: 'Bank Accounts', menuKey: 'bank_accounts', icon: <Landmark className="w-4 h-4" /> },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);

  const [users, setUsers] = useState<UserDto[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeDto[]>([]);
  const [implementsList, setImplementsList] = useState<ImplementAssetDto[]>([]);
  const [unsettledCrew, setUnsettledCrew] = useState<UnsettledCrewAssignmentDto[]>([]);
  const [talliesSnapshot, setTalliesSnapshot] = useState<AmountTallyDto[]>([]);

  // Salary filter state
  const [filterCrewRole, setFilterCrewRole] = useState('');
  const [filterSalaryBasis, setFilterSalaryBasis] = useState('');
  const [filterOverrideMode, setFilterOverrideMode] = useState('');

  // Monthly Pro-ration modal state
  const [prorationOpen, setProrationOpen] = useState(false);
  const [prorationUserId, setProrationUserId] = useState('');
  const [prorationYear, setProrationYear] = useState(() => String(new Date().getFullYear()));
  const [prorationMonth, setProrationMonth] = useState(() => String(new Date().getMonth() + 1));
  const [prorationLoading, setProrationLoading] = useState(false);
  const [prorationData, setProrationData] = useState<MonthlyPayrollSummaryDto | null>(null);

  const loadUnsettledCrew = useCallback(async () => {
    try {
      const [list, talliesRes] = await Promise.all([
        amountTalliesService.getUnsettledCrew(),
        amountTalliesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items).catch(() => [] as AmountTallyDto[]),
      ]);
      setUnsettledCrew(list);
      setTalliesSnapshot(talliesRes);
    } catch {
      setUnsettledCrew([]);
    }
  }, []);

  const payrollStats = useMemo(() => {
    let salaryBonusTotal = 0;
    let deductionTotal = 0;
    talliesSnapshot.forEach((item) => {
      if (item.transactionType === TransactionType.Fine || item.transactionType === TransactionType.Withdrawal) {
        deductionTotal += Number(item.amount || 0);
      } else {
        salaryBonusTotal += Number(item.amount || 0) + Number(item.incentive || 0);
      }
    });
    const unsettledDue = unsettledCrew.reduce((s, c) => s + Number(c.totalPayable || 0), 0);
    return {
      totalEntries: talliesSnapshot.length,
      salaryBonusTotal,
      deductionTotal,
      unsettledCount: unsettledCrew.length,
      unsettledDue,
    };
  }, [talliesSnapshot, unsettledCrew]);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:roles', () => rolesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicleTypes', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:implements', () => implementAssetsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
    ]).then(([uRes, rRes, vRes, vtRes, implRes]) => {
      if (!active) return;
      if (uRes.status === 'fulfilled') setUsers(uRes.value);
      if (rRes.status === 'fulfilled') setRoles(rRes.value);
      if (vRes.status === 'fulfilled') setVehicles(vRes.value);
      if (vtRes.status === 'fulfilled') setVehicleTypes(vtRes.value);
      if (implRes.status === 'fulfilled') setImplementsList(implRes.value);
      if (
        uRes.status === 'rejected' &&
        vRes.status === 'rejected' &&
        vtRes.status === 'rejected' &&
        implRes.status === 'rejected'
      ) {
        useToastStore.getState().error(extractErrorMessage(uRes.reason, 'Could not load directory lookups.'));
      }
    });

    void loadUnsettledCrew();
    return () => {
      active = false;
    };
  }, [getOrFetch, loadUnsettledCrew]);

  const crewRoleOptions = useMemo(() => buildCrewRoleOptions(roles), [roles]);
  const defaultCrewRoleId = useMemo(() => resolveDefaultCrewRoleId(roles), [roles]);
  const roleNameMap = useMemo(() => buildRoleNameMap(roles), [roles]);

  const salaryExtraQuery = useMemo(() => {
    const q: Record<string, string | number | boolean> = {};
    if (filterCrewRole) q.roleId = Number(filterCrewRole);
    if (filterSalaryBasis) q.salaryBasis = Number(filterSalaryBasis);
    if (filterOverrideMode === 'true') q.isTemporaryOverride = true;
    if (filterOverrideMode === 'false') q.isTemporaryOverride = false;
    return q;
  }, [filterCrewRole, filterSalaryBasis, filterOverrideMode]);

  const handleCalculateProration = async () => {
    if (!prorationUserId) {
      useToastStore.getState().error('Select an employee first.');
      return;
    }
    setProrationLoading(true);
    try {
      const summary = await salaryConfigsService.getMonthlyProration(
        Number(prorationUserId),
        Number(prorationYear),
        Number(prorationMonth)
      );
      setProrationData(summary);
    } catch (err) {
      useToastStore.getState().error(extractErrorMessage(err, 'Could not compute monthly payroll pro-ration.'));
      setProrationData(null);
    } finally {
      setProrationLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={visibleTabs}
        rightAction={
          <Button
            type="button"
            size="sm"
            pill
            variant="outline"
            onClick={() => {
              setProrationData(null);
              setProrationOpen(true);
            }}
          >
            <Calculator className="w-3.5 h-3.5" />
            {t('Monthly Pro-ration')}
          </Button>
        }
      />

      {tab === 'tallies' && (
        <CrudPanel<AmountTallyDto>
          title="Amount Tallies"
          addLabel="Record Tally"
          service={amountTalliesService}
          rowKey={(r) => r.amountTallyId}
          canCreate={canAction('financials', 'Create')}
          canEdit={canAction('financials', 'Edit')}
          canDelete={canAction('financials', 'Delete')}
          onSaved={() => {
            void loadUnsettledCrew();
          }}
          getDetailProfile={(tally) => ({
            modalTitle: 'Amount Tally Details',
            initials: (tally.userName || 'AT').slice(0, 2).toUpperCase(),
            title: tally.userName || `${t('User')} #${tally.userId}`,
            subtitle: tally.jobKey ? `${tally.jobKey}${tally.workDate ? ` • ${tally.workDate}` : ''}` : t('Payroll Entry'),
            statusText: tally.transactionTypeLabel || TransactionType[tally.transactionType],
            statusColor:
              tally.transactionType === TransactionType.Fine ||
              tally.transactionType === TransactionType.Withdrawal
                ? 'red'
                : 'green',
            sections: [
              {
                title: 'Ledger & Amount',
                icon: <IndianRupee className="w-4 h-4" />,
                fields: [
                  { label: 'Employee', value: tally.userName || `#${tally.userId}` },
                  { label: 'Transaction Type', value: tally.transactionTypeLabel || TransactionType[tally.transactionType] },
                  { label: 'Amount', value: formatCurrency(tally.amount) },
                  { label: 'Incentive', value: tally.incentive ? formatCurrency(tally.incentive) : '-' },
                  { label: 'Created', value: formatDateTime(tally.createdAt) },
                ],
              },
              {
                title: 'Linked Job Assignment',
                icon: <Clock className="w-4 h-4" />,
                fields: [
                  { label: 'Job Key', value: tally.jobKey ? <span className="font-mono">{tally.jobKey}</span> : '-' },
                  { label: 'Work Date', value: tally.workDate || '-' },
                  { label: 'Vehicle', value: tally.vehicleNumber || '-' },
                  { label: 'Crew Role', value: tally.crewRoleLabel || (tally.roleId ? roleNameMap.get(tally.roleId) : '-') || '-' },
                ],
              },
            ],
          })}
          kpiStrip={
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <StatCard
                label="Tally Entries"
                value={payrollStats.totalEntries}
                accent="slate"
                icon={<IndianRupee className="w-4 h-4" />}
                subtext={t('Recent payroll ledger')}
              />
              <StatCard
                label="Salary & Incentives"
                value={formatCurrency(payrollStats.salaryBonusTotal)}
                accent="emerald"
                icon={<CheckCircle2 className="w-4 h-4" />}
                subtext={t('Credits recorded')}
              />
              <StatCard
                label="Fines & Withdrawals"
                value={formatCurrency(payrollStats.deductionTotal)}
                accent="danger"
                icon={<TrendingDown className="w-4 h-4" />}
                subtext={t('Debits recorded')}
              />
              <StatCard
                label="Pending Settlements"
                value={payrollStats.unsettledCount}
                accent="warning"
                icon={<Clock className="w-4 h-4" />}
                subtext={formatCurrency(payrollStats.unsettledDue)}
              />
            </div>
          }
          statusFilter={{
            label: 'Type',
            variant: 'badges',
            includeCounts: true,
            getKey: (r) => String(r.transactionType),
            pills: [
              { key: 'all', label: 'All', tone: 'dark' },
              { key: String(TransactionType.Salary), label: 'Salary', tone: 'green' },
              { key: String(TransactionType.Bonus), label: 'Bonus', tone: 'blue' },
              { key: String(TransactionType.Withdrawal), label: 'Withdrawal', tone: 'amber' },
              { key: String(TransactionType.Fine), label: 'Fine', tone: 'red' },
            ],
          }}
          sortOptions={[
            {
              value: 'newest',
              label: 'Date (Newest)',
              compare: (a, b) => parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt),
            },
            {
              value: 'amountDesc',
              label: 'Amount: High to Low',
              compare: (a, b) => Number(b.amount || 0) - Number(a.amount || 0),
            },
          ]}
          csvFilename="trams-amount-tallies"
          csvColumns={[
            { header: 'Employee', value: (r) => r.userName || `#${r.userId}` },
            { header: 'Job Key', value: (r) => r.jobKey || '' },
            { header: 'Type', value: (r) => r.transactionTypeLabel || TransactionType[r.transactionType] },
            { header: 'Amount', value: (r) => r.amount },
            { header: 'Incentive', value: (r) => r.incentive ?? 0 },
            { header: 'Created', value: (r) => r.createdAt },
          ]}
          columns={[
            { key: 'usr', header: 'Employee / User', render: (r) => <span className="font-medium text-ink">{r.userName || `#${r.userId}`}</span> },
            {
              key: 'crew',
              header: 'Linked Job Work',
              render: (r) =>
                r.jobKey ? (
                  <div className="text-xs">
                    <span className="font-mono font-semibold text-ink">{r.jobKey}</span>
                    <span className="text-secondary">
                      {r.vehicleNumber ? ` • ${r.vehicleNumber}` : ''}
                      {r.crewRoleLabel || (r.roleId ? roleNameMap.get(r.roleId) : '')
                        ? ` (${r.crewRoleLabel || roleNameMap.get(r.roleId!)})`
                        : ''}
                    </span>
                  </div>
                ) : (
                  <span className="text-muted text-xs">-</span>
                ),
            },
            {
              key: 'tx',
              header: 'Type',
              render: (r) => (
                <Badge translate color={r.transactionType === TransactionType.Fine || r.transactionType === TransactionType.Withdrawal ? 'red' : 'green'}>
                  {r.transactionTypeLabel || TransactionType[r.transactionType]}
                </Badge>
              ),
            },
            { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-ink">{formatCurrency(r.amount)}</span> },
            { key: 'inc', header: 'Incentive', render: (r) => (r.incentive ? formatCurrency(r.incentive) : '-') },
          ]}
          fields={[
            {
              name: 'jobCrewId',
              label: 'Settle Unsettled Crew Wage (Optional)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              hideOnEdit: true,
              placeholder: unsettledCrew.length > 0 ? 'Select a job crew wage entry to settle...' : 'No pending unsettled job wages',
              options: unsettledCrew.map((c) => ({
                value: c.jobCrewId,
                label: `${c.jobKey} • ${c.userName || `#${c.userId}`} (${c.roleName || roleNameMap.get(c.roleId) || '-'}) • ${c.workDate} — ${formatCurrency(c.totalPayable)}`,
              })),
              onChangeEffect: (nextVal) => {
                if (!nextVal) return {};
                const match = unsettledCrew.find((c) => c.jobCrewId === Number(nextVal));
                if (!match) return {};
                return {
                  userId: match.userId,
                  amount: match.totalPayable,
                  transactionType: TransactionType.Salary,
                };
              },
            },
            {
              name: 'userId',
              label: 'User / Driver',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
            },
            { name: 'transactionType', label: 'Transaction Type', type: 'select', numericSelect: true, translateOptions: true, required: true, clearable: false, min: 1, defaultValue: TransactionType.Salary, options: txTypeOptions },
            {
              name: 'amount',
              label: 'Amount',
              type: 'number',
              inputMode: 'decimal',
              required: true,
              min: 0.01,
              placeholder: 'e.g. 15000.00',
              validate: validateCurrencyAmount,
            },
            {
              name: 'incentive',
              label: 'Incentive Bonus',
              type: 'number',
              inputMode: 'decimal',
              min: 0,
              placeholder: 'e.g. 1000.00',
              validate: validateCurrencyAmount,
            },
          ]}
        />
      )}

      {tab === 'salaries' && (
        <CrudPanel<SalaryConfigDto>
          title="Salary & Wage Rules"
          addLabel="Configure Rule"
          service={salaryConfigsService}
          rowKey={(r) => r.salaryConfigId}
          canCreate={canAction('salary_configs', 'Create')}
          canEdit={canAction('salary_configs', 'Edit')}
          canDelete={canAction('salary_configs', 'Delete')}
          extraQuery={salaryExtraQuery}
          getDetailProfile={(rule) => ({
            modalTitle: 'Salary & Wage Rule Details',
            initials: (rule.userName || 'FL').slice(0, 2).toUpperCase(),
            title: rule.userName || t('Fleet Default Rule'),
            subtitle: `${rule.roleName || roleNameMap.get(rule.roleId) || '-'} • ${formatEnumLabel(rule.salaryBasisLabel || SalaryBasisType[rule.salaryBasis])}`,
            statusText: rule.isActive ? 'Active' : 'Inactive',
            statusColor: rule.isActive ? 'green' : 'red',
            metaChips: rule.isTemporaryOverride
              ? [{ label: t('Temp Override'), icon: <CalendarClock className="w-3 h-3 text-secondary" /> }]
              : [],
            sections: [
              {
                title: 'Rule Scope & Rate',
                icon: <Calculator className="w-4 h-4" />,
                fields: [
                  { label: 'Employee', value: rule.userName || t('Fleet Default') },
                  { label: 'Crew Role', value: rule.roleName || roleNameMap.get(rule.roleId) || '-' },
                  { label: 'Pay Basis', value: formatEnumLabel(rule.salaryBasisLabel || SalaryBasisType[rule.salaryBasis]) },
                  { label: 'Salary / Rate', value: formatCurrency(rule.salaryAmount) },
                  { label: 'Default Bata', value: rule.defaultBata != null ? formatCurrency(rule.defaultBata) : '-' },
                  { label: 'Vehicle Type Scope', value: rule.vehicleTypeName || '-' },
                  { label: 'Vehicle Scope', value: rule.vehicleNumber || '-' },
                  { label: 'Implement Scope', value: rule.implementCode || rule.implementationName || '-' },
                ],
              },
              {
                title: 'Validity Window',
                icon: <CalendarClock className="w-4 h-4" />,
                fields: [
                  { label: 'Effective From', value: rule.effectiveFrom },
                  { label: 'Effective To', value: rule.effectiveTo || '-' },
                  { label: 'Temporary Override', value: rule.isTemporaryOverride ? 'Yes' : 'No' },
                  { label: 'Created', value: formatDateTime(rule.createdAt) },
                ],
                note: rule.notes || undefined,
              },
            ],
          })}
          statusFilter={{
            variant: 'badges',
            includeCounts: true,
            getKey: (r) => (r.isActive ? 'active' : 'inactive'),
            pills: [
              { key: 'all', label: 'All', tone: 'dark' },
              { key: 'active', label: 'Active', tone: 'green' },
              { key: 'inactive', label: 'Inactive', tone: 'red' },
            ],
          }}
          filterSlots={[
            {
              key: 'crewRole',
              label: 'Crew Role',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Crew Roles"
                  value={filterCrewRole}
                  onChange={(e) => setFilterCrewRole(e.target.value)}
                  options={crewRoleOptions}
                />
              ),
            },
            {
              key: 'salaryBasis',
              label: 'Pay Basis',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Pay Bases"
                  value={filterSalaryBasis}
                  onChange={(e) => setFilterSalaryBasis(e.target.value)}
                  options={salaryBasisOptions}
                />
              ),
            },
            {
              key: 'overrideMode',
              label: 'Override Mode',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="Permanent & Overrides"
                  value={filterOverrideMode}
                  onChange={(e) => setFilterOverrideMode(e.target.value)}
                  options={[
                    { value: 'false', label: 'Permanent Rules Only' },
                    { value: 'true', label: 'Temp Overrides Only' },
                  ]}
                />
              ),
            },
          ]}
          activeFilterCount={[filterCrewRole, filterSalaryBasis, filterOverrideMode].filter(Boolean).length}
          onClearFilters={() => {
            setFilterCrewRole('');
            setFilterSalaryBasis('');
            setFilterOverrideMode('');
          }}
          sortOptions={[
            {
              value: 'rateDesc',
              label: 'Rate: High to Low',
              compare: (a, b) => Number(b.salaryAmount || 0) - Number(a.salaryAmount || 0),
            },
            {
              value: 'nameAsc',
              label: 'Staff (A–Z)',
              compare: (a, b) => (a.userName || '').localeCompare(b.userName || ''),
            },
          ]}
          csvFilename="trams-salary-configs"
          csvColumns={[
            { header: 'Staff', value: (r) => r.userName || 'Fleet Default' },
            { header: 'Scope', value: (r) => r.vehicleNumber || r.vehicleTypeName || r.implementCode || 'All Vehicles' },
            { header: 'Crew Role', value: (r) => r.roleName || roleNameMap.get(r.roleId) || '-' },
            { header: 'Pay Basis', value: (r) => formatEnumLabel(r.salaryBasisLabel || SalaryBasisType[r.salaryBasis]) },
            { header: 'Amount', value: (r) => r.salaryAmount },
            { header: 'Default Bata', value: (r) => r.defaultBata ?? 0 },
            { header: 'Effective From', value: (r) => r.effectiveFrom },
            { header: 'Effective To', value: (r) => r.effectiveTo || '' },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            {
              key: 'usr',
              header: 'Staff / Scope',
              render: (r) => (
                <div className="space-y-0.5">
                  <div className="font-medium text-ink">
                    {r.userName ? r.userName : <Badge translate color="info">Fleet Default</Badge>}
                  </div>
                  <div className="text-xs text-secondary">
                    {r.vehicleNumber || r.vehicleTypeName || (r.implementCode ? `${t('Implement')}: ${r.implementCode}` : t('All Vehicles'))}
                  </div>
                </div>
              ),
            },
            {
              key: 'role',
              header: 'Role',
              render: (r) => (
                <Badge color="slate">{r.roleName || roleNameMap.get(r.roleId) || '-'}</Badge>
              ),
            },
            {
              key: 'typ',
              header: 'Pay Basis',
              render: (r) => (
                <Badge translate color="blue">{formatEnumLabel(r.salaryBasisLabel || SalaryBasisType[r.salaryBasis])}</Badge>
              ),
            },
            {
              key: 'amt',
              header: 'Rate & Bata',
              render: (r) => (
                <div className="tabular-nums">
                  <span className="font-semibold text-ink">{formatCurrency(r.salaryAmount)}</span>
                  {r.defaultBata ? (
                    <p className="text-[11px] text-secondary">+{formatCurrency(r.defaultBata)} {t('bata')}</p>
                  ) : null}
                </div>
              ),
            },
            {
              key: 'win',
              header: 'Effective Window',
              render: (r) => (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-mono text-secondary">
                    {r.effectiveFrom} → {r.effectiveTo || '∞'}
                  </span>
                  {r.isTemporaryOverride && <Badge translate color="amber">Temp Override</Badge>}
                </div>
              ),
            },
            {
              key: 'st',
              header: 'Status',
              render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
            },
          ]}
          fields={[
            {
              name: 'userId',
              label: 'Employee (Optional — leave blank for Fleet Default)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              requiredWhen: (form) => Boolean(form.isTemporaryOverride),
              options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
            },
            {
              name: 'roleId',
              label: 'Crew Role',
              type: 'select',
              numericSelect: true,
              required: true,
              clearable: false,
              defaultValue: defaultCrewRoleId,
              options: crewRoleOptions,
            },
            {
              name: 'salaryBasis',
              label: 'Salary Basis',
              type: 'select',
              numericSelect: true,
              translateOptions: true,
              required: true,
              clearable: false,
              defaultValue: SalaryBasisType.Daily_Wage,
              options: salaryBasisOptions,
            },
            {
              name: 'salaryAmount',
              label: 'Rate / Salary Amount',
              type: 'number',
              inputMode: 'decimal',
              required: true,
              min: 0.01,
              placeholder: 'e.g. 20000 or 900',
              validate: validateCurrencyAmount,
            },
            {
              name: 'defaultBata',
              label: 'Default Bata / Allowance',
              type: 'number',
              inputMode: 'decimal',
              min: 0,
              defaultValue: 0,
              placeholder: 'e.g. 150',
              validate: validateCurrencyAmount,
            },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type Scope (Optional)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              options: vehicleTypes.map((vt) => ({ value: vt.vehicleTypeId, label: vt.typeName })),
            },
            {
              name: 'vehicleId',
              label: 'Specific Vehicle Scope (Optional)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              options: vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
            },
            {
              name: 'implementAssetId',
              label: 'Implement Scope (Optional)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              options: implementsList.map((i) => ({
                value: i.implementAssetId,
                label: `${i.implementCode}${i.name ? ` — ${i.name}` : ''}`,
              })),
            },
            {
              name: 'isTemporaryOverride',
              label: 'Temporary Override (e.g., 1-week Daily Wage switch)',
              type: 'checkbox',
              defaultValue: false,
            },
            {
              name: 'effectiveFrom',
              label: 'Effective From',
              type: 'date',
              required: true,
              defaultValue: todayInputDate(),
            },
            {
              name: 'effectiveTo',
              label: 'Effective To',
              type: 'date',
              requiredWhen: (form) => Boolean(form.isTemporaryOverride),
              validate: (val, form) => {
                if (!val || !form.effectiveFrom) return null;
                return String(val) < String(form.effectiveFrom)
                  ? 'End date cannot be earlier than Effective From.'
                  : null;
              },
            },
            {
              name: 'notes',
              label: 'Notes / Reason',
              type: 'text',
              maxLength: 255,
              fullWidth: true,
              placeholder: 'e.g. Peak harvest week daily wage override',
            },
            {
              name: 'isActive',
              label: 'Active Rule',
              type: 'checkbox',
              defaultValue: true,
            },
          ]}
        />
      )}

      {tab === 'accounts' && (
        <CrudPanel<AccountNumberDto>
          title="Bank Accounts"
          addLabel="Add Bank Account"
          service={accountNumbersService}
          rowKey={(r) => r.accountId}
          canCreate={canAction('bank_accounts', 'Create')}
          canEdit={canAction('bank_accounts', 'Edit')}
          canDelete={canAction('bank_accounts', 'Delete')}
          getDetailProfile={(acc) => ({
            modalTitle: 'Bank Account Details',
            initials: (acc.userName || acc.bankName || 'BK').slice(0, 2).toUpperCase(),
            title: acc.userName || `${t('User')} #${acc.userId}`,
            subtitle: `${acc.bankName} • ${acc.branchName}`,
            metaChips: [{ label: acc.ifsc, icon: <Landmark className="w-3 h-3 text-secondary" /> }],
            sections: [
              {
                title: 'Bank & Account Information',
                icon: <Landmark className="w-4 h-4" />,
                fields: [
                  { label: 'Account Holder', value: acc.userName || `#${acc.userId}` },
                  { label: 'Masked Account No.', value: <span className="font-mono">{formatMaskedAccountNo(acc.accountNo, acc.nonencrypted)}</span> },
                  { label: 'Bank Name', value: acc.bankName },
                  { label: 'Branch Name', value: acc.branchName },
                  { label: 'IFSC', value: <span className="font-mono">{acc.ifsc}</span> },
                  { label: 'Linked Mobile', value: acc.mobileNumber },
                  { label: 'Created', value: formatDateTime(acc.createdAt) },
                ],
              },
            ],
          })}
          sortOptions={[
            { value: 'holderAsc', label: 'Holder Name (A–Z)', compare: (a, b) => (a.userName || '').localeCompare(b.userName || '') },
            { value: 'bankAsc', label: 'Bank Name (A–Z)', compare: (a, b) => (a.bankName || '').localeCompare(b.bankName || '') },
          ]}
          csvFilename="trams-bank-accounts"
          csvColumns={[
            { header: 'Account Holder', value: (r) => r.userName || `#${r.userId}` },
            { header: 'Masked Account', value: (r) => formatMaskedAccountNo(r.accountNo, r.nonencrypted) },
            { header: 'Bank Name', value: (r) => r.bankName },
            { header: 'Branch Name', value: (r) => r.branchName },
            { header: 'IFSC', value: (r) => r.ifsc },
            { header: 'Mobile', value: (r) => r.mobileNumber },
          ]}
          mapRowToForm={(row) => ({
            userId: row.userId,
            accountNo: '',
            bankName: row.bankName,
            ifsc: row.ifsc,
            branchName: row.branchName,
            mobileNumber: row.mobileNumber,
          })}
          columns={[
            { key: 'usr', header: 'Account Holder', render: (r) => <span className="font-medium text-ink">{r.userName || `#${r.userId}`}</span> },
            { key: 'acc', header: 'Account Number', render: (r) => <span className="font-mono">{formatMaskedAccountNo(r.accountNo, r.nonencrypted)}</span> },
            { key: 'bank', header: 'Bank & Branch', render: (r) => `${r.bankName} (${r.branchName})` },
            { key: 'ifsc', header: 'IFSC', render: (r) => <span className="font-mono">{r.ifsc}</span> },
            { key: 'mob', header: 'Mobile', render: (r) => r.mobileNumber },
          ]}
          fields={[
            {
              name: 'userId',
              label: 'User',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
            },
            {
              name: 'accountNo',
              label: 'Account Number',
              type: 'text',
              maskable: true,
              inputMode: 'numeric',
              requiredWhen: (_form, isEdit) => !isEdit,
              maxLength: 20,
              placeholder: (_form, isEdit) =>
                isEdit ? 'Leave blank to keep existing' : 'e.g. 123456789012',
              formatOnChange: (v) => formatDigitsInput(v, 20),
              validate: validateBankAccountNo,
            },
            {
              name: 'ifsc',
              label: 'IFSC Code',
              type: 'text',
              required: true,
              maxLength: 11,
              autoCapitalize: 'characters',
              placeholder: 'e.g. SBIN0001234',
              formatOnChange: (v) => formatUpperCodeInput(v, false).slice(0, 11),
              validate: validateIfscCode,
              onAsyncEffect: async (nextValue) => {
                const code = String(nextValue ?? '').trim().toUpperCase();
                if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) return;
                try {
                  const details = await accountNumbersService.lookupIfsc(code);
                  return (curr) => {
                    const patch: Record<string, unknown> = {};
                    if (details.bank && (!curr.bankName || curr.bankName === curr.__autoBankName)) {
                      patch.bankName = details.bank;
                      patch.__autoBankName = details.bank;
                    }
                    if (details.branch && (!curr.branchName || curr.branchName === curr.__autoBranchName)) {
                      patch.branchName = details.branch;
                      patch.__autoBranchName = details.branch;
                    }
                    return patch;
                  };
                } catch {
                  return;
                }
              },
            },
            { name: 'bankName', label: 'Bank Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. State Bank of India' },
            { name: 'branchName', label: 'Branch Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Anna Nagar' },
            { name: 'mobileNumber', label: 'Linked Mobile', type: 'tel', required: true, maxLength: 10, placeholder: 'e.g. 9876543210' },
          ]}
        />
      )}

      <Modal
        isOpen={prorationOpen}
        onClose={() => setProrationOpen(false)}
        title="Monthly Payroll & Temporary Override Pro-ration"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-2">
              <Select
                label="Employee"
                searchable
                value={prorationUserId}
                onChange={(e) => setProrationUserId(e.target.value)}
                options={users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` }))}
              />
            </div>
            <Input
              label="Year"
              type="number"
              min={2020}
              max={2099}
              value={prorationYear}
              onChange={(e) => setProrationYear(e.target.value)}
            />
            <Input
              label="Month (1-12)"
              type="number"
              min={1}
              max={12}
              value={prorationMonth}
              onChange={(e) => setProrationMonth(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={() => void handleCalculateProration()} isLoading={prorationLoading} className="w-full sm:w-auto">
              <CalendarClock className="w-4 h-4" />
              {t('Calculate Pro-ration')}
            </Button>
          </div>

          {prorationLoading && <Spinner label="Computing monthly payroll breakdown..." />}

          {!prorationLoading && prorationData && (
            <div className="rounded-xl border border-line bg-elevated p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-ink">{prorationData.userName}</h4>
                  <p className="text-xs text-secondary">
                    {prorationData.month}/{prorationData.year} ({prorationData.daysInMonth} {t('days')})
                  </p>
                </div>
                <Badge color={prorationData.netBalanceDue > 0 ? 'amber' : 'green'}>
                  {t('Net Due')}: {formatCurrency(prorationData.netBalanceDue)}
                </Badge>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                <div className="p-2.5 rounded-lg bg-surface border border-line">
                  <p className="text-secondary">{t('Monthly Fixed Base')}</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">{formatCurrency(prorationData.monthlyFixedBase)}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-surface border border-line">
                  <p className="text-secondary">{t('Daily Override Days')}</p>
                  <p className="text-sm font-semibold text-warning-text mt-0.5">
                    {prorationData.dailyWageOverrideDays} / {prorationData.daysInMonth}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-surface border border-line">
                  <p className="text-secondary">{t('Prorated Monthly')}</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">{formatCurrency(prorationData.proratedMonthlyPay)}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-surface border border-line">
                  <p className="text-secondary">{t('Daily Wage Earned')}</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">{formatCurrency(prorationData.dailyWageEarned)}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-surface border border-line">
                  <p className="text-secondary">{t('Other Unit/Trip + Bata')}</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {formatCurrency(prorationData.otherJobWagesEarned + prorationData.bataTotal)}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-surface border border-line">
                  <p className="text-secondary">{t('Paid So Far')}</p>
                  <p className="text-sm font-semibold text-success-text mt-0.5">
                    {formatCurrency(prorationData.paidSoFar)}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-sm font-semibold tabular-nums">
                <span className="text-secondary">{t('Total Gross Calculated Pay')}</span>
                <span className="text-ink">{formatCurrency(prorationData.grossCalculatedPay)}</span>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
