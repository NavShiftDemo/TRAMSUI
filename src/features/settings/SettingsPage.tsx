import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CrudPanel } from '@/components/common';
import { Badge, Button, Card, Select, Tabs } from '@/components/ui';
import { CarLoader } from '@/components/CarLoader';
import {
  accessPermissionsService,
  actionsService,
  menuActionsService,
  menusService,
  rolesService,
  userRolesService,
  usersService,
} from '@/services/modules.service';
import {
  ActionDto,
  MenuActionMappingDto,
  MenuDto,
  RoleDto,
  UserDto,
  UserRoleMappingDto,
} from '@/types';
import { extractErrorMessage, validateKeyIdentifier } from '@/utils';
import { useAuth, useTranslation } from '@/hooks';
import { isDarkTheme, useCacheStore, usePreferencesStore, useToastStore } from '@/store';


export const SettingsPage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  const isDeveloper = hasRole('Developer');
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [tab, setTab] = useState('users');
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [menus, setMenus] = useState<MenuDto[]>([]);
  const [actions, setActions] = useState<ActionDto[]>([]);

  // Permission Sync Matrix state
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [selectedActionIds, setSelectedActionIds] = useState<number[]>([]);
  const [savingMatrix, setSavingMatrix] = useState(false);

  const loadLookups = useCallback(async () => {
    try {
      const [rList, uList, mList, aList] = await Promise.all([
        getOrFetch('lookup:roles', () => rolesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:menus', () => menusService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:actions', () => actionsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      ]);
      setRoles(rList);
      setUsers(uList);
      setMenus(mList);
      setActions(aList);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load access control settings.'));
    }
  }, [getOrFetch, toastError]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab]);

  useEffect(() => {
    if (!selectedRoleId) {
      setSelectedActionIds([]);
      return;
    }
    void accessPermissionsService
      .getAll({ roleId: Number(selectedRoleId), pageNumber: 1, pageSize: 100 })
      .then((res) => {
        setSelectedActionIds(res.items.filter((p) => p.isActive).map((p) => p.actionId));
      })
      .catch(() => setSelectedActionIds([]));
  }, [selectedRoleId]);

  const toggleMatrixAction = (actionId: number) => {
    setSelectedActionIds((prev) =>
      prev.includes(actionId) ? prev.filter((id) => id !== actionId) : [...prev, actionId]
    );
  };

  const handleSaveMatrix = async () => {
    if (!selectedRoleId) return;
    setSavingMatrix(true);
    try {
      const res = await accessPermissionsService.sync({
        roleId: Number(selectedRoleId),
        actionIds: selectedActionIds,
      });
      toastSuccess(res.message || 'Permissions synchronized.');
    } catch (err) {
      toastError(extractErrorMessage(err));
    } finally {
      setSavingMatrix(false);
    }
  };

  const canViewSystemRoles = Boolean(
    user?.isSystemUser ||
    isDeveloper ||
    roles.some((r) => r.isSystemRole && hasRole(r.roleName))
  );
  const visibleRoles = canViewSystemRoles ? roles : roles.filter((r) => !r.isSystemRole);
  const assignableRoles = useMemo(() => visibleRoles.filter((r) => r.isActive), [visibleRoles]);
  const roleOptions = useMemo(
    () => assignableRoles.map((r) => ({ value: r.roleId, label: r.roleName })),
    [assignableRoles]
  );

  const userRolesCrudService = useMemo(
    () => ({
      ...userRolesService,
      async create(payload: Record<string, unknown>) {
        const userId = Number(payload.userId);
        const roleIds = Array.isArray(payload.roleIds)
          ? payload.roleIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)
          : [];
        const res = await userRolesService.sync({ userId, roleIds });
        return {
          ...res,
          data: res.data?.[0],
        };
      },
    }),
    []
  );

  return (
    <div className="space-y-6">
      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'users', label: 'Users' },
          { key: 'roles', label: 'Roles' },
          { key: 'user-roles', label: 'User Roles' },
          { key: 'permissions', label: 'Role Permissions' },
          { key: 'menus', label: 'Menus' },
          { key: 'actions', label: 'Actions' },
          { key: 'menu-actions', label: 'Menu Actions' },
        ]}
      />

      {tab === 'users' && (
        <CrudPanel<UserDto>
          title="Workspace Users"
          addLabel="Create User"
          service={usersService}
          rowKey={(r) => r.userId}
          cacheInvalidatePrefix="lookup:users"
          onSaved={() => void loadLookups()}
          mapRowToForm={(row) => ({
            name: row.name,
            email: row.email || '',
            phoneNo: row.phoneNo,
            alternatePhoneNo: row.alternatePhoneNo || '',
            newPassword: '',
            address: row.address || '',
            roleIds: row.roles
              .map((role) => role.roleId)
              .filter((roleId) => assignableRoles.some((r) => r.roleId === roleId)),
            isActive: row.isActive,
          })}
          columns={[
            { key: 'name', header: 'Name', render: (r) => <span className="font-medium text-ink">{r.name}</span> },
            { key: 'email', header: 'Email', render: (r) => r.email || '-' },
            { key: 'phone', header: 'Phone', render: (r) => r.phoneNo },
            {
              key: 'roles',
              header: 'Roles',
              render: (r) => (
                <div className="flex flex-wrap gap-1">
                  {r.roles.map((role) => (
                    <Badge key={role.roleId} color="lime">{role.roleName}</Badge>
                  ))}
                </div>
              ),
            },
            { key: 'st', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'name', label: 'Full Name', type: 'text', required: true, maxLength: 150, placeholder: 'e.g. Ravi Kumar' },
            { name: 'email', label: 'Email', type: 'email', required: true, maxLength: 150, placeholder: 'e.g. ravi@company.com' },
            { name: 'phoneNo', label: 'Phone Number', type: 'tel', required: true, maxLength: 10, placeholder: 'e.g. 9876543210' },
            { name: 'alternatePhoneNo', label: 'Alternate Phone', type: 'tel', maxLength: 10, placeholder: 'e.g. 9876543210' },
            { name: 'password', label: 'Password', type: 'password', required: true, hideOnEdit: true, minLength: 8, placeholder: 'Min 8 characters' },
            { name: 'newPassword', label: 'New Password (optional)', type: 'password', hideOnCreate: true, minLength: 8, placeholder: 'Min 8 chars (leave blank to keep)' },
            { name: 'address', label: 'Address', type: 'text', fullWidth: true, maxLength: 255, placeholder: 'e.g. 12 Gandhi Road, Chennai' },
            {
              name: 'roleIds',
              label: 'Roles',
              type: 'multiselect',
              numericSelect: true,
              fullWidth: true,
              placeholder: 'Select one or more roles...',
              options: roleOptions,
            },
            { name: 'isActive', label: 'Account Active', type: 'checkbox', defaultValue: true },
          ]}
        />
      )}

      {tab === 'roles' && (
        <CrudPanel<RoleDto>
          title="Roles"
          addLabel="Create Role"
          service={rolesService}
          rowKey={(r) => r.roleId}
          cacheInvalidatePrefix="lookup:roles"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => r.tenantId !== 0}
          canDeleteRow={(r) => !r.isSystemRole && r.tenantId !== 0}
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Role Name', render: (r) => <span className="font-medium text-ink">{r.roleName}</span> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'sys', header: 'System / Scope', render: (r) => <Badge color={r.tenantId === 0 || r.isSystemRole ? 'lime' : 'slate'}>{r.isSystemRole ? 'System' : r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'st', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'roleName', label: 'Role Name', type: 'text', required: true, maxLength: 50, placeholder: 'e.g. Site Supervisor' },
            { name: 'isActive', label: 'Role Active', type: 'checkbox', defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Manages vehicle dispatch and daily logs' },
          ]}
        />
      )}

      {tab === 'user-roles' && (
        <CrudPanel<UserRoleMappingDto>
          title="User Role Assignments"
          addLabel="Assign Roles"
          service={userRolesCrudService}
          rowKey={(r) => r.userRoleId}
          cacheInvalidatePrefix="lookup:users"
          onSaved={() => void loadLookups()}
          mapRowToForm={(row) => {
            const existingIds =
              users
                .find((u) => u.userId === row.userId)
                ?.roles.map((role) => role.roleId) ?? [];
            const combined = row.isActive ? [...existingIds, row.roleId] : existingIds;
            const visibleSet = new Set(assignableRoles.map((r) => r.roleId));
            return {
              userId: row.userId,
              roleIds: Array.from(new Set(combined)).filter((id) => visibleSet.has(id)),
            };
          }}
          columns={[
            { key: 'usr', header: 'User', render: (r) => r.userName || r.userEmail || `#${r.userId}` },
            { key: 'role', header: 'Role', render: (r) => <Badge color="lime">{r.roleName || `#${r.roleId}`}</Badge> },
            { key: 'st', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            {
              name: 'userId',
              label: 'User',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              options: users.map((u) => ({ value: u.userId, label: `${u.name} (${u.email || u.phoneNo})` })),
              onChangeEffect: (nextVal, _form, isEdit) => {
                if (isEdit) return {};
                const selectedUser = users.find((u) => u.userId === Number(nextVal));
                const visibleSet = new Set(assignableRoles.map((r) => r.roleId));
                const currentRoleIds = (selectedUser?.roles || [])
                  .map((r) => r.roleId)
                  .filter((id) => visibleSet.has(id));
                return { roleIds: currentRoleIds };
              },
            },
            {
              name: 'roleIds',
              label: 'Roles',
              type: 'multiselect',
              numericSelect: true,
              required: true,
              fullWidth: true,
              placeholder: 'Select one or more roles...',
              hint: 'Existing active roles for the selected user are pre-selected. Add or remove roles to update assignments.',
              options: roleOptions,
            },
          ]}
        />
      )}

      {tab === 'permissions' && (
        <Card
          title="Role Permission Sync Matrix"
          subtitle="Select a role to view and synchronize allowed actions across menus."
          action={
            <Button size="sm" disabled={!selectedRoleId} isLoading={savingMatrix} onClick={() => void handleSaveMatrix()}>
              Save Permissions
            </Button>
          }
        >
          <div className="max-w-sm mb-5">
            <Select
              label="Target Role"
              placeholder="Choose role..."
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              options={visibleRoles.map((r) => ({ value: r.roleId, label: r.roleName }))}
            />
          </div>

          {selectedRoleId ? (
            <div className="relative min-h-[160px]">
              {savingMatrix && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-surface/85 backdrop-blur-[2px] p-4">
                  <CarLoader
                    dark={isDark}
                    accentColor="rgb(var(--trams-accent))"
                    speed={1.2}
                    label={t('Synchronizing role permissions...')}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {actions.map((act) => {
                  const checked = selectedActionIds.includes(act.actionId);
                  return (
                    <label
                      key={act.actionId}
                      className={`border rounded-xl p-3 flex items-start gap-2.5 cursor-pointer transition ${checked ? 'border-accent-border bg-accent-soft' : 'border-line hover:border-line-strong'
                        }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMatrixAction(act.actionId)}
                        className="mt-0.5 w-4 h-4 shrink-0 rounded border-line-strong accent-accent focus:ring-accent/40"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-ink break-words">{act.actionName}</p>
                        {act.description && <p className="text-[11px] text-secondary mt-0.5 break-words">{act.description}</p>}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-secondary py-4">Select a role above to configure granular permissions.</p>
          )}
        </Card>
      )}

      {tab === 'menus' && (
        <CrudPanel<MenuDto>
          title="Navigation Menus"
          addLabel="Add Menu"
          service={menusService}
          rowKey={(r) => r.menuId}
          canWrite={isDeveloper}
          cacheInvalidatePrefix="lookup:menus"
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Menu Name', render: (r) => <span className="font-medium text-ink">{r.menuName}</span> },
            { key: 'key', header: 'Menu Key', render: (r) => <span className="font-mono text-xs">{r.menuKey}</span> },
            { key: 'st', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'menuName', label: 'Menu Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Vehicles' },
            { name: 'menuKey', label: 'Menu Key', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. vehicles', validate: validateKeyIdentifier },
          ]}
        />
      )}

      {tab === 'actions' && (
        <CrudPanel<ActionDto>
          title="System Actions"
          addLabel="Add Action"
          service={actionsService}
          rowKey={(r) => r.actionId}
          canWrite={isDeveloper}
          cacheInvalidatePrefix="lookup:actions"
          onSaved={() => void loadLookups()}
          columns={[
            { key: 'name', header: 'Action Name', render: (r) => <span className="font-mono text-xs font-semibold text-ink">{r.actionName}</span> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'st', header: 'Status', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'actionName', label: 'Action Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. VEHICLES_CREATE', validate: validateKeyIdentifier },
            { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Allows creating new fleet vehicles' },
          ]}
        />
      )}

      {tab === 'menu-actions' && (
        <CrudPanel<MenuActionMappingDto>
          title="Menu-Action Mappings"
          addLabel="Link Menu & Action"
          service={menuActionsService}
          rowKey={(r) => r.menuActionMappingId}
          canWrite={isDeveloper}
          columns={[
            { key: 'menu', header: 'Menu', render: (r) => `${r.menuName || r.menuId} (${r.menuKey || ''})` },
            { key: 'act', header: 'Action', render: (r) => <Badge color="lime">{r.actionName || `#${r.actionId}`}</Badge> },
            { key: 'st', header: 'Active', render: (r) => <Badge color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            {
              name: 'menuId',
              label: 'Menu',
              type: 'select',
              numericSelect: true,
              required: true,
              options: menus.map((m) => ({ value: m.menuId, label: `${m.menuName} (${m.menuKey})` })),
            },
            {
              name: 'actionId',
              label: 'Action',
              type: 'select',
              numericSelect: true,
              required: true,
              options: actions.map((a) => ({ value: a.actionId, label: a.actionName })),
            },
            { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
          ]}
        />
      )}
    </div>
  );
};
