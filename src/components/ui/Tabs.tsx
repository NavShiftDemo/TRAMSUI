import React, { useEffect, useRef, useState } from 'react';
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
  sticky?: boolean;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeKey,
  onChange,
  rightAction,
  framed = true,
  sticky = true,
}) => {
  const { t } = useTranslation();
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stickyWrapperRef = useRef<HTMLDivElement | null>(null);
  const [isStuck, setIsStuck] = useState(false);

  const isSticky = sticky;

  useEffect(() => {
    const container = scrollContainerRef.current;
    const btn = activeRef.current;
    if (!container || !btn) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    if (bRect.left < cRect.left) {
      container.scrollBy({ left: bRect.left - cRect.left - 12, behavior: 'smooth' });
    } else if (bRect.right > cRect.right) {
      container.scrollBy({ left: bRect.right - cRect.right + 12, behavior: 'smooth' });
    }
  }, [activeKey]);

  useEffect(() => {
    const root = document.documentElement;
    if (!isSticky) {
      root.style.setProperty('--trams-tabs-h', '0px');
      setIsStuck(false);
      return;
    }

    const el = stickyWrapperRef.current;
    const syncHeight = () => {
      if (!el) return;
      const h = Math.round(el.getBoundingClientRect().height);
      root.style.setProperty('--trams-tabs-h', `${h}px`);
    };

    const updateStuck = () => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setIsStuck(rect.top <= 58 && window.scrollY > 2);
    };

    syncHeight();
    updateStuck();

    const ro =
      typeof ResizeObserver !== 'undefined' && el
        ? new ResizeObserver(() => {
            syncHeight();
            updateStuck();
          })
        : null;
    if (ro && el) ro.observe(el);

    window.addEventListener('scroll', updateStuck, { passive: true });
    window.addEventListener('resize', syncHeight);
    window.addEventListener('resize', updateStuck);
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', updateStuck);
      window.removeEventListener('resize', syncHeight);
      window.removeEventListener('resize', updateStuck);
      root.style.setProperty('--trams-tabs-h', '0px');
    };
  }, [isSticky]);

  const handleTabSelect = (key: string) => {
    onChange(key);
    if (isSticky && window.scrollY > 16) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const tabStrip = (
    <div className="w-full flex flex-wrap items-center justify-between gap-2">
      <div
        ref={scrollContainerRef}
        className="flex-1 min-w-0 max-w-full overflow-x-auto no-scrollbar scroll-smooth"
      >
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
                  onClick={() => handleTabSelect(tab.key)}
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
    return (
      <div
        ref={stickyWrapperRef}
        className={`border-b border-line ${
          isSticky ? 'sticky top-14 z-[15] bg-surface pt-1' : ''
        }`}
      >
        {tabStrip}
      </div>
    );
  }

  return (
    <div
      ref={stickyWrapperRef}
      className={
        isSticky ? 'sticky top-14 z-[15] -mx-1 px-1 -mt-2 pt-2 bg-canvas' : ''
      }
    >
      <div
        className={`bg-surface border rounded-2xl px-3 sm:px-4 pt-1.5 pb-1 transition-shadow duration-150 ${
          isStuck ? 'border-line-strong shadow-md' : 'border-line shadow-card'
        }`}
      >
        {tabStrip}
      </div>
    </div>
  );
};
