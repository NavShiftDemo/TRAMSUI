import React, { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { useTranslation } from '@/hooks/useTranslation';
import { vehicleCategoriesService, vehicleTypesService } from '@/services/modules.service';
import { useCacheStore, useToastStore } from '@/store';
import { VehicleCategoryDto, VehicleTypeDto } from '@/types';
import { extractErrorMessage } from '@/utils';

export interface QuickCreateVehicleTypeModalProps {
  isOpen: boolean;
  initialTypeName: string;
  categories: VehicleCategoryDto[];
  onCategoryCreated?: (category: VehicleCategoryDto) => void;
  onSuccess: (created: VehicleTypeDto) => void;
  onCancel: () => void;
}

export const QuickCreateVehicleTypeModal: React.FC<QuickCreateVehicleTypeModalProps> = ({
  isOpen,
  initialTypeName,
  categories,
  onCategoryCreated,
  onSuccess,
  onCancel,
}) => {
  const { t } = useTranslation();
  const invalidate = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [typeName, setTypeName] = useState(initialTypeName);
  const [vehicleCategoryId, setVehicleCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTypeName(initialTypeName);
      setVehicleCategoryId('');
      setDescription('');
      setError('');
      setSaving(false);
    }
  }, [isOpen, initialTypeName]);

  const handleQuickCreateCategory = async (categoryName: string): Promise<number | undefined> => {
    try {
      const res = await vehicleCategoriesService.create({ categoryName });
      const created = res.data;
      if (!created) return undefined;
      invalidate('lookup:vehicle-categories');
      onCategoryCreated?.(created);
      toastSuccess(`Vehicle category "${created.categoryName}" added.`);
      return created.vehicleCategoryId;
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not create vehicle category.'));
      return undefined;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const trimmedName = typeName.trim();
    if (!trimmedName) {
      setError('Type Name is required.');
      return;
    }
    if (!vehicleCategoryId) {
      setError('Please select a category for this vehicle type.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const res = await vehicleTypesService.create({
        typeName: trimmedName,
        vehicleCategoryId: Number(vehicleCategoryId),
        description: description.trim() || undefined,
      });
      const created = res.data;
      if (!created) {
        setError('Could not create vehicle type.');
        return;
      }
      invalidate('lookup:vehicle-types');
      toastSuccess(`Vehicle type "${created.typeName}" added.`);
      onSuccess(created);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create vehicle type.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      closeOnBackdropClick={!saving}
      title="Add Vehicle Type"
      subtitle="* Compulsory fields"
      size="sm"
      isLoading={saving}
      loadingLabel="Creating vehicle type..."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving} className="w-full sm:w-auto">
            {t('Cancel')}
          </Button>
          <Button type="submit" form="quick-create-vehicle-type-form" isLoading={saving} className="w-full sm:w-auto">
            {t('Create')}
          </Button>
        </>
      }
    >
      <form id="quick-create-vehicle-type-form" noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && <Alert type="error" message={error} />}

        <Select
          label="Category"
          required
          searchable
          clearable={false}
          placeholder="Search or type new category..."
          value={vehicleCategoryId}
          onChange={(e) => {
            setVehicleCategoryId(e.target.value);
            if (error) setError('');
          }}
          onCreateOption={handleQuickCreateCategory}
          options={categories.map((c) => ({ value: c.vehicleCategoryId, label: c.categoryName }))}
        />

        <Input
          label="Type Name"
          required
          maxLength={100}
          placeholder="e.g. Backhoe Loader"
          value={typeName}
          onChange={(e) => {
            setTypeName(e.target.value);
            if (error) setError('');
          }}
        />

        <Textarea
          label="Description"
          maxLength={255}
          placeholder="e.g. Standard front loader with rear excavator"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </form>
    </Modal>
  );
};
