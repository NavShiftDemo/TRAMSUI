import React from 'react';

export type FleetVehicleId = 'tractor' | 'lorry' | 'excavator' | 'car';

function buildAngles(count: number): number[] {
  return Array.from({ length: count }, (_, idx) => (idx * 360) / count);
}

const LUG_ANGLES_18 = buildAngles(18);
const LUG_ANGLES_14 = buildAngles(14);
const BOLT_ANGLES_10 = buildAngles(10);
const BOLT_ANGLES_8 = buildAngles(8);
const BOLT_ANGLES_6 = buildAngles(6);
const SPOKE_ANGLES_7 = buildAngles(7);
const EXCAVATOR_TREADS = Array.from({ length: 13 }, (_, idx) => 282 + idx * 17.5);
const EXCAVATOR_ROLLERS = [328, 356, 384, 412, 440, 468];

interface SculptedWheelProps {
  cx: number;
  cy: number;
  radius: number;
  lugCount?: 0 | 14 | 18;
  boltCount?: 6 | 8 | 10;
  accentTone?: 'lime' | 'cyan';
}

/**
 * Shared vector wheel renderer supporting both heavy lugged agricultural tires
 * and multi-spoke highway alloy rims. Always touches floor at cy + radius.
 */
export const SculptedWheel: React.FC<SculptedWheelProps> = ({
  cx,
  cy,
  radius,
  lugCount = 0,
  boltCount = 6,
  accentTone = 'cyan',
}) => {
  const accentColor =
    accentTone === 'lime'
      ? 'rgb(var(--trams-brand-lime))'
      : 'rgb(var(--trams-sidebar-active-icon))';
  const accentSoft =
    accentTone === 'lime'
      ? 'rgb(var(--trams-brand-lime) / 0.65)'
      : 'rgb(var(--trams-sidebar-active-icon) / 0.72)';

  const lugAngles = lugCount === 18 ? LUG_ANGLES_18 : lugCount === 14 ? LUG_ANGLES_14 : [];
  const boltAngles =
    boltCount === 10 ? BOLT_ANGLES_10 : boltCount === 8 ? BOLT_ANGLES_8 : BOLT_ANGLES_6;
  const rimR = radius * 0.62;
  const innerRimR = radius * 0.54;
  const hubR = radius * 0.22;
  const tireR = lugCount > 0 ? radius * 0.94 : radius;

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle
        r={tireR}
        fill="url(#tramsTireRubber)"
        stroke="rgb(var(--trams-sidebar-muted) / 0.52)"
        strokeWidth="1.35"
      />

      {lugCount > 0 ? (
        lugAngles.map((deg) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <path
              d={`M ${-radius * 0.068} ${-radius * 0.88} L ${radius * 0.075} ${-radius} L ${radius * 0.18} ${-radius * 0.97} L ${radius * 0.055} ${-radius * 0.85} Z`}
              fill="rgb(var(--trams-sidebar-deep))"
              stroke="rgb(var(--trams-sidebar-accent) / 0.42)"
              strokeWidth="0.9"
            />
          </g>
        ))
      ) : (
        <circle
          r={radius * 0.83}
          fill="none"
          stroke="rgb(var(--trams-sidebar-accent) / 0.24)"
          strokeWidth="1"
          strokeDasharray="6 4"
        />
      )}

      {/* Alloy / Dish Wheel Barrel */}
      <circle r={rimR} fill="rgb(var(--trams-sidebar-deep))" stroke={accentSoft} strokeWidth="1.5" />
      <circle r={innerRimR} fill="url(#tramsDishRim)" stroke={accentSoft} strokeWidth="1.1" />

      {/* Highway Alloy Turbine Spokes when lugCount === 0 */}
      {lugCount === 0 &&
        SPOKE_ANGLES_7.map((deg) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <path
              d={`M -2 ${-hubR} L -3.2 ${-innerRimR + 2} L 3.2 ${-innerRimR + 2} L 2 ${-hubR} Z`}
              fill="url(#tramsChromeRam)"
              fillOpacity="0.45"
            />
          </g>
        ))}

      {/* Precision Radial Wheel Lug Nuts */}
      {boltAngles.map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * (rimR * 0.58)}
          cy={Math.sin((deg * Math.PI) / 180) * (rimR * 0.58)}
          r={Math.max(1.5, radius * 0.045)}
          fill="rgb(var(--trams-sidebar-active-icon))"
        />
      ))}

      <circle r={hubR} fill="url(#tramsChassisDark)" stroke={accentColor} strokeWidth="1.4" />
      <circle
        r={Math.max(2.5, radius * 0.085)}
        fill={accentColor}
        filter="url(#tramsGlowTight)"
      />
    </g>
  );
};

