import React, { useMemo, useState } from 'react';
import { CrudPanel, GeneratedCodeBanner } from '@/components/common';
import { Badge } from '@/components/ui';
import { tenantsService } from '@/services/modules.service';
import { TenantDto } from '@/types';
import { useAuth, usePermissions, useTranslation } from '@/hooks';
import { formatDateTime } from '@/utils';

export const OrganizationsPage: React.FC = () => {
  const { user, activeTenantId, hasRole, setUser } = useAuth();
  const { canAction } = usePermissions();
  const { t } = useTranslation();
  const isDeveloper = hasRole('Developer');
  const canEditOrg = (isDeveloper || hasRole('Owner', 'Admin')) && canAction('organizations', 'Edit');
  const [lastCreatedTenant, setLastCreatedTenant] = useState<TenantDto | null>(null);

  const tenantExtraQuery = useMemo(
    () => ({
      tenantId: isDeveloper && activeTenantId && activeTenantId > 0 ? activeTenantId : undefined,
    }),
    [isDeveloper, activeTenantId]
  );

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
        canCreate={isDeveloper}
        canEdit={canEditOrg}
        canDelete={isDeveloper}
        canEditRow={(r) => isDeveloper || r.tenantId === user?.tenantId}
        canDeleteRow={(r) => isDeveloper && r.tenantId !== 1}
        extraQuery={tenantExtraQuery}
        cacheInvalidatePrefix="lookup:tenants"
        onSaved={(saved, isEdit) => {
          if (!isEdit && saved?.tenantCode) {
            setLastCreatedTenant(saved);
          }
          if (isEdit && saved && user && saved.tenantId === user.tenantId && saved.businessName !== user.tenantName) {
            setUser({ ...user, tenantName: saved.businessName });
          }
        }}
        columns={[
          {
            key: 'id',
            header: 'ID',
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs text-secondary">#{r.tenantId}</span>
                {r.tenantId === 1 && <Badge color="lime">Root</Badge>}
              </div>
            ),
          },
          { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold text-ink">{r.tenantCode}</span> },
          { key: 'name', header: 'Business Name', render: (r) => <span className="font-medium text-ink">{r.businessName}</span> },
          { key: 'email', header: 'Company Email', render: (r) => r.companyEmail || '-' },
          { key: 'phone', header: 'Phone', render: (r) => r.companyPhoneNo || '-' },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
          },
          { key: 'created', header: 'Created', render: (r) => formatDateTime(r.createdAt) },
        ]}
        fields={[
          { name: 'businessName', label: 'Business Name', type: 'text', required: true, maxLength: 150, placeholder: 'e.g. Sri Murugan Transport' },
          { name: 'tenantCode', label: 'Tenant Code', type: 'text', hideOnCreate: true, disabledOnEdit: true, omitOnEdit: true, maxLength: 50 },
          { name: 'companyEmail', label: 'Company Email', type: 'email', maxLength: 150, placeholder: 'e.g. info@murugan.com' },
          { name: 'companyPhoneNo', label: 'Company Phone', type: 'tel', maxLength: 10, placeholder: 'e.g. 9876543210' },
          { name: 'isActive', label: 'Organization Active', type: 'checkbox', defaultValue: true, disabledOnEdit: !isDeveloper },
        ]}
      />
    </div>
  );
};
