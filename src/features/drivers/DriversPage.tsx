import React, { useEffect, useState } from 'react';
import { CrudPanel } from '@/components/common';
import { Badge } from '@/components/ui';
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

export const DriversPage: React.FC = () => {
  const { t } = useTranslation();
  const { canAction } = usePermissions();
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const [users, setUsers] = useState<UserDto[]>([]);

  useEffect(() => {
    void getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items))
      .then(setUsers)
      .catch((err) => useToastStore.getState().error(extractErrorMessage(err, 'Could not load user directory.')));
  }, [getOrFetch]);

  return (
    <div>
      <CrudPanel<DriverOperatorDto>
        title="Driver Profiles"
        addLabel="Add Driver Profile"
        service={driversService}
        rowKey={(r) => r.driverOperatorId}
        canCreate={canAction('drivers', 'Create')}
        canEdit={canAction('drivers', 'Edit')}
        canDelete={canAction('drivers', 'Delete')}
        cacheInvalidatePrefix="lookup:drivers"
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
    </div>
  );
};
