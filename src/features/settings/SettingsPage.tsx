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
  AccessPermissionDto,
  ActionDto,
  MenuActionMappingDto,
  MenuDto,
  PermissionMatrixMenuDto,
  PermissionMenuActionItem,
  RoleDto,
  UserDto,
  UserRoleMappingDto,
} from '@/types';
import { extractErrorMessage, validateKeyIdentifier } from '@/utils';
import { useAuth, useTranslation } from '@/hooks';
import { useCacheStore, usePreferencesStore, useToastStore } from '@/store';


export const SettingsPage: React.FC = () => {
  const { user, activeTenantId, hasRole } = useAuth();
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => s.theme === 'dark');
  const isDeveloper = hasRole('Developer');
  const isFullMenuAccess = Boolean(user?.isSystemUser || isDeveloper);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const [tab, setTab] = useState('users');
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [menus, setMenus] = useState<MenuDto[]>([]);
  const [actions, setActions] = useState<ActionDto[]>([]);
  const [menuActions, setMenuActions] = useState<MenuActionMappingDto[]>([]);

  // Permission Sync Matrix state
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [matrixMenus, setMatrixMenus] = useState<PermissionMatrixMenuDto[]>([]);
  const [loadingMatrix, setLoadingMatrix] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<AccessPermissionDto[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [savingMatrix, setSavingMatrix] = useState(false);

  const makePermKey = (menuId: number, actionId: number) => `${menuId}:${actionId}`;

  const loadLookups = useCallback(async () => {
    try {
      const [rList, uList, mList, aList, maList] = await Promise.all([
        getOrFetch('lookup:roles', () => rolesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:menus', () => menusService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:actions', () => actionsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
        getOrFetch('lookup:menu-actions', () =>
          menuActionsService.getAll({ pageNumber: 1, pageSize: 500 }).then((r) => r.items)
        ),
      ]);
      setRoles(rList);
      setUsers(uList);
      setMenus(mList);
      setActions(aList);
      setMenuActions(maList);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load access control settings.'));
    }
  }, [getOrFetch, toastError]);

  const loadMatrix = useCallback(async () => {
    setLoadingMatrix(true);
    try {
      const items = await accessPermissionsService.getMatrix();
      setMatrixMenus(items);
    } catch (err) {
      toastError(extractErrorMessage(err, 'Could not load assignable menu permissions.'));
      setMatrixMenus([]);
    } finally {
      setLoadingMatrix(false);
    }
  }, [toastError]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab, activeTenantId]);

  useEffect(() => {
    if (tab === 'permissions') {
      void loadMatrix();
    }
  }, [tab, activeTenantId, loadMatrix]);

  useEffect(() => {
    if (!selectedRoleId) {
      setRolePermissions([]);
      return;
    }
    void accessPermissionsService
      .getAll({ roleId: Number(selectedRoleId), pageNumber: 1, pageSize: 500 })
      .then((res) => {
        setRolePermissions(res.items.filter((p) => p.isActive));
      })
      .catch(() => setRolePermissions([]));
  }, [selectedRoleId, activeTenantId]);

  useEffect(() => {
    if (!selectedRoleId || matrixMenus.length === 0) {
      setSelectedPermissions([]);
      return;
    }

    const validKeys = new Set<string>();
    const actionMenusMap = new Map<number, number[]>();

    matrixMenus.forEach((menu) => {
      menu.actions.forEach((act) => {
        validKeys.add(makePermKey(menu.menuId, act.actionId));
        const list = actionMenusMap.get(act.actionId) || [];
        list.push(menu.menuId);
        actionMenusMap.set(act.actionId, list);
      });
    });

    const nextKeys = new Set<string>();
    rolePermissions.forEach((perm) => {
      if (perm.menuId != null) {
        const key = makePermKey(perm.menuId, perm.actionId);
        if (validKeys.has(key)) nextKeys.add(key);
      } else {
        // Legacy fallback when a permission row had no menuId specified
        (actionMenusMap.get(perm.actionId) || []).forEach((mId) => {
          const key = makePermKey(mId, perm.actionId);
          if (validKeys.has(key)) nextKeys.add(key);
        });
      }
    });

    setSelectedPermissions(Array.from(nextKeys));
  }, [selectedRoleId, rolePermissions, matrixMenus]);

  const selectedPermissionSet = useMemo(() => new Set(selectedPermissions), [selectedPermissions]);

  const toggleMenuAction = (menuId: number, actionId: number) => {
    const key = makePermKey(menuId, actionId);
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const toggleMenuAll = (menu: PermissionMatrixMenuDto) => {
    const menuKeys = menu.actions.map((a) => makePermKey(menu.menuId, a.actionId));
    if (menuKeys.length === 0) return;

    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      const allChecked = menuKeys.every((k) => next.has(k));
      if (allChecked) {
        menuKeys.forEach((k) => next.delete(k));
      } else {
        menuKeys.forEach((k) => next.add(k));
      }
      return Array.from(next);
    });
  };

  const totalMatrixActionCount = useMemo(
    () => matrixMenus.reduce((acc, menu) => acc + menu.actions.length, 0),
    [matrixMenus]
  );

  const allMatrixSelected =
    totalMatrixActionCount > 0 && selectedPermissions.length === totalMatrixActionCount;

  const toggleSelectAllMatrix = () => {
    if (allMatrixSelected) {
      setSelectedPermissions([]);
      return;
    }
    const allKeys: string[] = [];
    matrixMenus.forEach((menu) => {
      menu.actions.forEach((act) => {
        allKeys.push(makePermKey(menu.menuId, act.actionId));
      });
    });
    setSelectedPermissions(allKeys);
  };

  const handleSaveMatrix = async () => {
    if (!selectedRoleId) return;
    setSavingMatrix(true);
    try {
      const permissions: PermissionMenuActionItem[] = [];
      matrixMenus.forEach((menu) => {
        menu.actions.forEach((act) => {
          if (selectedPermissionSet.has(makePermKey(menu.menuId, act.actionId))) {
            permissions.push({ menuId: menu.menuId, actionId: act.actionId });
          }
        });
      });

      const res = await accessPermissionsService.sync({
        roleId: Number(selectedRoleId),
        permissions,
      });
      toastSuccess(res.message || 'Permissions synchronized.');
      const refreshed = await accessPermissionsService.getAll({
        roleId: Number(selectedRoleId),
        pageNumber: 1,
        pageSize: 500,
      });
      setRolePermissions(refreshed.items.filter((p) => p.isActive));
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

  const toPositiveIds = (val: unknown): number[] =>
    Array.isArray(val)
      ? val.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)
      : [];

  const userRolesCrudService = useMemo(
    () => ({
      ...userRolesService,
      async create(payload: Record<string, unknown>) {
        const res = await userRolesService.sync({
          userId: Number(payload.userId),
          roleIds: toPositiveIds(payload.roleIds),
        });
        return { ...res, data: res.data?.[0] };
      },
    }),
    []
  );

  const menuActionsCrudService = useMemo(
    () => ({
      ...menuActionsService,
      async create(payload: Record<string, unknown>) {
        const isActive = payload.isActive === undefined ? true : Boolean(payload.isActive);
        const res = await menuActionsService.sync({
          menuId: Number(payload.menuId),
          actionIds: toPositiveIds(payload.actionIds),
          isActive,
        });
        return { ...res, data: res.data?.[0] };
      },
    }),
    []
  );

  const activeMenus = useMemo(() => menus.filter((m) => m.isActive), [menus]);
  const activeActions = useMemo(() => actions.filter((a) => a.isActive), [actions]);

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
          subtitle={
            isFullMenuAccess
              ? 'Select a role to view and synchronize menu and action permissions.'
              : 'Showing only the menus and actions permitted for your account to assign to other roles.'
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              {selectedRoleId && totalMatrixActionCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={savingMatrix || loadingMatrix}
                  onClick={toggleSelectAllMatrix}
                >
                  {allMatrixSelected ? t('Clear All') : t('Select All')}
                </Button>
              )}
              <Button
                size="sm"
                disabled={!selectedRoleId || loadingMatrix || matrixMenus.length === 0}
                isLoading={savingMatrix}
                onClick={() => void handleSaveMatrix()}
              >
                Save Permissions
              </Button>
            </div>
          }
        >
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div className="w-full max-w-sm">
              <Select
                label="Target Role"
                placeholder="Choose role..."
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                options={roleOptions}
              />
            </div>
            <Badge color={isFullMenuAccess ? 'lime' : 'slate'}>
              {isFullMenuAccess
                ? t('System Scope: All Menus & Actions')
                : t('Tenant Scope: Permitted Menus & Actions Only')}
            </Badge>
          </div>

          {selectedRoleId ? (
            <div className="relative min-h-[160px]">
              {(savingMatrix || loadingMatrix) && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-surface/85 backdrop-blur-[2px] p-4">
                  <CarLoader
                    dark={isDark}
                    accentColor="#C4F000"
                    speed={1.2}
                    label={loadingMatrix ? t('Loading menu permissions...') : t('Synchronizing role permissions...')}
                  />
                </div>
              )}

              {matrixMenus.length === 0 && !loadingMatrix ? (
                <p className="text-xs text-secondary py-6">
                  {t('No assignable menu-action permissions are available for your account.')}
                </p>
              ) : (
                <div className="space-y-3">
                  {matrixMenus.map((menu) => {
                    const menuKeys = menu.actions.map((a) => makePermKey(menu.menuId, a.actionId));
                    const checkedCount = menuKeys.filter((k) => selectedPermissionSet.has(k)).length;
                    const allChecked = menu.actions.length > 0 && checkedCount === menu.actions.length;
                    const someChecked = checkedCount > 0 && !allChecked;

                    return (
                      <div
                        key={menu.menuId}
                        className={`rounded-2xl border transition ${
                          checkedCount > 0 ? 'border-accent-border bg-accent-soft/20' : 'border-line bg-surface'
                        }`}
                      >
                        <div className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2.5 cursor-pointer select-none min-w-0">
                            <input
                              type="checkbox"
                              ref={(el) => {
                                if (el) el.indeterminate = someChecked;
                              }}
                              checked={allChecked}
                              onChange={() => toggleMenuAll(menu)}
                              className="w-4 h-4 shrink-0 rounded border-line-strong accent-[#C4F000] focus:ring-accent/40"
                            />
                            <span className="text-sm font-semibold text-ink truncate">{t(menu.menuName)}</span>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-subtle text-secondary border border-line">
                              {menu.menuKey}
                            </span>
                          </label>
                          <Badge color={checkedCount > 0 ? 'lime' : 'slate'}>
                            {checkedCount} / {menu.actions.length}
                          </Badge>
                        </div>

                        <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {menu.actions.map((act) => {
                            const key = makePermKey(menu.menuId, act.actionId);
                            const checked = selectedPermissionSet.has(key);
                            return (
                              <label
                                key={key}
                                className={`border rounded-xl px-3 py-2.5 flex items-start gap-2.5 cursor-pointer transition ${
                                  checked
                                    ? 'border-accent-border bg-accent-soft shadow-xs'
                                    : 'border-line bg-surface hover:border-line-strong'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleMenuAction(menu.menuId, act.actionId)}
                                  className="mt-0.5 w-4 h-4 shrink-0 rounded border-line-strong accent-[#C4F000] focus:ring-accent/40"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-ink break-words">{t(act.actionName)}</p>
                                  {act.description && (
                                    <p className="text-[11px] text-secondary mt-0.5 break-words">{t(act.description)}</p>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
          onSaved={() => {
            invalidateCache('lookup:menu-actions');
            void loadLookups();
          }}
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
          onSaved={() => {
            invalidateCache('lookup:menu-actions');
            void loadLookups();
          }}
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
          addLabel="Link Menu & Actions"
          service={menuActionsCrudService}
          rowKey={(r) => r.menuActionMappingId}
          canWrite={isDeveloper}
          cacheInvalidatePrefix="lookup:menu-actions"
          onSaved={() => void loadLookups()}
          mapRowToForm={(row) => {
            const existingActionIds = menuActions
              .filter((ma) => ma.menuId === row.menuId && ma.isActive)
              .map((ma) => ma.actionId);
            const combined = row.isActive ? [...existingActionIds, row.actionId] : existingActionIds;
            return {
              menuId: row.menuId,
              actionIds: Array.from(new Set(combined)),
              isActive: row.isActive,
            };
          }}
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
              disabledOnEdit: true,
              options: activeMenus.map((m) => ({ value: m.menuId, label: `${m.menuName} (${m.menuKey})` })),
              onChangeEffect: (nextVal, _form, isEdit) => {
                if (isEdit) return {};
                const mappedActionIds = menuActions
                  .filter((ma) => ma.menuId === Number(nextVal) && ma.isActive)
                  .map((ma) => ma.actionId);
                return { actionIds: Array.from(new Set(mappedActionIds)) };
              },
            },
            {
              name: 'actionIds',
              label: 'Actions',
              type: 'multiselect',
              numericSelect: true,
              required: true,
              fullWidth: true,
              placeholder: 'Select one or more actions...',
              hint: 'Select multiple actions for this menu. Existing mapped actions are pre-selected.',
              options: activeActions.map((a) => ({ value: a.actionId, label: a.actionName })),
            },
            { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
          ]}
        />
      )}
    </div>
  );
};
