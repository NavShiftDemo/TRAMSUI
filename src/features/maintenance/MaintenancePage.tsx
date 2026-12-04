import React, { useCallback, useEffect, useState } from 'react';
import { CrudPanel, PageHeader } from '@/components/common';
import { Badge, Tabs } from '@/components/ui';
import {
  maintenanceRecordsService,
  maintenanceTypesService,
  vehiclesService,
} from '@/services/modules.service';
import { MaintenanceTypeDto, VehicleDto, VehicleMaintenanceRecordDto } from '@/types';
import { useAuth } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import { extractErrorMessage, formatVehicleOptionLabel, todayInputDate } from '@/utils';

export const MaintenancePage: React.FC = () => {
  const { hasRole } = useAuth();
  const isDeveloper = hasRole('Developer');
  const [tab, setTab] = useState('records');
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [types, setTypes] = useState<MaintenanceTypeDto[]>([]);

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
    <div className="space-y-6">
      <PageHeader
        title="Fleet Maintenance"
        description="Log vehicle servicing records, odometer/hour readings, and configurable maintenance types."
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'records', label: 'Service Records' },
          { key: 'types', label: 'Maintenance Types' },
        ]}
      />

      {tab === 'records' && (
        <CrudPanel<VehicleMaintenanceRecordDto>
          title="Maintenance Records"
          addLabel="Log Service Record"
          service={maintenanceRecordsService}
          rowKey={(r) => r.vehicleMaintenanceRecordId}
          columns={[
            { key: 'veh', header: 'Vehicle', render: (r) => <span className="font-mono font-semibold text-slate-900">{r.vehicleNumber || `#${r.vehicleId}`}</span> },
            { key: 'type', header: 'Service Type', render: (r) => <Badge color="amber">{r.maintenanceName || `#${r.maintenanceTypeId}`}</Badge> },
            { key: 'date', header: 'Service Date', render: (r) => r.serviceDate },
            { key: 'read', header: 'Reading', render: (r) => r.serviceReading ?? '-' },
            { key: 'next', header: 'Next Reading', render: (r) => r.nextServiceReading ?? '-' },
            { key: 'prov', header: 'Provider / By', render: (r) => r.serviceProviderName || r.servicePerformedBy || '-' },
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
            { name: 'serviceReading', label: 'Service Reading', type: 'number' },
            { name: 'nextServiceReading', label: 'Next Service Reading', type: 'number' },
            { name: 'servicePerformedBy', label: 'Performed By', type: 'text' },
            { name: 'serviceProviderName', label: 'Service Center / Vendor', type: 'text' },
            { name: 'description', label: 'Service Notes', type: 'textarea' },
          ]}
        />
      )}

      {tab === 'types' && (
        <CrudPanel<MaintenanceTypeDto>
          title="Maintenance Types"
          addLabel="Add Maintenance Type"
          service={maintenanceTypesService}
          rowKey={(r) => r.maintenanceTypeId}
          cacheInvalidatePrefix="lookup:maint-types"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => isDeveloper || r.tenantId !== 0}
          canDeleteRow={(r) => isDeveloper || r.tenantId !== 0}
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Maintenance Name', render: (r) => <span className="font-medium text-slate-900">{r.maintenanceName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => <Badge color={r.tenantId === 0 ? 'indigo' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'maintenanceName', label: 'Maintenance Name', type: 'text', required: true },
            { name: 'isActive', label: 'Active', type: 'checkbox', hideOnCreate: true, defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea' },
          ]}
        />
      )}
    </div>
  );
};
