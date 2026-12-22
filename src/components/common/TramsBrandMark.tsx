import React, { useId } from 'react';
import { APP_NAME } from '@/constants';

interface TramsBrandProps {
  className?: string;
  label?: string;
}

/**
 * Theme-adaptive circular TRAMS seal emblem using CSS custom property tokens.
 */
export const TramsLogoSeal: React.FC<TramsBrandProps> = ({
  className = 'w-full h-full',
  label = `${APP_NAME} logo`,
}) => {
  const uid = useId().replace(/:/g, '');
  const arcId = `trams-seal-arc-${uid}`;
  const leftGradId = `trams-seal-left-${uid}`;
  const rightGradId = `trams-seal-right-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <path id={arcId} d="M 22,58 A 38,38 0 0,1 98,58" />
        <linearGradient id={leftGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgb(var(--trams-sidebar-accent))" />
          <stop offset="100%" stopColor="rgb(var(--trams-accent))" />
        </linearGradient>
        <linearGradient id={rightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgb(var(--trams-sidebar-active-icon))" />
          <stop offset="55%" stopColor="rgb(var(--trams-sidebar-accent))" />
          <stop offset="100%" stopColor="rgb(var(--trams-sidebar-active-bar-to))" />
        </linearGradient>
      </defs>

      {/* Crisp Badge Canvas */}
      <circle cx="60" cy="60" r="58" fill="#FFFFFF" />

      {/* Outer Ring Border */}
      <circle
        cx="60"
        cy="60"
        r="54.5"
        stroke="rgb(var(--trams-sidebar))"
        strokeWidth="3.5"
      />
      <circle
        cx="60"
        cy="60"
        r="49.5"
        stroke="rgb(var(--trams-sidebar))"
        strokeWidth="1.4"
      />

      {/* Inner Tinted Ring Frame */}
      <circle
        cx="60"
        cy="60"
        r="34"
        stroke="rgb(var(--trams-sidebar-accent) / 0.45)"
        strokeWidth="1.3"
        strokeDasharray="46 16 46 16"
      />

      {/* Horizontal Side Dashes */}
      <line
        x1="15"
        y1="60"
        x2="23"
        y2="60"
        stroke="rgb(var(--trams-sidebar))"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="97"
        y1="60"
        x2="105"
        y2="60"
        stroke="rgb(var(--trams-sidebar))"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Arched Brand Header Text */}
      <text
        fill="rgb(var(--trams-sidebar))"
        fontSize="13.5"
        fontWeight="800"
        letterSpacing="3.4"
        fontFamily="Poppins, Inter, ui-sans-serif, system-ui, sans-serif"
      >
        <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
          {APP_NAME}
        </textPath>
      </text>

      {/* Center Highway Split "T" Monogram */}
      <g>
        {/* Left Road Wing & Stem */}
        <path
          d="M35 41H57L53 46H38L35 41Z"
          fill={`url(#${leftGradId})`}
        />
        <path
          d="M40 48H57.5V86H51.5V54H43L40 48Z"
          fill={`url(#${leftGradId})`}
        />
        {/* Right Sweeping Highway Curve & Stem */}
        <path
          d="M62.5 86V56C62.5 47 68 41 77.5 41H86L83 46H77.5C71.5 46 68.5 50 68.5 56V86H62.5Z"
          fill={`url(#${rightGradId})`}
        />
        <path
          d="M71.5 86V58C71.5 53.5 74 50.5 79 50.5H82L79.5 55H78.5C76.8 55 76 56.2 76 58V86H71.5Z"
          fill={`url(#${leftGradId})`}
          opacity="0.85"
        />
      </g>

      {/* Bottom Fleet Silhouettes + Road Dashes */}
      <g fill="rgb(var(--trams-sidebar))">
        {/* Left Tractor / Dozer silhouette */}
        <rect x="27" y="88" width="9" height="5" rx="1.5" />
        <rect x="29" y="84" width="5" height="4" rx="1" />
        <circle cx="29.5" cy="94" r="2.2" />
        <circle cx="34.5" cy="94" r="2.2" />

        {/* Center Dump Truck silhouette */}
        <rect x="52" y="94" width="16" height="5.5" rx="1.2" />
        <path d="M64 95H69L70.5 99.5H64V95Z" />
        <circle cx="55.5" cy="100.5" r="2" />
        <circle cx="66.5" cy="100.5" r="2" />

        {/* Right Utility Van silhouette */}
        <rect x="83" y="88.5" width="10" height="5" rx="1.5" />
        <circle cx="85.5" cy="94" r="2" />
        <circle cx="91" cy="94" r="2" />

        {/* Road dash connectors */}
        <line
          x1="40"
          y1="95"
          x2="48"
          y2="97"
          stroke="rgb(var(--trams-sidebar-accent))"
          strokeWidth="1.8"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
        <line
          x1="73"
          y1="97"
          x2="80"
          y2="95"
          stroke="rgb(var(--trams-sidebar-accent))"
          strokeWidth="1.8"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

/**
 * Theme-adaptive sleek geometric TRAMS wordmark with sweeping crossbar gradient.
 */
export const TramsWordmark: React.FC<TramsBrandProps> = ({
  className = 'h-[22px] w-auto',
  label = APP_NAME,
}) => {
  const uid = useId().replace(/:/g, '');
  const barGradId = `trams-wordmark-bar-${uid}`;
  const subGradId = `trams-wordmark-sub-${uid}`;

  return (
    <svg
      viewBox="0 0 326 78"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      style={{
        filter: 'drop-shadow(0 1px 8px rgb(var(--trams-sidebar-accent) / 0.28))',
      }}
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={barGradId} x1="0%" y1="50%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgb(var(--trams-sidebar-accent))" />
          <stop offset="52%" stopColor="rgb(var(--trams-sidebar-active-icon))" />
          <stop offset="100%" stopColor="rgb(var(--trams-sidebar-active-bar-to))" />
        </linearGradient>
        <linearGradient id={subGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgb(var(--trams-sidebar-active-icon))" />
          <stop offset="100%" stopColor="rgb(var(--trams-sidebar-accent))" />
        </linearGradient>
      </defs>

      {/* Top-Left Detached Angled Accent Cap */}
      <path d="M4 16L13 5H34L25 16H4Z" fill="rgb(var(--trams-sidebar-text))" />

      {/* Sweeping "T" Stem & Continuous Top Bar */}
      <path
        d="M32 72V27C32 14.5 41.5 5 54 5H318L310 15.5H54.5C47.8 15.5 43.5 19.8 43.5 26.8V72H32Z"
        fill={`url(#${barGradId})`}
      />

      {/* "R" */}
      <path
        d="M58 27H97C106.5 27 113 32.8 113 40.5C113 47 107.8 52.2 99.6 53.6H69V72H58V47H95.8C99.8 47 102.2 44.5 102.2 41C102.2 37.5 99.8 35.5 95.8 35.5H58V27Z"
        fill="rgb(var(--trams-sidebar-text))"
      />
      <path d="M84 53.5H97L113 72H99.5L84 53.5Z" fill={`url(#${subGradId})`} />

      {/* "A" */}
      <path
        d="M119 72L143.5 27H154.5L179 72H166.5L149 38.5L131.5 72H119Z"
        fill="rgb(var(--trams-sidebar-text))"
      />
      <path d="M137.5 55.5H160.5L156 63.5H142L137.5 55.5Z" fill={`url(#${barGradId})`} />

      {/* "M" */}
      <path
        d="M185 72V27H196.5L217.5 56.5L238.5 27H250V72H239V44L222 68H213L196 44V72H185Z"
        fill="rgb(var(--trams-sidebar-text))"
      />
      <path
        d="M196.5 27L217.5 56.5L238.5 27V39L222 63H213L196.5 39V27Z"
        fill={`url(#${subGradId})`}
      />

      {/* "S" */}
      <path
        d="M311 35.5H270C266.5 35.5 264 37.8 264 41C264 44.2 266.5 46.2 270 46.2H295V53H268.5C261.2 53 256.5 48.2 256.5 41C256.5 33 261.5 27 270 27H311V35.5Z"
        fill="rgb(var(--trams-sidebar-text))"
      />
      <path
        d="M258 64H300C303.5 64 306 61.6 306 58.4C306 55.2 303.5 53 300 53H276V46.2H301.5C308.8 46.2 313.5 51 313.5 58.4C313.5 66.5 308.5 72 300 72H258V64Z"
        fill={`url(#${barGradId})`}
      />
    </svg>
  );
};
