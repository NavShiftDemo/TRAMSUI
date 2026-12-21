import React, { useCallback, useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { FLEET_VEHICLE_ITEMS, FleetVehicleRenderer } from './FleetVehicles';

export interface FleetSceneIllustrationProps {
  className?: string;
  compact?: boolean;
  t?: (text: string) => string;
}

const IDENTITY_T = (text: string) => text;
const CYCLE_INTERVAL_MS = 2600;

/**
 * Edge-to-edge Stripe/Linear-inspired perspective grid & volumetric lighting stage
 * rendered behind the entire left showcase panel.
 */
export const FleetSceneBackground: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Multi-layer volumetric studio lighting */}
      <div
        className={`absolute -left-28 -top-32 h-[420px] w-[420px] rounded-full opacity-25 blur-[96px] ${
          shouldReduceMotion ? '' : 'trams-ambient-float-slow'
        }`}
        style={{ backgroundColor: 'rgb(var(--trams-sidebar-accent))' }}
      />
      <div
        className="absolute left-1/2 top-[46%] h-[360px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[110px]"
        style={{ backgroundColor: 'rgb(var(--trams-sidebar-active-icon))' }}
      />
      <div
        className={`absolute -bottom-28 -right-24 h-[380px] w-[380px] rounded-full opacity-15 blur-[100px] ${
          shouldReduceMotion ? '' : 'trams-ambient-float'
        }`}
        style={{ backgroundColor: 'rgb(var(--trams-brand-lime))' }}
      />

      {/* Full-bleed architectural perspective mesh faded cleanly into darkness */}
      <svg
        viewBox="0 0 800 720"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-75"
        fill="none"
      >
        <defs>
          <radialGradient id="tramsStageMaskGrad" cx="50%" cy="54%" r="54%">
            <stop offset="0%" stopColor="white" stopOpacity="0.95" />
            <stop offset="55%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="tramsStageFadeMask">
            <rect x="0" y="0" width="800" height="720" fill="url(#tramsStageMaskGrad)" />
          </mask>
          <linearGradient id="tramsHorizonSweep" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
            <stop offset="35%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0.45" />
            <stop offset="65%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.4" />
            <stop offset="100%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g mask="url(#tramsStageFadeMask)">
          <pattern id="tramsStudioDots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="14" cy="14" r="1" fill="rgb(var(--trams-sidebar-text) / 0.16)" />
          </pattern>
          <rect x="0" y="0" width="800" height="440" fill="url(#tramsStudioDots)" opacity="0.55" />

          {[-380, -290, -210, -140, -80, -28, 28, 80, 140, 210, 290, 380].map((offset) => (
            <line
              key={offset}
              x1={400 + offset * 0.25}
              y1="380"
              x2={400 + offset * 1.95}
              y2="720"
              stroke="rgb(var(--trams-sidebar-accent) / 0.18)"
              strokeWidth="1"
            />
          ))}

          {[398, 420, 448, 484, 530, 588, 660].map((yPos, idx) => (
            <line
              key={yPos}
              x1="0"
              y1={yPos}
              x2="800"
              y2={yPos}
              stroke="rgb(var(--trams-sidebar-accent))"
              strokeOpacity={0.08 + idx * 0.025}
              strokeWidth="1"
            />
          ))}

          <line x1="0" y1="380" x2="800" y2="380" stroke="url(#tramsHorizonSweep)" strokeWidth="1.25" />
        </g>
      </svg>

      {!shouldReduceMotion && (
        <div
          className="trams-glass-shimmer pointer-events-none absolute -inset-y-1/2 left-0 w-1/3"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgb(255 255 255 / 0.035) 50%, transparent 100%)',
          }}
        />
      )}
    </div>
  );
};

