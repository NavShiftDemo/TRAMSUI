import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Gauge, Tags, Wrench } from 'lucide-react';
import { CrudPanel, TableImageThumb } from '@/components/common';
import { Badge, DatePicker, Select, Tabs } from '@/components/ui';
import {
  implementAssetsService,
  maintenanceRecordsService,
  maintenanceTypesService,
  vehiclesService,
} from '@/services/modules.service';
import { ImplementAssetDto, MaintenanceTypeDto, VehicleDto, VehicleMaintenanceRecordDto } from '@/types';
import { useAuth, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatDateTime,
  formatVehicleOptionLabel,
  toApiDateOnly,
  toInputDateOnly,
  todayInputDate,
} from '@/utils';

export const MaintenancePage: React.FC = () => {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const { canAction } = usePermissions();
  const isDeveloper = hasRole('Developer');
  const tabDefs = useMemo(
    () => [
      { key: 'records', label: 'Service Records', menuKey: 'maintenance', icon: <Wrench className="w-4 h-4" /> },
      { key: 'types', label: 'Maintenance Types', menuKey: 'maintenance_types', icon: <Tags className="w-4 h-4" /> },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [implementAssets, setImplementAssets] = useState<ImplementAssetDto[]>([]);
  const [types, setTypes] = useState<MaintenanceTypeDto[]>([]);

  // Maintenance record server filters
  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterImplementAssetId, setFilterImplementAssetId] = useState('');
  const [filterTypeId, setFilterTypeId] = useState('');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');

  const recordsExtraQuery = useMemo(
    () => ({
      vehicleId: filterVehicleId ? Number(filterVehicleId) : undefined,
      implementAssetId: filterImplementAssetId ? Number(filterImplementAssetId) : undefined,
      maintenanceTypeId: filterTypeId ? Number(filterTypeId) : undefined,
      fromDate: toApiDateOnly(filterFromDate),
      toDate: toApiDateOnly(filterToDate),
    }),
    [filterVehicleId, filterImplementAssetId, filterTypeId, filterFromDate, filterToDate]
  );

  const loadLookups = useCallback(async () => {
    try {
      const [v, imp, t] = await Promise.all([
        getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:implements', () => implementAssetsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:maint-types', () => maintenanceTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      ]);
      setVehicles(v);
      setImplementAssets(imp);
      setTypes(t);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load maintenance lookup options.'));
    }
  }, [getOrFetch, toastError]);

  const handleQuickCreateMaintType = async (maintenanceName: string): Promise<number | undefined> => {
    try {
      const res = await maintenanceTypesService.create({ maintenanceName });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:maint-types');
      setTypes((prev) => [...prev, created]);
      toastSuccess(`Maintenance type "${created.maintenanceName}" added.`);
      return created.maintenanceTypeId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create maintenance type.'));
      return undefined;
    }
  };

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'records' && (
        <CrudPanel<VehicleMaintenanceRecordDto>
          title="Maintenance Records"
          addLabel="Log Service Record"
          service={maintenanceRecordsService}
          rowKey={(r) => r.vehicleMaintenanceRecordId}
          canCreate={canAction('maintenance', 'Create')}
          canEdit={canAction('maintenance', 'Edit')}
          canDelete={canAction('maintenance', 'Delete')}
          extraQuery={recordsExtraQuery}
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
                  onChange={(e) => {
                    setFilterVehicleId(e.target.value);
                    if (e.target.value) setFilterImplementAssetId('');
                  }}
                  options={vehicles.map((v) => ({
                    value: v.vehicleId,
                    label: formatVehicleOptionLabel(v),
                  }))}
                />
              ),
            },
            {
              key: 'implement',
              label: 'Implement Asset',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Implements"
                  value={filterImplementAssetId}
                  onChange={(e) => {
                    setFilterImplementAssetId(e.target.value);
                    if (e.target.value) setFilterVehicleId('');
                  }}
                  options={implementAssets.map((i) => ({
                    value: i.implementAssetId,
                    label: `${i.implementCode}${i.name ? ` - ${i.name}` : ''}${i.implementationName ? ` (${i.implementationName})` : ''}`,
                  }))}
                />
              ),
            },
            {
              key: 'type',
              label: 'Maintenance Type',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Types"
                  value={filterTypeId}
                  onChange={(e) => setFilterTypeId(e.target.value)}
                  options={types.map((t) => ({
                    value: t.maintenanceTypeId,
                    label: t.maintenanceName,
                  }))}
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
          activeFilterCount={[filterVehicleId, filterImplementAssetId, filterTypeId, filterFromDate, filterToDate].filter(Boolean).length}
          onClearFilters={() => {
            setFilterVehicleId('');
            setFilterImplementAssetId('');
            setFilterTypeId('');
            setFilterFromDate('');
            setFilterToDate('');
          }}
          sortOptions={[
            {
              value: 'dateDesc',
              label: 'Service Date (Newest)',
              compare: (a, b) =>
                (toInputDateOnly(b.serviceDate) || '').localeCompare(
                  toInputDateOnly(a.serviceDate) || ''
                ),
            },
            {
              value: 'readDesc',
              label: 'Reading: High to Low',
              compare: (a, b) => Number(b.serviceReading || 0) - Number(a.serviceReading || 0),
            },
          ]}
          csvFilename="trams-maintenance-records"
          csvColumns={[
            { header: 'Asset Type', value: (r) => (r.implementAssetId ? 'Implement' : 'Vehicle') },
            {
              header: 'Vehicle / Implement',
              value: (r) =>
                r.implementAssetId
                  ? `${r.implementCode || `#${r.implementAssetId}`}${r.implementName ? ` - ${r.implementName}` : ''}`
                  : r.vehicleNumber || (r.vehicleId ? `#${r.vehicleId}` : ''),
            },
            { header: 'Service Type', value: (r) => r.maintenanceName || `#${r.maintenanceTypeId}` },
            { header: 'Service Date', value: (r) => r.serviceDate },
            { header: 'Reading', value: (r) => r.serviceReading ?? '' },
            { header: 'Next Reading', value: (r) => r.nextServiceReading ?? '' },
            { header: 'Performed By', value: (r) => r.servicePerformedBy || '' },
            { header: 'Provider', value: (r) => r.serviceProviderName || '' },
            { header: 'Notes', value: (r) => r.description || '' },
          ]}
          columns={[
            {
              key: 'asset',
              header: 'Vehicle / Implement',
              render: (r) => (
                <div className="flex items-center gap-2">
                  <TableImageThumb images={[{ label: 'Service Invoice', url: r.invoiceUrl }]} />
                  {r.implementAssetId ? (
                    <div className="flex flex-col">
                      <span className="font-mono font-semibold text-ink">
                        {r.implementCode || `#${r.implementAssetId}`}
                      </span>
                      <span className="text-[11px] text-secondary">
                        {t('Implement')}{r.implementName ? ` • ${r.implementName}` : ''}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      <span className="font-mono font-semibold text-ink">
                        {r.vehicleNumber || (r.vehicleId ? `#${r.vehicleId}` : '-')}
                      </span>
                      <span className="text-[11px] text-secondary">{t('Vehicle')}</span>
                    </div>
                  )}
                </div>
              ),
            },
            { key: 'type', header: 'Service Type', render: (r) => <Badge color="amber">{r.maintenanceName || `#${r.maintenanceTypeId}`}</Badge> },
            { key: 'date', header: 'Service Date', render: (r) => r.serviceDate },
            { key: 'read', header: 'Reading', render: (r) => r.serviceReading ?? '-' },
            { key: 'next', header: 'Next Reading', render: (r) => r.nextServiceReading ?? '-' },
            { key: 'perf', header: 'Performed By', render: (r) => r.servicePerformedBy || r.serviceProviderName || '-' },
          ]}
          getDetailProfile={(rec) => {
            const targetLabel = rec.implementAssetId
              ? `${rec.implementCode || `#${rec.implementAssetId}`}${rec.implementName ? ` - ${rec.implementName}` : ''}`
              : rec.vehicleNumber || (rec.vehicleId ? `#${rec.vehicleId}` : '-');
            return {
              modalTitle: 'Maintenance Record Details',
              initials: 'MN',
              title: targetLabel,
              subtitle: rec.maintenanceName || `#${rec.maintenanceTypeId}`,
              statusText: rec.serviceDate,
              statusColor: 'amber',
              metaChips: [
                {
                  label: rec.implementAssetId ? t('Implement') : t('Vehicle'),
                  icon: <Wrench className="w-3 h-3 text-secondary" />,
                },
                {
                  label: rec.serviceDate,
                  icon: <Calendar className="w-3 h-3 text-secondary" />,
                },
                ...(rec.serviceReading != null
                  ? [
                      {
                        label: `${rec.serviceReading}`,
                        icon: <Gauge className="w-3 h-3 text-secondary" />,
                      },
                    ]
                  : []),
              ],
              sections: [
                {
                  title: 'Service Summary',
                  icon: <Wrench className="w-4 h-4" />,
                  fields: [
                    { label: 'Asset Type', value: rec.implementAssetId ? 'Implement' : 'Vehicle' },
                    { label: 'Vehicle / Implement', value: <span className="font-mono">{targetLabel}</span> },
                    { label: 'Service Type', value: rec.maintenanceName || `#${rec.maintenanceTypeId}` },
                    { label: 'Service Date', value: rec.serviceDate },
                    { label: 'Created', value: formatDateTime(rec.createdAt) },
                  ],
                },
                {
                  title: 'Readings & Provider',
                  icon: <Gauge className="w-4 h-4" />,
                  fields: [
                    { label: 'Service Reading', value: rec.serviceReading ?? '-' },
                    { label: 'Next Service Reading', value: rec.nextServiceReading ?? '-' },
                    { label: 'Performed By', value: rec.servicePerformedBy || '-' },
                    { label: 'Service Provider', value: rec.serviceProviderName || '-' },
                  ],
                  note: rec.description || undefined,
                },
              ],
              images: [{ label: 'Service Invoice', url: rec.invoiceUrl }],
            };
          }}
          mapRowToForm={(row) => ({
            assetType: row.implementAssetId ? 'implement' : 'vehicle',
            vehicleId: row.vehicleId ?? '',
            implementAssetId: row.implementAssetId ?? '',
            maintenanceTypeId: row.maintenanceTypeId ?? '',
            serviceDate: toInputDateOnly(row.serviceDate) || todayInputDate(),
            serviceReading: row.serviceReading ?? '',
            nextServiceReading: row.nextServiceReading ?? '',
            servicePerformedBy: row.servicePerformedBy ?? '',
            serviceProviderName: row.serviceProviderName ?? '',
            description: row.description ?? '',
          })}
          fields={[
            {
              name: 'assetType',
              label: 'Maintenance For',
              type: 'toggle',
              required: true,
              defaultValue: 'vehicle',
              excludeFromPayload: true,
              options: [
                { value: 'vehicle', label: 'Vehicle' },
                { value: 'implement', label: 'Implement' },
              ],
              onChangeEffect: (nextVal) =>
                nextVal === 'implement' ? { vehicleId: '' } : { implementAssetId: '' },
            },
            {
              name: 'vehicleId',
              label: 'Vehicle',
              type: 'select',
              numericSelect: true,
              searchable: true,
              clearable: true,
              hiddenWhen: (form) => form.assetType === 'implement',
              requiredWhen: (form) => form.assetType !== 'implement',
              options: vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
            },
            {
              name: 'implementAssetId',
              label: 'Implement Asset',
              type: 'select',
              numericSelect: true,
              searchable: true,
              clearable: true,
              hiddenWhen: (form) => form.assetType !== 'implement',
              requiredWhen: (form) => form.assetType === 'implement',
              options: implementAssets.map((i) => ({
                value: i.implementAssetId,
                label: `${i.implementCode}${i.name ? ` - ${i.name}` : ''}${i.implementationName ? ` (${i.implementationName})` : ''}`,
              })),
            },
            {
              name: 'maintenanceTypeId',
              label: 'Maintenance Type',
              type: 'select',
              numericSelect: true,
              required: true,
              placeholder: 'Search or type new service type...',
              onCreateOption: handleQuickCreateMaintType,
              options: types.map((t) => ({ value: t.maintenanceTypeId, label: t.maintenanceName })),
            },
            { name: 'serviceDate', label: 'Service Date', type: 'date', required: true, defaultValue: todayInputDate() },
            { name: 'serviceReading', label: 'Service Reading', type: 'number', inputMode: 'decimal', min: 0, placeholder: 'e.g. 12500' },
            {
              name: 'nextServiceReading',
              label: 'Next Service Reading',
              type: 'number',
              inputMode: 'decimal',
              min: 0,
              placeholder: 'e.g. 15000',
              validate: (value, form) => {
                if (value === '' || value === null || value === undefined) return null;
                const currentVal = form.serviceReading;
                if (currentVal === '' || currentVal === null || currentVal === undefined) return null;
                const nextNum = Number(value);
                const curNum = Number(currentVal);
                if (!Number.isNaN(nextNum) && !Number.isNaN(curNum) && nextNum < curNum) {
                  return 'Next service reading must be greater than or equal to service reading.';
                }
                return null;
              },
            },
            { name: 'servicePerformedBy', label: 'Performed By', type: 'text', maxLength: 150, placeholder: 'e.g. Karthik Mechanics' },
            { name: 'serviceProviderName', label: 'Service Center / Vendor', type: 'text', maxLength: 150, placeholder: 'e.g. Sri Murugan Auto Works' },
            { name: 'description', label: 'Service Notes', type: 'textarea', maxLength: 500, placeholder: 'e.g. Engine oil & hydraulic filter changed' },
          ]}
        />
      )}

      {tab === 'types' && (
        <CrudPanel<MaintenanceTypeDto>
          title="Maintenance Types"
          addLabel="Add Maintenance Type"
          service={maintenanceTypesService}
          rowKey={(r) => r.maintenanceTypeId}
          canCreate={canAction('maintenance_types', 'Create')}
          canEdit={canAction('maintenance_types', 'Edit')}
          canDelete={canAction('maintenance_types', 'Delete')}
          cacheInvalidatePrefix="lookup:maint-types"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => isDeveloper || r.tenantId !== 0}
          canDeleteRow={(r) => isDeveloper || r.tenantId !== 0}
          getDetailProfile={(mt) => ({
            modalTitle: 'Maintenance Type Details',
            initials: (mt.maintenanceName || 'MT').slice(0, 2).toUpperCase(),
            title: mt.maintenanceName,
            subtitle: t('Service Category'),
            statusText: mt.isActive ? 'Active' : 'Inactive',
            statusColor: mt.isActive ? 'green' : 'red',
            metaChips: [
              {
                label: mt.tenantId === 0 ? 'All Tenants' : 'Organization',
                icon: <Tags className="w-3 h-3 text-secondary" />,
              },
            ],
            sections: [
              {
                title: 'Maintenance Type Information',
                icon: <Tags className="w-4 h-4" />,
                fields: [
                  { label: 'Maintenance Name', value: mt.maintenanceName },
                  {
                    label: 'Scope',
                    value: (
                      <Badge translate color={mt.tenantId === 0 ? 'blue' : 'slate'}>
                        {mt.tenantId === 0 ? 'All Tenants' : 'Organization'}
                      </Badge>
                    ),
                  },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={mt.isActive ? 'green' : 'red'}>
                        {mt.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                  { label: 'Created', value: formatDateTime(mt.createdAt) },
                ],
                note: mt.description || undefined,
              },
            ],
          })}
          onSaved={() => void loadLookups()}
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
              compare: (a, b) => a.maintenanceName.localeCompare(b.maintenanceName),
            },
          ]}
          csvFilename="trams-maintenance-types"
          csvColumns={[
            { header: 'Maintenance Name', value: (r) => r.maintenanceName },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Description', value: (r) => r.description || '' },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            { key: 'name', header: 'Maintenance Name', render: (r) => <span className="font-medium text-ink">{r.maintenanceName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => <Badge translate color={r.tenantId === 0 ? 'blue' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'maintenanceName', label: 'Maintenance Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Full Engine Service' },
            { name: 'isActive', label: 'Active', type: 'checkbox', hideOnCreate: true, defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Periodic 500-hour inspection & fluid check' },
          ]}
        />
      )}
    </div>
  );
};
