import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  BarChart3,
  Coins,
  Info,
  Layers,
  Tractor,
} from 'lucide-react';
import tractorCutoutPng from '@/assets/images/trams-cutout-tractor.png';
import jcbCutoutPng from '@/assets/images/trams-cutout-jcb.png';
import truckCutoutPng from '@/assets/images/trams-cutout-truck.png';
import busCutoutPng from '@/assets/images/trams-cutout-bus.png';
import { APP_NAME, DEFAULT_THEME } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { isDarkTheme, usePreferencesStore } from '@/store';
import { AuthTopControls } from './AuthShowcase';

const HERO_VEHICLES = [
  {
    id: 'tractor',
    label: 'Tractor',
    category: 'Agricultural Operations',
    src: tractorCutoutPng,
    x: 592,
    y: 473,
    width: 456,
    height: 343,
    shadowCx: 818,
    shadowCy: 796,
    shadowRx: 188,
    bodyShadowRy: 22,
    contactShadowRy: 10,
  },
  {
    id: 'jcb',
    label: 'JCB',
    category: 'Construction & Earthwork',
    src: jcbCutoutPng,
    x: 554,
    y: 414,
    width: 600,
    height: 399,
    shadowCx: 854,
    shadowCy: 798,
    shadowRx: 248,
    bodyShadowRy: 23,
    contactShadowRy: 11,
    mobileScale: 1.16,
  },
  {
    id: 'truck',
    label: 'Truck',
    category: 'Goods Transportation',
    src: truckCutoutPng,
    x: 562,
    y: 487,
    width: 516,
    height: 329,
    shadowCx: 818,
    shadowCy: 796,
    shadowRx: 222,
    bodyShadowRy: 21,
    contactShadowRy: 10,
  },
  {
    id: 'bus',
    label: 'Bus',
    category: 'Passenger Transportation',
    src: busCutoutPng,
    x: 550,
    y: 535,
    width: 540,
    height: 280,
    shadowCx: 818,
    shadowCy: 794,
    shadowRx: 232,
    bodyShadowRy: 19,
    contactShadowRy: 9,
  },
] as const;

const VEHICLE_ROTATE_MS = 6000;

const BRAND_FEATURES = [
  { icon: Tractor, line1: 'Fleet', line2: 'Management' },
  { icon: Layers, line1: 'Jobs &', line2: 'Billing' },
  { icon: Coins, line1: 'Expenses &', line2: 'Accounts' },
  { icon: BarChart3, line1: 'Reports &', line2: 'Insights' },
] as const;