export const FleetSceneIllustration: React.FC<FleetSceneIllustrationProps> = ({
  className = '',
  compact = false,
  t = IDENTITY_T,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springConfig = { stiffness: 110, damping: 22, mass: 0.7 };
  const smoothX = useSpring(pointerX, springConfig);
  const smoothY = useSpring(pointerY, springConfig);

  const depthBackX = useTransform(smoothX, [-1, 1], [6, -6]);
  const depthBackY = useTransform(smoothY, [-1, 1], [4, -4]);
  const depthHeroX = useTransform(smoothX, [-1, 1], [-5, 5]);
  const depthHeroY = useTransform(smoothY, [-1, 1], [-4, 4]);
  const depthGlassX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const depthGlassY = useTransform(smoothY, [-1, 1], [-8, 8]);
  const rotateY = useTransform(smoothX, [-1, 1], [-2.5, 2.5]);
  const rotateX = useTransform(smoothY, [-1, 1], [2, -2]);

  useEffect(() => {
    if (compact || shouldReduceMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FLEET_VEHICLE_ITEMS.length);
    }, CYCLE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [compact, shouldReduceMotion, isPaused]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (shouldReduceMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerX.set(nx);
      pointerY.set(ny);
    },
    [pointerX, pointerY, shouldReduceMotion]
  );

  const handleMouseEnter = useCallback(() => {
    setIsPaused(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsPaused(false);
    pointerX.set(0);
    pointerY.set(0);
  }, [pointerX, pointerY]);

  if (compact) {
    return (
      <svg viewBox="0 0 260 52" fill="none" aria-hidden="true" className={className}>
        <defs>
          <linearGradient id="tramsCompactSweep" x1="0" y1="0" x2="260" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
            <stop offset="45%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0.85" />
            <stop offset="75%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.9" />
            <stop offset="100%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M 10 40 C 70 40, 96 20, 152 22 C 198 24, 218 14, 250 14"
          stroke="rgb(var(--trams-sidebar-accent) / 0.25)"
          strokeWidth="1.2"
        />
        <path
          d="M 10 40 C 70 40, 96 20, 152 22 C 198 24, 218 14, 250 14"
          stroke="url(#tramsCompactSweep)"
          strokeWidth="1.8"
          strokeDasharray="48 160"
          strokeLinecap="round"
          className={shouldReduceMotion ? undefined : 'trams-comet-stream'}
        />
        <circle cx="152" cy="22" r="7" fill="rgb(var(--trams-brand-lime) / 0.16)" />
        <circle cx="152" cy="22" r="2.8" fill="rgb(var(--trams-brand-lime))" />
        <circle cx="222" cy="17" r="2.2" fill="rgb(var(--trams-sidebar-active-icon))" />
      </svg>
    );
  }

  const activeVehicle = FLEET_VEHICLE_ITEMS[activeIndex];

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full select-none [perspective:1200px] ${className}`}
    >
      {/* Interactive 3D Parallax Stage */}
      <motion.div
        style={shouldReduceMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative w-full"
      >
        {/* LAYER A: Glowing Orbital Telemetry Arcs & Waypoints */}
        <motion.svg
          style={shouldReduceMotion ? undefined : { x: depthBackX, y: depthBackY }}
          viewBox="0 0 640 420"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <filter id="tramsNeonBloom" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="tramsCometCyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
              <stop offset="55%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.95" />
              <stop offset="100%" stopColor="white" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="tramsCometLime" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0" />
              <stop offset="60%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.95" />
              <stop offset="100%" stopColor="white" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          <path
            d="M 44 176 C 175 68, 445 64, 594 170"
            stroke="rgb(var(--trams-sidebar-accent) / 0.16)"
            strokeWidth="1.2"
          />
          <path
            d="M 44 176 C 175 68, 445 64, 594 170"
            stroke="url(#tramsCometCyan)"
            strokeWidth="2.2"
            strokeDasharray="72 348"
            strokeLinecap="round"
            filter="url(#tramsNeonBloom)"
            className={shouldReduceMotion ? undefined : 'trams-comet-stream'}
          />

          <path
            d="M 90 342 C 215 398, 435 396, 566 340"
            stroke="rgb(var(--trams-brand-lime) / 0.16)"
            strokeWidth="1.2"
          />
          <path
            d="M 90 342 C 215 398, 435 396, 566 340"
            stroke="url(#tramsCometLime)"
            strokeWidth="2"
            strokeDasharray="58 362"
            strokeLinecap="round"
            filter="url(#tramsNeonBloom)"
            className={shouldReduceMotion ? undefined : 'trams-comet-stream'}
          />

          <g>
            <circle
              cx="74"
              cy="154"
              r="11"
              stroke="rgb(var(--trams-sidebar-active-icon) / 0.45)"
              strokeWidth="1"
              className={shouldReduceMotion ? undefined : 'trams-beacon-ripple'}
            />
            <circle cx="74" cy="154" r="3.5" fill="rgb(var(--trams-sidebar-active-icon))" filter="url(#tramsNeonBloom)" />

            <circle
              cx="566"
              cy="152"
              r="11"
              stroke="rgb(var(--trams-brand-lime) / 0.48)"
              strokeWidth="1"
              className={shouldReduceMotion ? undefined : 'trams-beacon-ripple'}
            />
            <circle cx="566" cy="152" r="3.5" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsNeonBloom)" />
          </g>
        </motion.svg>

        {/* LAYER B: Auto-Cycling Multi-Vehicle Centerpiece on Unified y = 330 Floor */}
        <motion.svg
          style={shouldReduceMotion ? undefined : { x: depthHeroX, y: depthHeroY }}
          viewBox="0 0 640 420"
          fill="none"
          aria-hidden="true"
          className="relative z-10 block h-auto w-full"
        >
          <defs>
            <linearGradient id="tramsBodyMetal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.22" />
              <stop offset="18%" stopColor="rgb(var(--trams-sidebar-surface))" stopOpacity="0.98" />
              <stop offset="78%" stopColor="rgb(var(--trams-sidebar))" stopOpacity="0.98" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-deep))" stopOpacity="1" />
            </linearGradient>

            <linearGradient id="tramsChassisDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar))" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-deep))" />
            </linearGradient>

            <linearGradient id="tramsHoodCrest" x1="130" y1="190" x2="510" y2="248" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.9" />
              <stop offset="55%" stopColor="white" stopOpacity="0.72" />
              <stop offset="100%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.85" />
            </linearGradient>

            <linearGradient id="tramsCabGlass" x1="240" y1="148" x2="460" y2="236" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.34" />
              <stop offset="48%" stopColor="rgb(var(--trams-sidebar-deep))" stopOpacity="0.72" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0.22" />
            </linearGradient>

            <linearGradient id="tramsChromeRam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.92" />
              <stop offset="50%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.65" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-surface))" stopOpacity="0.9" />
            </linearGradient>

            <radialGradient id="tramsTireRubber" cx="44%" cy="38%" r="60%">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar-surface))" />
              <stop offset="52%" stopColor="rgb(var(--trams-sidebar-deep))" />
              <stop offset="100%" stopColor="#050912" />
            </radialGradient>

            <radialGradient id="tramsDishRim" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="white" stopOpacity="0.35" />
              <stop offset="45%" stopColor="rgb(var(--trams-sidebar-surface))" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-deep))" />
            </radialGradient>

            <linearGradient id="tramsLedBeamFront" x1="486" y1="234" x2="628" y2="322" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.45" />
              <stop offset="42%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.16" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="tramsWorkBeamRear" x1="252" y1="146" x2="140" y2="294" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.28" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="tramsFloorLine" x1="48" y1="330" x2="592" y2="330" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
              <stop offset="25%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.55" />
              <stop offset="55%" stopColor="rgb(var(--trams-sidebar-active-icon))" stopOpacity="0.7" />
              <stop offset="85%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0.4" />
              <stop offset="100%" stopColor="rgb(var(--trams-sidebar-accent))" stopOpacity="0" />
            </linearGradient>

            <filter id="tramsShadowBlur" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="7" />
            </filter>

            <filter id="tramsGlowTight" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.8" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Rock-Steady Studio Stage Floor & Contact Shadows (y = 330 plane) */}
          <ellipse cx="318" cy="336" rx="212" ry="12" fill="black" fillOpacity="0.62" filter="url(#tramsShadowBlur)" />
          <ellipse cx="228" cy="332" rx="68" ry="5" fill="rgb(var(--trams-sidebar-active-icon))" fillOpacity="0.16" filter="url(#tramsShadowBlur)" />
          <ellipse cx="452" cy="332" rx="44" ry="4" fill="rgb(var(--trams-brand-lime))" fillOpacity="0.15" filter="url(#tramsShadowBlur)" />
          <line x1="48" y1="330" x2="592" y2="330" stroke="url(#tramsFloorLine)" strokeWidth="1.5" />

          {/* Mirrored Under-Floor Studio Reflection Pool */}
          <ellipse cx="228" cy="348" rx="54" ry="8" fill="rgb(var(--trams-sidebar-surface) / 0.16)" filter="url(#tramsShadowBlur)" />
          <ellipse cx="452" cy="345" rx="34" ry="6" fill="rgb(var(--trams-sidebar-surface) / 0.14)" filter="url(#tramsShadowBlur)" />

          {/* Smooth Vehicle Transitions */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.g
              key={activeVehicle.id}
              style={{ transformOrigin: '320px 265px' }}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 26, scale: 0.97 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -26, scale: 0.97 }}
              transition={{ duration: shouldReduceMotion ? 0.1 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <FleetVehicleRenderer vehicleId={activeVehicle.id} />
            </motion.g>
          </AnimatePresence>
        </motion.svg>

        {/* LAYER C: Floating Frosted Glass Motion Widgets (Pure Kinetic Graphics) */}
        <motion.div
          style={shouldReduceMotion ? undefined : { x: depthGlassX, y: depthGlassY }}
          aria-hidden="true"
          className="pointer-events-none hidden sm:block"
        >
          {/* Top-Right Frosted Telemetry Wave Card */}
          <div
            className="absolute right-1 top-1 xl:right-3 xl:top-2 z-20 w-44 xl:w-48 overflow-hidden rounded-xl border p-2.5 backdrop-blur-md"
            style={{
              backgroundColor: 'rgb(var(--trams-sidebar-surface) / 0.56)',
              borderColor: 'rgb(255 255 255 / 0.16)',
              boxShadow: '0 16px 36px -12px rgb(0 0 0 / 0.45), inset 0 1px 0 rgb(255 255 255 / 0.16)',
            }}
          >
            {!shouldReduceMotion && (
              <div
                className="trams-glass-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgb(255 255 255 / 0.12) 50%, transparent 100%)',
                }}
              />
            )}
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: 'rgb(var(--trams-brand-lime))',
                    boxShadow: '0 0 8px rgb(var(--trams-brand-lime))',
                  }}
                />
                <span className="truncate text-[10px] font-semibold tracking-tight text-sidebar-text">
                  {t(activeVehicle.labelKey)}
                </span>
              </div>
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full opacity-75"
                style={{ backgroundColor: 'rgb(var(--trams-sidebar-active-icon))' }}
              />
            </div>
            <svg viewBox="0 0 140 42" fill="none" className="block h-9 w-full">
              <defs>
                <linearGradient id="tramsSparkArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="rgb(var(--trams-brand-lime))" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 4 34 C 24 32, 34 16, 52 20 C 72 24, 86 6, 108 12 C 122 15, 130 8, 136 6 L 136 40 L 4 40 Z"
                fill="url(#tramsSparkArea)"
              />
              <motion.path
                d="M 4 34 C 24 32, 34 16, 52 20 C 72 24, 86 6, 108 12 C 122 15, 130 8, 136 6"
                stroke="rgb(var(--trams-brand-lime))"
                strokeWidth="2"
                strokeLinecap="round"
                initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0.25, opacity: 0.7 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              />
              <circle cx="136" cy="6" r="3" fill="rgb(var(--trams-brand-lime))" />
            </svg>
          </div>

          {/* Bottom-Left Frosted Precision Radial Ring Widget */}
          <div
            className="absolute bottom-1 left-1 xl:bottom-3 xl:left-3 z-20 flex items-center gap-2.5 overflow-hidden rounded-xl border px-3 py-2 backdrop-blur-md"
            style={{
              backgroundColor: 'rgb(var(--trams-sidebar-surface) / 0.48)',
              borderColor: 'rgb(255 255 255 / 0.14)',
              boxShadow: '0 16px 36px -12px rgb(0 0 0 / 0.45), inset 0 1px 0 rgb(255 255 255 / 0.14)',
            }}
          >
            <svg viewBox="0 0 36 36" className="h-8 w-8 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="rgb(var(--trams-sidebar-text) / 0.14)"
                strokeWidth="3"
              />
              <motion.circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="rgb(var(--trams-sidebar-active-icon))"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="88"
                initial={shouldReduceMotion ? { strokeDashoffset: 20 } : { strokeDashoffset: 88 }}
                animate={{ strokeDashoffset: 20 }}
                transition={{ duration: 1.3, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="flex flex-col gap-1.5 pr-1">
              <div className="flex items-end gap-1">
                {[10, 16, 12, 20, 15].map((h, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full"
                    style={{
                      height: `${h}px`,
                      backgroundColor:
                        i >= 3
                          ? 'rgb(var(--trams-brand-lime))'
                          : 'rgb(var(--trams-sidebar-active-icon) / 0.72)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Minimalist Interactive Progress-Pill Stage Indicators (Zero Filler Text) */}
      <div
        role="tablist"
        aria-label={t('Vehicle Showcase')}
        className="relative z-20 mt-2 flex items-center justify-center gap-2"
      >
        {FLEET_VEHICLE_ITEMS.map((item, idx) => {
          const isActive = idx === activeIndex;
          const label = t(item.labelKey);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={label}
              title={label}
              onClick={() => setActiveIndex(idx)}
              className="group flex h-5 items-center px-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-7 shadow-sm'
                    : 'w-2 bg-white/25 group-hover:bg-white/50'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: 'rgb(var(--trams-brand-lime))',
                        boxShadow: '0 0 10px rgb(var(--trams-brand-lime) / 0.6)',
                      }
                    : undefined
                }
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
