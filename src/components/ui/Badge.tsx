import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { translateReactNode } from '@/utils/translateNode';

export type BadgeColor = 'green' | 'red' | 'amber' | 'info' | 'slate' | 'lime';

interface BadgeProps {
  children: React.ReactNode;
  color?: BadgeColor;
  className?: string;
}

const colorClasses: Record<BadgeColor, string> = {
  green: 'bg-success/10 text-[#117A50] border-success/25 dark:bg-success/15 dark:text-[#4ADE9B] dark:border-success/35',
  red: 'bg-danger/10 text-[#B43B3B] border-danger/25 dark:bg-danger/15 dark:text-[#FCA5A5] dark:border-danger/35',
  amber: 'bg-warning/12 text-[#9A610C] border-warning/30 dark:bg-warning/15 dark:text-[#FBBF5C] dark:border-warning/35',
  info: 'bg-info/10 text-[#0F76A0] border-info/25 dark:bg-info/15 dark:text-[#57C3EC] dark:border-info/35',
  lime: 'bg-accent-soft text-accent-text border-accent-border',
  slate: 'bg-subtle text-secondary border-line',
};

export const Badge: React.FC<BadgeProps> = ({ children, color = 'slate', className = '' }) => {
  const { t } = useTranslation();

  return (
    <span
      className={`inline-flex items-center max-w-full px-2.5 py-0.5 rounded-full text-xs font-medium leading-snug break-words border ${colorClasses[color]} ${className}`}
    >
      {translateReactNode(children, t)}
    </span>
  );
};
