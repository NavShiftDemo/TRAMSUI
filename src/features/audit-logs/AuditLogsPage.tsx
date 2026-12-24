import React, { useMemo, useState } from 'react';
import { AlertOctagon, Building2, Database, Eye, HardDrive, History, RefreshCw, Table2, Trash2 } from 'lucide-react';
import { DataTable, FilterToolbarCard, RecordDetailModal } from '@/components/common';
import { Badge, Button, Card, Tabs } from '@/components/ui';
import { useAuth, usePaginatedResource, usePermissions, usePermittedTabs, useTranslation } from '@/hooks';
import { systemLogsService } from '@/services/modules.service';
import { errorLogger } from '@/services/errorLogger.service';
import { useToastStore } from '@/store';
import {
  AuditActionType,
  CachedClientError,
  DataAuditDto,
  ErrorLogDto,
  EventType,
  TableListDto,
  UserLoginHistoryDto,
} from '@/types';
import { exportRowsToCsv, formatDateTime } from '@/utils';

const DataAuditsTab: React.FC<{ onSelectAudit: (row: DataAuditDto) => void }> = ({ onSelectAudit }) => {
  const { activeTenantId } = useAuth();
  const { t } = useTranslation();
  const audits = usePaginatedResource<DataAuditDto>(systemLogsService.getDataAudits);
  const [actionFilter, setActionFilter] = useState('all');

  const filteredAudits = useMemo(() => {
    if (!audits.data) return null;
    if (actionFilter === 'all') return audits.data;
    const items = audits.data.items.filter((r) => String(r.action) === actionFilter);
    return { ...audits.data, items };
  }, [audits.data, actionFilter]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-line border-l-[3px] border-l-accent text-xs text-ink shadow-card">
        <div className="flex items-center gap-2 font-medium">
          <Building2 className="w-4 h-4 text-accent-text shrink-0" />
          <span>
            {t('Active Scope')}:{' '}
            <strong>
              {activeTenantId === 0 || activeTenantId === null
                ? t('All Tenants (System)')
                : `${t('Tenant')} #${activeTenantId}`}
            </strong>
          </span>
        </div>
      </div>

      <FilterToolbarCard
        search={audits.search}
        searchPlaceholder="Search table name, record ID, columns..."
        onSearchChange={audits.handleSearchChange}
        statusLabel="Action"
        statusPillVariant="badges"
        activeStatusKey={actionFilter}
        onStatusChange={setActionFilter}
        statusPills={[
          { key: 'all', label: 'All', tone: 'dark' },
          { key: String(AuditActionType.INSERT), label: 'INSERT', tone: 'green' },
          { key: String(AuditActionType.UPDATE), label: 'UPDATE', tone: 'amber' },
          { key: String(AuditActionType.DELETE), label: 'DELETE', tone: 'red' },
        ]}
        onExport={() =>
          exportRowsToCsv(
            'trams-data-audits',
            filteredAudits?.items ?? [],
            [
              { header: 'Tenant', value: (r) => (r.tenantId && r.tenantId > 0 ? `#${r.tenantId}` : 'Global') },
              { header: 'Table', value: (r) => r.tableName },
              { header: 'Record ID', value: (r) => r.recordId },
              { header: 'Action', value: (r) => r.actionLabel || AuditActionType[r.action] },
              { header: 'Changed Columns', value: (r) => r.changedColumns || '' },
              { header: 'User ID', value: (r) => r.userId ?? 'System' },
              { header: 'Timestamp', value: (r) => formatDateTime(r.timestamp) },
            ],
            { startNumber: (Math.max(1, audits.pageNumber) - 1) * audits.pageSize + 1 }
          )
        }
        exportDisabled={(filteredAudits?.items?.length ?? 0) === 0}
      />

      <DataTable
        hideToolbar
        variant="standalone"
        onRowClick={(row) => onSelectAudit(row)}
        data={filteredAudits}
        loading={audits.loading}
        pageNumber={audits.pageNumber}
        pageSize={audits.pageSize}
        search={audits.search}
        onSearchChange={audits.handleSearchChange}
        onPageChange={audits.setPageNumber}
        onPageSizeChange={audits.handlePageSizeChange}
        rowKey={(r) => r.dataAuditId}
        renderActions={(row) => (
          <button
            type="button"
            onClick={() => onSelectAudit(row)}
            className="min-h-[36px] min-w-[36px] md:min-h-0 md:min-w-0 inline-flex items-center justify-center p-2 md:p-1.5 rounded-lg text-secondary hover:text-ink hover:bg-subtle transition-colors"
            title={t('View JSON diff')}
            aria-label={t('View JSON diff')}
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
        columns={[
          {
            key: 'tnt',
            header: 'Tenant',
            render: (r) => (
              <Badge translate color={r.tenantId && r.tenantId > 0 ? 'blue' : 'slate'}>
                {r.tenantId && r.tenantId > 0 ? `#${r.tenantId}` : 'Global'}
              </Badge>
            ),
          },
          { key: 'tbl', header: 'Table', render: (r) => <span className="font-mono text-xs font-semibold">{r.tableName}</span> },
          { key: 'rec', header: 'Record ID', render: (r) => <span className="font-mono">{r.recordId}</span> },
          {
            key: 'act',
            header: 'Action',
            render: (r) => (
              <Badge translate color={r.action === AuditActionType.INSERT ? 'green' : r.action === AuditActionType.DELETE ? 'red' : 'amber'}>
                {r.actionLabel || AuditActionType[r.action]}
              </Badge>
            ),
          },
          { key: 'cols', header: 'Changed Columns', render: (r) => <span className="text-xs text-secondary break-words md:max-w-xs md:truncate block">{r.changedColumns || '-'}</span> },
          { key: 'usr', header: 'User ID', render: (r) => r.userId ?? t('System') },
          { key: 'ts', header: 'Timestamp', render: (r) => formatDateTime(r.timestamp) },
        ]}
      />
    </div>
  );
};

export const AuditLogsPage: React.FC = () => {
  const { isActiveSystemDeveloper } = useAuth();
  const { canAction } = usePermissions();
  const { t } = useTranslation();
  const canViewDataAudits = isActiveSystemDeveloper();
  const toastSuccess = useToastStore((s) => s.success);

  const [selectedAudit, setSelectedAudit] = useState<DataAuditDto | null>(null);
  const [selectedError, setSelectedError] = useState<ErrorLogDto | null>(null);
  const [selectedLogin, setSelectedLogin] = useState<UserLoginHistoryDto | null>(null);
  const [selectedTable, setSelectedTable] = useState<TableListDto | null>(null);
  const [cachedErrors, setCachedErrors] = useState<CachedClientError[]>(() => errorLogger.getCachedErrors());
  const [errorSourceFilter, setErrorSourceFilter] = useState('all');
  const [loginEventFilter, setLoginEventFilter] = useState('all');

  const pendingCachedCount = cachedErrors.filter((e) => !e.synced).length;
  const tabDefs = useMemo(
    () => [
      { key: 'audits', label: 'Data Audits', menuKey: 'data_audits', systemOnly: true, icon: <Database className="w-4 h-4" /> },
      { key: 'errors', label: 'Error Logs', menuKey: 'audit_logs', icon: <AlertOctagon className="w-4 h-4" /> },
      { key: 'client-cache', label: 'UI Error Cache', menuKey: 'client_error_cache', count: pendingCachedCount, icon: <HardDrive className="w-4 h-4" /> },
      { key: 'logins', label: 'Login History', menuKey: 'login_history', icon: <History className="w-4 h-4" /> },
      { key: 'tables', label: 'Table Catalog', menuKey: 'table_catalog', icon: <Table2 className="w-4 h-4" /> },
    ],
    [pendingCachedCount]
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);

  const errorLogs = usePaginatedResource<ErrorLogDto>(
    systemLogsService.getErrorLogs,
    undefined,
    10,
    tab === 'errors'
  );
  const logins = usePaginatedResource<UserLoginHistoryDto>(
    systemLogsService.getLoginHistories,
    undefined,
    10,
    tab === 'logins'
  );
  const tables = usePaginatedResource<TableListDto>(
    systemLogsService.getTables,
    undefined,
    10,
    tab === 'tables'
  );

  const filteredErrors = useMemo(() => {
    if (!errorLogs.data) return null;
    if (errorSourceFilter === 'all') return errorLogs.data;
    const items = errorLogs.data.items.filter((r) =>
      errorSourceFilter === 'ui' ? r.source?.startsWith('UI') : !r.source?.startsWith('UI')
    );
    return { ...errorLogs.data, items };
  }, [errorLogs.data, errorSourceFilter]);

  const filteredLogins = useMemo(() => {
    if (!logins.data) return null;
    if (loginEventFilter === 'all') return logins.data;
    const items = logins.data.items.filter((r) => String(r.eventType) === loginEventFilter);
    return { ...logins.data, items };
  }, [logins.data, loginEventFilter]);

  const handleFlushCached = async () => {
    const synced = await errorLogger.flushPendingErrors();
    setCachedErrors(errorLogger.getCachedErrors());
    toastSuccess(synced > 0 ? `Synced ${synced} cached error(s) to server.` : 'All reachable cached errors synced.');
    errorLogs.refresh();
  };

  const handleClearCached = () => {
    errorLogger.clearCachedErrors();
    setCachedErrors([]);
    toastSuccess('Local browser error cache cleared.');
  };

  return (
    <div className="space-y-4">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {canViewDataAudits && tab === 'audits' && (
        <DataAuditsTab onSelectAudit={setSelectedAudit} />
      )}

      {tab === 'errors' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={errorLogs.search}
            searchPlaceholder="Search message, path, exception type..."
            onSearchChange={errorLogs.handleSearchChange}
            statusLabel="Source"
            statusPillVariant="segmented"
            activeStatusKey={errorSourceFilter}
            onStatusChange={setErrorSourceFilter}
            statusPills={[
              { key: 'all', label: 'All' },
              { key: 'api', label: 'API' },
              { key: 'ui', label: 'UI' },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-error-logs',
                filteredErrors?.items ?? [],
                [
                  { header: 'Source', value: (r) => r.source || 'API' },
                  { header: 'Status', value: (r) => r.statusCode ?? '' },
                  { header: 'Method', value: (r) => r.httpMethodLabel || '' },
                  { header: 'Path', value: (r) => r.requestPath || '' },
                  { header: 'Message', value: (r) => r.errorMessage || '' },
                  { header: 'Occurred At', value: (r) => formatDateTime(r.createdAt) },
                ],
                { startNumber: (Math.max(1, errorLogs.pageNumber) - 1) * errorLogs.pageSize + 1 }
              )
            }
            exportDisabled={(filteredErrors?.items?.length ?? 0) === 0}
          />

          <DataTable
            hideToolbar
            variant="standalone"
            selectedRowKey={selectedError?.errorLogId ?? null}
            onRowClick={(row) => setSelectedError(row)}
            data={filteredErrors}
            loading={errorLogs.loading}
            pageNumber={errorLogs.pageNumber}
            pageSize={errorLogs.pageSize}
            search={errorLogs.search}
            onSearchChange={errorLogs.handleSearchChange}
            onPageChange={errorLogs.setPageNumber}
            onPageSizeChange={errorLogs.handlePageSizeChange}
            rowKey={(r) => r.errorLogId}
            renderActions={(row) => (
              <button
                type="button"
                onClick={() => setSelectedError(row)}
                className="min-h-[36px] min-w-[36px] md:min-h-0 md:min-w-0 inline-flex items-center justify-center p-2 md:p-1.5 rounded-lg text-secondary hover:text-ink hover:bg-subtle transition-colors"
                title={t('View stack trace')}
                aria-label={t('View stack trace')}
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
            columns={[
              { key: 'src', header: 'Source', render: (r) => <Badge color={r.source?.startsWith('UI') ? 'info' : 'red'}>{r.source || 'API'}</Badge> },
              { key: 'code', header: 'Status', render: (r) => <Badge color={(r.statusCode ?? 500) >= 500 ? 'red' : 'amber'}>{r.statusCode ?? '-'}</Badge> },
              { key: 'path', header: 'Path', render: (r) => <span className="font-mono text-xs">{[r.httpMethodLabel, r.requestPath].filter(Boolean).join(' ') || '-'}</span> },
              { key: 'msg', header: 'Message', render: (r) => <span className="text-xs break-words md:max-w-md md:truncate block">{r.errorMessage || '-'}</span> },
              { key: 'dt', header: 'Occurred At', render: (r) => formatDateTime(r.createdAt) },
            ]}
          />
        </div>
      )}

      {tab === 'client-cache' && (
        <Card
          title="Cached UI Client Errors (Browser Storage)"
          action={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => void handleFlushCached()}>
                <RefreshCw className="w-3.5 h-3.5" />
                {t('Sync Now')}
              </Button>
              {canAction('client_error_cache', 'Delete') && (
                <Button size="sm" variant="outline" onClick={handleClearCached}>
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('Clear Cache')}
                </Button>
              )}
            </div>
          }
        >
          {cachedErrors.length === 0 ? (
            <p className="text-xs text-secondary text-center py-6">{t('No client errors cached in localStorage.')}</p>
          ) : (
            <div className="divide-y divide-line">
              {cachedErrors.map((e) => (
                <div key={e.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge color={e.synced ? 'green' : 'amber'}>{e.synced ? t('Synced') : t('Pending Sync')}</Badge>
                      <Badge color="slate">{e.source}</Badge>
                      <span className="font-mono text-xs text-secondary break-all">{e.requestPath}</span>
                    </div>
                    <p className="text-xs font-medium text-ink mt-1 break-words">{e.errorMessage}</p>
                  </div>
                  <span className="text-[11px] text-muted shrink-0">{formatDateTime(e.occurredAt)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'logins' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={logins.search}
            searchPlaceholder="Search user, IP, device..."
            onSearchChange={logins.handleSearchChange}
            statusLabel="Event"
            statusPillVariant="badges"
            activeStatusKey={loginEventFilter}
            onStatusChange={setLoginEventFilter}
            statusPills={[
              { key: 'all', label: 'All', tone: 'dark' },
              { key: String(EventType.LOGIN), label: 'LOGIN', tone: 'green' },
              { key: String(EventType.FAILED_LOGIN), label: 'FAILED', tone: 'red' },
              { key: String(EventType.LOGOUT), label: 'LOGOUT', tone: 'blue' },
            ]}
            onExport={() =>
              exportRowsToCsv(
                'trams-login-history',
                filteredLogins?.items ?? [],
                [
                  { header: 'User', value: (r) => r.userName || r.userEmail || `User #${r.userId ?? 'Unknown'}` },
                  { header: 'Event', value: (r) => r.eventTypeLabel || EventType[r.eventType] },
                  { header: 'IP Address', value: (r) => r.ipAddress || '' },
                  { header: 'Device / Agent', value: (r) => r.deviceInfo || '' },
                  { header: 'Event Time', value: (r) => formatDateTime(r.eventTime) },
                ],
                { startNumber: (Math.max(1, logins.pageNumber) - 1) * logins.pageSize + 1 }
              )
            }
            exportDisabled={(filteredLogins?.items?.length ?? 0) === 0}
          />

          <DataTable
            hideToolbar
            variant="standalone"
            selectedRowKey={selectedLogin?.loginHistoryId ?? null}
            onRowClick={(row) => setSelectedLogin(row)}
            data={filteredLogins}
            loading={logins.loading}
            pageNumber={logins.pageNumber}
            pageSize={logins.pageSize}
            search={logins.search}
            onSearchChange={logins.handleSearchChange}
            onPageChange={logins.setPageNumber}
            onPageSizeChange={logins.handlePageSizeChange}
            rowKey={(r) => r.loginHistoryId}
            columns={[
              { key: 'usr', header: 'User', render: (r) => r.userName || r.userEmail || `User #${r.userId ?? 'Unknown'}` },
              {
                key: 'evt',
                header: 'Event',
                render: (r) => (
                  <Badge translate color={r.eventType === EventType.LOGIN ? 'green' : r.eventType === EventType.FAILED_LOGIN ? 'red' : 'slate'}>
                    {r.eventTypeLabel || EventType[r.eventType]}
                  </Badge>
                ),
              },
              { key: 'ip', header: 'IP Address', render: (r) => <span className="font-mono text-xs">{r.ipAddress || '-'}</span> },
              { key: 'dev', header: 'Device / Agent', render: (r) => <span className="text-xs break-words md:max-w-sm md:truncate block text-secondary">{r.deviceInfo || '-'}</span> },
              { key: 'ts', header: 'Event Time', render: (r) => formatDateTime(r.eventTime) },
            ]}
          />
        </div>
      )}

      {tab === 'tables' && (
        <div className="space-y-4">
          <FilterToolbarCard
            search={tables.search}
            searchPlaceholder="Search table name..."
            onSearchChange={tables.handleSearchChange}
            onExport={() =>
              exportRowsToCsv(
                'trams-table-catalog',
                tables.data?.items ?? [],
                [
                  { header: 'ID', value: (r) => r.tableListId },
                  { header: 'PostgreSQL Table Name', value: (r) => r.tableName },
                ],
                { startNumber: (Math.max(1, tables.pageNumber) - 1) * tables.pageSize + 1 }
              )
            }
            exportDisabled={(tables.data?.items?.length ?? 0) === 0}
          />

          <DataTable
            hideToolbar
            variant="standalone"
            selectedRowKey={selectedTable?.tableListId ?? null}
            onRowClick={(row) => setSelectedTable(row)}
            data={tables.data}
            loading={tables.loading}
            pageNumber={tables.pageNumber}
            pageSize={tables.pageSize}
            search={tables.search}
            onSearchChange={tables.handleSearchChange}
            onPageChange={tables.setPageNumber}
            onPageSizeChange={tables.handlePageSizeChange}
            rowKey={(r) => r.tableListId}
            columns={[
              { key: 'id', header: 'ID', render: (r) => r.tableListId },
              { key: 'name', header: 'PostgreSQL Table Name', render: (r) => <span className="font-mono font-semibold text-ink">{r.tableName}</span> },
            ]}
          />
        </div>
      )}

      {/* Audit Detail Modal */}
      <RecordDetailModal
        isOpen={Boolean(selectedAudit)}
        onClose={() => setSelectedAudit(null)}
        title={selectedAudit ? `${t('Data Audit')} #${selectedAudit.dataAuditId}` : t('Data Audit')}
        subtitle={
          selectedAudit
            ? `${selectedAudit.tableName || ''} • ${t('Record')} ${selectedAudit.recordId || ''}`
            : ''
        }
        profile={
          selectedAudit
            ? {
                modalTitle: `${t('Data Audit')} #${selectedAudit.dataAuditId}`,
                modalSubtitle: `${selectedAudit.tableName || ''} • ${t('Record')} ${selectedAudit.recordId || ''}`,
                initials: 'AU',
                title: selectedAudit.tableName,
                subtitle: `${t('Record')} #${selectedAudit.recordId}`,
                statusText: selectedAudit.actionLabel || AuditActionType[selectedAudit.action],
                statusColor:
                  selectedAudit.action === AuditActionType.INSERT
                    ? 'green'
                    : selectedAudit.action === AuditActionType.DELETE
                      ? 'red'
                      : 'amber',
                sections: [
                  {
                    title: 'Audit Metadata',
                    icon: <Database className="w-4 h-4" />,
                    fields: [
                      { label: 'Audit ID', value: `#${selectedAudit.dataAuditId}` },
                      { label: 'Table', value: <span className="font-mono">{selectedAudit.tableName}</span> },
                      { label: 'Record ID', value: <span className="font-mono">{selectedAudit.recordId}</span> },
                      { label: 'User ID', value: selectedAudit.userId ?? t('System') },
                      { label: 'Changed Columns', value: selectedAudit.changedColumns || '-' },
                      { label: 'Timestamp', value: formatDateTime(selectedAudit.timestamp) },
                    ],
                  },
                ],
              }
            : null
        }
        extraContent={
          selectedAudit ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-secondary mb-1">{t('Old Values')}</p>
                <pre className="p-3 bg-elevated border border-line text-ink rounded-xl overflow-auto max-h-64 font-mono">
                  {selectedAudit.oldValues || 'null'}
                </pre>
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-secondary mb-1">{t('New Values')}</p>
                <pre className="p-3 bg-elevated border border-line text-ink rounded-xl overflow-auto max-h-64 font-mono">
                  {selectedAudit.newValues || 'null'}
                </pre>
              </div>
            </div>
          ) : null
        }
      />

      {/* Error Detail Modal */}
      <RecordDetailModal
        isOpen={Boolean(selectedError)}
        onClose={() => setSelectedError(null)}
        title={selectedError ? `${t('Error Log')} #${selectedError.errorLogId}` : t('Error Log')}
        subtitle={selectedError?.exceptionType || ''}
        profile={
          selectedError
            ? {
                modalTitle: `${t('Error Log')} #${selectedError.errorLogId}`,
                modalSubtitle: selectedError.exceptionType || '',
                initials: 'ER',
                title: selectedError.exceptionType || t('Application Error'),
                subtitle: [selectedError.httpMethodLabel, selectedError.requestPath].filter(Boolean).join(' ') || selectedError.source || 'API',
                statusText: selectedError.statusCode != null ? String(selectedError.statusCode) : 'Error',
                statusColor: (selectedError.statusCode ?? 500) >= 500 ? 'red' : 'amber',
                sections: [
                  {
                    title: 'Error Summary',
                    icon: <AlertOctagon className="w-4 h-4" />,
                    fields: [
                      { label: 'Source', value: selectedError.source || 'API' },
                      { label: 'Status Code', value: selectedError.statusCode ?? '-' },
                      { label: 'Path', value: [selectedError.httpMethodLabel, selectedError.requestPath].filter(Boolean).join(' ') || '-' },
                      { label: 'User ID', value: selectedError.userId ?? '-' },
                      { label: 'Occurred At', value: formatDateTime(selectedError.createdAt) },
                      { label: 'Message', value: selectedError.errorMessage || '-' },
                    ],
                  },
                ],
              }
            : null
        }
        extraContent={
          selectedError ? (
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-secondary">{t('Stack Trace')}</p>
              <pre className="p-3 bg-sidebar text-sidebar-text border border-sidebar-border rounded-xl overflow-auto max-h-80 font-mono">
                {selectedError.stackTrace || t('No stack trace captured.')}
              </pre>
            </div>
          ) : null
        }
      />

      {/* Login History Detail Modal */}
      <RecordDetailModal
        isOpen={Boolean(selectedLogin)}
        onClose={() => setSelectedLogin(null)}
        title="Login Event Details"
        profile={
          selectedLogin
            ? {
                modalTitle: 'Login Event Details',
                initials: (selectedLogin.userName || selectedLogin.userEmail || 'LG').slice(0, 2).toUpperCase(),
                title: selectedLogin.userName || selectedLogin.userEmail || `User #${selectedLogin.userId ?? 'Unknown'}`,
                subtitle: selectedLogin.userEmail || '-',
                statusText: selectedLogin.eventTypeLabel || EventType[selectedLogin.eventType],
                statusColor:
                  selectedLogin.eventType === EventType.LOGIN
                    ? 'green'
                    : selectedLogin.eventType === EventType.FAILED_LOGIN
                      ? 'red'
                      : 'blue',
                sections: [
                  {
                    title: 'Session & Client Details',
                    icon: <History className="w-4 h-4" />,
                    fields: [
                      { label: 'User', value: selectedLogin.userName || selectedLogin.userEmail || `#${selectedLogin.userId ?? 'Unknown'}` },
                      { label: 'Event', value: selectedLogin.eventTypeLabel || EventType[selectedLogin.eventType] },
                      { label: 'IP Address', value: <span className="font-mono">{selectedLogin.ipAddress || '-'}</span> },
                      { label: 'Event Time', value: formatDateTime(selectedLogin.eventTime) },
                      { label: 'Device / Agent', value: selectedLogin.deviceInfo || '-' },
                    ],
                  },
                ],
              }
            : null
        }
      />

      {/* Audited Table Detail Modal */}
      <RecordDetailModal
        isOpen={Boolean(selectedTable)}
        onClose={() => setSelectedTable(null)}
        title="Table Catalog Details"
        profile={
          selectedTable
            ? {
                modalTitle: 'Table Catalog Details',
                initials: 'TB',
                title: selectedTable.tableName,
                subtitle: `${t('Table ID')}: #${selectedTable.tableListId}`,
                sections: [
                  {
                    title: 'Catalog Entry',
                    icon: <Database className="w-4 h-4" />,
                    fields: [
                      { label: 'Table ID', value: selectedTable.tableListId },
                      { label: 'PostgreSQL Table Name', value: <span className="font-mono">{selectedTable.tableName}</span> },
                      { label: 'Registered At', value: formatDateTime(selectedTable.createdAt) },
                    ],
                  },
                ],
              }
            : null
        }
      />
    </div>
  );
};
