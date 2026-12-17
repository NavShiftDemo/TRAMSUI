import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CrudPanel, QuickCreateVehicleTypeModal } from '@/components/common';
import { Badge, Tabs } from '@/components/ui';
import {
  implementAssetsService,
  implementationMastersService,
  vehicleCategoriesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  AssetStatus,
  ImplementAssetDto,
  ImplementationMasterDto,
  OwnerShipType,
  VehicleCategoryDto,
  VehicleTypeDto,
} from '@/types';
import { useAuth, usePermissions, usePermittedTabs } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import { extractErrorMessage } from '@/utils';

function computeNextImplementCode(items: ImplementAssetDto[]): string {
  let max = 0;
  for (const item of items) {
    const code = item.implementCode || '';
    if (!code.toUpperCase().startsWith('IMP-')) continue;
    const tail = code.slice(4);
    if (/^\d+$/.test(tail)) {
      const num = Number(tail);
      if (Number.isFinite(num) && num > max) max = num;
    }
  }
  return `IMP-${String(max + 1).padStart(4, '0')}`;
}

export const ImplementsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { canAction } = usePermissions();
  const isDeveloper = hasRole('Developer');
  const tabDefs = useMemo(
    () => [
      { key: 'assets', label: 'Implement Assets', menuKey: 'implements' },
      { key: 'masters', label: 'Implementation Masters', menuKey: 'implementation_masters' },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);
  const [masters, setMasters] = useState<ImplementationMasterDto[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeDto[]>([]);
  const [categories, setCategories] = useState<VehicleCategoryDto[]>([]);
  const [nextImplementCode, setNextImplementCode] = useState('IMP-0001');

  const loadLookups = useCallback(async () => {
    try {
      const [m, vt, c, nextCode] = await Promise.all([
        getOrFetch('lookup:impl-masters', () => implementationMastersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:vehicle-types', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:vehicle-categories', () => vehicleCategoriesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        implementAssetsService
          .getNextCode()
          .catch(() =>
            implementAssetsService
              .getAll({ pageNumber: 1, pageSize: 100 })
              .then((r) => computeNextImplementCode(r.items))
              .catch(() => 'IMP-0001')
          ),
      ]);
      setMasters(m);
      setVehicleTypes(vt);
      setCategories(c);
      if (nextCode) setNextImplementCode(nextCode);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load implement lookup options.'));
    }
  }, [getOrFetch, toastError]);

  const handleQuickCreateMaster = async (implementationName: string): Promise<number | undefined> => {
    try {
      const res = await implementationMastersService.create({ implementationName, isActive: true });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:impl-masters');
      setMasters((prev) => [...prev, created]);
      toastSuccess(`Implementation master "${created.implementationName}" added.`);
      return created.implementationMasterId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create implementation master.'));
      return undefined;
    }
  };

  const typePromptResolveRef = useRef<((id: number | undefined) => void) | null>(null);
  const [quickTypePrompt, setQuickTypePrompt] = useState<{ open: boolean; initialName: string }>({
    open: false,
    initialName: '',
  });

  const handleQuickCreateVehicleType = (typeName: string): Promise<number | undefined> =>
    new Promise((resolve) => {
      typePromptResolveRef.current?.(undefined);
      typePromptResolveRef.current = resolve;
      setQuickTypePrompt({ open: true, initialName: typeName });
    });

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

  return (
    <div className="space-y-6">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'assets' && (
        <CrudPanel<ImplementAssetDto>
          title="Implement Assets"
          addLabel="Add Implement Asset"
          service={implementAssetsService}
          rowKey={(r) => r.implementAssetId}
          canCreate={canAction('implements', 'Create')}
          canEdit={canAction('implements', 'Edit')}
          canDelete={canAction('implements', 'Delete')}
          cacheInvalidatePrefix="lookup:impl-assets"
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold text-ink">{r.implementCode}</span> },
            { key: 'name', header: 'Name', render: (r) => r.name || '-' },
            { key: 'master', header: 'Master Type', render: (r) => r.implementationName || '-' },
            { key: 'own', header: 'Ownership', render: (r) => <Badge color="lime">{r.ownershipTypeLabel || OwnerShipType[r.ownershipType]}</Badge> },
            { key: 'status', header: 'Status', render: (r) => <Badge color={r.status === AssetStatus.Active || r.status === AssetStatus.Available ? 'green' : 'slate'}>{r.statusLabel || AssetStatus[r.status]}</Badge> },
          ]}
          fields={[
            {
              name: 'implementCode',
              label: 'Implement Code',
              type: 'text',
              defaultValue: nextImplementCode,
              disabledWhen: () => true,
              excludeFromPayload: true,
              excludeFromDraft: true,
              hint: 'Auto-generated sequentially when saved.',
            },
            { name: 'name', label: 'Display Name', type: 'text', maxLength: 150, placeholder: 'e.g. Hydraulic Rock Breaker' },
            {
              name: 'implementMasterId',
              label: 'Implementation Master',
              type: 'select',
              numericSelect: true,
              placeholder: 'Search or type new implement...',
              onCreateOption: handleQuickCreateMaster,
              options: masters.map((m) => ({ value: m.implementationMasterId, label: m.implementationName })),
            },
            {
              name: 'ownershipType',
              label: 'Ownership Type',
              type: 'select',
              numericSelect: true,
              required: true,
              clearable: false,
              defaultValue: OwnerShipType.Own,
              options: [
                { value: OwnerShipType.Own, label: 'Own' },
                { value: OwnerShipType.Rental, label: 'Rental' },
                { value: OwnerShipType.Lease, label: 'Lease' },
              ],
            },
            {
              name: 'status',
              label: 'Status',
              type: 'select',
              numericSelect: true,
              required: true,
              clearable: false,
              defaultValue: AssetStatus.Active,
              options: [
                { value: AssetStatus.Active, label: 'Active' },
                { value: AssetStatus.Available, label: 'Available' },
                { value: AssetStatus.Assigned, label: 'Assigned' },
                { value: AssetStatus.Maintenance, label: 'Maintenance' },
                { value: AssetStatus.Inactive, label: 'Inactive' },
              ],
            },
            { name: 'imageUrl', label: 'Image URL', type: 'url', maxLength: 500, placeholder: 'https://example.com/implement.jpg' },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 500, placeholder: 'e.g. Heavy-duty rock breaker attachment' },
          ]}
        />
      )}

      {tab === 'masters' && (
        <CrudPanel<ImplementationMasterDto>
          title="Implementation Masters"
          addLabel="Add Implementation Master"
          service={implementationMastersService}
          rowKey={(r) => r.implementationMasterId}
          canCreate={canAction('implementation_masters', 'Create')}
          canEdit={canAction('implementation_masters', 'Edit')}
          canDelete={canAction('implementation_masters', 'Delete')}
          cacheInvalidatePrefix="lookup:impl-masters"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => isDeveloper || r.tenantId !== 0}
          canDeleteRow={(r) => isDeveloper || r.tenantId !== 0}
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Name', render: (r) => <span className="font-medium text-ink">{r.implementationName}</span> },
            { key: 'type', header: 'Vehicle Type', render: (r) => r.typeName || '-' },
            { key: 'scope', header: 'Scope', render: (r) => <Badge color={r.tenantId === 0 ? 'lime' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Active', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'implementationName', label: 'Implementation Name', type: 'text', required: true, maxLength: 150, placeholder: 'e.g. Hydraulic Rock Breaker' },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type',
              type: 'select',
              numericSelect: true,
              placeholder: 'Search or type new vehicle type...',
              onCreateOption: handleQuickCreateVehicleType,
              options: vehicleTypes.map((t) => ({ value: t.vehicleTypeId, label: t.typeName })),
            },
            { name: 'isActive', label: 'Active', type: 'checkbox', hideOnCreate: true, defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Attachment specification and tonnage' },
          ]}
        />
      )}

      <QuickCreateVehicleTypeModal
        isOpen={quickTypePrompt.open}
        initialTypeName={quickTypePrompt.initialName}
        categories={categories}
        onCategoryCreated={(cat) => setCategories((prev) => [...prev, cat])}
        onSuccess={(created) => {
          setVehicleTypes((prev) => [...prev, created]);
          setQuickTypePrompt({ open: false, initialName: '' });
          typePromptResolveRef.current?.(created.vehicleTypeId);
          typePromptResolveRef.current = null;
        }}
        onCancel={() => {
          setQuickTypePrompt({ open: false, initialName: '' });
          typePromptResolveRef.current?.(undefined);
          typePromptResolveRef.current = null;
        }}
      />
    </div>
  );
};
