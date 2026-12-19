import React, { useEffect, useRef } from 'react';
import { useTranslation } from '@/hooks/useTranslation';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  rightAction?: React.ReactNode;
  framed?: boolean;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeKey,
  onChange,
  rightAction,
  framed = true,
}) => {
  const { t } = useTranslation();
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  }, [activeKey]);

  const tabStrip = (
    <div className="w-full flex flex-wrap items-center justify-between gap-2">
      <div className="flex-1 min-w-0 max-w-full overflow-x-auto no-scrollbar scroll-smooth">
        <div
          role="tablist"
          aria-label={t('Sections')}
          className="inline-flex sm:flex sm:flex-wrap items-center gap-1 min-w-full sm:min-w-0"
        >
          {tabs.map((tab, idx) => {
            const active = tab.key === activeKey;
            return (
              <React.Fragment key={tab.key}>
                {idx > 0 && (
                  <span
                    className="hidden sm:block h-4 w-px bg-line/80 mx-0.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <button
                  ref={active ? activeRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChange(tab.key)}
                  className={`relative min-h-[38px] px-3.5 py-2 text-[13.5px] transition-all flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-t-xl ${
                    active
                      ? 'border-accent text-accent-text font-semibold bg-accent-soft/80'
                      : 'border-transparent font-medium text-secondary hover:text-heading hover:bg-elevated rounded-xl'
                  }`}
                >
                  {tab.icon && (
                    <span
                      className={`shrink-0 ${
                        active ? 'text-accent-text' : 'text-secondary'
                      }`}
                    >
                      {tab.icon}
                    </span>
                  )}
                  <span>{t(tab.label)}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium leading-none tabular-nums ${
                        active
                          ? 'bg-accent text-accent-ink'
                          : 'bg-subtle text-secondary'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {rightAction && <div className="shrink-0 flex items-center gap-2">{rightAction}</div>}
    </div>
  );

  if (!framed) {
    return <div className="border-b border-line">{tabStrip}</div>;
  }

  return (
    <div className="bg-surface border border-line rounded-2xl px-3 sm:px-4 pt-1.5 pb-1 shadow-card">
      {tabStrip}
    </div>
  );
};
