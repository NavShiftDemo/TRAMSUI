import React, { useEffect, useRef } from 'react';
import { useTranslation } from '@/hooks/useTranslation';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
}

interface TabsProps {
  tabs: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeKey, onChange }) => {
  const { t } = useTranslation();
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  }, [activeKey]);

  return (
    <div className="w-full max-w-full overflow-x-auto no-scrollbar border-b border-line scroll-smooth">
      <div
        role="tablist"
        aria-label={t('Sections')}
        className="inline-flex sm:flex sm:flex-wrap items-center gap-1 min-w-full sm:min-w-0"
      >
        {tabs.map((tab) => {
          const active = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              ref={active ? activeRef : undefined}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.key)}
              className={`relative min-h-[40px] px-3.5 py-2 text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 -mb-px focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-t-md ${
                active
                  ? 'border-accent text-accent-text font-semibold bg-surface/60'
                  : 'border-transparent font-medium text-secondary hover:text-heading hover:bg-elevated'
              }`}
            >
              <span>{t(tab.label)}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-medium leading-none tabular-nums ${
                    active
                      ? 'bg-accent-soft text-accent-text'
                      : 'bg-subtle text-secondary'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