/** Minimal accessible info trigger + compact popover explaining TRAMS. */
const TramsInfoPopover: React.FC<{ t: (key: string) => string; reduce: boolean }> = ({
  t,
  reduce,
}) => {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPinned(false);
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [open]);

  const canHover = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handleMouseEnter = () => {
    if (canHover()) setOpen(true);
  };

  const handleMouseLeave = () => {
    if (canHover() && !pinned) setOpen(false);
  };

  const handleClick = () => {
    if (pinned) {
      setPinned(false);
      setOpen(false);
    } else {
      setPinned(true);
      setOpen(true);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative flex shrink-0 items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        aria-expanded={open}
        aria-controls="trams-about-popover"
        aria-label={t('What is TRAMS?')}
        title={t('What is TRAMS?')}
        className={cn(
          'inline-flex h-7 w-7 sm:h-6 sm:w-6 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1',
          open
            ? 'border-accent-border bg-accent-soft text-accent-text'
            : 'border-line bg-surface/85 text-secondary hover:border-accent-border hover:bg-accent-soft hover:text-accent-text'
        )}
      >
        <Info className="h-3.5 w-3.5 stroke-[2.1]" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="trams-about-popover"
            role="dialog"
            aria-label={t('What is TRAMS?')}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -4 }}
            transition={{ duration: reduce ? 0.1 : 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-3.5 right-3.5 top-[58px] z-[60] rounded-[14px] border border-line bg-surface p-3.5 text-left shadow-lg sm:absolute sm:left-full sm:right-auto sm:top-1/2 sm:ml-3 sm:mt-0 sm:w-[320px] sm:-translate-y-1/2"
          >
            {/* Subtle left caret arrow pointing cleanly to the info icon on sm+ */}
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -left-[5px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-b border-l border-line bg-surface"
            />
            <div className="relative flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-text">
                <Info className="h-3.5 w-3.5 stroke-[2.1]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[12.5px] font-bold leading-snug text-heading">
                  {t('What is TRAMS?')}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-secondary">
                  {t(
                    'TRAMS helps you manage vehicles, rental jobs, customer payments, expenses, and business accounts — all in one place.'
                  )}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const BODY_FONT =
  "'Plus Jakarta Sans', 'Noto Sans Tamil', 'Noto Sans Devanagari', ui-sans-serif, system-ui, sans-serif";

export const TRAMS_AUTH_LABEL_CLASS = 'block text-[12.5px] font-bold text-heading';

export const TRAMS_AUTH_INPUT_CLASS =
  'h-11 w-full rounded-[10px] border border-input-border bg-input-bg px-3.5 text-[13px] font-medium text-ink shadow-sm outline-none transition-all duration-150 placeholder:font-normal placeholder:text-muted hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/30';

export const TRAMS_AUTH_COMPACT_INPUT_CLASS =
  'h-10 w-full rounded-[10px] border border-input-border bg-input-bg px-3 text-[13px] font-medium text-ink shadow-sm outline-none transition-all duration-150 placeholder:font-normal placeholder:text-muted hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/30';

export const TRAMS_AUTH_PRIMARY_BTN_CLASS = cn(
  'group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-[10px] bg-accent px-5 text-[15px] font-extrabold text-accent-ink transition-[background-color,filter] duration-200',
  'hover:bg-accent-hover hover:brightness-[1.03] active:brightness-95',
  'disabled:pointer-events-none disabled:opacity-70',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
);

export const TRAMS_AUTH_SECONDARY_BTN_CLASS =
  'flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-5 text-[13.5px] font-bold text-heading shadow-sm transition-colors duration-150 hover:border-accent-border hover:bg-accent-soft hover:text-accent-text';

export interface TramsAuthCardHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  compact?: boolean;
}

/** Shared card header matching the finalized Login card aesthetic. */
export const TramsAuthCardHeader: React.FC<TramsAuthCardHeaderProps> = ({
  icon,
  title,
  subtitle,
  badge,
  compact = false,
}) => (
  <div className={cn('flex items-center justify-between gap-3', compact ? 'mb-4' : 'mb-6')}>
    <div className="flex min-w-0 items-center gap-3.5">
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-accent text-accent-ink"
        style={{ boxShadow: '0 6px 16px -6px rgb(var(--trams-accent) / 0.55)' }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.025em] text-heading sm:text-[24px]">
          {title}
        </h2>
        <p className="mt-0.5 text-[12.5px] font-medium text-secondary sm:text-[13px] break-words">
          {subtitle}
        </p>
      </div>
    </div>
    {badge && (
      <span className="shrink-0 rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[11px] font-bold tabular-nums text-accent-text whitespace-nowrap">
        {badge}
      </span>
    )}
  </div>
);

/** Crisp theme-aware tractor mark matching the header brand identity. */
const HeaderTractorMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 64 46"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M42.5 19V11.5C42.5 10.2 43.4 9.2 44.6 9"
      stroke="rgb(var(--trams-accent))"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M15.5 23L19.2 8.5C19.6 7 20.9 6 22.4 6H33.5C35.1 6 36.4 7.1 36.7 8.7L38.6 18.5"
      stroke="rgb(var(--trams-accent))"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M16 5.8H38.5" stroke="rgb(var(--trams-accent))" strokeWidth="3.4" strokeLinecap="round" />
    <path
      d="M14 23.5H49.5C51.4 23.5 53 24.9 53.2 26.8L54 33H46.5"
      stroke="rgb(var(--trams-accent))"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M36.5 18.5H48.5C50.7 18.5 52.5 20.1 52.8 22.3L53.2 25.5"
      stroke="rgb(var(--trams-accent))"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path d="M27 33H42.5" stroke="rgb(var(--trams-accent))" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M26 17.5V23" stroke="rgb(var(--trams-accent))" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="17.5" cy="31.5" r="10.2" stroke="rgb(var(--trams-accent))" strokeWidth="3.4" />
    <circle cx="17.5" cy="31.5" r="3.4" fill="rgb(var(--trams-accent))" />
    <path
      d="M6.8 25.5C8.5 20.6 12.8 17.5 17.9 17.5C23 17.5 27.3 20.6 29 25.5"
      stroke="rgb(var(--trams-accent))"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="48.5" cy="34.5" r="7.2" stroke="rgb(var(--trams-accent))" strokeWidth="3.2" />
    <circle cx="48.5" cy="34.5" r="2.2" fill="rgb(var(--trams-accent))" />
  </svg>
);

export interface TramsBrandAuthShellProps {
  children: React.ReactNode;
  /** Desktop card wrapper width classes (defaults match the finalized Login card). */
  cardWrapperClassName?: string;
  /** Card inner max-width class (defaults match the finalized Login card). */
  cardMaxWidthClassName?: string;
  /** Allow smooth scrolling inside the card on shorter desktop viewports (for long forms like Register). */
  allowCardScroll?: boolean;
  /** Slightly tighter vertical padding for taller forms like Organization Registration. */
  compactCardPadding?: boolean;
  /** Compact mobile preview height for long forms so the form remains reachable quickly. */
  compactMobilePreview?: boolean;
}

/**
 * Shared TRAMS branded split-screen authentication shell reused across
 * Login, Forgot Password, and Organization Registration for unified theme,
 * header, background geometry, and vehicle carousel consistency.
 */
export const TramsBrandAuthShell: React.FC<TramsBrandAuthShellProps> = ({
  children,
  cardWrapperClassName = 'lg:mr-4 lg:w-[392px] xl:mr-8 xl:w-[432px]',
  cardMaxWidthClassName = 'max-w-[440px]',
  allowCardScroll = false,
  compactCardPadding = false,
  compactMobilePreview = false,
}) => {
  const { t, language, setLanguage } = useTranslation();
  const activeTheme = usePreferencesStore((s) => s.theme);
  const effectiveTheme = isDarkTheme(activeTheme) ? DEFAULT_THEME : activeTheme;
  const darkMode = false;
  const reduce = useReducedMotion();

  const [activeVehicleIdx, setActiveVehicleIdx] = useState(0);

  // Preload all transparent vehicle cutouts to prevent flicker on transitions
  useEffect(() => {
    HERO_VEHICLES.forEach((v) => {
      const vehicleImg = new Image();
      vehicleImg.src = v.src;
    });
  }, []);

  // Gentle auto-rotation every 6s (disabled when user prefers reduced motion)
  useEffect(() => {
    if (reduce) {
      setActiveVehicleIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setActiveVehicleIdx((prev) => (prev + 1) % HERO_VEHICLES.length);
    }, VEHICLE_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [reduce]);

  const activeVehicle = HERO_VEHICLES[activeVehicleIdx];

  // Subtle spring-damped desktop pointer parallax across depth layers
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 70, damping: 20, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 70, damping: 20, mass: 0.6 });

  const contourX = useTransform(smoothX, [-1, 1], [-5, 5]);
  const contourY = useTransform(smoothY, [-1, 1], [-3, 3]);
  const limeX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const limeY = useTransform(smoothY, [-1, 1], [-6, 6]);
  const heroX = useTransform(smoothX, [-1, 1], [7, -7]);
  const heroY = useTransform(smoothY, [-1, 1], [4, -4]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div
      data-theme={effectiveTheme}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        'relative flex min-h-dvh w-full flex-col overflow-x-clip bg-canvas text-heading antialiased transition-colors duration-300 selection:bg-accent selection:text-accent-ink',
        allowCardScroll ? 'lg:min-h-dvh lg:overflow-x-hidden' : 'lg:h-dvh lg:overflow-hidden'
      )}
      style={{ fontFamily: BODY_FONT }}
    >
      {/* ── Original Master Background Scene (Theme-aware ribbon, wedge, contours & neutral-paint cutouts) ── */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduce ? 0.2 : 0.65, ease }}
        className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden lg:block"
      >
        <svg
          viewBox="0 0 1672 941"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            {/* Wide soft ambient body shadow beneath chassis (theme-safe dark alpha) */}
            <radialGradient id="tramsBodyShadow" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={darkMode ? 'rgb(0 0 0)' : 'rgb(var(--trams-sidebar))'}
                stopOpacity={darkMode ? '0.48' : '0.2'}
              />
              <stop
                offset="60%"
                stopColor={darkMode ? 'rgb(0 0 0)' : 'rgb(var(--trams-sidebar))'}
                stopOpacity={darkMode ? '0.2' : '0.07'}
              />
              <stop
                offset="100%"
                stopColor={darkMode ? 'rgb(0 0 0)' : 'rgb(var(--trams-sidebar))'}
                stopOpacity="0"
              />
            </radialGradient>
            {/* Tighter grounded contact shadow directly beneath tires */}
            <radialGradient id="tramsTireShadow" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={darkMode ? 'rgb(0 0 0)' : 'rgb(var(--trams-sidebar))'}
                stopOpacity={darkMode ? '0.7' : '0.42'}
              />
              <stop
                offset="52%"
                stopColor={darkMode ? 'rgb(0 0 0)' : 'rgb(var(--trams-sidebar))'}
                stopOpacity={darkMode ? '0.28' : '0.16'}
              />
              <stop
                offset="100%"
                stopColor={darkMode ? 'rgb(0 0 0)' : 'rgb(var(--trams-sidebar))'}
                stopOpacity="0"
              />
            </radialGradient>
            {/* Gentle ambient light glow matching the active theme accent (soft backlight behind dark slate vehicles) */}
            <radialGradient id="tramsAmbientGlow" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor="rgb(var(--trams-accent))"
                stopOpacity={darkMode ? '0.2' : '0.18'}
              />
              <stop
                offset="55%"
                stopColor="rgb(var(--trams-accent))"
                stopOpacity={darkMode ? '0.08' : '0.06'}
              />
              <stop offset="100%" stopColor="rgb(var(--trams-accent))" stopOpacity="0" />
            </radialGradient>
            {/* Subtle soft neutral rim highlight behind vehicles on dark themes for crisp silhouette separation */}
            <radialGradient id="tramsDarkThemeLift" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            {/* Subtle moving daylight sheen across diagonal ribbon */}
            <linearGradient id="tramsRibbonSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity={darkMode ? '0.18' : '0.26'} />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            {/* Whisper-quiet theme-accent glow & dot texture for the lower-left canvas */}
            <radialGradient id="tramsLowerLeftGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgb(var(--trams-accent))" stopOpacity="0.11" />
              <stop offset="52%" stopColor="rgb(var(--trams-accent))" stopOpacity="0.04" />
              <stop offset="100%" stopColor="rgb(var(--trams-accent))" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="tramsDotFadeMask" cx="18%" cy="84%" r="36%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <pattern id="tramsDotGrid" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="rgb(var(--trams-accent))" fillOpacity="0.22" />
            </pattern>
            <mask id="tramsLowerLeftDotMask">
              <rect x="0" y="340" width="900" height="601" fill="url(#tramsDotFadeMask)" />
            </mask>
            <clipPath id="tramsRibbonClip">
              <polygon points="690,610 754,500 811,400 879,300 955,220 1009,179 1009,466 915,610" />
            </clipPath>
          </defs>

          {/* 0. Subtle lower-left atmosphere (soft theme glow + faded dot texture, desktop only) */}
          <g pointerEvents="none">
            <ellipse cx="240" cy="835" rx="440" ry="265" fill="url(#tramsLowerLeftGlow)" />
            <rect
              x="0"
              y="340"
              width="900"
              height="601"
              fill="url(#tramsDotGrid)"
              mask="url(#tramsLowerLeftDotMask)"
            />
          </g>

          {/* 1. Theme-aware diagonal accent ribbon — Mid parallax layer with subtle daylight sheen */}
          <motion.g
            style={reduce ? undefined : { x: limeX, y: limeY }}
            initial={reduce ? { opacity: 1 } : { opacity: 0.9, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0.2 : 0.7, ease }}
          >
            <motion.polygon
              points="690,610 754,500 811,400 879,300 955,220 1009,179 1009,466 915,610"
              fill="rgb(var(--trams-accent))"
              fillOpacity={darkMode ? 0.88 : 1}
              animate={reduce ? undefined : { y: [0, -6, 0] }}
              transition={
                reduce
                  ? undefined
                  : { duration: 10, repeat: Infinity, ease: 'easeInOut' }
              }
            />
            {!reduce && (
              <g clipPath="url(#tramsRibbonClip)">
                <motion.rect
                  x="660"
                  y="150"
                  width="120"
                  height="480"
                  fill="url(#tramsRibbonSheen)"
                  style={{ transform: 'skewX(-28deg)' }}
                  initial={{ x: -160, opacity: 0 }}
                  animate={{ x: 460, opacity: [0, 0.65, 0] }}
                  transition={{
                    duration: 5.5,
                    repeat: Infinity,
                    repeatDelay: 4.5,
                    ease: 'easeInOut',
                  }}
                />
              </g>
            )}
          </motion.g>

          {/* 2. Foreground Hero Layer: Transparent Neutral-Trim Vehicle Cutouts + Theme-Safe Grounded Shadows */}
          <motion.g
            style={reduce ? undefined : { x: heroX, y: heroY }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0.2 : 0.85, delay: reduce ? 0 : 0.1, ease }}
          >
            {/* Gentle ambient light behind the vehicle (strictly follows selected theme accent) */}
            <motion.ellipse
              cx="832"
              cy="672"
              rx="255"
              ry="150"
              fill="url(#tramsAmbientGlow)"
              animate={
                reduce
                  ? undefined
                  : { opacity: [0.6, 0.92, 0.6], scale: [0.97, 1.03, 0.97] }
              }
              transition={
                reduce
                  ? undefined
                  : { duration: 7.5, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ transformOrigin: '832px 672px' }}
            />

            {/* Soft neutral halo on dark themes so dark slate vehicles keep crisp silhouette contrast */}
            {darkMode && (
              <ellipse cx="825" cy="685" rx="260" ry="155" fill="url(#tramsDarkThemeLift)" />
            )}

            {/* Dual-layer grounded shadow (ambient body + tight tire contact) synchronized to active vehicle */}
            <AnimatePresence mode="sync" initial={false}>
              <motion.g
                key={`shadow-${activeVehicle.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0.2 : 0.75, ease }}
                style={{
                  transformOrigin: `${activeVehicle.shadowCx}px ${activeVehicle.shadowCy}px`,
                }}
              >
                <ellipse
                  cx={activeVehicle.shadowCx}
                  cy={activeVehicle.shadowCy + 4}
                  rx={activeVehicle.shadowRx * 1.12}
                  ry={activeVehicle.bodyShadowRy}
                  fill="url(#tramsBodyShadow)"
                />
                <motion.ellipse
                  cx={activeVehicle.shadowCx}
                  cy={activeVehicle.shadowCy}
                  rx={activeVehicle.shadowRx * 0.92}
                  ry={activeVehicle.contactShadowRy}
                  fill="url(#tramsTireShadow)"
                  style={{
                    transformOrigin: `${activeVehicle.shadowCx}px ${activeVehicle.shadowCy}px`,
                  }}
                  animate={
                    reduce
                      ? undefined
                      : {
                        scaleX: [1, 0.988, 1.008, 0.994, 1],
                        opacity: [0.95, 0.87, 1, 0.9, 0.95],
                      }
                  }
                  transition={
                    reduce
                      ? undefined
                      : { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                  }
                />
              </motion.g>
            </AnimatePresence>

            {/* Smooth crossfade + restrained scale/position transition anchored at the shared ground baseline */}
            <motion.g
              style={{
                transformOrigin: `${activeVehicle.shadowCx}px ${activeVehicle.shadowCy}px`,
              }}
              animate={
                reduce
                  ? undefined
                  : {
                    y: [0, -0.6, 0.2, -0.3, 0],
                  }
              }
              transition={
                reduce
                  ? undefined
                  : { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              <AnimatePresence mode="sync" initial={false}>
                <motion.image
                  key={activeVehicle.id}
                  href={activeVehicle.src}
                  x={activeVehicle.x}
                  y={activeVehicle.y}
                  width={activeVehicle.width}
                  height={activeVehicle.height}
                  preserveAspectRatio="xMidYMax meet"
                  style={{
                    transformOrigin: `${activeVehicle.shadowCx}px ${activeVehicle.shadowCy}px`,
                  }}
                  initial={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, x: -12, scale: 0.988 }
                  }
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, x: 8, scale: 1.006 }
                  }
                  transition={{
                    opacity: { duration: reduce ? 0.2 : 0.8, ease },
                    x: { duration: reduce ? 0.2 : 0.9, ease },
                    scale: { duration: reduce ? 0.2 : 0.9, ease },
                  }}
                />
              </AnimatePresence>
            </motion.g>
          </motion.g>

          {/* 3. Right diagonal wedge meeting the scene corner flush (sidebar surface in dark themes for contrast) */}
          <polygon
            points="1672,115 1079,941 1672,941"
            fill={darkMode ? 'rgb(var(--trams-sidebar-surface))' : 'rgb(var(--trams-sidebar))'}
          />

          {/* 4. Subtle organic theme-accent topographic contour lines — Back parallax layer */}
          <motion.g
            fill="none"
            stroke="rgb(var(--trams-sidebar-accent))"
            strokeLinecap="round"
            style={reduce ? undefined : { x: contourX, y: contourY }}
          >
            <path
              d="M1308 941C1345 876 1392 858 1445 838C1514 812 1542 746 1612 728C1642 720 1658 708 1672 694"
              strokeOpacity="0.48"
              strokeWidth="1.5"
            />
            <path
              d="M1364 941C1396 892 1438 878 1484 862C1546 840 1574 780 1630 762C1650 755 1662 744 1672 732"
              strokeOpacity="0.4"
              strokeWidth="1.35"
            />
            <path
              d="M1422 941C1450 906 1484 894 1522 882C1574 866 1600 812 1644 796C1658 791 1666 782 1672 772"
              strokeOpacity="0.33"
              strokeWidth="1.2"
            />
            <path
              d="M1484 941C1508 916 1534 908 1564 898C1606 886 1626 842 1658 828C1665 825 1669 820 1672 814"
              strokeOpacity="0.26"
              strokeWidth="1.1"
            />
            <path
              d="M1552 941C1572 926 1592 920 1614 914C1642 906 1656 878 1672 866"
              strokeOpacity="0.2"
              strokeWidth="1"
            />
          </motion.g>
        </svg>
      </motion.div>

      {/* ── Top Header ── */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1520px] shrink-0 items-center justify-between gap-2 px-3.5 pt-3.5 pb-1.5 sm:gap-4 sm:px-9 sm:pt-6 sm:pb-2 lg:px-14 lg:pt-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3.5">
          <HeaderTractorMark className="h-6 w-8 shrink-0 sm:h-9 sm:w-12" />
          <span
            className="h-5 w-px shrink-0 bg-line-strong sm:h-8"
            aria-hidden="true"
          />
          <span className="shrink-0 text-[18px] font-extrabold tracking-[0.02em] text-heading sm:text-[26px]">
            {APP_NAME}
          </span>
          <TramsInfoPopover t={t} reduce={Boolean(reduce)} />
        </div>

        {/* Right language & light theme controls */}
        <div className="flex shrink-0 items-center">
          <AuthTopControls language={language} onLanguageChange={setLanguage} t={t} />
        </div>
      </header>

      {/* ── Main Content Stage ── */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1520px] flex-1 flex-col items-center justify-center gap-5 px-4 pt-3 pb-6 sm:gap-6 sm:px-9 sm:py-6 md:px-10 lg:min-h-0 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-14 lg:py-4">
        {/* ── Left Hero Content & Features (Mobile-first order; desktop layout preserved) ── */}
        <section className="relative flex w-full flex-col lg:h-full lg:max-h-[660px] lg:min-w-0 lg:flex-1 lg:justify-center lg:pb-8">
          {/* Primary Tagline & Subtle Fleet Activity Indicator */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0.2 : 0.6, ease }}
            className="relative order-1 w-full max-w-[500px] lg:order-none"
          >
            {/* Subtle live fleet activity indicator pill */}
            <div className="mb-2.5 inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface/85 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.11em] text-heading/85 shadow-card sm:mb-3.5 sm:px-3 sm:text-[11px] sm:tracking-[0.14em]">
              <span className="relative flex h-2 w-2 shrink-0">
                {!reduce && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              <span className="truncate">{t('Live Fleet & Accounts Platform')}</span>
            </div>

            {/* Retained Heading with refined scale and vertical theme accent bar */}
            <div className="flex items-stretch gap-2.5 sm:gap-3.5">
              <span
                aria-hidden="true"
                className="w-[4px] shrink-0 rounded-full bg-accent"
              />
              <h1 className="text-[22px] font-extrabold leading-[1.2] tracking-[-0.025em] text-heading sm:text-[31px] sm:leading-[1.16] lg:text-[33px] xl:text-[37px]">
                Transport Rental &amp; Accounts{' '}
                <br className="hidden sm:inline" />
                Management Systems
              </h1>
            </div>

            {/* Subtle animated activity route hairline */}
            <div className="mt-3 flex max-w-[260px] items-center gap-2 sm:mt-4 sm:max-w-[300px]" aria-hidden="true">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-heading/60" />
              <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-line-strong/60">
                <motion.div
                  className="absolute inset-y-0 w-16 rounded-full bg-accent"
                  initial={{ left: '-20%' }}
                  animate={reduce ? { left: '35%' } : { left: ['-20%', '100%'] }}
                  transition={
                    reduce
                      ? { duration: 0.2 }
                      : { duration: 3.6, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }
                  }
                />
              </div>
              <span
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full bg-accent',
                  !reduce && 'animate-pulse'
                )}
              />
            </div>
          </motion.div>

          {/* Cohesive 4-Item Feature Group inside one subtle unified strip */}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0.2 : 0.55, delay: 0.14, ease }}
            className="order-4 mt-4 grid w-full max-w-[440px] grid-cols-2 divide-line/70 overflow-hidden rounded-[16px] border border-line/80 bg-surface/75 shadow-card backdrop-blur-[2px] sm:mt-5 sm:grid-cols-4 sm:divide-x lg:order-none lg:mt-6"
          >
            {BRAND_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.line1}
                  initial={reduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduce ? 0.15 : 0.45,
                    delay: reduce ? 0 : 0.18 + idx * 0.05,
                    ease,
                  }}
                  className={cn(
                    'group flex cursor-default flex-col items-center gap-1.5 px-2.5 py-2.5 text-center transition-colors duration-200 hover:bg-accent-soft/60 sm:py-3',
                    idx < 2 && 'border-b border-line/70 sm:border-b-0',
                    idx % 2 === 0 && 'border-r border-line/70 sm:border-r-0'
                  )}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-line/80 bg-surface text-heading transition-all duration-200 group-hover:border-accent-border group-hover:bg-accent-soft group-hover:text-accent-text sm:h-9 sm:w-9">
                    <Icon
                      className="h-[17px] w-[17px] stroke-[1.8] transition-transform duration-200 group-hover:scale-105 sm:h-[18px] sm:w-[18px]"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-[11px] font-bold leading-[1.22] tracking-[-0.01em] text-heading transition-colors duration-200 group-hover:text-accent-text">
                    {t(feat.line1)}
                    <br />
                    {t(feat.line2)}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>

          {/* Aligned Vehicle Category Label, Slide Indicators & Subtle Connector */}
          <div className="order-3 mt-3 flex w-full flex-wrap items-center justify-center gap-2 sm:mt-4 sm:justify-start sm:gap-3 lg:order-none lg:mt-5 lg:max-w-[440px]">
            <div className="inline-flex w-full min-w-0 max-w-[292px] flex-1 items-center gap-2 rounded-full border border-line/85 bg-surface/90 px-3 py-1.5 text-[11px] shadow-card sm:text-[11.5px]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <div className="relative h-4 flex-1 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeVehicle.id}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: reduce ? 0.15 : 0.35, ease }}
                    className="absolute inset-0 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <strong className="font-bold text-heading">
                      {t(activeVehicle.label)}
                    </strong>
                    <span className="text-secondary/50">—</span>
                    <span className="truncate font-medium text-secondary">
                      {t(activeVehicle.category)}
                    </span>
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            {!reduce && (
              <div
                className="flex shrink-0 items-center"
                role="tablist"
                aria-label="Vehicle showcase"
              >
                {HERO_VEHICLES.map((v, idx) => {
                  const isActive = idx === activeVehicleIdx;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`${v.label} — ${v.category}`}
                      onClick={() => setActiveVehicleIdx(idx)}
                      className="flex h-7 items-center justify-center px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full"
                    >
                      <span
                        className={cn(
                          'block h-1.5 rounded-full transition-all duration-300',
                          isActive
                            ? 'w-5 bg-accent'
                            : 'w-1.5 bg-heading/20 hover:bg-heading/40'
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Short, understated product tagline completing the left hero composition */}
          <motion.p
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.45, delay: reduce ? 0 : 0.32, ease }}
            className="order-5 mt-3.5 flex items-center gap-2 text-[11.5px] font-medium tracking-[0.015em] text-secondary/85 sm:mt-4 sm:gap-2.5 sm:text-[12.5px] lg:order-none lg:max-w-[440px]"
          >
            <span
              aria-hidden="true"
              className="inline-block h-px w-4 shrink-0 bg-accent/70 sm:w-5"
            />
            <span>{t('One platform. Every rental. Complete business control.')}</span>
          </motion.p>

          {/* Tablet / Mobile open multi-vehicle preview with theme-safe soft ambient glow & grounding shadow */}
          <div
            className={cn(
              'relative order-2 mt-4 flex w-full items-center justify-center px-2 lg:order-none lg:hidden',
              compactMobilePreview
                ? 'h-[145px] sm:h-[180px] md:h-[205px]'
                : 'h-[172px] sm:h-[220px] md:h-[250px]'
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-3 bottom-3 rounded-full blur-2xl sm:inset-x-12 sm:top-5 sm:bottom-5"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgb(var(--trams-accent) / 0.16) 0%, transparent 72%)',
              }}
            />
            {darkMode && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-14 top-8 bottom-8 rounded-full blur-2xl"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(255,255,255,0.12) 0%, transparent 72%)',
                }}
              />
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 h-4 w-[180px] rounded-full opacity-35 sm:bottom-3 sm:h-5 sm:w-[240px]"
              style={{
                background: darkMode
                  ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, transparent 72%)'
                  : 'radial-gradient(ellipse at center, rgb(var(--trams-sidebar)) 0%, transparent 72%)',
              }}
            />
            <AnimatePresence mode="sync" initial={false}>
              <motion.img
                key={activeVehicle.id}
                src={activeVehicle.src}
                alt={`${activeVehicle.label} — ${activeVehicle.category}`}
                draggable={false}
                initial={
                  reduce
                    ? { opacity: 0 }
                    : {
                      opacity: 0,
                      x: -12,
                      scale:
                        ('mobileScale' in activeVehicle ? activeVehicle.mobileScale : 1) * 0.985,
                    }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 'mobileScale' in activeVehicle ? activeVehicle.mobileScale : 1,
                }}
                exit={
                  reduce
                    ? { opacity: 0 }
                    : {
                      opacity: 0,
                      x: 10,
                      scale:
                        ('mobileScale' in activeVehicle ? activeVehicle.mobileScale : 1) * 1.008,
                    }
                }
                transition={{
                  opacity: { duration: reduce ? 0.2 : 0.75, ease },
                  x: { duration: reduce ? 0.2 : 0.85, ease },
                  scale: { duration: reduce ? 0.2 : 0.85, ease },
                }}
                className="absolute z-10 max-h-full w-auto max-w-[232px] object-contain sm:max-w-[292px] md:max-w-[340px]"
              />
            </AnimatePresence>
          </div>

          {/* Left Hero spacer keeps vertical alignment balanced */}
        </section>

        {/* ── Right Auth Card Container (Exact Login Shadow, Radius & Surface) ── */}
        <motion.section
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0.2 : 0.55, delay: 0.08, ease }}
          className={cn(
            'relative z-20 flex w-full shrink-0 items-center justify-center',
            cardWrapperClassName
          )}
        >
          <div
            className={cn(
              'relative w-full rounded-[24px] border border-line bg-surface shadow-[0_32px_72px_-12px_rgba(0,0,0,0.24),0_14px_30px_-8px_rgba(0,0,0,0.14),0_2px_6px_rgba(0,0,0,0.05)] transition-colors duration-300',
              cardMaxWidthClassName,
              compactCardPadding ? 'p-4 sm:p-6 xl:p-7' : 'p-5 sm:p-8 xl:p-9',
              allowCardScroll && 'lg:max-h-[calc(100dvh-110px)] lg:overflow-y-auto'
            )}
          >
            {children}
          </div>
        </motion.section>
      </main>
    </div>
  );
};

export default TramsBrandAuthShell;
