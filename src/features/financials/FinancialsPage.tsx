import React, { useEffect, useMemo, useState } from 'react';
import { CrudPanel } from '@/components/common';
import { Badge, Tabs } from '@/components/ui';
import {
  accountNumbersService,
  amountTalliesService,
  salaryConfigsService,
  usersService,
} from '@/services/modules.service';
import {
  AccountNumberDto,
  AmountTallyDto,
  SalaryConfigDto,
  TransactionType,
  UnitsType,
  UserDto,
} from '@/types';
import { usePermissions, usePermittedTabs } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatCurrency,
  formatDigitsInput,
  formatUpperCodeInput,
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

const salaryUnitOptions = [
  { value: UnitsType.Days, label: 'Per Day' },
  { value: UnitsType.Hours, label: 'Per Hour' },
  { value: UnitsType.Kilometers, label: 'Per KM' },
  { value: UnitsType.Back, label: 'Per Trip / Load' },
];

export const FinancialsPage: React.FC = () => {
  const { canAction } = usePermissions();
  const tabDefs = useMemo(
    () => [
      { key: 'tallies', label: 'Amount Tallies', menuKey: 'financials' },
      { key: 'salaries', label: 'Salary Configs', menuKey: 'salary_configs' },
      { key: 'accounts', label: 'Bank Accounts', menuKey: 'bank_accounts' },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const [users, setUsers] = useState<UserDto[]>([]);

  useEffect(() => {
    void getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items))
      .then(setUsers)
      .catch((err) => useToastStore.getState().error(extractErrorMessage(err, 'Could not load employee directory.')));
  }, [getOrFetch]);

  return (
    <div className="space-y-6">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'tallies' && (
        <CrudPanel<AmountTallyDto>
          title="Amount Tallies"
          addLabel="Record Tally"
          service={amountTalliesService}
          rowKey={(r) => r.amountTallyId}
          canCreate={canAction('financials', 'Create')}
          canEdit={canAction('financials', 'Edit')}
          canDelete={canAction('financials', 'Delete')}
          columns={[
            { key: 'usr', header: 'Employee / User', render: (r) => <span className="font-medium text-ink">{r.userName || `#${r.userId}`}</span> },
            {
              key: 'tx',
              header: 'Type',
              render: (r) => (
                <Badge color={r.transactionType === TransactionType.Fine || r.transactionType === TransactionType.Withdrawal ? 'red' : 'green'}>
                  {r.transactionTypeLabel || TransactionType[r.transactionType]}
                </Badge>
              ),
            },
            { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-ink">{formatCurrency(r.amount)}</span> },
            { key: 'inc', header: 'Incentive', render: (r) => (r.incentive ? formatCurrency(r.incentive) : '-') },
          ]}
          fields={[
            {
              name: 'userId',
              label: 'User / Driver',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
            },
            { name: 'transactionType', label: 'Transaction Type', type: 'select', numericSelect: true, required: true, clearable: false, min: 1, defaultValue: TransactionType.Salary, options: txTypeOptions },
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
          title="Salary Configurations"
          addLabel="Configure Salary"
          service={salaryConfigsService}
          rowKey={(r) => r.salaryConfigId}
          canCreate={canAction('salary_configs', 'Create')}
          canEdit={canAction('salary_configs', 'Edit')}
          canDelete={canAction('salary_configs', 'Delete')}
          columns={[
            { key: 'usr', header: 'Employee / Driver', render: (r) => <span className="font-medium text-ink">{r.userName || `#${r.userId}`}</span> },
            { key: 'amt', header: 'Salary Amount', render: (r) => <span className="font-semibold text-ink">{formatCurrency(r.salaryAmount)}</span> },
            { key: 'typ', header: 'Pay Basis', render: (r) => <Badge color="lime">{r.salaryTypeLabel || UnitsType[r.salaryType]}</Badge> },
          ]}
          fields={[
            {
              name: 'userId',
              label: 'User / Driver',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
            },
            {
              name: 'salaryAmount',
              label: 'Salary Amount',
              type: 'number',
              inputMode: 'decimal',
              required: true,
              min: 0.01,
              placeholder: 'e.g. 20000.00',
              validate: validateCurrencyAmount,
            },
            { name: 'salaryType', label: 'Salary Type', type: 'select', numericSelect: true, required: true, clearable: false, min: 1, defaultValue: UnitsType.Days, options: salaryUnitOptions },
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
    </div>
  );
};
