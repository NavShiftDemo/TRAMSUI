import React, { useEffect, useState } from 'react';
import { CrudPanel, PageHeader } from '@/components/common';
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
import { useCacheStore, useToastStore } from '@/store';
import { extractErrorMessage, formatCurrency } from '@/utils';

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
  const [tab, setTab] = useState('tallies');
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const [users, setUsers] = useState<UserDto[]>([]);

  useEffect(() => {
    void getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items))
      .then(setUsers)
      .catch((err) => useToastStore.getState().error(extractErrorMessage(err, 'Could not load employee directory.')));
  }, [getOrFetch]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financials & Payroll"
        description="Manage employee salary configurations, transaction tallies, incentives, and bank accounts."
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'tallies', label: 'Amount Tallies' },
          { key: 'salaries', label: 'Salary Configs' },
          { key: 'accounts', label: 'Bank Accounts' },
        ]}
      />

      {tab === 'tallies' && (
        <CrudPanel<AmountTallyDto>
          title="Amount Tallies"
          addLabel="Record Tally"
          service={amountTalliesService}
          rowKey={(r) => r.amountTallyId}
          columns={[
            { key: 'usr', header: 'Employee / User', render: (r) => <span className="font-medium text-slate-900">{r.userName || `#${r.userId}`}</span> },
            {
              key: 'tx',
              header: 'Type',
              render: (r) => (
                <Badge color={r.transactionType === TransactionType.Fine || r.transactionType === TransactionType.Withdrawal ? 'red' : 'green'}>
                  {r.transactionTypeLabel || TransactionType[r.transactionType]}
                </Badge>
              ),
            },
            { key: 'amt', header: 'Amount', render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.amount)}</span> },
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
            { name: 'transactionType', label: 'Transaction Type', type: 'select', numericSelect: true, required: true, defaultValue: TransactionType.Salary, options: txTypeOptions },
            { name: 'amount', label: 'Amount', type: 'number', required: true },
            { name: 'incentive', label: 'Incentive Bonus', type: 'number' },
          ]}
        />
      )}

      {tab === 'salaries' && (
        <CrudPanel<SalaryConfigDto>
          title="Salary Configurations"
          addLabel="Configure Salary"
          service={salaryConfigsService}
          rowKey={(r) => r.salaryConfigId}
          columns={[
            { key: 'usr', header: 'Employee / Driver', render: (r) => <span className="font-medium text-slate-900">{r.userName || `#${r.userId}`}</span> },
            { key: 'amt', header: 'Salary Amount', render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.salaryAmount)}</span> },
            { key: 'typ', header: 'Pay Basis', render: (r) => <Badge color="indigo">{r.salaryTypeLabel || UnitsType[r.salaryType]}</Badge> },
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
            { name: 'salaryAmount', label: 'Salary Amount', type: 'number', required: true },
            { name: 'salaryType', label: 'Salary Type', type: 'select', numericSelect: true, required: true, defaultValue: UnitsType.Days, options: salaryUnitOptions },
          ]}
        />
      )}

      {tab === 'accounts' && (
        <CrudPanel<AccountNumberDto>
          title="Bank Accounts"
          addLabel="Add Bank Account"
          service={accountNumbersService}
          rowKey={(r) => r.accountId}
          columns={[
            { key: 'usr', header: 'Account Holder', render: (r) => <span className="font-medium text-slate-900">{r.userName || `#${r.userId}`}</span> },
            { key: 'acc', header: 'Account Number', render: (r) => <span className="font-mono">{r.accountNo}</span> },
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
            { name: 'accountNo', label: 'Account Number', type: 'text', required: true },
            { name: 'nonencrypted', label: 'Last 4 / Ref Code', type: 'number', required: true, defaultValue: 0 },
            { name: 'bankName', label: 'Bank Name', type: 'text', required: true },
            { name: 'ifsc', label: 'IFSC Code', type: 'text', required: true },
            { name: 'branchName', label: 'Branch Name', type: 'text', required: true },
            { name: 'mobileNumber', label: 'Linked Mobile', type: 'text', required: true },
          ]}
        />
      )}
    </div>
  );
};
