import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { translateReactNode } from '@/utils/translateNode';
import { Button, Modal } from '../ui';
import {
  DetailFieldItem,
  DetailProfileLayout,
  DetailProfileLayoutProps,
} from './WorkspaceLayout';

export interface RecordDetailProfileConfig
  extends Omit<DetailProfileLayoutProps, 'action'> {
  modalTitle?: string;
  modalSubtitle?: string;
}

interface RecordDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  profile?: RecordDetailProfileConfig | null;
  fields?: DetailFieldItem[];
  canEdit?: boolean;
  onEdit?: () => void;
  canDelete?: boolean;
  onDelete?: () => void;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  profile,
  fields = [],
  canEdit = false,
  onEdit,
  canDelete = false,
  onDelete,
}) => {
  const { t } = useTranslation();

  const modalTitle = profile?.modalTitle || title;
  const modalSubtitle = profile?.modalSubtitle ?? subtitle;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      size={profile ? 'xl' : 'md'}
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
    </Modal>
  );
};
