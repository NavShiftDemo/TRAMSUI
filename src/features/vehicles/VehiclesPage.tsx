import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CrudPanel, QuickCreateVehicleTypeModal } from '@/components/common';
import { Badge, Tabs } from '@/components/ui';
import {
  fuelTypesService,
  vehicleBrandsService,
  vehicleCategoriesService,
  vehiclesService,
  vehicleTypesService,
} from '@/services/modules.service';
import {
  AssetStatus,
  FuelTypeDto,
  OwnerShipType,
  VehicleBrandDto,
  VehicleCategoryDto,
  VehicleDto,
  VehicleMasterStatus,
  VehicleTypeDto,
} from '@/types';
import { useAuth, usePermissions, usePermittedTabs } from '@/hooks';
import { useCacheStore, useToastStore } from '@/store';
import {
  extractErrorMessage,
  formatCurrency,
  formatVehicleNumberInput,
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
  const { canAction } = usePermissions();
  const isDeveloper = hasRole('Developer');
  const tabDefs = useMemo(
    () => [
      { key: 'vehicles', label: 'Vehicles', menuKey: 'vehicles' },
      { key: 'categories', label: 'Categories', menuKey: 'vehicle_categories' },
      { key: 'types', label: 'Types', menuKey: 'vehicle_types' },
      { key: 'brands', label: 'Brands', menuKey: 'vehicle_brands' },
      { key: 'fuels', label: 'Fuel Types', menuKey: 'fuel_types' },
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

  const loadLookups = useCallback(async () => {
    try {
      const [cats, typs, brds, fls] = await Promise.all([
        getOrFetch('lookup:vehicle-categories', () => vehicleCategoriesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:vehicle-types', () => vehicleTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:vehicle-brands', () => vehicleBrandsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:fuel-types', () => fuelTypesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      ]);
      setCategories(cats);
      setTypes(typs);
      setBrands(brds);
      setFuels(fls);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load vehicle master options.'));
    }
  }, [getOrFetch, toastError]);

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
    <Badge color={status === VehicleMasterStatus.Active ? 'green' : 'slate'}>
      {status === VehicleMasterStatus.Active ? 'Active' : status === VehicleMasterStatus.Inactive ? 'Inactive' : 'Deleted'}
    </Badge>
  );

  const scopeBadge = (tenantId?: number) => (
    <Badge color={tenantId === 0 ? 'lime' : 'slate'}>
      {tenantId === 0 ? 'All Tenants' : 'Organization'}
    </Badge>
  );

  const canModifyRow = (tenantId?: number) => isDeveloper || tenantId !== 0;

  return (
    <div className="space-y-6">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'vehicles' && (
        <CrudPanel<VehicleDto>
          title="Vehicles"
          addLabel="Add Vehicle"
          service={vehiclesService}
          rowKey={(r) => r.vehicleId}
          canCreate={canAction('vehicles', 'Create')}
          canEdit={canAction('vehicles', 'Edit')}
          canDelete={canAction('vehicles', 'Delete')}
          cacheInvalidatePrefix="lookup:vehicles"
          columns={[
            { key: 'num', header: 'Vehicle No.', render: (r) => <span className="font-mono font-semibold text-ink">{r.vehicleNumber}</span> },
            { key: 'model', header: 'Model', render: (r) => r.modelName || '-' },
            { key: 'type', header: 'Type', render: (r) => r.typeName || '-' },
            { key: 'brand', header: 'Brand', render: (r) => r.brandName || '-' },
            { key: 'fuel', header: 'Fuel', render: (r) => r.fuelName || '-' },
            { key: 'own', header: 'Ownership', render: (r) => <Badge color="lime">{r.ownershipTypeLabel || OwnerShipType[r.ownershipType]}</Badge> },
            {
              key: 'st',
              header: 'Status',
              render: (r) => (
                <Badge color={r.vehicleStatus === AssetStatus.Active || r.vehicleStatus === AssetStatus.Available ? 'green' : r.vehicleStatus === AssetStatus.Maintenance ? 'amber' : 'slate'}>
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
            { name: 'ownershipType', label: 'Ownership', type: 'select', numericSelect: true, required: true, clearable: false, defaultValue: OwnerShipType.Own, options: ownershipOptions },
            { name: 'vehicleStatus', label: 'Status', type: 'select', numericSelect: true, required: true, clearable: false, defaultValue: AssetStatus.Active, options: assetStatusOptions },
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
            { name: 'imageUrl', label: 'Image URL', type: 'url', maxLength: 500, placeholder: 'https://example.com/vehicle.jpg' },
            { name: 'description', label: 'Notes', type: 'textarea', maxLength: 500, placeholder: 'e.g. 4WD backhoe loader with AC cabin' },
          ]}
        />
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
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Category Name', render: (r) => <span className="font-medium text-ink">{r.categoryName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            { name: 'categoryName', label: 'Category Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Earthmoving' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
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
          onSaved={() => void loadLookups()}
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
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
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
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Brand Name', render: (r) => <span className="font-medium text-ink">{r.brandName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            { name: 'brandName', label: 'Brand Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. JCB' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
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
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Fuel Name', render: (r) => <span className="font-medium text-ink">{r.fuelName}</span> },
            { key: 'scope', header: 'Scope', render: (r) => scopeBadge(r.tenantId) },
            { key: 'status', header: 'Status', render: (r) => masterBadge(r.status) },
          ]}
          fields={[
            { name: 'fuelName', label: 'Fuel Name', type: 'text', required: true, maxLength: 50, placeholder: 'e.g. Diesel' },
            { name: 'status', label: 'Status', type: 'select', numericSelect: true, hideOnCreate: true, defaultValue: VehicleMasterStatus.Active, options: masterStatusOptions },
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
