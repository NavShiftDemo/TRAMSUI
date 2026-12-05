import React from 'react';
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

  return (
    <div className="w-full max-w-full overflow-x-auto no-scrollbar sm:w-fit">
      <div className="inline-flex sm:flex sm:flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-xl border border-line min-w-full sm:min-w-0">
        {tabs.map((tab) => {
          const active = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={`px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                active
                  ? 'bg-surface text-ink font-semibold shadow-sm ring-1 ring-line'
                  : 'text-secondary hover:text-ink'
              }`}
            >
              <span>{t(tab.label)}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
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
