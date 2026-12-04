import React from 'react';
import { CrudPanel, PageHeader } from '@/components/common';
import { Badge } from '@/components/ui';
import { tenantsService } from '@/services/modules.service';
import { TenantDto } from '@/types';
import { useAuth } from '@/hooks';

export const OrganizationsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const isDeveloper = hasRole('Developer');

  return (
    <div>
      <PageHeader
        title="Organizations"
        description="Manage tenant organizations, billing codes, and active workspace status."
      />

      <CrudPanel<TenantDto>
        title="Tenants"
        addLabel="Add Organization"
        service={tenantsService}
        rowKey={(r) => r.tenantId}
        canWrite={isDeveloper}
        cacheInvalidatePrefix="lookup:tenants"
        columns={[
          { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold text-slate-900">{r.tenantCode}</span> },
          { key: 'name', header: 'Business Name', render: (r) => <span className="font-medium text-slate-900">{r.businessName}</span> },
          { key: 'email', header: 'Company Email', render: (r) => r.companyEmail || '-' },
          { key: 'phone', header: 'Phone', render: (r) => r.companyPhoneNo || '-' },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
          },
        ]}
        fields={[
          { name: 'businessName', label: 'Business Name', type: 'text', required: true },
          { name: 'tenantCode', label: 'Tenant Code', type: 'text', placeholder: 'Auto-generated if empty', hideOnEdit: true },
          { name: 'companyEmail', label: 'Company Email', type: 'email' },
          { name: 'companyPhoneNo', label: 'Company Phone', type: 'text' },
          { name: 'isActive', label: 'Organization Active', type: 'checkbox', defaultValue: true },
        ]}
      />
    </div>
  );
};
