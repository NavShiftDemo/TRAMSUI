import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Wrench } from 'lucide-react';
import { CrudPanel, ModuleHeaderBar } from '@/components/common';
import { Badge, DatePicker, Select, Tabs } from '@/components/ui';
import {
  maintenanceRecordsService,
  maintenanceTypesService,
  vehiclesService,
} from '@/services/modules.service';
import { MaintenanceTypeDto, VehicleDto, VehicleMaintenanceRecordDto } from '@/types';
import { useAuth, usePermissions, usePermittedTabs } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatVehicleOptionLabel,
  toApiDateOnly,
  toInputDateOnly,
  todayInputDate,
} from '@/utils';

export const MaintenancePage: React.FC = () => {
  const { hasRole } = useAuth();
  const { canAction } = usePermissions();
  const isDeveloper = hasRole('Developer');
  const tabDefs = useMemo(
    () => [
      { key: 'records', label: 'Service Records', menuKey: 'maintenance' },
      { key: 'types', label: 'Maintenance Types', menuKey: 'maintenance_types' },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [types, setTypes] = useState<MaintenanceTypeDto[]>([]);

  // Maintenance record server filters
  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterTypeId, setFilterTypeId] = useState('');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');

  const recordsExtraQuery = useMemo(
    () => ({
      vehicleId: filterVehicleId ? Number(filterVehicleId) : undefined,
      maintenanceTypeId: filterTypeId ? Number(filterTypeId) : undefined,
      fromDate: toApiDateOnly(filterFromDate),
      toDate: toApiDateOnly(filterToDate),
    }),
    [filterVehicleId, filterTypeId, filterFromDate, filterToDate]
  );

  const loadLookups = useCallback(async () => {
    try {
      const [v, t] = await Promise.all([
        getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:maint-types', () => maintenanceTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      ]);
      setVehicles(v);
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
      <ModuleHeaderBar
        title="Maintenance"
        icon={<Wrench className="w-6 h-6" />}
      />

      <div className="bg-surface border border-line rounded-xl px-4 pt-2 shadow-card">
        <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />
      </div>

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
                  onChange={(e) => setFilterVehicleId(e.target.value)}
                  options={vehicles.map((v) => ({
                    value: v.vehicleId,
                    label: formatVehicleOptionLabel(v),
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
          activeFilterCount={[filterVehicleId, filterTypeId, filterFromDate, filterToDate].filter(Boolean).length}
          onClearFilters={() => {
            setFilterVehicleId('');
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
            { header: 'Vehicle', value: (r) => r.vehicleNumber || `#${r.vehicleId}` },
            { header: 'Service Type', value: (r) => r.maintenanceName || `#${r.maintenanceTypeId}` },
            { header: 'Service Date', value: (r) => r.serviceDate },
            { header: 'Reading', value: (r) => r.serviceReading ?? '' },
            { header: 'Next Reading', value: (r) => r.nextServiceReading ?? '' },
            { header: 'Performed By', value: (r) => r.servicePerformedBy || '' },
            { header: 'Provider', value: (r) => r.serviceProviderName || '' },
            { header: 'Notes', value: (r) => r.description || '' },
          ]}
          columns={[
            { key: 'veh', header: 'Vehicle', render: (r) => <span className="font-mono font-semibold text-ink">{r.vehicleNumber || `#${r.vehicleId}`}</span> },
            { key: 'type', header: 'Service Type', render: (r) => <Badge color="amber">{r.maintenanceName || `#${r.maintenanceTypeId}`}</Badge> },
            { key: 'date', header: 'Service Date', render: (r) => r.serviceDate },
            { key: 'read', header: 'Reading', render: (r) => r.serviceReading ?? '-' },
            { key: 'next', header: 'Next Reading', render: (r) => r.nextServiceReading ?? '-' },
            { key: 'perf', header: 'Performed By', render: (r) => r.servicePerformedBy || r.serviceProviderName || '-' },
          ]}
          fields={[
            {
              name: 'vehicleId',
              label: 'Vehicle',
              type: 'select',
              numericSelect: true,
              required: true,
              options: vehicles.map((v) => ({ value: v.vehicleId, label: formatVehicleOptionLabel(v) })),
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
            { key: 'scope', header: 'Scope', render: (r) => <Badge color={r.tenantId === 0 ? 'blue' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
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
