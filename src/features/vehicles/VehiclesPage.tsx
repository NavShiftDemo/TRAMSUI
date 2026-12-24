import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Calendar, CheckCircle2, FolderTree, Fuel, Gauge, Layers, Shapes, Truck, Wrench } from 'lucide-react';
import { CrudPanel, QuickCreateVehicleTypeModal, TableImageThumb } from '@/components/common';
import { Badge, StatCard, Tabs } from '@/components/ui';
import {
  expensesService,
  fuelTypesService,
  jobsService,
  maintenanceRecordsService,
  rateCardsService,
  vehicleBrandsService,
  vehicleCategoriesService,
  vehiclesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  AssetStatus,
  ExpenseDto,
  FuelTypeDto,
  JobDto,
  OwnerShipType,
  RateCardDto,
  VehicleBrandDto,
  VehicleCategoryDto,
  VehicleDto,
  VehicleMaintenanceRecordDto,
  VehicleMasterStatus,
  VehicleTypeDto,
} from '@/types';
import { buildAssetRelatedTables } from './assetDetailTables';
import { useAuth, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  formatVehicleNumberInput,
  getAssetStatusBadgeColor,
  parseApiDateMs,
  validateCurrencyAmount,
  validateIndianVehicleNumber,
  validateWholeNumber,
} from '@/utils';

const masterStatusOptions = [
  { value: VehicleMasterStatus.Active, label: 'Active' },
  { value: VehicleMasterStatus.Inactive, label: 'Inactive' },
];

const ownershipOptions = [
  { value: OwnerShipType.Own, label: 'Own' },
  { value: OwnerShipType.Rental, label: 'Rental' },
  { value: OwnerShipType.Lease, label: 'Lease' },
];

const assetStatusOptions = [
  { value: AssetStatus.Active, label: 'Active' },
  { value: AssetStatus.Available, label: 'Available' },
  { value: AssetStatus.Assigned, label: 'Assigned' },
  { value: AssetStatus.Maintenance, label: 'Maintenance' },
  { value: AssetStatus.Inactive, label: 'Inactive' },
];

