import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, IdCard, Phone, UserCheck, Users, X } from 'lucide-react';
import { CrudPanel, DetailProfileLayout } from '@/components/common';
import { Badge, Button, StatCard } from '@/components/ui';
import { driversService, usersService } from '@/services/modules.service';
import { DriverOperatorDto, UserDto } from '@/types';
import { usePermissions, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatUpperCodeInput,
  validateLicenseNo,
  validateWholeNumber,
} from '@/utils';

function getDriverInitials(name?: string | null): string {
  const parts = (name || 'DR').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function parseDateValue(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const ddmmyyyy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dateStr.trim());
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd)).getTime();
  }
  const ts = new Date(dateStr).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export const DriversPage: React.FC = () => {
  const { t } = useTranslation();
  const { canAction } = usePermissions();
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [allDrivers, setAllDrivers] = useState<DriverOperatorDto[]>([]);
  const [inspectedDriver, setInspectedDriver] = useState<DriverOperatorDto | null>(null);

  const loadDriverSummary = useCallback(() => {
    void getOrFetch('lookup:drivers', () =>
      driversService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)
    )
      .then(setAllDrivers)
      .catch(() => setAllDrivers([]));
  }, [getOrFetch]);

  useEffect(() => {
    void getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items))
      .then(setUsers)
      .catch((err) => useToastStore.getState().error(extractErrorMessage(err, 'Could not load user directory.')));
    loadDriverSummary();
  }, [getOrFetch, loadDriverSummary]);

  const driverStats = useMemo(() => {
    const now = Date.now();
    const soonThreshold = now + 30 * 24 * 60 * 60 * 1000;
    const activeCount = allDrivers.filter((d) => d.isActive).length;
    const inactiveCount = allDrivers.length - activeCount;
    const seniorCount = allDrivers.filter((d) => (d.experienceYears ?? 0) >= 5).length;
    const licenseAttentionCount = allDrivers.filter((d) => {
      const exp = parseDateValue(d.licenseExpiryDate);
      return exp !== null && exp <= soonThreshold;
    }).length;
    return {
      total: allDrivers.length,
      activeCount,
      inactiveCount,
      seniorCount,
      licenseAttentionCount,
    };
  }, [allDrivers]);

  return (
    <div className="space-y-4">
      <CrudPanel<DriverOperatorDto>
        useModuleHeader
        headerIcon={<UserCheck className="w-6 h-6" />}
        title="Drivers"
        addLabel="Add Driver Profile"
        service={driversService}
        rowKey={(r) => r.driverOperatorId}
        canCreate={canAction('drivers', 'Create')}
        canEdit={canAction('drivers', 'Edit')}
        canDelete={canAction('drivers', 'Delete')}
        cacheInvalidatePrefix="lookup:drivers"
        selectedRowKey={inspectedDriver?.driverOperatorId ?? null}
        kpiStrip={
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <StatCard
              label="Total Drivers"
              value={driverStats.total}
              accent="slate"
              icon={<Users className="w-4 h-4" />}
              subtext={`${driverStats.activeCount} ${t('Active')} · ${driverStats.inactiveCount} ${t('Inactive')}`}
            />
            <StatCard
              label="Active Drivers"
              value={driverStats.activeCount}
              accent="emerald"
              icon={<CheckCircle2 className="w-4 h-4" />}
              subtext={t('Ready for Duty')}
            />
            <StatCard
              label="License Attention"
              value={driverStats.licenseAttentionCount}
              accent="warning"
              icon={<IdCard className="w-4 h-4" />}
              subtext={t('Expired or within 30d')}
            />
            <StatCard
              label="Senior Crew (5+ Yrs)"
              value={driverStats.seniorCount}
              accent="blue"
              icon={<Award className="w-4 h-4" />}
              subtext={t('Experienced operators')}
            />
          </div>
        }
        statusFilter={{
          variant: 'segmented',
          includeCounts: true,
          getKey: (r) => (r.isActive ? 'active' : 'inactive'),
          pills: [
            { key: 'all', label: 'All Drivers' },
            { key: 'active', label: 'Active' },
            { key: 'inactive', label: 'Inactive' },
          ],
        }}
        sortOptions={[
          {
            value: 'nameAsc',
            label: 'Name (A–Z)',
            compare: (a, b) => (a.driverName || '').localeCompare(b.driverName || ''),
          },
          {
            value: 'expDesc',
            label: 'Experience: High to Low',
            compare: (a, b) => (b.experienceYears ?? 0) - (a.experienceYears ?? 0),
          },
          {
            value: 'licSoon',
            label: 'License Expiry (Soonest)',
            compare: (a, b) =>
              (parseDateValue(a.licenseExpiryDate) ?? Number.MAX_SAFE_INTEGER) -
              (parseDateValue(b.licenseExpiryDate) ?? Number.MAX_SAFE_INTEGER),
          },
        ]}
        csvFilename="trams-drivers"
        csvColumns={[
          { header: 'Driver Name', value: (r) => r.driverName || `#${r.userId}` },
          { header: 'Phone', value: (r) => r.driverPhone || '' },
          { header: 'License No.', value: (r) => r.licenseNo || '' },
          { header: 'License Expiry', value: (r) => r.licenseExpiryDate || '' },
          { header: 'Experience (Yrs)', value: (r) => r.experienceYears ?? '' },
          { header: 'Specialization', value: (r) => r.specialization || '' },
          { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
        ]}
        onRowClick={(row) => setInspectedDriver(row)}
        importantNotes={[
          'Each driver profile maps 1-to-1 with an existing user account.',
          'Click any driver row in the list to inspect full license and experience details.',
        ]}
        procedureSteps={[
          'Select the User Account and enter License Number & Expiry Date.',
          'Add Experience Years / Specialization and click Submit.',
        ]}
        onSaved={(saved) => {
          invalidate('lookup:drivers');
          loadDriverSummary();
          if (saved && inspectedDriver?.driverOperatorId === saved.driverOperatorId) {
            setInspectedDriver(saved);
          }
        }}
        columns={[
          { key: 'name', header: 'Driver Name', render: (r) => <span className="font-medium text-ink">{r.driverName || `${t('User')} #${r.userId}`}</span> },
          { key: 'phone', header: 'Phone', render: (r) => r.driverPhone || '-' },
          { key: 'lic', header: 'License No.', render: (r) => <span className="font-mono">{r.licenseNo || '-'}</span> },
          { key: 'exp', header: 'License Expiry', render: (r) => r.licenseExpiryDate || '-' },
          { key: 'yrs', header: 'Experience', render: (r) => (r.experienceYears != null ? `${r.experienceYears} ${t('yrs')}` : '-') },
          { key: 'spec', header: 'Specialization', render: (r) => r.specialization || '-' },
          { key: 'st', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
        ]}
        fields={[
          {
            name: 'userId',
            label: 'User Account',
            type: 'select',
            numericSelect: true,
            required: true,
            disabledOnEdit: true,
            options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.phoneNo})` })),
          },
          {
            name: 'licenseNo',
            label: 'License Number',
            type: 'text',
            maxLength: 50,
            minLength: 6,
            autoCapitalize: 'characters',
            placeholder: 'e.g. TN01 20200012345',
            formatOnChange: (v) => formatUpperCodeInput(v, true),
            validate: validateLicenseNo,
          },
          { name: 'licenseExpiryDate', label: 'License Expiry Date', type: 'date' },
          {
            name: 'experienceYears',
            label: 'Experience (Years)',
            type: 'number',
            inputMode: 'numeric',
            min: 0,
            max: 80,
            placeholder: 'e.g. 5',
            validate: validateWholeNumber,
          },
          { name: 'specialization', label: 'Specialization', type: 'text', placeholder: 'e.g. Excavator / Heavy Crane', maxLength: 100 },
          { name: 'isActive', label: 'Driver Active', type: 'checkbox', defaultValue: true },
        ]}
      />
      {inspectedDriver && (
        <DetailProfileLayout
          initials={getDriverInitials(inspectedDriver.driverName)}
          title={inspectedDriver.driverName || `${t('User')} #${inspectedDriver.userId}`}
          subtitle={inspectedDriver.specialization || t('Driver & Machine Operator')}
          statusText={inspectedDriver.isActive ? 'Active' : 'Inactive'}
          statusColor={inspectedDriver.isActive ? 'green' : 'red'}
          metaChips={[
            ...(inspectedDriver.licenseNo
              ? [{ label: inspectedDriver.licenseNo, icon: <IdCard className="w-3 h-3 text-secondary" /> }]
              : []),
            ...(inspectedDriver.experienceYears != null
              ? [{ label: `${inspectedDriver.experienceYears} ${t('yrs')}`, icon: <Award className="w-3 h-3 text-secondary" /> }]
              : []),
          ]}
          action={
            <Button size="sm" variant="outline" onClick={() => setInspectedDriver(null)}>
              <X className="w-3.5 h-3.5" />
              {t('Close modal')}
            </Button>
          }
          sections={[
            {
              title: 'Driver License & Experience',
              icon: <IdCard className="w-4 h-4" />,
              fields: [
                { label: 'License Number', value: inspectedDriver.licenseNo ? <span className="font-mono">{inspectedDriver.licenseNo}</span> : '-' },
                { label: 'License Expiry Date', value: inspectedDriver.licenseExpiryDate || '-' },
                { label: 'Experience', value: inspectedDriver.experienceYears != null ? `${inspectedDriver.experienceYears} ${t('yrs')}` : '-' },
                { label: 'Specialization', value: inspectedDriver.specialization || '-' },
              ],
            },
            {
              title: 'Contact & Account',
              icon: <UserCheck className="w-4 h-4" />,
              fields: [
                {
                  label: 'Phone',
                  value: inspectedDriver.driverPhone ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-secondary" />
                      {inspectedDriver.driverPhone}
                    </span>
                  ) : (
                    '-'
                  ),
                },
                { label: 'User Account', value: `#${inspectedDriver.userId}` },
              ],
            },
          ]}
        />
      )}
    </div>
  );
};
