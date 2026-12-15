import React, { useMemo, useState } from 'react';
import { RefreshCw, Trash2, Eye, Building2 } from 'lucide-react';
import { DataTable } from '@/components/common';
import { Badge, Button, Card, Modal, Tabs } from '@/components/ui';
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
import { formatDateTime } from '@/utils';

const DataAuditsTab: React.FC<{ onSelectAudit: (row: DataAuditDto) => void }> = ({ onSelectAudit }) => {
  const { activeTenantId } = useAuth();
  const { t } = useTranslation();
  const audits = usePaginatedResource<DataAuditDto>(systemLogsService.getDataAudits);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-accent-soft border border-accent-border text-xs text-ink">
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
        <span className="text-[11px] text-accent-text">
          {t("Switch organization in the top header to inspect any tenant's database mutations.")}
        </span>
      </div>

      <DataTable
        data={audits.data}
        loading={audits.loading}
        pageNumber={audits.pageNumber}
        pageSize={audits.pageSize}
        search={audits.search}
        searchPlaceholder="Search table name, record ID, columns..."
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
              <Badge color={r.tenantId && r.tenantId > 0 ? 'lime' : 'slate'}>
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
              <Badge color={r.action === AuditActionType.INSERT ? 'green' : r.action === AuditActionType.DELETE ? 'red' : 'amber'}>
                {r.actionLabel || AuditActionType[r.action]}
              </Badge>
            ),
          },
          { key: 'cols', header: 'Changed Columns', render: (r) => <span className="text-xs text-secondary break-words md:max-w-xs md:truncate block">{r.changedColumns || '-'}</span> },
          { key: 'usr', header: 'User ID', render: (r) => r.userId ?? 'System' },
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

  const errorLogs = usePaginatedResource<ErrorLogDto>(systemLogsService.getErrorLogs);
  const logins = usePaginatedResource<UserLoginHistoryDto>(systemLogsService.getLoginHistories);
  const tables = usePaginatedResource<TableListDto>(systemLogsService.getTables);

  const [selectedAudit, setSelectedAudit] = useState<DataAuditDto | null>(null);
  const [selectedError, setSelectedError] = useState<ErrorLogDto | null>(null);
  const [cachedErrors, setCachedErrors] = useState<CachedClientError[]>(() => errorLogger.getCachedErrors());

  const pendingCachedCount = cachedErrors.filter((e) => !e.synced).length;
  const tabDefs = useMemo(
    () => [
      { key: 'audits', label: 'Data Audits', menuKey: 'data_audits', systemOnly: true },
      { key: 'errors', label: 'Error Logs', menuKey: 'audit_logs' },
      { key: 'client-cache', label: 'UI Error Cache', menuKey: 'client_error_cache', count: pendingCachedCount },
      { key: 'logins', label: 'Login History', menuKey: 'login_history' },
      { key: 'tables', label: 'Table Catalog', menuKey: 'table_catalog' },
    ],
    [pendingCachedCount]
  );
  const { tab, setTab, visibleTabs } = usePermittedTabs(tabDefs);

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
    <div className="space-y-6">
      <Tabs activeKey={tab} onChange={setTab} tabs={visibleTabs} />

      {canViewDataAudits && tab === 'audits' && (
        <DataAuditsTab onSelectAudit={setSelectedAudit} />
      )}

      {tab === 'errors' && (
        <DataTable
          data={errorLogs.data}
          loading={errorLogs.loading}
          pageNumber={errorLogs.pageNumber}
          pageSize={errorLogs.pageSize}
          search={errorLogs.search}
          searchPlaceholder="Search message, path, exception type..."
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
            { key: 'src', header: 'Source', render: (r) => <Badge color={r.source?.startsWith('UI') ? 'lime' : 'red'}>{r.source || 'API'}</Badge> },
            { key: 'code', header: 'Status', render: (r) => <Badge color={(r.statusCode ?? 500) >= 500 ? 'red' : 'amber'}>{r.statusCode ?? '-'}</Badge> },
            { key: 'path', header: 'Path', render: (r) => <span className="font-mono text-xs">{[r.httpMethodLabel, r.requestPath].filter(Boolean).join(' ') || '-'}</span> },
            { key: 'msg', header: 'Message', render: (r) => <span className="text-xs break-words md:max-w-md md:truncate block">{r.errorMessage || '-'}</span> },
            { key: 'dt', header: 'Occurred At', render: (r) => formatDateTime(r.createdAt) },
          ]}
        />
      )}

      {tab === 'client-cache' && (
        <Card
          title="Cached UI Client Errors (Browser Storage)"
          subtitle="UI runtime, render, and offline network errors are cached locally and automatically synced to tb_trams_error_log."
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
        <DataTable
          data={logins.data}
          loading={logins.loading}
          pageNumber={logins.pageNumber}
          pageSize={logins.pageSize}
          search={logins.search}
          searchPlaceholder="Search user, IP, device..."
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
                <Badge color={r.eventType === EventType.LOGIN ? 'green' : r.eventType === EventType.FAILED_LOGIN ? 'red' : 'slate'}>
                  {r.eventTypeLabel || EventType[r.eventType]}
                </Badge>
              ),
            },
            { key: 'ip', header: 'IP Address', render: (r) => <span className="font-mono text-xs">{r.ipAddress || '-'}</span> },
            { key: 'dev', header: 'Device / Agent', render: (r) => <span className="text-xs break-words md:max-w-sm md:truncate block text-secondary">{r.deviceInfo || '-'}</span> },
            { key: 'ts', header: 'Event Time', render: (r) => formatDateTime(r.eventTime) },
          ]}
        />
      )}

      {tab === 'tables' && (
        <DataTable
          data={tables.data}
          loading={tables.loading}
          pageNumber={tables.pageNumber}
          pageSize={tables.pageSize}
          search={tables.search}
          searchPlaceholder="Search table name..."
          onSearchChange={tables.handleSearchChange}
          onPageChange={tables.setPageNumber}
          onPageSizeChange={tables.handlePageSizeChange}
          rowKey={(r) => r.tableListId}
          columns={[
            { key: 'id', header: 'ID', render: (r) => r.tableListId },
            { key: 'name', header: 'PostgreSQL Table Name', render: (r) => <span className="font-mono font-semibold text-ink">{r.tableName}</span> },
          ]}
        />
      )}

      {/* Audit Detail Modal */}
      <Modal
        isOpen={Boolean(selectedAudit)}
        onClose={() => setSelectedAudit(null)}
        title={selectedAudit ? `${t('Data Audit')} #${selectedAudit.dataAuditId}` : t('Data Audit')}
        subtitle={
          selectedAudit
            ? `${selectedAudit.tableName || ''} • ${t('Record')} ${selectedAudit.recordId || ''}`
            : ''
        }
        size="lg"
      >
        {selectedAudit && (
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
        )}
      </Modal>

      {/* Error Detail Modal */}
      <Modal
        isOpen={Boolean(selectedError)}
        onClose={() => setSelectedError(null)}
        title={selectedError ? `${t('Error Log')} #${selectedError.errorLogId}` : t('Error Log')}
        subtitle={selectedError?.exceptionType || ''}
        size="lg"
      >
        {selectedError && (
          <div className="space-y-3 text-xs">
            <p className="font-semibold text-rose-700 dark:text-rose-400">{selectedError.errorMessage}</p>
            <pre className="p-3 bg-obsidian text-[#F5F6F6] border border-[#30342C] rounded-xl overflow-auto max-h-80 font-mono">
              {selectedError.stackTrace || t('No stack trace captured.')}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
};