export const VehiclesPage: React.FC = () => {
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
      { key: 'vehicles', label: 'Vehicles', menuKey: 'vehicles', icon: <Truck className="w-4 h-4" /> },
      { key: 'categories', label: 'Categories', menuKey: 'vehicle_categories', icon: <FolderTree className="w-4 h-4" /> },
      { key: 'types', label: 'Types', menuKey: 'vehicle_types', icon: <Shapes className="w-4 h-4" /> },
      { key: 'brands', label: 'Brands', menuKey: 'vehicle_brands', icon: <Award className="w-4 h-4" /> },
      { key: 'fuels', label: 'Fuel Types', menuKey: 'fuel_types', icon: <Fuel className="w-4 h-4" /> },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [categories, setCategories] = useState<VehicleCategoryDto[]>([]);
  const [types, setTypes] = useState<VehicleTypeDto[]>([]);
  const [brands, setBrands] = useState<VehicleBrandDto[]>([]);
  const [fuels, setFuels] = useState<FuelTypeDto[]>([]);
  const [allVehiclesLookup, setAllVehiclesLookup] = useState<VehicleDto[]>([]);
  const [vehicleStatusFilterKey, setVehicleStatusFilterKey] = useState('all');

  const activeVehicleInspectIdRef = useRef<number | null>(null);
  const [vehicleRelated, setVehicleRelated] = useState<{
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

  const handleVehicleInspectChange = useCallback(
    async (vehicle: VehicleDto | null) => {
      if (!vehicle) {
        if (activeVehicleInspectIdRef.current === null) return;
        activeVehicleInspectIdRef.current = null;
        setVehicleRelated({ loading: false, jobs: [], maintenance: [], rateCards: [], expenses: [] });
        return;
      }
      const targetId = vehicle.vehicleId;
      activeVehicleInspectIdRef.current = targetId;
      setVehicleRelated({ loading: true, jobs: [], maintenance: [], rateCards: [], expenses: [] });
      const [jobsRes, maintRes, rateRes, expRes] = await Promise.allSettled([
        canJobsView
          ? jobsService.getAll({ pageNumber: 1, pageSize: 10, vehicleId: targetId })
          : Promise.resolve(null),
        canMaintView
          ? maintenanceRecordsService.getByVehicle(targetId, { pageNumber: 1, pageSize: 10 })
          : Promise.resolve(null),
        canRateCardsView
          ? rateCardsService.getAll({ pageNumber: 1, pageSize: 10, vehicleId: targetId })
          : Promise.resolve(null),
        canExpensesView
          ? expensesService.getAll({ pageNumber: 1, pageSize: 10, VehicleId: targetId })
          : Promise.resolve(null),
      ]);
      if (activeVehicleInspectIdRef.current !== targetId) return;
      setVehicleRelated({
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
    const [catsRes, typsRes, brdsRes, flsRes, vehsRes] = await Promise.allSettled([
      getOrFetch('lookup:vehicle-categories', () => vehicleCategoriesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicle-types', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicle-brands', () => vehicleBrandsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:fuel-types', () => fuelTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:vehicles', () => vehiclesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
    ]);
    if (catsRes.status === 'fulfilled') setCategories(catsRes.value);
    if (typsRes.status === 'fulfilled') setTypes(typsRes.value);
    if (brdsRes.status === 'fulfilled') setBrands(brdsRes.value);
    if (flsRes.status === 'fulfilled') setFuels(flsRes.value);
    if (vehsRes.status === 'fulfilled') setAllVehiclesLookup(vehsRes.value);
    if (
      catsRes.status === 'rejected' &&
      typsRes.status === 'rejected' &&
      brdsRes.status === 'rejected' &&
      flsRes.status === 'rejected'
    ) {
      toastError(extractErrorMessage(catsRes.reason, 'Could not load vehicle master options.'));
    }
  }, [getOrFetch, toastError]);

  const vehicleStats = useMemo(() => {
    const readyCount = allVehiclesLookup.filter(
      (v) => v.vehicleStatus === AssetStatus.Active || v.vehicleStatus === AssetStatus.Available
    ).length;
    const assignedCount = allVehiclesLookup.filter(
      (v) => v.vehicleStatus === AssetStatus.Assigned
    ).length;
    const maintCount = allVehiclesLookup.filter(
      (v) => v.vehicleStatus === AssetStatus.Maintenance || v.vehicleStatus === AssetStatus.Inactive
    ).length;
    const implementCapableCount = allVehiclesLookup.filter((v) => v.isImplement).length;
    return {
      total: allVehiclesLookup.length,
      readyCount,
      assignedCount,
      maintCount,
      implementCapableCount,
    };
  }, [allVehiclesLookup]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

  const handleQuickCreateCategory = async (categoryName: string): Promise<number | undefined> => {
    try {
      const res = await vehicleCategoriesService.create({ categoryName });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:vehicle-categories');
      setCategories((prev) => [...prev, created]);
      toastSuccess(`Vehicle category "${created.categoryName}" added.`);
      return created.vehicleCategoryId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create vehicle category.'));
      return undefined;
    }
  };

  const typePromptResolveRef = useRef<((id: number | undefined) => void) | null>(null);
  const [quickTypePrompt, setQuickTypePrompt] = useState<{ open: boolean; initialName: string }>({
    open: false,
    initialName: '',
  });

  const handleQuickCreateType = (typeName: string): Promise<number | undefined> =>
    new Promise((resolve) => {
      typePromptResolveRef.current?.(undefined);
      typePromptResolveRef.current = resolve;
      setQuickTypePrompt({ open: true, initialName: typeName });
    });

  const handleQuickCreateBrand = async (brandName: string): Promise<number | undefined> => {
    try {
      const res = await vehicleBrandsService.create({ brandName });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:vehicle-brands');
      setBrands((prev) => [...prev, created]);
      toastSuccess(`Vehicle brand "${created.brandName}" added.`);
      return created.vehicleBrandId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create vehicle brand.'));
      return undefined;
    }
  };

  const handleQuickCreateFuel = async (fuelName: string): Promise<number | undefined> => {
    try {
      const res = await fuelTypesService.create({ fuelName });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:fuel-types');
      setFuels((prev) => [...prev, created]);
      toastSuccess(`Fuel type "${created.fuelName}" added.`);
      return created.fuelTypeId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create fuel type.'));
      return undefined;
    }
  };

  const masterBadge = (status: VehicleMasterStatus) => (
    <Badge translate color={status === VehicleMasterStatus.Active ? 'green' : 'red'}>
      {status === VehicleMasterStatus.Active ? 'Active' : status === VehicleMasterStatus.Inactive ? 'Inactive' : 'Deleted'}
    </Badge>
  );

  const scopeBadge = (tenantId?: number) => (
    <Badge translate color={tenantId === 0 ? 'blue' : 'slate'}>
      {tenantId === 0 ? 'All Tenants' : 'Organization'}
    </Badge>
  );

  const canModifyRow = (tenantId?: number) => isDeveloper || tenantId !== 0;

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'vehicles' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <StatCard
              label="Total Vehicles"
              value={vehicleStats.total}
              accent="slate"
              icon={<Truck className="w-4 h-4" />}
              subtext={`${vehicleStats.assignedCount} ${t('Assigned')}`}
              active={vehicleStatusFilterKey === 'all'}
              onClick={() => setVehicleStatusFilterKey('all')}
            />
            <StatCard
              label="Active Fleet"
              value={vehicleStats.readyCount}
              accent="emerald"
              icon={<CheckCircle2 className="w-4 h-4" />}
              subtext={t('Active & Available')}
              active={vehicleStatusFilterKey === String(AssetStatus.Active)}
              onClick={() =>
                setVehicleStatusFilterKey((prev) =>
                  prev === String(AssetStatus.Active) ? 'all' : String(AssetStatus.Active)
                )
              }
            />
            <StatCard
              label="Maintenance / Inactive"
              value={vehicleStats.maintCount}
              accent="warning"
              icon={<Wrench className="w-4 h-4" />}
              subtext={t('Out of dispatch')}
              active={vehicleStatusFilterKey === String(AssetStatus.Maintenance)}
              onClick={() =>
                setVehicleStatusFilterKey((prev) =>
                  prev === String(AssetStatus.Maintenance)
                    ? 'all'
                    : String(AssetStatus.Maintenance)
                )
              }
            />
            <StatCard
              label="Supports Implements"
              value={vehicleStats.implementCapableCount}
              accent="blue"
              icon={<Layers className="w-4 h-4" />}
              subtext={t('Attachment capable')}
            />
          </div>

          <CrudPanel<VehicleDto>
            title="Vehicles"
            addLabel="Add Vehicle"
            service={vehiclesService}
            rowKey={(r) => r.vehicleId}
            canCreate={canAction('vehicles', 'Create')}
            canEdit={canAction('vehicles', 'Edit')}
            canDelete={canAction('vehicles', 'Delete')}
            cacheInvalidatePrefix="lookup:vehicles"
            onInspectChange={handleVehicleInspectChange}
            getDetailProfile={(vehicle) => ({
              modalTitle: 'Vehicle Details',
              initials: (vehicle.vehicleNumber || 'VH').slice(0, 2).toUpperCase(),
              avatarUrl: vehicle.imageUrl,
              title: vehicle.vehicleNumber,
              subtitle:
                [vehicle.brandName, vehicle.modelName, vehicle.typeName]
                  .filter(Boolean)
                  .join(' • ') || t('Registered Asset'),
              statusText: vehicle.vehicleStatusLabel || AssetStatus[vehicle.vehicleStatus],
              statusColor: getAssetStatusBadgeColor(vehicle.vehicleStatus),
              metaChips: [
                {
                  label: vehicle.ownershipTypeLabel || OwnerShipType[vehicle.ownershipType],
                  icon: <Truck className="w-3 h-3 text-secondary" />,
                },
                ...(vehicle.fuelName
                  ? [{ label: vehicle.fuelName, icon: <Fuel className="w-3 h-3 text-secondary" /> }]
                  : []),
                ...(vehicle.currentKilometers != null
                  ? [
                      {
                        label: `${vehicle.currentKilometers.toLocaleString()} ${t('km/hr')}`,
                        icon: <Gauge className="w-3 h-3 text-secondary" />,
                      },
                    ]
                  : []),
              ],
              sections: [
                {
                  title: 'Asset Specification',
                  icon: <Truck className="w-4 h-4" />,
                  fields: [
                    { label: 'Vehicle Number', value: <span className="font-mono">{vehicle.vehicleNumber}</span> },
                    { label: 'Vehicle Type', value: vehicle.typeName || '-' },
                    { label: 'Brand', value: vehicle.brandName || '-' },
                    { label: 'Model Name', value: vehicle.modelName || '-' },
                    { label: 'Fuel Type', value: vehicle.fuelName || '-' },
                    { label: 'Supports Implements', value: vehicle.isImplement ? 'Yes' : 'No' },
                  ],
                },
                {
                  title: 'Telemetry & Purchase',
                  icon: <Calendar className="w-4 h-4" />,
                  fields: [
                    {
                      label: 'Current KM / Hours',
                      value: vehicle.currentKilometers != null ? `${vehicle.currentKilometers}` : '-',
                    },
                    {
                      label: 'Top Speed',
                      value: vehicle.topSpeed != null ? `${vehicle.topSpeed}` : '-',
                    },
                    { label: 'Manufacturing Year', value: vehicle.manufacturingYear ?? '-' },
                    { label: 'Purchase Date', value: vehicle.purchaseDate || '-' },
                    {
                      label: 'Purchase Price',
                      value: vehicle.purchasePrice != null ? formatCurrency(vehicle.purchasePrice) : '-',
                    },
                    { label: 'Created', value: formatDateTime(vehicle.createdAt) },
                  ],
                  note: vehicle.description || undefined,
                },
              ],
              images: [
                { label: 'Vehicle Photo', url: vehicle.imageUrl },
                { label: 'RC Book', url: vehicle.rcBookUrl },
                { label: 'Insurance', url: vehicle.insuranceUrl },
                { label: 'Fitness Certificate', url: vehicle.fitnessCertUrl },
                { label: 'Permit', url: vehicle.permitUrl },
              ],
              tables: buildAssetRelatedTables({
                mode: 'vehicle',
                assetId: vehicle.vehicleId,
                loading: vehicleRelated.loading,
                canJobsView,
                jobs: vehicleRelated.jobs,
                canMaintView,
                maintenance: vehicleRelated.maintenance,
                canRateCardsView,
                rateCards: vehicleRelated.rateCards,
                canExpensesView,
                expenses: vehicleRelated.expenses,
              }),
            })}
            importantNotes={[
              'Enter valid Indian RC formats (e.g. TN01AB1234 or Bharat Series 22BH1234AA).',
              'Enable Supports Implements when this vehicle attaches implements during dispatch jobs.',
            ]}
            procedureSteps={[
              'Fill Vehicle Number, Type, Brand, Fuel, Ownership, and Status.',
              'Click Submit to save, or click any row in the table to inspect full asset details.',
            ]}
            onSaved={() => {
              invalidate('lookup:vehicles');
              void loadLookups();
            }}
            statusFilter={{
              variant: 'badges',
              includeCounts: true,
              activeKey: vehicleStatusFilterKey,
              onChange: setVehicleStatusFilterKey,
              getKey: (r) => String(r.vehicleStatus),
              pills: [
                { key: 'all', label: 'All', tone: 'dark' },
                { key: String(AssetStatus.Active), label: 'Active', tone: 'green' },
                { key: String(AssetStatus.Available), label: 'Available', tone: 'green' },
                { key: String(AssetStatus.Assigned), label: 'Assigned', tone: 'blue' },
                { key: String(AssetStatus.Maintenance), label: 'Maintenance', tone: 'amber' },
                { key: String(AssetStatus.Inactive), label: 'Inactive', tone: 'red' },
              ],
            }}
            sortOptions={[
              {
                value: 'numAsc',
                label: 'Vehicle No. (A–Z)',
                compare: (a, b) => (a.vehicleNumber || '').localeCompare(b.vehicleNumber || ''),
              },
              {
                value: 'kmDesc',
                label: 'KM / Hours: High to Low',
                compare: (a, b) => Number(b.currentKilometers || 0) - Number(a.currentKilometers || 0),
              },
              {
                value: 'newest',
                label: 'Date (Newest)',
                compare: (a, b) => parseApiDateMs(b.createdAt) - parseApiDateMs(a.createdAt),
              },
            ]}
            csvFilename="trams-vehicles"
            csvColumns={[
              { header: 'Vehicle No.', value: (r) => r.vehicleNumber },
              { header: 'Model', value: (r) => r.modelName || '' },
              { header: 'Type', value: (r) => r.typeName || '' },
              { header: 'Brand', value: (r) => r.brandName || '' },
              { header: 'Fuel', value: (r) => r.fuelName || '' },
              { header: 'Ownership', value: (r) => r.ownershipTypeLabel || OwnerShipType[r.ownershipType] },
              { header: 'Status', value: (r) => r.vehicleStatusLabel || AssetStatus[r.vehicleStatus] },
              { header: 'Current KM / Hours', value: (r) => r.currentKilometers ?? '' },
              { header: 'Purchase Price', value: (r) => r.purchasePrice ?? '' },
            ]}
          columns={[
            {
              key: 'num',
              header: 'Vehicle No.',
              render: (r) => (
                <div className="flex items-center gap-2">
                  <TableImageThumb
                    images={[
                      { label: 'Vehicle Photo', url: r.imageUrl },
                      { label: 'RC Book', url: r.rcBookUrl },
                      { label: 'Insurance', url: r.insuranceUrl },
                      { label: 'Fitness Certificate', url: r.fitnessCertUrl },
                      { label: 'Permit', url: r.permitUrl },
                    ]}
                  />
                  <span className="font-mono font-semibold text-ink">{r.vehicleNumber}</span>
                </div>
              ),
            },
            { key: 'model', header: 'Model', render: (r) => r.modelName || '-' },
            { key: 'type', header: 'Type', render: (r) => r.typeName || '-' },
            { key: 'brand', header: 'Brand', render: (r) => r.brandName || '-' },
            { key: 'fuel', header: 'Fuel', render: (r) => r.fuelName || '-' },
            { key: 'own', header: 'Ownership', render: (r) => <Badge translate color="blue">{r.ownershipTypeLabel || OwnerShipType[r.ownershipType]}</Badge> },
            {
              key: 'st',
              header: 'Status',
              render: (r) => (
                <Badge translate color={getAssetStatusBadgeColor(r.vehicleStatus)}>
                  {r.vehicleStatusLabel || AssetStatus[r.vehicleStatus]}
                </Badge>
              ),
            },
            { key: 'km', header: 'KM / Price', render: (r) => r.purchasePrice ? formatCurrency(r.purchasePrice) : r.currentKilometers ?? '-' },
          ]}
          fields={[
            {
              name: 'vehicleNumber',
              label: 'Vehicle Number',
              type: 'text',
              required: true,
              maxLength: 50,
              autoCapitalize: 'characters',
              placeholder: 'e.g. TN01AB1234 or 22BH1234AA',
              formatOnChange: formatVehicleNumberInput,
              validate: validateIndianVehicleNumber,
            },
            { name: 'modelName', label: 'Model Name', type: 'text', maxLength: 100, placeholder: 'e.g. 3DX Super / Tipper 2518' },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type',
              type: 'select',
              numericSelect: true,
              required: true,
              placeholder: 'Search or type new (e.g. JCB)...',
              onCreateOption: handleQuickCreateType,
              options: types.map((t) => ({ value: t.vehicleTypeId, label: t.typeName })),
            },
            {
              name: 'vehicleBrandId',
              label: 'Brand',
              type: 'select',
              numericSelect: true,
              required: true,
              placeholder: 'Search or type new brand...',
              onCreateOption: handleQuickCreateBrand,
              options: brands.map((b) => ({ value: b.vehicleBrandId, label: b.brandName })),
            },
            {
              name: 'fuelTypeId',
              label: 'Fuel Type',
              type: 'select',
              numericSelect: true,
              required: true,
              placeholder: 'Search or type new fuel...',
              onCreateOption: handleQuickCreateFuel,
              options: fuels.map((f) => ({ value: f.fuelTypeId, label: f.fuelName })),
            },
            { name: 'ownershipType', label: 'Ownership', type: 'select', numericSelect: true, translateOptions: true, required: true, clearable: false, defaultValue: OwnerShipType.Own, options: ownershipOptions },
            { name: 'vehicleStatus', label: 'Status', type: 'select', numericSelect: true, translateOptions: true, required: true, clearable: false, defaultValue: AssetStatus.Active, options: assetStatusOptions },
            {
              name: 'manufacturingYear',
              label: 'Mfg Year',
              type: 'number',
              inputMode: 'numeric',
              min: 1900,
              max: 2100,
              placeholder: 'e.g. 2024',
              validate: validateWholeNumber,
            },
            { name: 'purchaseDate', label: 'Purchase Date', type: 'date' },
            {
              name: 'purchasePrice',
              label: 'Purchase Price',
              type: 'number',
              inputMode: 'decimal',
              min: 0,
              placeholder: 'e.g. 2500000',
              validate: validateCurrencyAmount,
            },
            { name: 'currentKilometers', label: 'Current KM / Hours', type: 'number', inputMode: 'decimal', min: 0, placeholder: 'e.g. 12500' },
            { name: 'topSpeed', label: 'Top Speed', type: 'number', inputMode: 'decimal', min: 0, placeholder: 'e.g. 80' },
            { name: 'isImplement', label: 'Supports Implements', type: 'checkbox', defaultValue: false },
            { name: 'imageUrl', label: 'Vehicle Image', type: 'image', uploadFolder: 'vehicles', maxLength: 500, placeholder: 'Upload an image or paste https://...' },
            { name: 'description', label: 'Notes', type: 'textarea', maxLength: 500, placeholder: 'e.g. 4WD backhoe loader with AC cabin' },
          ]}
        />
        </div>
      )}

      {tab === 'categories' && (
        <CrudPanel<VehicleCategoryDto>
          title="Vehicle Categories"
          addLabel="Add Category"
          service={vehicleCategoriesService}
          rowKey={(r) => r.vehicleCategoryId}
          canCreate={canAction('vehicle_categories', 'Create')}
          canEdit={canAction('vehicle_categories', 'Edit')}
          canDelete={canAction('vehicle_categories', 'Delete')}
          cacheInvalidatePrefix="lookup:vehicle-categories"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => canModifyRow(r.tenantId)}
          canDeleteRow={(r) => canModifyRow(r.tenantId)}
          getDetailProfile={(cat) => ({
            modalTitle: 'Category Details',
            initials: (cat.categoryName || 'CT').slice(0, 2).toUpperCase(),
            title: cat.categoryName,
            subtitle: t('Vehicle Category'),
            statusText: cat.status === VehicleMasterStatus.Active ? 'Active' : 'Inactive',
            statusColor: cat.status === VehicleMasterStatus.Active ? 'green' : 'red',
            metaChips: [{ label: cat.tenantId === 0 ? 'All Tenants' : 'Organization', icon: <FolderTree className="w-3 h-3 text-secondary" /> }],
            sections: [
              {
                title: 'Category Information',
                icon: <FolderTree className="w-4 h-4" />,
                fields: [
                  { label: 'Category Name', value: cat.categoryName },
                  { label: 'Scope', value: scopeBadge(cat.tenantId) },
                  { label: 'Status', value: masterBadge(cat.status) },
                ],
                note: cat.description || undefined,
              },
            ],
          })}
          onSaved={() => void loadLookups()}
          statusFilter={{
            variant: 'segmented',
            includeCounts: true,
            getKey: (r) => String(r.status),
            pills: [
              { key: 'all', label: 'All' },
              { key: String(VehicleMasterStatus.Active), label: 'Active' },
              { key: String(VehicleMasterStatus.Inactive), label: 'Inactive' },
            ],
          }}
          sortOptions={[
            { value: 'nameAsc', label: 'Name (A–Z)', compare: (a, b) => a.categoryName.localeCompare(b.categoryName) },
          ]}
          csvFilename="trams-vehicle-categories"
          csvColumns={[
            { header: 'Category Name', value: (r) => r.categoryName },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Description', value: (r) => r.description || '' },
            { header: 'Status', value: (r) => VehicleMasterStatus[r.status] || '' },
          ]}
          columns={[
            { key: 'name', header: 'Category Name', render: (r) => <span className="font-medium text-ink">{r.categoryName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            { name: 'categoryName', label: 'Category Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Earthmoving' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, translateOptions: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Heavy construction and excavation vehicles' },
          ]}
        />
      )}

      {tab === 'types' && (
        <CrudPanel<VehicleTypeDto>
          title="Vehicle Types"
          addLabel="Add Type"
          service={vehicleTypesService}
          rowKey={(r) => r.vehicleTypeId}
          canCreate={canAction('vehicle_types', 'Create')}
          canEdit={canAction('vehicle_types', 'Edit')}
          canDelete={canAction('vehicle_types', 'Delete')}
          cacheInvalidatePrefix="lookup:vehicle-types"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => canModifyRow(r.tenantId)}
          canDeleteRow={(r) => canModifyRow(r.tenantId)}
          getDetailProfile={(vt) => ({
            modalTitle: 'Vehicle Type Details',
            initials: (vt.typeName || 'VT').slice(0, 2).toUpperCase(),
            title: vt.typeName,
            subtitle: vt.categoryName || t('Vehicle Type'),
            statusText: vt.status === VehicleMasterStatus.Active ? 'Active' : 'Inactive',
            statusColor: vt.status === VehicleMasterStatus.Active ? 'green' : 'red',
            metaChips: [{ label: vt.tenantId === 0 ? 'All Tenants' : 'Organization', icon: <Shapes className="w-3 h-3 text-secondary" /> }],
            sections: [
              {
                title: 'Type Classification',
                icon: <Shapes className="w-4 h-4" />,
                fields: [
                  { label: 'Type Name', value: vt.typeName },
                  { label: 'Category', value: vt.categoryName || `#${vt.vehicleCategoryId}` },
                  { label: 'Scope', value: scopeBadge(vt.tenantId) },
                  { label: 'Status', value: masterBadge(vt.status) },
                ],
                note: vt.description || undefined,
              },
            ],
          })}
          onSaved={() => void loadLookups()}
          statusFilter={{
            variant: 'segmented',
            includeCounts: true,
            getKey: (r) => String(r.status),
            pills: [
              { key: 'all', label: 'All' },
              { key: String(VehicleMasterStatus.Active), label: 'Active' },
              { key: String(VehicleMasterStatus.Inactive), label: 'Inactive' },
            ],
          }}
          sortOptions={[
            { value: 'nameAsc', label: 'Name (A–Z)', compare: (a, b) => a.typeName.localeCompare(b.typeName) },
          ]}
          csvFilename="trams-vehicle-types"
          csvColumns={[
            { header: 'Type Name', value: (r) => r.typeName },
            { header: 'Category', value: (r) => r.categoryName || `#${r.vehicleCategoryId}` },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Status', value: (r) => VehicleMasterStatus[r.status] || '' },
          ]}
          columns={[
            { key: 'name', header: 'Type Name', render: (r) => <span className="font-medium text-ink">{r.typeName}</span> },
            { key: 'cat', header: 'Category', render: (r) => r.categoryName || `#${r.vehicleCategoryId}` },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            {
              name: 'vehicleCategoryId',
              label: 'Category',
              type: 'select',
              numericSelect: true,
              required: true,
              placeholder: 'Search or type new category...',
              onCreateOption: handleQuickCreateCategory,
              options: categories.map((c) => ({ value: c.vehicleCategoryId, label: c.categoryName })),
            },
            { name: 'typeName', label: 'Type Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Backhoe Loader' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, translateOptions: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Standard front loader with rear excavator' },
          ]}
        />
      )}

      {tab === 'brands' && (
        <CrudPanel<VehicleBrandDto>
          title="Vehicle Brands"
          addLabel="Add Brand"
          service={vehicleBrandsService}
          rowKey={(r) => r.vehicleBrandId}
          canCreate={canAction('vehicle_brands', 'Create')}
          canEdit={canAction('vehicle_brands', 'Edit')}
          canDelete={canAction('vehicle_brands', 'Delete')}
          cacheInvalidatePrefix="lookup:vehicle-brands"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => canModifyRow(r.tenantId)}
          canDeleteRow={(r) => canModifyRow(r.tenantId)}
          getDetailProfile={(br) => ({
            modalTitle: 'Brand Details',
            initials: (br.brandName || 'BR').slice(0, 2).toUpperCase(),
            title: br.brandName,
            subtitle: t('Vehicle Brand'),
            statusText: br.status === VehicleMasterStatus.Active ? 'Active' : 'Inactive',
            statusColor: br.status === VehicleMasterStatus.Active ? 'green' : 'red',
            metaChips: [{ label: br.tenantId === 0 ? 'All Tenants' : 'Organization', icon: <Award className="w-3 h-3 text-secondary" /> }],
            sections: [
              {
                title: 'Brand Information',
                icon: <Award className="w-4 h-4" />,
                fields: [
                  { label: 'Brand Name', value: br.brandName },
                  { label: 'Scope', value: scopeBadge(br.tenantId) },
                  { label: 'Status', value: masterBadge(br.status) },
                ],
                note: br.description || undefined,
              },
            ],
          })}
          onSaved={() => void loadLookups()}
          statusFilter={{
            variant: 'segmented',
            includeCounts: true,
            getKey: (r) => String(r.status),
            pills: [
              { key: 'all', label: 'All' },
              { key: String(VehicleMasterStatus.Active), label: 'Active' },
              { key: String(VehicleMasterStatus.Inactive), label: 'Inactive' },
            ],
          }}
          sortOptions={[
            { value: 'nameAsc', label: 'Name (A–Z)', compare: (a, b) => a.brandName.localeCompare(b.brandName) },
          ]}
          csvFilename="trams-vehicle-brands"
          csvColumns={[
            { header: 'Brand Name', value: (r) => r.brandName },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Status', value: (r) => VehicleMasterStatus[r.status] || '' },
          ]}
          columns={[
            { key: 'name', header: 'Brand Name', render: (r) => <span className="font-medium text-ink">{r.brandName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            { name: 'brandName', label: 'Brand Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. JCB' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, translateOptions: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Equipment manufacturer details' },
          ]}
        />
      )}

      {tab === 'fuels' && (
        <CrudPanel<FuelTypeDto>
          title="Fuel Types"
          addLabel="Add Fuel Type"
          service={fuelTypesService}
          rowKey={(r) => r.fuelTypeId}
          canCreate={canAction('fuel_types', 'Create')}
          canEdit={canAction('fuel_types', 'Edit')}
          canDelete={canAction('fuel_types', 'Delete')}
          cacheInvalidatePrefix="lookup:fuel-types"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => canModifyRow(r.tenantId)}
          canDeleteRow={(r) => canModifyRow(r.tenantId)}
          getDetailProfile={(ft) => ({
            modalTitle: 'Fuel Type Details',
            initials: (ft.fuelName || 'FT').slice(0, 2).toUpperCase(),
            title: ft.fuelName,
            subtitle: t('Fuel Specification'),
            statusText: ft.status === VehicleMasterStatus.Active ? 'Active' : 'Inactive',
            statusColor: ft.status === VehicleMasterStatus.Active ? 'green' : 'red',
            metaChips: [{ label: ft.tenantId === 0 ? 'All Tenants' : 'Organization', icon: <Fuel className="w-3 h-3 text-secondary" /> }],
            sections: [
              {
                title: 'Fuel Type Information',
                icon: <Fuel className="w-4 h-4" />,
                fields: [
                  { label: 'Fuel Name', value: ft.fuelName },
                  { label: 'Scope', value: scopeBadge(ft.tenantId) },
                  { label: 'Status', value: masterBadge(ft.status) },
                ],
              },
            ],
          })}
          onSaved={() => void loadLookups()}
          statusFilter={{
            variant: 'segmented',
            includeCounts: true,
            getKey: (r) => String(r.status),
            pills: [
              { key: 'all', label: 'All' },
              { key: String(VehicleMasterStatus.Active), label: 'Active' },
              { key: String(VehicleMasterStatus.Inactive), label: 'Inactive' },
            ],
          }}
          sortOptions={[
            { value: 'nameAsc', label: 'Name (A–Z)', compare: (a, b) => a.fuelName.localeCompare(b.fuelName) },
          ]}
          csvFilename="trams-fuel-types"
          csvColumns={[
            { header: 'Fuel Name', value: (r) => r.fuelName },
            { header: 'Scope', value: (r) => (r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Status', value: (r) => VehicleMasterStatus[r.status] || '' },
          ]}
          columns={[
            { key: 'name', header: 'Fuel Name', render: (r) => <span className="font-medium text-ink">{r.fuelName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            { name: 'fuelName', label: 'Fuel Name', type: 'text', required: true, maxLength: 50, placeholder: 'e.g. Diesel' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, translateOptions: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
          ]}
        />
      )}

      <QuickCreateVehicleTypeModal
        isOpen={quickTypePrompt.open}
        initialTypeName={quickTypePrompt.initialName}
        categories={categories}
        onCategoryCreated={(cat) => setCategories((prev) => [...prev, cat])}
        onSuccess={(created) => {
          setTypes((prev) => [...prev, created]);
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
