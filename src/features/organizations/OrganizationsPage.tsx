import React, { useState } from 'react';
import { CrudPanel, GeneratedCodeBanner } from '@/components/common';
import { Badge } from '@/components/ui';
import { tenantsService } from '@/services/modules.service';
import { TenantDto } from '@/types';
import { useAuth, useTranslation } from '@/hooks';

export const OrganizationsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { t } = useTranslation();
  const isDeveloper = hasRole('Developer');
  const [lastCreatedTenant, setLastCreatedTenant] = useState<TenantDto | null>(null);

  return (
    <div className="space-y-4">
      {lastCreatedTenant && (
        <GeneratedCodeBanner
          title="Organization created — save this Tenant Code for workspace access:"
          code={lastCreatedTenant.tenantCode}
          copyLabel="Copy Tenant Code"
          copiedToastPrefix="Copied Tenant Code"
          details={
            <>
              {t('Organization')}: <span className="font-semibold">{lastCreatedTenant.businessName}</span>
              {lastCreatedTenant.companyEmail ? ` • ${lastCreatedTenant.companyEmail}` : ''}
            </>
          }
          onDismiss={() => setLastCreatedTenant(null)}
        />
      )}

      <CrudPanel<TenantDto>
        title="Tenants"
        addLabel="Add Organization"
        service={tenantsService}
        rowKey={(r) => r.tenantId}
        canWrite={isDeveloper}
        cacheInvalidatePrefix="lookup:tenants"
        onSaved={(saved, isEdit) => {
          if (!isEdit && saved?.tenantCode) {
            setLastCreatedTenant(saved);
          }
        }}
        columns={[
          { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold text-ink">{r.tenantCode}</span> },
          { key: 'name', header: 'Business Name', render: (r) => <span className="font-medium text-ink">{r.businessName}</span> },
          { key: 'email', header: 'Company Email', render: (r) => r.companyEmail || '-' },
          { key: 'phone', header: 'Phone', render: (r) => r.companyPhoneNo || '-' },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
          },
        ]}
        fields={[
          { name: 'businessName', label: 'Business Name', type: 'text', required: true, maxLength: 150 },
          { name: 'tenantCode', label: 'Tenant Code', type: 'text', hideOnCreate: true, disabledOnEdit: true, omitOnEdit: true, maxLength: 50 },
          { name: 'companyEmail', label: 'Company Email', type: 'email', maxLength: 150 },
          { name: 'companyPhoneNo', label: 'Company Phone', type: 'text', maxLength: 20 },
          { name: 'isActive', label: 'Organization Active', type: 'checkbox', defaultValue: true },
        ]}
      />
    </div>
  );
};