/* ==========================================================================
 * VEHICLE 1: SCULPTED TRACTOR + MOUNTED ROTARY IMPLEMENT (y = 330 base)
 * ========================================================================== */
const TractorImplementModel: React.FC = () => (
  <g>
    {/* Volumetric Light Cones */}
    <polygon points="246,144 128,292 204,310 254,148" fill="url(#tramsWorkBeamRear)" />
    <polygon points="484,230 624,282 624,334 482,246" fill="url(#tramsLedBeamFront)" />

    {/* Attached 3-Point Mounted Rotary Implement */}
    <line x1="184" y1="226" x2="246" y2="236" stroke="rgb(var(--trams-sidebar-muted))" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="188" y1="264" x2="248" y2="262" stroke="url(#tramsChromeRam)" strokeWidth="4" strokeLinecap="round" />
    <line x1="196" y1="286" x2="256" y2="278" stroke="rgb(var(--trams-sidebar-muted))" strokeWidth="3.5" strokeLinecap="round" />

    <path
      d="M 164 264 L 182 222 L 194 222 L 200 264 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.7)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <rect
      x="148"
      y="242"
      width="24"
      height="18"
      rx="4"
      fill="url(#tramsChassisDark)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.65)"
      strokeWidth="1.1"
    />
    <line x1="172" y1="252" x2="238" y2="266" stroke="url(#tramsChromeRam)" strokeWidth="4.5" strokeLinecap="round" />

    <path
      d="M 112 278 C 118 258, 146 250, 198 258 L 204 294 L 116 294 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-brand-lime) / 0.72)"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M 118 273 C 128 258, 152 254, 194 260"
      stroke="rgb(var(--trams-brand-lime) / 0.9)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {[124, 138, 152, 166, 180, 194].map((bx) => (
      <path
        key={bx}
        d={`M ${bx} 294 Q ${bx - 5} 312, ${bx - 12} 324`}
        stroke="url(#tramsChromeRam)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    ))}
    <SculptedWheel cx={116} cy={318} radius={12} accentTone="lime" />

    {/* Tractor Under-Chassis & Step Pod */}
    <path
      d="M 248 260 L 456 260 L 462 292 L 424 296 L 310 296 L 250 286 Z"
      fill="url(#tramsChassisDark)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.45)"
      strokeWidth="1.2"
    />
    <rect
      x="324"
      y="264"
      width="52"
      height="28"
      rx="5"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.6)"
      strokeWidth="1.1"
    />
    <line x1="332" y1="274" x2="366" y2="274" stroke="rgb(var(--trams-sidebar-active-icon) / 0.7)" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="332" y1="283" x2="366" y2="283" stroke="rgb(var(--trams-sidebar-active-icon) / 0.7)" strokeWidth="1.8" strokeLinecap="round" />

    {/* Chrome Exhaust Stack */}
    <path
      d="M 353 196 L 353 142 Q 353 130, 366 128"
      stroke="url(#tramsChromeRam)"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <rect
      x="348"
      y="166"
      width="10"
      height="32"
      rx="4"
      fill="url(#tramsChassisDark)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.75)"
      strokeWidth="1.2"
    />

    {/* Sculpted Sloped Hood */}
    <path
      d="M 332 198 L 468 206 C 484 208, 492 218, 492 234 L 486 266 L 332 266 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.8)"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path d="M 335 200 L 468 208" stroke="url(#tramsHoodCrest)" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M 366 218 L 444 222 L 440 248 L 366 245 Z"
      fill="rgb(var(--trams-sidebar-deep) / 0.85)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.45)"
      strokeWidth="1"
    />
    {[378, 392, 406, 420, 434].map((vx) => (
      <line
        key={vx}
        x1={vx}
        y1="223"
        x2={vx - 4}
        y2="243"
        stroke="rgb(var(--trams-sidebar-active-icon) / 0.48)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    ))}
    <path d="M 484 252 L 496 254 L 494 274 L 478 274 Z" fill="url(#tramsChassisDark)" stroke="rgb(var(--trams-sidebar-muted) / 0.65)" strokeWidth="1" />
    <path d="M 476 226 L 491 228 L 490 241 L 474 238 Z" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />

    {/* Panoramic 6-Pillar Operator Cab */}
    <path
      d="M 240 134 L 336 138 Q 344 140, 342 150 L 236 148 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.78)"
      strokeWidth="1.3"
    />
    <circle cx="294" cy="128" r="4" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />
    <rect x="242" y="140" width="6" height="5" rx="1.5" fill="rgb(var(--trams-sidebar-active-icon))" filter="url(#tramsGlowTight)" />
    <rect x="332" y="143" width="6" height="5" rx="1.5" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />
    <path
      d="M 244 148 L 336 150 L 342 214 L 232 214 Z"
      fill="url(#tramsCabGlass)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.65)"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path d="M 268 182 L 266 210 M 262 194 L 284 196 M 312 192 L 326 210 M 304 190 L 318 192" stroke="white" strokeOpacity="0.12" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="298" y1="150" x2="294" y2="214" stroke="rgb(var(--trams-sidebar-deep))" strokeWidth="3.5" />
    <polygon points="256,152 270,152 254,210 242,210" fill="white" fillOpacity="0.11" />
    <polygon points="308,153 317,153 302,210 295,210" fill="white" fillOpacity="0.09" />

    {/* Wraparound Mudguard Fender */}
    <path
      d="M 206 254 C 216 202, 298 194, 336 238 L 324 246 C 292 212, 228 218, 220 258 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.85)"
      strokeWidth="1.3"
    />
    <path d="M 214 246 C 228 206, 292 200, 326 236" stroke="rgb(var(--trams-brand-lime) / 0.78)" strokeWidth="1.2" strokeLinecap="round" />

    <SculptedWheel cx={272} cy={278} radius={52} lugCount={18} boltCount={8} accentTone="lime" />
    <SculptedWheel cx={448} cy={296} radius={34} lugCount={14} boltCount={6} accentTone="cyan" />
  </g>
);

/* ==========================================================================
 * VEHICLE 2: HEAVY CARGO / TIPPER LORRY (y = 330 base)
 * ========================================================================== */
const HeavyLorryModel: React.FC = () => (
  <g>
    {/* Volumetric Headlight & Beacon Light Cones */}
    <polygon points="434,146 310,278 368,284 442,150" fill="url(#tramsWorkBeamRear)" />
    <polygon points="520,248 632,292 632,334 518,266" fill="url(#tramsLedBeamFront)" />

    {/* Aerodynamic Heavy Cargo / Tipper Container */}
    <path
      d="M 104 166 Q 106 154, 120 154 L 382 154 Q 394 156, 394 170 L 394 268 L 104 268 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.82)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M 118 159 L 382 159" stroke="url(#tramsHoodCrest)" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="106" y1="244" x2="392" y2="244" stroke="rgb(var(--trams-brand-lime) / 0.65)" strokeWidth="1.35" />
    {/* Structural Side Ribs */}
    {[144, 190, 236, 282, 328, 374].map((rx) => (
      <line
        key={rx}
        x1={rx}
        y1="164"
        x2={rx}
        y2="262"
        stroke="rgb(var(--trams-sidebar-active-icon) / 0.28)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    ))}
    {/* Tail Marker LED */}
    <rect x="102" y="246" width="5" height="14" rx="2" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />

    {/* Ladder Chassis Rail & Side Tank Pod */}
    <path
      d="M 108 268 L 516 268 L 520 290 L 112 290 Z"
      fill="url(#tramsChassisDark)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.5)"
      strokeWidth="1.2"
    />
    <rect
      x="294"
      y="270"
      width="86"
      height="28"
      rx="5"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.58)"
      strokeWidth="1.15"
    />
    <line x1="308" y1="279" x2="366" y2="279" stroke="rgb(var(--trams-sidebar-active-icon) / 0.45)" strokeWidth="1.5" />
    <line x1="308" y1="288" x2="366" y2="288" stroke="rgb(var(--trams-sidebar-active-icon) / 0.45)" strokeWidth="1.5" />

    {/* Vertical Chrome Exhaust Behind Cab */}
    <path d="M 399 248 L 399 138 Q 399 128, 389 126" stroke="url(#tramsChromeRam)" strokeWidth="4.2" strokeLinecap="round" />

    {/* Aerodynamic Heavy Lorry Cab */}
    <path
      d="M 404 156 Q 406 146, 420 146 L 484 146 Q 496 148, 504 170 L 522 214 Q 528 226, 526 246 L 522 286 L 404 286 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.85)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Cab Roof Beacon */}
    <rect x="436" y="139" width="14" height="6" rx="2.5" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />

    {/* Panoramic Swept Lorry Windshield & Side Window */}
    <path
      d="M 424 158 L 488 160 L 508 206 L 424 206 Z"
      fill="url(#tramsCabGlass)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.72)"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <line x1="464" y1="159" x2="464" y2="206" stroke="rgb(var(--trams-sidebar-deep))" strokeWidth="3.2" />
    <polygon points="472,161 486,161 501,203 488,203" fill="white" fillOpacity="0.12" />
    <polygon points="432,161 443,161 434,203 426,203" fill="white" fillOpacity="0.09" />

    {/* Side Aerodynamic Mirror */}
    <rect x="502" y="178" width="8" height="24" rx="3" fill="url(#tramsChassisDark)" stroke="rgb(var(--trams-sidebar-active-icon) / 0.75)" strokeWidth="1" />

    {/* Front Grille Louvers & Angular LED Headlight */}
    <path d="M 498 220 L 520 222 L 520 248 L 496 246 Z" fill="rgb(var(--trams-sidebar-deep) / 0.85)" stroke="rgb(var(--trams-sidebar-accent) / 0.45)" strokeWidth="1" />
    {[226, 234, 242].map((gy) => (
      <line key={gy} x1="502" y1={gy} x2="517" y2={gy + 1} stroke="rgb(var(--trams-sidebar-active-icon) / 0.52)" strokeWidth="1.4" />
    ))}
    <path d="M 500 252 L 523 254 L 521 267 L 498 264 Z" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />

    {/* Tandem Rear Wheels & Front Steer Wheel (cy=296, r=34 -> 330) */}
    <SculptedWheel cx={166} cy={296} radius={34} boltCount={10} accentTone="cyan" />
    <SculptedWheel cx={246} cy={296} radius={34} boltCount={10} accentTone="cyan" />
    <SculptedWheel cx={464} cy={296} radius={34} boltCount={10} accentTone="lime" />
  </g>
);

/* ==========================================================================
 * VEHICLE 3: TRACKED HYDRAULIC EXCAVATOR / JCB (y = 330 base)
 * ========================================================================== */
const ExcavatorModel: React.FC = () => (
  <g>
    {/* Work-Lamp Flood Cones Shining Left Toward Digging Zone */}
    <polygon points="300,156 120,290 198,312 312,162" fill="url(#tramsWorkBeamRear)" />
    <polygon points="198,176 92,306 164,332 210,184" fill="url(#tramsLedBeamFront)" />

    {/* Articulated Hydraulic Goose-Neck Boom */}
    <path
      d="M 326 244 L 222 128 Q 210 116, 198 130 L 302 258 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.85)"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path d="M 314 234 L 216 130" stroke="url(#tramsHoodCrest)" strokeWidth="1.8" strokeLinecap="round" />

    {/* Dual Chrome Boom Lift Hydraulic Cylinders */}
    <line x1="342" y1="258" x2="262" y2="178" stroke="url(#tramsChromeRam)" strokeWidth="5.2" strokeLinecap="round" />
    <circle cx="262" cy="178" r="4" fill="rgb(var(--trams-brand-lime))" />

    {/* Dipper Stick Arm + Upper Stick Cylinder */}
    <path
      d="M 206 128 L 154 268 L 172 272 L 220 136 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.85)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <line x1="274" y1="158" x2="216" y2="112" stroke="url(#tramsChromeRam)" strokeWidth="4.4" strokeLinecap="round" />
    <line x1="196" y1="192" x2="168" y2="256" stroke="url(#tramsChromeRam)" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="210" cy="130" r="5" fill="url(#tramsChassisDark)" stroke="rgb(var(--trams-brand-lime))" strokeWidth="1.4" />

    {/* Heavy Toothed Excavating Bucket */}
    <path
      d="M 164 266 C 122 268, 108 296, 128 316 L 172 308 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-brand-lime) / 0.85)"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    {[296, 304, 312, 318].map((ty, idx) => (
      <line
        key={ty}
        x1={120 + idx * 8}
        y1={ty}
        x2={108 + idx * 8}
        y2={ty + 7}
        stroke="rgb(var(--trams-brand-lime))"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    ))}

    {/* 360-Degree Swing Pedestal */}
    <rect x="348" y="268" width="102" height="14" rx="3" fill="url(#tramsChassisDark)" stroke="rgb(var(--trams-sidebar-accent) / 0.5)" strokeWidth="1" />

    {/* Counterweight Engine Housing */}
    <path
      d="M 382 204 L 502 204 Q 530 206, 530 240 L 522 270 L 376 270 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.82)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M 464 216 Q 516 218, 520 240" stroke="rgb(var(--trams-brand-lime) / 0.85)" strokeWidth="2.2" strokeLinecap="round" />
    {[420, 434, 448, 462].map((lx) => (
      <line key={lx} x1={lx} y1="224" x2={lx - 4} y2="250" stroke="rgb(var(--trams-sidebar-active-icon) / 0.45)" strokeWidth="2" strokeLinecap="round" />
    ))}
    <path d="M 476 204 L 476 176 L 484 170" stroke="url(#tramsChromeRam)" strokeWidth="4" strokeLinecap="round" />

    {/* Panoramic Operator Cab */}
    <path
      d="M 304 156 L 382 156 L 386 268 L 296 268 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.85)"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M 310 166 L 374 166 L 376 234 L 302 234 Z"
      fill="url(#tramsCabGlass)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.7)"
      strokeWidth="1.2"
    />
    <polygon points="318,168 332,168 318,231 306,231" fill="white" fillOpacity="0.12" />
    <circle cx="348" cy="148" r="4.5" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />

    {/* Heavy Crawler Track Assembly (y=282, height=48 -> bottom=330) */}
    <rect
      x="268"
      y="282"
      width="248"
      height="48"
      rx="24"
      fill="url(#tramsTireRubber)"
      stroke="rgb(var(--trams-sidebar-muted) / 0.8)"
      strokeWidth="1.6"
    />
    {EXCAVATOR_TREADS.map((tx) => (
      <g key={tx}>
        <line x1={tx} y1="281" x2={tx} y2="286" stroke="rgb(var(--trams-sidebar-accent) / 0.52)" strokeWidth="2.4" strokeLinecap="round" />
        <line x1={tx} y1="326" x2={tx} y2="331" stroke="rgb(var(--trams-sidebar-accent) / 0.52)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    ))}
    <rect
      x="286"
      y="293"
      width="212"
      height="26"
      rx="13"
      fill="url(#tramsChassisDark)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.65)"
      strokeWidth="1.2"
    />
    <circle cx="296" cy="306" r="14" fill="url(#tramsDishRim)" stroke="rgb(var(--trams-sidebar-active-icon) / 0.8)" strokeWidth="1.4" />
    <circle cx="488" cy="306" r="15" fill="url(#tramsDishRim)" stroke="rgb(var(--trams-brand-lime) / 0.85)" strokeWidth="1.4" />
    <circle cx="488" cy="306" r="5" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />
    {EXCAVATOR_ROLLERS.map((rx) => (
      <circle
        key={rx}
        cx={rx}
        cy="313"
        r="5.5"
        fill="url(#tramsDishRim)"
        stroke="rgb(var(--trams-sidebar-active-icon) / 0.72)"
        strokeWidth="1.1"
      />
    ))}
  </g>
);

/* ==========================================================================
 * VEHICLE 4: FLEET SERVICE CAR / UTILITY PICKUP SUV (y = 330 base)
 * ========================================================================== */
const FleetCarModel: React.FC = () => (
  <g>
    {/* Dual Projector Headlight Beam */}
    <polygon points="518,252 632,290 632,334 514,268" fill="url(#tramsLedBeamFront)" />

    {/* Aerodynamic Crew-Cab Utility Body */}
    <path
      d="M 124 238 L 244 234 L 274 188 Q 282 180, 300 180 L 404 180 Q 422 180, 440 200 L 474 232 L 518 242 Q 528 246, 528 264 L 522 292 L 128 292 Q 120 278, 124 238 Z"
      fill="url(#tramsBodyMetal)"
      stroke="rgb(var(--trams-sidebar-accent) / 0.84)"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />

    {/* Fleet Roof Strobe Beacon Lightbar */}
    <rect
      x="324"
      y="172"
      width="48"
      height="7"
      rx="3.5"
      fill="rgb(var(--trams-brand-lime))"
      filter="url(#tramsGlowTight)"
    />

    {/* Sleek Panoramic Cabin Side Glass */}
    <path
      d="M 278 190 L 400 190 Q 412 190, 424 202 L 456 230 L 256 230 Z"
      fill="url(#tramsCabGlass)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.72)"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <line x1="348" y1="190" x2="344" y2="230" stroke="rgb(var(--trams-sidebar-deep))" strokeWidth="3.5" />
    <polygon points="356,192 374,192 362,227 348,227" fill="white" fillOpacity="0.12" />
    <polygon points="286,192 302,192 284,227 272,227" fill="white" fillOpacity="0.09" />

    {/* Sculpted Shoulder Crest & Door Accents */}
    <path d="M 136 244 L 510 248" stroke="url(#tramsHoodCrest)" strokeWidth="2" strokeLinecap="round" />
    <line x1="322" y1="252" x2="338" y2="252" stroke="rgb(var(--trams-sidebar-active-icon) / 0.7)" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="392" y1="252" x2="408" y2="252" stroke="rgb(var(--trams-sidebar-active-icon) / 0.7)" strokeWidth="2.2" strokeLinecap="round" />

    {/* Wheel Arch Fender Flared Wells */}
    <path
      d="M 164 292 C 168 252, 248 252, 252 292"
      fill="rgb(var(--trams-sidebar-deep) / 0.92)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.55)"
      strokeWidth="1.2"
    />
    <path
      d="M 404 292 C 408 252, 488 252, 492 292"
      fill="rgb(var(--trams-sidebar-deep) / 0.92)"
      stroke="rgb(var(--trams-sidebar-active-icon) / 0.55)"
      strokeWidth="1.2"
    />

    {/* Sharp LED Headlight & Tail-Light Blades */}
    <path d="M 498 248 L 526 250 L 522 262 L 494 257 Z" fill="rgb(var(--trams-brand-lime))" filter="url(#tramsGlowTight)" />
    <path d="M 124 244 L 142 246 L 138 256 L 122 254 Z" fill="rgb(var(--trams-sidebar-active-icon))" filter="url(#tramsGlowTight)" />

    {/* Turbine Alloy Highway Wheels (cy=292, r=38 -> bottom=330) */}
    <SculptedWheel cx={208} cy={292} radius={38} boltCount={6} accentTone="cyan" />
    <SculptedWheel cx={448} cy={292} radius={38} boltCount={6} accentTone="lime" />
  </g>
);

export const FLEET_VEHICLE_ITEMS: ReadonlyArray<{
  id: FleetVehicleId;
  labelKey: string;
}> = [
  { id: 'tractor', labelKey: 'Tractor & Implement' },
  { id: 'lorry', labelKey: 'Heavy Cargo Lorry' },
  { id: 'excavator', labelKey: 'Hydraulic Excavator' },
  { id: 'car', labelKey: 'Service Car' },
];

export const FleetVehicleRenderer: React.FC<{ vehicleId: FleetVehicleId }> = ({ vehicleId }) => {
  switch (vehicleId) {
    case 'lorry':
      return <HeavyLorryModel />;
    case 'excavator':
      return <ExcavatorModel />;
    case 'car':
      return <FleetCarModel />;
    case 'tractor':
    default:
      return <TractorImplementModel />;
  }
};
