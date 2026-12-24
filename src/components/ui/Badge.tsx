import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { translateReactNode } from '@/utils/translateNode';

export type BadgeColor = 'green' | 'red' | 'amber' | 'info' | 'blue' | 'slate' | 'lime' | 'orange';

interface BadgeProps {
  children: React.ReactNode;
  color?: BadgeColor;
  className?: string;
  translate?: boolean;
}

const colorClasses: Record<BadgeColor, string> = {
  green: 'bg-success text-white border-transparent',
  red: 'bg-danger text-white border-transparent',
  amber: 'bg-warning/20 text-warning-text border-warning/35',
  info: 'bg-accent-soft text-accent-text border-accent-border',
  blue: 'bg-accent text-accent-ink border-transparent',
  orange: 'bg-orange text-white border-transparent',
  lime: 'bg-accent-soft text-accent-text border-accent-border',
  slate: 'bg-subtle text-ink border-line',
};

export const Badge: React.FC<BadgeProps> = ({ children, color = 'slate', className = '', translate = false }) => {
  const { t } = useTranslation();

  return (
    <span
      className={`inline-flex items-center max-w-full px-2.5 py-0.5 rounded text-[11px] font-semibold leading-tight break-words border ${colorClasses[color]} ${className}`}
    >
      {translate ? translateReactNode(children, t) : children}
    </span>
  );
};
