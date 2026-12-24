import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette } from 'lucide-react';
import { SAAS_THEMES, resolveThemeDefinition, type ThemeDefinition } from '@/constants';
import { AppTheme } from '@/types';

export interface PopoverPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
}

export function useFloatingPopover(desiredWidth: number) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<PopoverPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePos = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(desiredWidth, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 420 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      180,
      openUp ? rect.top - 12 : window.innerHeight - rect.bottom - 12
    );
    setPos({
      top: openUp ? Math.max(8, rect.top - 8) : Math.min(window.innerHeight - 16, rect.bottom + 8),
      left,
      width,
      maxHeight,
      openUp,
    });
  }, [desiredWidth]);

  useEffect(() => {
    if (!open) return;
    updatePos();

    const handleReposition = (e?: Event) => {
      if (e?.type === 'scroll' && popoverRef.current?.contains(e.target as Node)) {
        return;
      }
      updatePos();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, updatePos]);

  return { open, setOpen, pos, triggerRef, popoverRef };
}

export interface ThemeSelectorPanelProps {
  theme: AppTheme;
  onSelect: (theme: AppTheme) => void;
  t: (key: string) => string;
  /** Compact 2-column layout for public auth header popovers so less of the card is covered. */
  compact?: boolean;
  /** Restrict displayed options to light themes only (used on public auth pages). */
  lightOnly?: boolean;
}

export const ThemeSelectorPanel: React.FC<ThemeSelectorPanelProps> = ({
  theme,
  onSelect,
  t,
  compact = false,
  lightOnly = false,
}) => {
  const activeDef = resolveThemeDefinition(theme);
  const availableThemes = lightOnly
    ? SAAS_THEMES.filter((item) => item.mode === 'light')
    : SAAS_THEMES;

  const renderPreviewMini = (item: ThemeDefinition) => (
    <span
      className={`${compact ? 'w-8 h-5' : 'w-10 h-6'} rounded-md overflow-hidden border flex shrink-0 shadow-sm`}
      style={{ borderColor: item.borderSwatch }}
      aria-hidden="true"
    >
      <span
        className="w-3 h-full flex flex-col justify-between p-[2px] shrink-0 rounded-r-[4px]"
        style={{ backgroundColor: item.sidebarSwatch }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: item.secondarySwatch }}
        />
        <span
          className="w-full h-1 rounded-full opacity-90"
          style={{ backgroundColor: item.swatch }}
        />
      </span>
      <span
        className="flex-1 h-full p-[3px] flex flex-col justify-between"
        style={{ backgroundColor: item.workspaceSwatch }}
      >
        <span
          className="w-full h-2 rounded-[2px] border"
          style={{
            backgroundColor: item.surfaceSwatch,
            borderColor: item.borderSwatch,
          }}
        />
        <span className="flex items-center justify-between gap-0.5">
          <span
            className="w-3 h-1 rounded-full"
            style={{ backgroundColor: item.swatch }}
          />
          <span
            className="w-1.5 h-1 rounded-full opacity-75"
            style={{ backgroundColor: item.secondarySwatch }}
          />
        </span>
      </span>
    </span>
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-secondary">
          <Palette className="w-3.5 h-3.5" />
          <span>{t('Theme')}</span>
        </div>
        <span className="text-[11px] font-semibold text-accent-text truncate max-w-[160px]">
          {t(activeDef.label)}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label={lightOnly ? t('Light Themes') : t('SaaS Themes')}
        className={compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-1.5' : 'grid grid-cols-1 gap-1.5'}
      >
        {availableThemes.map((item) => {
          const selected = activeDef.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center justify-between gap-2 rounded-lg text-left border transition ${
                compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
              } ${
                selected
                  ? 'bg-accent-soft border-accent ring-1 ring-accent/30 text-accent-text'
                  : 'bg-surface border-line text-ink hover:bg-elevated hover:border-line-strong'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 flex-1">
                {renderPreviewMini(item)}
                <span className="min-w-0 flex-1">
                  <span
                    className={`flex items-center gap-1.5 text-[12.5px] leading-tight ${selected ? 'font-semibold text-accent-text' : 'font-medium text-heading'
                      }`}
                  >
                    <span className="truncate">{t(item.label)}</span>
                    {item.mode === 'dark' && (
                      <Moon className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
                    )}
                  </span>
                  <span className="mt-1 flex items-center gap-1" aria-hidden="true">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: item.sidebarSwatch }}
                      title={item.sidebarSwatch}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: item.swatch }}
                      title={item.swatch}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: item.workspaceSwatch }}
                      title={item.workspaceSwatch}
                    />
                  </span>
                </span>
              </span>

              <span
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 transition ${selected
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'border border-line-strong bg-elevated/60 text-transparent'
                  }`}
              >
                <Check className="w-3 h-3 stroke-[2.75]" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ThemeSelectorPanel;
