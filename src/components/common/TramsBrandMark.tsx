import React, { useId } from 'react';
import { APP_NAME, LOGO_SRC, LOGO_WORDMARK_SRC } from '@/constants';
import { usePreferencesStore } from '@/store';
import { AppTheme } from '@/types';

interface TramsBrandProps {
  className?: string;
  label?: string;
}

/**
 * Target highlight colors used to re-tint the cyan/lime gradient inside the
 * original TRAMS wordmark PNG while keeping its white lettering pure white.
 * Ocean Cyan ('glass-curve') and legacy themes preserve the native PNG colors.
 */
const WORDMARK_TINT_COLORS: Partial<Record<AppTheme, string>> = {
  'corporate-blue': '#FB923C', // Copper Bronze
  'aurora-indigo': '#C084FC', // Royal Violet
  'industrial-lime': '#C4F000', // Carbon Lime
  'forest-green': '#4ADE80', // Emerald Harvest
  'minimal-slate': '#FBBF24', // Obsidian Gold
  'midnight-teal': '#2DD4BF', // Midnight Teal
};

/**
 * Renders the original circular TRAMS seal inside an interactive theme-matched
 * glowing medallion ring without altering the original artwork.
 */
export const TramsLogoSeal: React.FC<TramsBrandProps> = ({
  className = 'w-8 h-8',
  label = `${APP_NAME} logo`,
}) => {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full p-[2px] shrink-0 transition-transform duration-300 ease-out group-hover/brand:scale-[1.07] group-focus-visible/brand:scale-[1.07] ${className}`}
      style={{
        boxShadow: '0 0 12px -2px rgb(var(--trams-sidebar-accent) / 0.42)',
      }}
    >
      {/* Orbiting theme accent bezel */}
      <span
        aria-hidden="true"
        className="trams-brand-halo pointer-events-none absolute inset-0 rounded-full opacity-85 transition-opacity duration-300 group-hover/brand:opacity-100"
      />
      {/* Hover glow bloom */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-full opacity-0 blur-md transition-opacity duration-300 group-hover/brand:opacity-55"
        style={{ backgroundColor: 'rgb(var(--trams-sidebar-accent))' }}
      />
      {/* Original high-res seal image framed crisply */}
      <span className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-black/10">
        <img
          src={LOGO_SRC}
          alt={label}
          draggable={false}
          className="h-full w-full object-contain rounded-full scale-[1.14] select-none transition-transform duration-300 ease-out group-hover/brand:scale-[1.2] group-hover/brand:rotate-[5deg]"
        />
      </span>
    </span>
  );
};

/**
 * Renders the original TRAMS wordmark PNG with crisp white letters,
 * theme-matched accent recoloring via chroma-mask SVG filter, and hover sheen.
 */
export const TramsWordmark: React.FC<TramsBrandProps> = ({
  className = 'h-[23px] w-auto',
  label = APP_NAME,
}) => {
  const uid = useId().replace(/:/g, '');
  const filterId = `trams-wm-tint-${uid}`;
  const theme = usePreferencesStore((s) => s.theme);
  const tintHex = WORDMARK_TINT_COLORS[theme] ?? null;

  return (
    <span className="relative inline-flex items-center overflow-hidden rounded-md py-0.5 transition-transform duration-300 ease-out group-hover/brand:translate-x-[1.5px] group-hover/brand:scale-[1.02]">
      {tintHex && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute h-0 w-0 overflow-hidden"
        >
          <defs>
            <filter id={filterId} colorInterpolationFilters="sRGB">
              {/* Isolate colored cyan/lime pixels (G > R) while keeping white pixels (G ≈ R) untouched */}
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="0 0 0 0 0
                        0 0 0 0 0
                        0 0 0 0 0
                        -2.6 2.6 0 0 -0.14"
                result="chromaAlpha"
              />
              <feComposite
                in="chromaAlpha"
                in2="SourceAlpha"
                operator="in"
                result="colorMask"
              />
              <feFlood floodColor={tintHex} result="themeFlood" />
              <feComposite
                in="themeFlood"
                in2="colorMask"
                operator="in"
                result="tintedAccents"
              />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="tintedAccents" />
              </feMerge>
            </filter>
          </defs>
        </svg>
      )}

      <img
        src={LOGO_WORDMARK_SRC}
        alt={label}
        draggable={false}
        style={{
          filter: tintHex
            ? `url(#${filterId}) drop-shadow(0 1px 8px rgb(var(--trams-sidebar-accent) / 0.34))`
            : 'drop-shadow(0 1px 8px rgb(var(--trams-sidebar-accent) / 0.32))',
        }}
        className={`block object-contain object-left select-none transition-[filter] duration-300 ${className}`}
      />

      {/* Interactive diagonal sheen sweep on hover */}
      <span
        aria-hidden="true"
        className="trams-brand-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2"
      />
    </span>
  );
};
