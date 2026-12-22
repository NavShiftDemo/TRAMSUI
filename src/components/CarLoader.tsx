import React from 'react';
import { UI_TIMING } from '@/constants';
import { useTranslation } from '@/hooks/useTranslation';

export interface CarLoaderProps {
  /** Text displayed below the road animation */
  label?: string;
  /** Primary car body accent color (hex, rgb, or CSS variable) */
  accentColor?: string;
  /** Animation speed multiplier (1 = normal, 1.5 = faster, 0.7 = slower) */
  speed?: number;
  /** Switches road and text colors for dark backgrounds */
  dark?: boolean;
  /** Renders as a centered full-screen backdrop overlay */
  fullScreen?: boolean;
  /** Optional extra class names for the wrapper */
  className?: string;
}

export const CarLoader: React.FC<CarLoaderProps> = ({
  label = 'Loading...',
  accentColor = 'rgb(var(--trams-accent))',
  speed = UI_TIMING.LOADER_SPEED,
  dark = false,
  fullScreen = false,
  className = '',
}) => {
  const { t } = useTranslation();
  const safeSpeed = Math.max(0.2, speed);

  const customVars = {
    '--car-accent': accentColor,
    '--loader-speed': safeSpeed,
  } as React.CSSProperties;

  return (
    <div
      role="status"
      aria-live="polite"
      style={customVars}
      className={`car-loader-wrapper ${dark ? 'is-dark' : ''} ${
        fullScreen ? 'is-fullscreen' : ''
      } ${className}`.trim()}
    >
      <style>{`
        .car-loader-wrapper {
          --road-color: rgb(var(--trams-border-strong));
          --dash-color: rgb(var(--trams-text-secondary));
          --text-color: rgb(var(--trams-text));
          --window-color: rgb(var(--trams-accent-soft));
          --wheel-color: rgb(var(--trams-sidebar));
          --rim-color: rgb(var(--trams-text-muted));
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
        }

        .car-loader-wrapper.is-dark {
          --road-color: rgb(var(--trams-border-strong));
          --dash-color: rgb(var(--trams-text-secondary));
          --text-color: rgb(var(--trams-text));
          --window-color: rgb(var(--trams-accent-soft));
          --wheel-color: rgb(var(--trams-obsidian));
          --rim-color: rgb(var(--trams-text-secondary));
        }

        .car-loader-wrapper.is-fullscreen {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: rgb(var(--trams-bg) / 0.9);
        }

        .car-stage {
          position: relative;
          width: 240px;
          height: 84px;
          overflow: hidden;
        }

        /* Wind streaks */
        .car-wind {
          position: absolute;
          height: 2px;
          border-radius: 999px;
          background: var(--dash-color);
          opacity: 0.35;
          animation: carWindMove calc(0.9s / var(--loader-speed)) linear infinite;
        }
        .car-wind-1 { width: 28px; top: 18px; right: -30px; animation-delay: 0s; }
        .car-wind-2 { width: 18px; top: 32px; right: -30px; animation-delay: calc(0.42s / var(--loader-speed)); }

        /* Exhaust puffs */
        .car-exhaust {
          position: absolute;
          bottom: 22px;
          left: 56px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--dash-color);
          opacity: 0;
          animation: carExhaustPuff calc(0.85s / var(--loader-speed)) ease-out infinite;
        }
        .car-exhaust-2 {
          animation-delay: calc(0.42s / var(--loader-speed));
        }

        /* Car body + suspension bounce */
        .car-vehicle {
          position: absolute;
          bottom: 14px;
          left: 50%;
          transform: translateX(-50%);
          width: 116px;
          height: 46px;
          animation: carBounce calc(0.42s / var(--loader-speed)) ease-in-out infinite alternate;
        }

        /* Headlight cone */
        .car-headlight {
          position: absolute;
          right: -34px;
          bottom: 7px;
          width: 38px;
          height: 16px;
          background: linear-gradient(90deg, rgba(253, 224, 71, 0.55), transparent);
          clip-path: polygon(0 30%, 100% 0, 100% 100%, 0 70%);
          pointer-events: none;
        }

        /* Wheels */
        .car-wheel {
          transform-box: fill-box;
          transform-origin: center;
          animation: carWheelSpin calc(0.45s / var(--loader-speed)) linear infinite;
        }

        /* Road surface & scrolling lane dashes */
        .car-road {
          position: absolute;
          bottom: 8px;
          left: 0;
          width: 100%;
          height: 4px;
          background: var(--road-color);
          border-radius: 999px;
          overflow: hidden;
        }

        .car-road-dashes {
          position: absolute;
          top: 1px;
          left: 0;
          width: 200%;
          height: 2px;
          background-image: repeating-linear-gradient(
            90deg,
            var(--dash-color) 0px,
            var(--dash-color) 16px,
            transparent 16px,
            transparent 32px
          );
          animation: carRoadScroll calc(0.55s / var(--loader-speed)) linear infinite;
        }

        .car-loader-label {
          font-size: 0.875rem;
          font-weight: 500;
          letter-spacing: 0.02em;
          color: var(--text-color);
          max-width: 100%;
          padding: 0 1rem;
          text-align: center;
          overflow-wrap: break-word;
        }

        @keyframes carRoadScroll {
          from { transform: translateX(0); }
          to { transform: translateX(-32px); }
        }

        @keyframes carBounce {
          from { transform: translate(-50%, 0px); }
          to { transform: translate(-50%, -2.5px); }
        }

        @keyframes carWheelSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes carWindMove {
          from { transform: translateX(0); opacity: 0; }
          20% { opacity: 0.4; }
          to { transform: translateX(-280px); opacity: 0; }
        }

        @keyframes carExhaustPuff {
          0% { transform: translate(0, 0) scale(0.6); opacity: 0.55; }
          100% { transform: translate(-28px, -10px) scale(1.7); opacity: 0; }
        }
      `}</style>

      <div className="car-stage" aria-hidden="true">
        <div className="car-wind car-wind-1" />
        <div className="car-wind car-wind-2" />

        <div className="car-exhaust" />
        <div className="car-exhaust car-exhaust-2" />

        <div className="car-vehicle">
          <div className="car-headlight" />
          <svg
            viewBox="0 0 120 48"
            width="116"
            height="46"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Cabin & Body */}
            <path
              d="M16 24L28 10C30.5 7.2 34 5.5 37.8 5.5H72.5C76.5 5.5 80.2 7.4 82.6 10.6L92 23H108C112.4 23 116 26.6 116 31V35C116 37.2 114.2 39 112 39H12C8.7 39 6 36.3 6 33V29C6 26.2 8.2 24 11 24H16Z"
              fill="var(--car-accent)"
            />
            {/* Windows */}
            <path
              d="M31 12.5C32.2 11 34 10 36 10H54V22H23L31 12.5Z"
              fill="var(--window-color)"
            />
            <path
              d="M58 10H71.5C73.6 10 75.6 11 76.8 12.7L84 22H58V10Z"
              fill="var(--window-color)"
            />
            {/* Headlight & Taillight */}
            <rect x="111" y="27" width="5" height="4" rx="1.5" fill="#fef08a" />
            <rect x="6" y="27" width="4" height="5" rx="1.5" fill="#f87171" />

            {/* Rear Wheel */}
            <g className="car-wheel">
              <circle cx="30" cy="39" r="8.5" fill="var(--wheel-color)" />
              <circle cx="30" cy="39" r="4" fill="var(--rim-color)" />
              <line x1="30" y1="35" x2="30" y2="43" stroke="var(--wheel-color)" strokeWidth="1.5" />
            </g>

            {/* Front Wheel */}
            <g className="car-wheel">
              <circle cx="90" cy="39" r="8.5" fill="var(--wheel-color)" />
              <circle cx="90" cy="39" r="4" fill="var(--rim-color)" />
              <line x1="90" y1="35" x2="90" y2="43" stroke="var(--wheel-color)" strokeWidth="1.5" />
            </g>
          </svg>
        </div>

        <div className="car-road">
          <div className="car-road-dashes" />
        </div>
      </div>

      {label && <span className="car-loader-label">{t(label)}</span>}
    </div>
  );
};

export default CarLoader;
