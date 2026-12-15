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
    <div className="w-full max-w-full overflow-x-auto pb-1 sm:pb-0 sm:no-scrollbar sm:w-fit scroll-smooth">
      <div
        role="tablist"
        aria-label={t('Sections')}
        className="inline-flex sm:flex sm:flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-xl border border-line min-w-full sm:min-w-0"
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
              className={`min-h-[38px] md:min-h-[34px] px-3.5 py-2 md:py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? 'bg-surface text-ink font-semibold shadow-sm ring-1 ring-line'
                  : 'text-secondary hover:text-ink'
              }`}
            >
              <span>{t(tab.label)}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none tabular-nums ${
                    active ? 'bg-accent text-accent-ink font-semibold' : 'bg-line text-secondary'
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
