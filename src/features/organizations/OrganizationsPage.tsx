import React, { useMemo, useState } from 'react';
import { Building2, Calendar, Mail, Phone } from 'lucide-react';
import {
  CrudPanel,
  GeneratedCodeBanner,
  TableImageThumb,
} from '@/components/common';
import { Badge } from '@/components/ui';
import { tenantsService } from '@/services/modules.service';
import { TenantDto } from '@/types';
import { useAuth, usePermissions, useTranslation } from '@/hooks';
import { formatDateTime, parseApiDateMs } from '@/utils';

function getOrgInitials(name?: string | null): string {
  const parts = (name || 'OR').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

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
      <CrudPanel<TenantDto>
        title="Organizations"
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
        getDetailProfile={(org) => ({
          modalTitle: 'Organization Details',
          initials: getOrgInitials(org.businessName),
          avatarUrl: org.logoUrl,
          title: org.businessName,
          subtitle: `${t('Tenant Code')}: ${org.tenantCode}`,
          statusText: org.isActive ? 'Active' : 'Inactive',
          statusColor: org.isActive ? 'green' : 'red',
          metaChips: [
            { label: formatDateTime(org.createdAt), icon: <Calendar className="w-3 h-3 text-secondary" /> },
          ],
          sections: [
            {
              title: 'Organization Information',
              icon: <Building2 className="w-4 h-4" />,
              fields: [
                { label: 'Business Name', value: org.businessName },
                { label: 'Tenant Code', value: <span className="font-mono">{org.tenantCode}</span> },
                {
                  label: 'Company Email',
                  value: org.companyEmail ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-secondary" />
                      {org.companyEmail}
                    </span>
                  ) : (
                    '-'
                  ),
                },
                {
                  label: 'Company Phone',
                  value: org.companyPhoneNo ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-secondary" />
                      {org.companyPhoneNo}
                    </span>
                  ) : (
                    '-'
                  ),
                },
                { label: 'Created', value: formatDateTime(org.createdAt) },
                { label: 'Updated', value: org.updatedAt ? formatDateTime(org.updatedAt) : '-' },
              ],
            },
          ],
          images: [{ label: 'Company Logo', url: org.logoUrl }],
        })}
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
            label: 'Business Name (A–Z)',
            compare: (a, b) => a.businessName.localeCompare(b.businessName),
          },
          {
            value: 'newest',
            label: 'Date (Newest)',
            compare: (a, b) => parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt),
          },
        ]}
        csvFilename="trams-organizations"
        csvColumns={[
          { header: 'Code', value: (r) => r.tenantCode },
          { header: 'Business Name', value: (r) => r.businessName },
          { header: 'Company Email', value: (r) => r.companyEmail || '' },
          { header: 'Phone', value: (r) => r.companyPhoneNo || '' },
          { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          { header: 'Created', value: (r) => formatDateTime(r.createdAt) },
        ]}
        importantNotes={[
          'Tenant Code is auto-generated automatically after saving a new organization.',
          'System Root Tenant (#1) cannot be deleted.',
        ]}
        procedureSteps={[
          'Enter Business Name and optional corporate email / 10-digit mobile.',
          'Click Submit to generate and copy the workspace Tenant Code.',
        ]}
        onSaved={(saved, isEdit) => {
          if (!isEdit && saved?.tenantCode) {
            setLastCreatedTenant(saved);
          }
          if (isEdit && saved && user && saved.tenantId === user.tenantId && saved.businessName !== user.tenantName) {
            setUser({ ...user, tenantName: saved.businessName });
          }
        }}
        columns={[
          { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold text-ink">{r.tenantCode}</span> },
          {
            key: 'name',
            header: 'Business Name',
            render: (r) => (
              <div className="flex items-center gap-2">
                <TableImageThumb images={[{ label: 'Company Logo', url: r.logoUrl }]} />
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-ink">{r.businessName}</span>
                  {r.tenantId === 1 && <Badge translate color="blue">Root</Badge>}
                </div>
              </div>
            ),
          },
          { key: 'email', header: 'Company Email', render: (r) => r.companyEmail || '-' },
          { key: 'phone', header: 'Phone', render: (r) => r.companyPhoneNo || '-' },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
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
    </div>
  );
};
