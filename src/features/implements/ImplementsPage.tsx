import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Hammer, Layers, Wrench } from 'lucide-react';
import { CrudPanel, QuickCreateVehicleTypeModal, TableImageThumb } from '@/components/common';
import { Badge, Select, StatCard, Tabs } from '@/components/ui';
import {
  expensesService,
  implementAssetsService,
  implementationMastersService,
  jobsService,
  maintenanceRecordsService,
  rateCardsService,
  vehicleCategoriesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  AssetStatus,
  ExpenseDto,
  ImplementAssetDto,
  ImplementationMasterDto,
  JobDto,
  OwnerShipType,
  RateCardDto,
  VehicleCategoryDto,
  VehicleMaintenanceRecordDto,
  VehicleTypeDto,
} from '@/types';
import { buildAssetRelatedTables } from '../vehicles/assetDetailTables';
import { useAuth, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import { extractErrorMessage, formatDateTime, getAssetStatusBadgeColor, parseApiDateMs } from '@/utils';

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
  const { canAction, canViewMenu } = usePermissions();
  const { t } = useTranslation();
  const canJobsView = canViewMenu('jobs');
  const canMaintView = canViewMenu('maintenance');
  const canRateCardsView = canViewMenu('rate_cards');
  const canExpensesView = canViewMenu('expenses');
  const isDeveloper = hasRole('Developer');
  const tabDefs = useMemo(
    () => [
      { key: 'assets', label: 'Implement Assets', menuKey: 'implements', icon: <Hammer className="w-4 h-4" /> },
      { key: 'masters', label: 'Implementation Masters', menuKey: 'implementation_masters', icon: <Layers className="w-4 h-4" /> },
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
  const [allAssets, setAllAssets] = useState<ImplementAssetDto[]>([]);

  // Implement asset server filters
  const [filterMasterId, setFilterMasterId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterOwnership, setFilterOwnership] = useState('');

  const activeImplementInspectIdRef = useRef<number | null>(null);
  const [implementRelated, setImplementRelated] = useState<{
    loading: boolean;
    jobs: JobDto[];
    maintenance: VehicleMaintenanceRecordDto[];
    rateCards: RateCardDto[];
    expenses: ExpenseDto[];
  }>({
    loading: false,
    jobs: [],
    maintenance: [],
    rateCards: [],
    expenses: [],
  });

  const handleImplementInspectChange = useCallback(
    async (asset: ImplementAssetDto | null) => {
      if (!asset) {
        if (activeImplementInspectIdRef.current === null) return;
        activeImplementInspectIdRef.current = null;
        setImplementRelated({ loading: false, jobs: [], maintenance: [], rateCards: [], expenses: [] });
        return;
      }
      const targetId = asset.implementAssetId;
      activeImplementInspectIdRef.current = targetId;
      setImplementRelated({ loading: true, jobs: [], maintenance: [], rateCards: [], expenses: [] });
      const [jobsRes, maintRes, rateRes, expRes] = await Promise.allSettled([
        canJobsView
          ? jobsService.getAll({ pageNumber: 1, pageSize: 10, implementAssetId: targetId })
          : Promise.resolve(null),
        canMaintView
          ? maintenanceRecordsService.getByImplement(targetId, { pageNumber: 1, pageSize: 10 })
          : Promise.resolve(null),
        canRateCardsView
          ? rateCardsService.getAll({ pageNumber: 1, pageSize: 10, implementAssetId: targetId })
          : Promise.resolve(null),
        canExpensesView
          ? expensesService.getAll({ pageNumber: 1, pageSize: 10, ImplementAssetId: targetId })
          : Promise.resolve(null),
      ]);
      if (activeImplementInspectIdRef.current !== targetId) return;
      setImplementRelated({
        loading: false,
        jobs: jobsRes.status === 'fulfilled' && jobsRes.value ? jobsRes.value.items : [],
        maintenance: maintRes.status === 'fulfilled' && maintRes.value ? maintRes.value.items : [],
        rateCards: rateRes.status === 'fulfilled' && rateRes.value ? rateRes.value.items : [],
        expenses: expRes.status === 'fulfilled' && expRes.value ? expRes.value.items : [],
      });
    },
    [canJobsView, canMaintView, canRateCardsView, canExpensesView]
  );

  const loadLookups = useCallback(async () => {
    const [mRes, vtRes, cRes, assetsRes, nextCodeRes] = await Promise.allSettled([
      getOrFetch('lookup:impl-masters', () => implementationMastersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicle-types', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicle-categories', () => vehicleCategoriesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:impl-assets', () => implementAssetsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      implementAssetsService
        .getNextCode()
        .catch(() =>
          implementAssetsService
            .getAll({ pageNumber: 1, pageSize: 100 })
            .then((r) => computeNextImplementCode(r.items))
            .catch(() => 'IMP-0001')
        ),
    ]);
    if (mRes.status === 'fulfilled') setMasters(mRes.value);
    if (vtRes.status === 'fulfilled') setVehicleTypes(vtRes.value);
    if (cRes.status === 'fulfilled') setCategories(cRes.value);
    if (assetsRes.status === 'fulfilled') setAllAssets(assetsRes.value);
    if (nextCodeRes.status === 'fulfilled' && nextCodeRes.value) setNextImplementCode(nextCodeRes.value);
    if (
      mRes.status === 'rejected' &&
      vtRes.status === 'rejected' &&
      cRes.status === 'rejected'
    ) {
      toastError(extractErrorMessage(mRes.reason, 'Could not load implement lookup options.'));
    }
  }, [getOrFetch, toastError]);

  const assetStats = useMemo(() => {
    const available = allAssets.filter(
      (a) => a.status === AssetStatus.Available || a.status === AssetStatus.Active
    ).length;
    const assigned = allAssets.filter((a) => a.status === AssetStatus.Assigned).length;
    const maint = allAssets.filter(
      (a) => a.status === AssetStatus.Maintenance || a.status === AssetStatus.Inactive
    ).length;
    return {
      total: allAssets.length,
      available,
      assigned,
      maint,
    };
  }, [allAssets]);

  const assetExtraQuery = useMemo(
    () => ({
      ImplementMasterId: filterMasterId ? Number(filterMasterId) : undefined,
      Status: filterStatus ? (Number(filterStatus) as AssetStatus) : undefined,
      OwnershipType: filterOwnership ? (Number(filterOwnership) as OwnerShipType) : undefined,
    }),
    [filterMasterId, filterStatus, filterOwnership]
  );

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
    <div className="space-y-4">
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
          extraQuery={assetExtraQuery}
          onInspectChange={handleImplementInspectChange}
          getDetailProfile={(asset) => ({
            modalTitle: 'Implement Asset Details',
            initials: (asset.implementCode || 'IM').slice(0, 2).toUpperCase(),
            avatarUrl: asset.imageUrl,
            title: asset.name ? `${asset.implementCode} — ${asset.name}` : asset.implementCode,
            subtitle: asset.implementationName || t('Implement Attachment'),
            statusText: asset.statusLabel || AssetStatus[asset.status],
            statusColor: getAssetStatusBadgeColor(asset.status),
            metaChips: [
              {
                label: asset.ownershipTypeLabel || OwnerShipType[asset.ownershipType],
                icon: <Hammer className="w-3 h-3 text-secondary" />,
              },
            ],
            sections: [
              {
                title: 'Implement Specification',
                icon: <Hammer className="w-4 h-4" />,
                fields: [
                  { label: 'Implement Code', value: <span className="font-mono">{asset.implementCode}</span> },
                  { label: 'Display Name', value: asset.name || '-' },
                  { label: 'Master Type', value: asset.implementationName || '-' },
                  { label: 'Ownership', value: asset.ownershipTypeLabel || OwnerShipType[asset.ownershipType] },
                  { label: 'Created', value: formatDateTime(asset.createdAt) },
                ],
                note: asset.description || undefined,
              },
            ],
            images: [{ label: 'Implement Photo', url: asset.imageUrl }],
            tables: buildAssetRelatedTables({
              mode: 'implement',
              assetId: asset.implementAssetId,
              loading: implementRelated.loading,
              canJobsView,
              jobs: implementRelated.jobs,
              canMaintView,
              maintenance: implementRelated.maintenance,
              canRateCardsView,
              rateCards: implementRelated.rateCards,
              canExpensesView,
              expenses: implementRelated.expenses,
            }),
          })}
          onSaved={() => {
            invalidate('lookup:impl-assets');
            void loadLookups();
          }}
          kpiStrip={
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <StatCard
                label="Total Implements"
                value={assetStats.total}
                accent="slate"
                icon={<Hammer className="w-4 h-4" />}
                subtext={`${masters.length} ${t('Master Types')}`}
                active={filterStatus === ''}
                onClick={() => setFilterStatus('')}
              />
              <StatCard
                label="Available"
                value={assetStats.available}
                accent="emerald"
                icon={<CheckCircle2 className="w-4 h-4" />}
                subtext={t('Ready to attach')}
                active={filterStatus === String(AssetStatus.Available)}
                onClick={() =>
                  setFilterStatus((prev) =>
                    prev === String(AssetStatus.Available)
                      ? ''
                      : String(AssetStatus.Available)
                  )
                }
              />
              <StatCard
                label="Assigned"
                value={assetStats.assigned}
                accent="blue"
                icon={<Layers className="w-4 h-4" />}
                subtext={t('In field duty')}
                active={filterStatus === String(AssetStatus.Assigned)}
                onClick={() =>
                  setFilterStatus((prev) =>
                    prev === String(AssetStatus.Assigned) ? '' : String(AssetStatus.Assigned)
                  )
                }
              />
              <StatCard
                label="Maintenance / Inactive"
                value={assetStats.maint}
                accent="warning"
                icon={<Wrench className="w-4 h-4" />}
                subtext={t('Needs servicing')}
                active={filterStatus === String(AssetStatus.Maintenance)}
                onClick={() =>
                  setFilterStatus((prev) =>
                    prev === String(AssetStatus.Maintenance)
                      ? ''
                      : String(AssetStatus.Maintenance)
                  )
                }
              />
            </div>
          }
          statusFilter={{
            variant: 'badges',
            activeKey: filterStatus,
            onChange: setFilterStatus,
            pills: [
              { key: '', label: 'All', count: assetStats.total, tone: 'dark' },
              { key: String(AssetStatus.Active), label: 'Active', tone: 'green' },
              { key: String(AssetStatus.Available), label: 'Available', tone: 'green' },
              { key: String(AssetStatus.Assigned), label: 'Assigned', tone: 'blue' },
              { key: String(AssetStatus.Maintenance), label: 'Maintenance', tone: 'amber' },
              { key: String(AssetStatus.Inactive), label: 'Inactive', tone: 'red' },
            ],
          }}
          filterSlots={[
            {
              key: 'master',
              label: 'Master Type',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Master Types"
                  value={filterMasterId}
                  onChange={(e) => setFilterMasterId(e.target.value)}
                  options={masters.map((m) => ({
                    value: m.implementationMasterId,
                    label: m.implementationName,
                  }))}
                />
              ),
            },
            {
              key: 'ownership',
              label: 'Ownership',
              node: (
                <Select
                  compact
                  pill
                  clearable
                  placeholder="All Ownerships"
                  value={filterOwnership}
                  onChange={(e) => setFilterOwnership(e.target.value)}
                  options={[
                    { value: OwnerShipType.Own, label: 'Own' },
                    { value: OwnerShipType.Rental, label: 'Rental' },
                    { value: OwnerShipType.Lease, label: 'Lease' },
                  ]}
                />
              ),
            },
          ]}
          activeFilterCount={[filterMasterId, filterOwnership].filter(Boolean).length}
          onClearFilters={() => {
            setFilterMasterId('');
            setFilterOwnership('');
          }}
          sortOptions={[
            { value: 'codeAsc', label: 'Code (A–Z)', compare: (a, b) => a.implementCode.localeCompare(b.implementCode) },
            { value: 'newest', label: 'Date (Newest)', compare: (a, b) => parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt) },
          ]}
          csvFilename="trams-implements"
          csvColumns={[
            { header: 'Implement Code', value: (r) => r.implementCode },
            { header: 'Name', value: (r) => r.name || '' },
            { header: 'Master Type', value: (r) => r.implementationName || '' },
            { header: 'Ownership', value: (r) => r.ownershipTypeLabel || OwnerShipType[r.ownershipType] },
            { header: 'Status', value: (r) => r.statusLabel || AssetStatus[r.status] },
          ]}
          columns={[
            {
              key: 'code',
              header: 'Code',
              render: (r) => (
                <div className="flex items-center gap-2">
                  <TableImageThumb images={[{ label: 'Implement Photo', url: r.imageUrl }]} />
                  <span className="font-mono font-semibold text-ink">{r.implementCode}</span>
                </div>
              ),
            },
            { key: 'name', header: 'Name', render: (r) => r.name || '-' },
            { key: 'master', header: 'Master Type', render: (r) => r.implementationName || '-' },
            { key: 'own', header: 'Ownership', render: (r) => <Badge translate color="blue">{r.ownershipTypeLabel || OwnerShipType[r.ownershipType]}</Badge> },
            { key: 'status', header: 'Status', render: (r) => <Badge translate color={getAssetStatusBadgeColor(r.status)}>{r.statusLabel || AssetStatus[r.status]}</Badge> },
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
              translateOptions: true,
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
              translateOptions: true,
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
            { name: 'imageUrl', label: 'Implement Image', type: 'image', uploadFolder: 'implements', maxLength: 500, placeholder: 'Upload an image or paste https://...' },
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
          getDetailProfile={(master) => ({
            modalTitle: 'Implementation Master Details',
            initials: (master.implementationName || 'IM').slice(0, 2).toUpperCase(),
            title: master.implementationName,
            subtitle: master.typeName || t('Implement Category'),
            statusText: master.isActive ? 'Active' : 'Inactive',
            statusColor: master.isActive ? 'green' : 'red',
            metaChips: [
              {
                label: master.tenantId === 0 ? 'All Tenants' : 'Organization',
                icon: <Layers className="w-3 h-3 text-secondary" />,
              },
            ],
            sections: [
              {
                title: 'Master Specification',
                icon: <Layers className="w-4 h-4" />,
                fields: [
                  { label: 'Implementation Name', value: master.implementationName },
                  { label: 'Vehicle Type', value: master.typeName || '-' },
                  {
                    label: 'Scope',
                    value: (
                      <Badge translate color={master.tenantId === 0 ? 'blue' : 'slate'}>
                        {master.tenantId === 0 ? 'All Tenants' : 'Organization'}
                      </Badge>
                    ),
                  },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={master.isActive ? 'green' : 'red'}>
                        {master.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                  { label: 'Created', value: formatDateTime(master.createdAt) },
                ],
                note: master.description || undefined,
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
            { value: 'nameAsc', label: 'Name (A–Z)', compare: (a, b) => a.implementationName.localeCompare(b.implementationName) },
          ]}
          csvFilename="trams-implementation-masters"
          csvColumns={[
            { header: 'Implementation Name', value: (r) => r.implementationName },
            { header: 'Vehicle Type', value: (r) => r.typeName || '' },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            { key: 'name', header: 'Name', render: (r) => <span className="font-medium text-ink">{r.implementationName}</span> },
            { key: 'type', header: 'Vehicle Type', render: (r) => r.typeName || '-' },
            { key: 'scope', header: 'Scope', render: (r) => <Badge translate color={r.tenantId === 0 ? 'blue' : 'slate'}>{r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'act', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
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
