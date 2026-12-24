import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, LayoutGrid, Link2, Mail, Phone, Shield, UserCheck, UserCog, Users, Zap } from 'lucide-react';
import { CrudPanel, TableImageThumb } from '@/components/common';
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
import { extractErrorMessage, formatDateTime, validateKeyIdentifier } from '@/utils';
import { useAuth, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { isDarkTheme, useCacheStore, usePreferencesStore, useToastStore } from '@/store';


export const SettingsPage: React.FC = () => {
  const { user, activeTenantId, hasRole } = useAuth();
  const { canAction, isFullAccess } = usePermissions();
  const { t } = useTranslation();
  const isDark = usePreferencesStore((s) => isDarkTheme(s.theme));
  const isDeveloper = hasRole('Developer');
  const isFullMenuAccess = Boolean(user?.isSystemUser || isDeveloper || isFullAccess);
  const getOrFetch = useCacheStore((s) => s.getOrFetch);
  const invalidateCache = useCacheStore((s) => s.invalidate);
  const toastSuccess = useToastStore((s) => s.success);
  const toastError = useToastStore((s) => s.error);

  const tabDefs = useMemo(
    () => [
      { key: 'users', label: 'Users', menuKey: 'settings', icon: <Users className="w-4 h-4" /> },
      { key: 'roles', label: 'Roles', menuKey: 'roles', icon: <Layers className="w-4 h-4" /> },
      { key: 'user-roles', label: 'User Roles', menuKey: 'user_roles', icon: <UserCog className="w-4 h-4" /> },
      { key: 'permissions', label: 'Role Permissions', menuKey: 'role_permissions', icon: <Shield className="w-4 h-4" /> },
      { key: 'menus', label: 'Menus', menuKey: 'menus', systemOnly: true, icon: <LayoutGrid className="w-4 h-4" /> },
      { key: 'actions', label: 'Actions', menuKey: 'actions', systemOnly: true, icon: <Zap className="w-4 h-4" /> },
      { key: 'menu-actions', label: 'Menu Actions', menuKey: 'menu_actions', systemOnly: true, icon: <Link2 className="w-4 h-4" /> },
    ],
    []
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);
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
    const [rRes, uRes, mRes, aRes, maRes] = await Promise.allSettled([
      getOrFetch('lookup:roles', () => rolesService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:users', () => usersService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:menus', () => menusService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:actions', () => actionsService.getAll({ pageNumber: 1, pageSize: 100 }).then((r) => r.items)),
      getOrFetch('lookup:menu-actions', () =>
        menuActionsService.getAll({ pageNumber: 1, pageSize: 500 }).then((r) => r.items)
      ),
    ]);
    if (rRes.status === 'fulfilled') setRoles(rRes.value);
    if (uRes.status === 'fulfilled') setUsers(uRes.value);
    if (mRes.status === 'fulfilled') setMenus(mRes.value);
    if (aRes.status === 'fulfilled') setActions(aRes.value);
    if (maRes.status === 'fulfilled') setMenuActions(maRes.value);
    if (rRes.status === 'rejected' && uRes.status === 'rejected') {
      toastError(extractErrorMessage(rRes.reason, 'Could not load access control settings.'));
    }
  }, [getOrFetch, toastError]);

  const loadMatrix = useCallback(
    async (targetRoleId?: string) => {
      setLoadingMatrix(true);
      try {
        const parsedRoleId = targetRoleId ? Number(targetRoleId) : undefined;
        const items = await accessPermissionsService.getMatrix(
          parsedRoleId && Number.isFinite(parsedRoleId) ? parsedRoleId : undefined
        );
        setMatrixMenus(items);
      } catch (err) {
        toastError(extractErrorMessage(err, 'Could not load assignable menu permissions.'));
        setMatrixMenus([]);
      } finally {
        setLoadingMatrix(false);
      }
    },
    [toastError]
  );

  useEffect(() => {
    void loadLookups();
  }, [loadLookups, tab, activeTenantId]);

  useEffect(() => {
    if (tab === 'permissions') {
      void loadMatrix(selectedRoleId);
    }
  }, [tab, activeTenantId, selectedRoleId, loadMatrix]);

  useEffect(() => {
    if (!selectedRoleId) {
      setRolePermissions([]);
      return;
    }
    let active = true;
    void accessPermissionsService
      .getAll({ roleId: Number(selectedRoleId), pageNumber: 1, pageSize: 500 })
      .then((res) => {
        if (active) setRolePermissions(res.items.filter((p) => p.isActive));
      })
      .catch(() => {
        if (active) setRolePermissions([]);
      });
    return () => {
      active = false;
    };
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
  const rootMenuOptions = useMemo(
    () =>
      activeMenus
        .filter((m) => !m.parentMenuId)
        .map((m) => ({ value: m.menuId, label: `${m.menuName} (${m.menuKey})` })),
    [activeMenus]
  );
  const activeActions = useMemo(() => actions.filter((a) => a.isActive), [actions]);

  const canManageMatrix = canAction('role_permissions', 'Edit') || canAction('role_permissions', 'Create');

  if (visibleTabs.length === 0) {
    return (
      <Card title="Users & Access">
        <p className="text-xs text-secondary py-4">
          {t('You do not have permission to access any settings sections.')}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {tab === 'users' && (
        <CrudPanel<UserDto>
          title="Workspace Users"
          addLabel="Create User"
          service={usersService}
          rowKey={(r) => r.userId}
          canCreate={canAction('settings', 'Create')}
          canEdit={canAction('settings', 'Edit')}
          canDelete={canAction('settings', 'Delete')}
          cacheInvalidatePrefix="lookup:users"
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
            { value: 'nameAsc', label: 'Name (A–Z)', compare: (a, b) => a.name.localeCompare(b.name) },
          ]}
          csvFilename="trams-users"
          csvColumns={[
            { header: 'Name', value: (r) => r.name },
            { header: 'Email', value: (r) => r.email || '' },
            { header: 'Phone', value: (r) => r.phoneNo },
            { header: 'Roles', value: (r) => r.roles.map((rl) => rl.roleName).join(', ') },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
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
          getDetailProfile={(u) => ({
            modalTitle: 'User Details',
            initials: (u.name || 'US').slice(0, 2).toUpperCase(),
            avatarUrl: u.profileImageUrl,
            title: u.name,
            subtitle: u.roles.map((rl) => rl.roleName).join(', ') || t('Workspace User'),
            statusText: u.isActive ? 'Active' : 'Inactive',
            statusColor: u.isActive ? 'green' : 'red',
            metaChips: [
              ...(u.phoneNo ? [{ label: u.phoneNo, icon: <Phone className="w-3 h-3 text-secondary" /> }] : []),
              ...(u.email ? [{ label: u.email, icon: <Mail className="w-3 h-3 text-secondary" /> }] : []),
            ],
            sections: [
              {
                title: 'Account & Contact',
                icon: <UserCheck className="w-4 h-4" />,
                fields: [
                  { label: 'Full Name', value: u.name },
                  { label: 'Email', value: u.email || '-' },
                  { label: 'Phone', value: u.phoneNo },
                  { label: 'Alternate Phone', value: u.alternatePhoneNo || '-' },
                  { label: 'Address', value: u.address || '-' },
                  { label: 'System User', value: u.isSystemUser ? 'Yes' : 'No' },
                  { label: 'Created', value: formatDateTime(u.createdAt) },
                ],
              },
              {
                title: 'Assigned Roles',
                icon: <Shield className="w-4 h-4" />,
                fields: [
                  {
                    label: 'Roles',
                    value:
                      u.roles.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((role) => (
                            <Badge key={role.roleId} color="blue">
                              {role.roleName}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        '-'
                      ),
                  },
                ],
              },
            ],
            images: [{ label: 'Profile Photo', url: u.profileImageUrl }],
          })}
          columns={[
            {
              key: 'name',
              header: 'Name',
              render: (r) => (
                <div className="flex items-center gap-2">
                  <TableImageThumb images={[{ label: 'Profile Photo', url: r.profileImageUrl }]} />
                  <span className="font-medium text-ink">{r.name}</span>
                </div>
              ),
            },
            { key: 'email', header: 'Email', render: (r) => r.email || '-' },
            { key: 'phone', header: 'Phone', render: (r) => r.phoneNo },
            {
              key: 'roles',
              header: 'Roles',
              render: (r) => (
                <div className="flex flex-wrap gap-1">
                  {r.roles.map((role) => (
                    <Badge key={role.roleId} color="blue">{role.roleName}</Badge>
                  ))}
                </div>
              ),
            },
            { key: 'st', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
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
          canCreate={canAction('roles', 'Create')}
          canEdit={canAction('roles', 'Edit')}
          canDelete={canAction('roles', 'Delete')}
          cacheInvalidatePrefix="lookup:roles"
          allowGlobalTenantToggle={isDeveloper}
          canEditRow={(r) => !r.isGlobal && r.tenantId !== 0}
          canDeleteRow={(r) => !r.isSystemRole && !r.isGlobal && r.tenantId !== 0}
          getDetailProfile={(role) => ({
            modalTitle: 'Role Details',
            initials: (role.roleName || 'RL').slice(0, 2).toUpperCase(),
            title: role.roleName,
            subtitle: role.isSystemRole ? t('System Role') : role.isGlobal || role.tenantId === 0 ? t('All Tenants') : t('Organization Role'),
            statusText: role.isActive ? 'Active' : 'Inactive',
            statusColor: role.isActive ? 'green' : 'red',
            sections: [
              {
                title: 'Role Configuration',
                icon: <Layers className="w-4 h-4" />,
                fields: [
                  { label: 'Role Name', value: role.roleName },
                  {
                    label: 'System / Scope',
                    value: (
                      <Badge translate color={role.isGlobal || role.tenantId === 0 || role.isSystemRole ? 'lime' : 'slate'}>
                        {role.isSystemRole ? 'System' : role.isGlobal || role.tenantId === 0 ? 'All Tenants' : 'Organization'}
                      </Badge>
                    ),
                  },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={role.isActive ? 'green' : 'red'}>
                        {role.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                ],
                note: role.description || undefined,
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
            { value: 'nameAsc', label: 'Role Name (A–Z)', compare: (a, b) => a.roleName.localeCompare(b.roleName) },
          ]}
          csvFilename="trams-roles"
          csvColumns={[
            { header: 'Role Name', value: (r) => r.roleName },
            { header: 'Description', value: (r) => r.description || '' },
            { header: 'Scope', value: (r) => (r.isSystemRole ? 'System' : r.isGlobal || r.tenantId === 0 ? 'All Tenants' : 'Organization') },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            { key: 'name', header: 'Role Name', render: (r) => <span className="font-medium text-ink">{r.roleName}</span> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'sys', header: 'System / Scope', render: (r) => <Badge translate color={r.isGlobal || r.tenantId === 0 || r.isSystemRole ? 'lime' : 'slate'}>{r.isSystemRole ? 'System' : r.isGlobal || r.tenantId === 0 ? 'All Tenants' : 'Organization'}</Badge> },
            { key: 'st', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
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
          canCreate={canAction('user_roles', 'Create')}
          canEdit={canAction('user_roles', 'Edit')}
          canDelete={canAction('user_roles', 'Delete')}
          cacheInvalidatePrefix="lookup:users"
          getDetailProfile={(mapping) => ({
            modalTitle: 'User Role Assignment Details',
            initials: (mapping.userName || 'UR').slice(0, 2).toUpperCase(),
            title: mapping.userName || mapping.userEmail || `${t('User')} #${mapping.userId}`,
            subtitle: mapping.roleName || `${t('Role')} #${mapping.roleId}`,
            statusText: mapping.isActive ? 'Active' : 'Inactive',
            statusColor: mapping.isActive ? 'green' : 'red',
            sections: [
              {
                title: 'Assignment Details',
                icon: <UserCog className="w-4 h-4" />,
                fields: [
                  { label: 'User', value: mapping.userName || mapping.userEmail || `#${mapping.userId}` },
                  { label: 'Assigned Role', value: <Badge color="blue">{mapping.roleName || `#${mapping.roleId}`}</Badge> },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={mapping.isActive ? 'green' : 'red'}>
                        {mapping.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                ],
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
          csvFilename="trams-user-roles"
          csvColumns={[
            { header: 'User', value: (r) => r.userName || r.userEmail || `#${r.userId}` },
            { header: 'Role', value: (r) => r.roleName || `#${r.roleId}` },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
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
            { key: 'role', header: 'Role', render: (r) => <Badge color="blue">{r.roleName || `#${r.roleId}`}</Badge> },
            { key: 'st', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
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
          stickyHeader
          action={
            <div className="flex flex-wrap items-center gap-2">
              {selectedRoleId && totalMatrixActionCount > 0 && canManageMatrix && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={savingMatrix || loadingMatrix}
                  onClick={toggleSelectAllMatrix}
                >
                  {allMatrixSelected ? t('Clear All') : t('Select All')}
                </Button>
              )}
              {canManageMatrix && (
                  <Button
                    size="sm"
                    disabled={!selectedRoleId || loadingMatrix || matrixMenus.length === 0}
                    isLoading={savingMatrix}
                    onClick={() => void handleSaveMatrix()}
                  >
                    {t('Save Permissions')}
                  </Button>
              )}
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
            <Badge color={isFullMenuAccess ? 'blue' : 'slate'}>
              {isFullMenuAccess
                ? t('System Scope: All Menus & Actions')
                : t('Tenant Scope: Permitted Menus & Actions Only')}
            </Badge>
          </div>

          {selectedRoleId ? (
            <div className="relative min-h-[160px]">
              {(savingMatrix || loadingMatrix) && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-surface/90 p-4">
                  <CarLoader
                    dark={isDark}
                    accentColor="rgb(var(--trams-accent))"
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

                    const isChildMenu = Boolean(menu.parentMenuId);

                    return (
                      <div
                        key={menu.menuId}
                        className={`rounded-xl border transition ${
                          isChildMenu ? 'ml-2 sm:ml-6 border-l-4 border-l-accent/60' : ''
                        } ${
                          checkedCount > 0 ? 'border-accent-border bg-accent-soft/20' : 'border-line bg-surface'
                        }`}
                      >
                        <div className="px-3 sm:px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2">
                          <label className={`flex flex-wrap items-center gap-2 select-none min-w-0 ${canManageMatrix ? 'cursor-pointer' : 'cursor-default'}`}>
                            <input
                              type="checkbox"
                              ref={(el) => {
                                if (el) el.indeterminate = someChecked;
                              }}
                              checked={allChecked}
                              disabled={!canManageMatrix}
                              onChange={() => toggleMenuAll(menu)}
                              className="w-4 h-4 shrink-0 rounded border-line-strong accent-accent focus:ring-accent/40 disabled:opacity-60"
                            />
                            {menu.parentMenuName && (
                              <span className="text-xs font-medium text-secondary">
                                {t(menu.parentMenuName)} ›
                              </span>
                            )}
                            <span className="text-sm font-semibold text-ink break-words">{t(menu.menuName)}</span>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-subtle text-secondary border border-line">
                              {menu.menuKey}
                            </span>
                            {menu.isSystemMenu && (
                              <Badge translate color="amber">System Only</Badge>
                            )}
                          </label>
                          <Badge color={checkedCount > 0 ? 'lime' : 'slate'}>
                            {checkedCount} / {menu.actions.length}
                          </Badge>
                        </div>

                        <div className="p-2.5 sm:p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {menu.actions.map((act) => {
                            const key = makePermKey(menu.menuId, act.actionId);
                            const checked = selectedPermissionSet.has(key);
                            return (
                              <label
                                key={key}
                                className={`border rounded-xl px-3 py-2.5 flex items-start gap-2.5 transition ${
                                  canManageMatrix ? 'cursor-pointer' : 'cursor-default opacity-80'
                                } ${
                                  checked
                                    ? 'border-accent-border bg-accent-soft shadow-sm'
                                    : 'border-line bg-surface hover:border-line-strong'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!canManageMatrix}
                                  onChange={() => toggleMenuAction(menu.menuId, act.actionId)}
                                  className="mt-0.5 w-4 h-4 shrink-0 rounded border-line-strong accent-accent focus:ring-accent/40"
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
            <p className="text-xs text-secondary py-4">{t('Select a role above to configure granular permissions.')}</p>
          )}
        </Card>
      )}

      {tab === 'menus' && isFullMenuAccess && (
        <CrudPanel<MenuDto>
          title="Navigation Menus"
          addLabel="Add Menu"
          service={menusService}
          rowKey={(r) => r.menuId}
          canWrite={isDeveloper}
          cacheInvalidatePrefix="lookup:menus"
          getDetailProfile={(menu) => ({
            modalTitle: 'Menu Details',
            initials: (menu.menuName || 'MN').slice(0, 2).toUpperCase(),
            title: menu.menuName,
            subtitle: menu.menuKey,
            statusText: menu.isActive ? 'Active' : 'Inactive',
            statusColor: menu.isActive ? 'green' : 'red',
            sections: [
              {
                title: 'Menu Configuration',
                icon: <LayoutGrid className="w-4 h-4" />,
                fields: [
                  { label: 'Menu Name', value: menu.menuName },
                  { label: 'Menu Key', value: <span className="font-mono">{menu.menuKey}</span> },
                  { label: 'Parent Menu', value: menu.parentMenuName || '-' },
                  { label: 'Display Order', value: menu.displayOrder ?? 0 },
                  { label: 'Scope', value: menu.isSystemMenu ? 'System Only' : menu.parentMenuId ? 'Sub-Menu' : 'Tenant Menu' },
                ],
              },
            ],
          })}
          onSaved={() => {
            invalidateCache('lookup:menu-actions');
            void loadLookups();
          }}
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
          csvFilename="trams-menus"
          csvColumns={[
            { header: 'Menu Name', value: (r) => r.menuName },
            { header: 'Menu Key', value: (r) => r.menuKey },
            { header: 'Parent', value: (r) => r.parentMenuName || '' },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            {
              key: 'name',
              header: 'Menu Name',
              render: (r) => (
                <div className="flex flex-wrap items-center gap-1.5">
                  {r.parentMenuName && <span className="text-xs text-secondary">{r.parentMenuName} ›</span>}
                  <span className="font-medium text-ink">{r.menuName}</span>
                </div>
              ),
            },
            { key: 'key', header: 'Menu Key', render: (r) => <span className="font-mono text-xs">{r.menuKey}</span> },
            {
              key: 'scope',
              header: 'Scope',
              render: (r) => (
                <Badge translate color={r.isSystemMenu ? 'amber' : 'lime'}>
                  {r.isSystemMenu ? 'System Only' : r.parentMenuId ? 'Sub-Menu' : 'Tenant Menu'}
                </Badge>
              ),
            },
            { key: 'st', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'menuName', label: 'Menu Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. Fuel Types' },
            { name: 'menuKey', label: 'Menu Key', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. fuel_types', validate: validateKeyIdentifier },
            {
              name: 'parentMenuId',
              label: 'Parent Menu (optional)',
              type: 'select',
              numericSelect: true,
              clearable: true,
              placeholder: 'Top-level menu (none)...',
              options: rootMenuOptions,
            },
            { name: 'displayOrder', label: 'Display Order', type: 'number', min: 0, max: 999, defaultValue: 0 },
            { name: 'isSystemMenu', label: 'System-Only Menu (Developer Only)', type: 'checkbox', defaultValue: false },
          ]}
        />
      )}

      {tab === 'actions' && isFullMenuAccess && (
        <CrudPanel<ActionDto>
          title="System Actions"
          addLabel="Add Action"
          service={actionsService}
          rowKey={(r) => r.actionId}
          canWrite={isDeveloper}
          cacheInvalidatePrefix="lookup:actions"
          getDetailProfile={(act) => ({
            modalTitle: 'Action Details',
            initials: (act.actionName || 'AC').slice(0, 2).toUpperCase(),
            title: act.actionName,
            subtitle: t('Permission Action'),
            statusText: act.isActive ? 'Active' : 'Inactive',
            statusColor: act.isActive ? 'green' : 'red',
            sections: [
              {
                title: 'Action Specification',
                icon: <Zap className="w-4 h-4" />,
                fields: [
                  { label: 'Action Name', value: <span className="font-mono">{act.actionName}</span> },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={act.isActive ? 'green' : 'red'}>
                        {act.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                ],
                note: act.description || undefined,
              },
            ],
          })}
          onSaved={() => {
            invalidateCache('lookup:menu-actions');
            void loadLookups();
          }}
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
          csvFilename="trams-actions"
          csvColumns={[
            { header: 'Action Name', value: (r) => r.actionName },
            { header: 'Description', value: (r) => r.description || '' },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
          columns={[
            { key: 'name', header: 'Action Name', render: (r) => <span className="font-mono text-xs font-semibold text-ink">{r.actionName}</span> },
            { key: 'desc', header: 'Description', render: (r) => r.description || '-' },
            { key: 'st', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            { name: 'actionName', label: 'Action Name', type: 'text', required: true, maxLength: 100, placeholder: 'e.g. VEHICLES_CREATE', validate: validateKeyIdentifier },
            { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
            { name: 'description', label: 'Description', type: 'textarea', maxLength: 255, placeholder: 'e.g. Allows creating new fleet vehicles' },
          ]}
        />
      )}

      {tab === 'menu-actions' && isFullMenuAccess && (
        <CrudPanel<MenuActionMappingDto>
          title="Menu-Action Mappings"
          addLabel="Link Menu & Actions"
          service={menuActionsCrudService}
          rowKey={(r) => r.menuActionMappingId}
          canWrite={isDeveloper}
          cacheInvalidatePrefix="lookup:menu-actions"
          getDetailProfile={(ma) => ({
            modalTitle: 'Menu-Action Mapping Details',
            initials: 'MA',
            title: ma.menuName || `${t('Menu')} #${ma.menuId}`,
            subtitle: ma.actionName || `${t('Action')} #${ma.actionId}`,
            statusText: ma.isActive ? 'Active' : 'Inactive',
            statusColor: ma.isActive ? 'green' : 'red',
            sections: [
              {
                title: 'Mapping Information',
                icon: <Link2 className="w-4 h-4" />,
                fields: [
                  { label: 'Menu', value: `${ma.menuName || ma.menuId}${ma.menuKey ? ` (${ma.menuKey})` : ''}` },
                  { label: 'Action', value: <Badge color="blue">{ma.actionName || `#${ma.actionId}`}</Badge> },
                  {
                    label: 'Status',
                    value: (
                      <Badge translate color={ma.isActive ? 'green' : 'red'}>
                        {ma.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    ),
                  },
                ],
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
          csvFilename="trams-menu-actions"
          csvColumns={[
            { header: 'Menu', value: (r) => `${r.menuName || r.menuId} (${r.menuKey || ''})` },
            { header: 'Action', value: (r) => r.actionName || `#${r.actionId}` },
            { header: 'Status', value: (r) => (r.isActive ? 'Active' : 'Inactive') },
          ]}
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
            { key: 'act', header: 'Action', render: (r) => <Badge color="blue">{r.actionName || `#${r.actionId}`}</Badge> },
            { key: 'st', header: 'Status', render: (r) => <Badge translate color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]}
          fields={[
            {
              name: 'menuId',
              label: 'Menu',
              type: 'select',
              numericSelect: true,
              required: true,
              disabledOnEdit: true,
              options: activeMenus.map((m) => ({
                value: m.menuId,
                label: m.parentMenuName
                  ? `${m.parentMenuName} › ${m.menuName} (${m.menuKey})`
                  : `${m.menuName} (${m.menuKey})`,
              })),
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
