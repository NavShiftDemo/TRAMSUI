import React, { useEffect, useState } from 'react';
import { LayoutGrid, Pencil, Table as TableIcon, Trash2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { translateReactNode } from '@/utils/translateNode';
import { Button, Modal } from '../ui';
import {
  DetailChildTable,
  DetailFieldItem,
  DetailImageGallery,
  DetailMediaItem,
  DetailProfileLayout,
  DetailProfileLayoutProps,
} from './WorkspaceLayout';

export interface RecordDetailProfileConfig
  extends Omit<DetailProfileLayoutProps, 'action'> {
  modalTitle?: string;
  modalSubtitle?: string;
  images?: DetailMediaItem[];
  tables?: DetailChildTable[];
}

interface RecordDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  profile?: RecordDetailProfileConfig | null;
  fields?: DetailFieldItem[];
  images?: DetailMediaItem[];
  tables?: DetailChildTable[];
  canEdit?: boolean;
  onEdit?: () => void;
  canDelete?: boolean;
  onDelete?: () => void;
  extraContent?: React.ReactNode;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  profile,
  fields = [],
  images = [],
  tables = [],
  canEdit = false,
  onEdit,
  canDelete = false,
  onDelete,
  extraContent,
}) => {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  useEffect(() => {
    if (isOpen) setViewMode('card');
  }, [isOpen]);

  const modalTitle = profile?.modalTitle || title;
  const modalSubtitle = profile?.modalSubtitle ?? subtitle;
  const resolvedImages = profile?.images?.length ? profile.images : images;
  const resolvedTables = profile?.tables?.length ? profile.tables : tables;

  // Flatten all fields and notes across sections for Table View so every detail stays visible
  const tableViewRows: { section?: string; label: string; value: React.ReactNode }[] = profile
    ? [
        ...(profile.statusText ? [{ label: 'Status', value: profile.statusText }] : []),
        ...profile.sections.flatMap((section) => [
          ...section.fields.map((f) => ({
            section: section.title,
            label: f.label,
            value: f.value,
          })),
          ...(section.note
            ? [{ section: section.title, label: 'Note', value: section.note }]
            : []),
        ]),
      ]
    : fields.map((f) => ({ label: f.label, value: f.value }));

  const renderChildTables = () =>
    resolvedTables.map((tbl, idx) => (
      <div
        key={`${tbl.title}-${idx}`}
        className="bg-surface border border-line rounded-xl overflow-hidden shadow-card"
      >
        <div className="px-4 py-3 bg-table-subtle border-b border-line flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-heading">{t(tbl.title)}</h3>
          <span className="px-2 py-0.5 rounded bg-elevated border border-line text-[11px] font-semibold text-secondary tabular-nums">
            {tbl.rows.length}
          </span>
        </div>
        {tbl.loading && tbl.rows.length === 0 ? (
          <p className="p-4 text-xs text-secondary">{t('Loading...')}</p>
        ) : tbl.rows.length === 0 ? (
          <p className="p-4 text-xs text-secondary">{t(tbl.emptyText || 'No entries recorded.')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-table-sky text-xs font-semibold text-heading border-b border-line">
                  {tbl.columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-3.5 py-2.5 whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : ''
                      }`}
                    >
                      {t(col.header)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tbl.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="odd:bg-surface even:bg-table-stripe">
                    {tbl.columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-3.5 py-2.5 align-top text-ink break-words ${
                          col.align === 'right' ? 'text-right tabular-nums' : ''
                        }`}
                      >
                        {translateReactNode(row[col.key], t) || '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    ));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      size={profile || resolvedTables.length > 0 ? 'xl' : 'md'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            {t('Close')}
          </Button>
          {canDelete && onDelete && (
            <Button variant="danger" onClick={onDelete} className="w-full sm:w-auto">
              <Trash2 className="w-4 h-4" />
              {t('Delete')}
            </Button>
          )}
          {canEdit && onEdit && (
            <Button variant="primary" onClick={onEdit} className="w-full sm:w-auto">
              <Pencil className="w-4 h-4" />
              {t('Edit')}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-secondary">
            {viewMode === 'card' ? t('Card View') : t('Table View')}
          </span>
          <div className="inline-flex items-center p-1 rounded-lg bg-elevated border border-line">
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'card'
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'text-secondary hover:text-heading'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {t('Card View')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'table'
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'text-secondary hover:text-heading'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              {t('Table View')}
            </button>
          </div>
        </div>

        {viewMode === 'card' ? (
          <>
            {profile ? (
              <DetailProfileLayout
                initials={profile.initials}
                avatarUrl={profile.avatarUrl}
                title={profile.title}
                subtitle={profile.subtitle}
                statusText={profile.statusText}
                statusColor={profile.statusColor}
                metaChips={profile.metaChips}
                sections={profile.sections}
              />
            ) : (
              <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 shadow-card">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
                  {fields.map((field, idx) => (
                    <div key={`${field.label}-${idx}`} className="min-w-0">
                      <dt className="text-xs font-medium text-secondary break-words">
                        {t(field.label)}
                      </dt>
                      <dd className="text-[13px] font-semibold text-heading mt-0.5 break-words tabular-nums">
                        {translateReactNode(field.value, t) || '-'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {extraContent}
            {renderChildTables()}
            <DetailImageGallery images={resolvedImages} />
          </>
        ) : (
          <>
            <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-table-sky text-xs font-semibold text-heading border-b border-line">
                      <th className="px-4 py-2.5 w-2/5">{t('Field')}</th>
                      <th className="px-4 py-2.5">{t('Value')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {tableViewRows.map((item, idx) => (
                      <tr key={`${item.label}-${idx}`} className="odd:bg-surface even:bg-table-stripe">
                        <td className="px-4 py-2.5 font-medium text-secondary align-top">
                          {item.section ? (
                            <span className="inline-flex flex-col">
                              <span className="text-[10px] uppercase tracking-wide text-muted">
                                {t(item.section)}
                              </span>
                              <span className="text-xs font-semibold text-heading">{t(item.label)}</span>
                            </span>
                          ) : (
                            t(item.label)
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-heading break-words tabular-nums align-top">
                          {translateReactNode(item.value, t) || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {extraContent}
            {renderChildTables()}
            <DetailImageGallery images={resolvedImages} />
          </>
        )}
      </div>
    </Modal>
  );
};
