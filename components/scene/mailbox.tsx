/* The vintage wall letterbox, inspired by old Italian "Lettere" boxes: arched top,
   embossed name plate, a little sun crest, a slot with a curled lip, and patina.
   The front door is a separate layer so it can swing open in 3D. */
import type { ReactNode } from 'react';

/* A weathered Victorian letterbox: deep bottle-green iron, verdigris, tarnished brass. */
const BLUE = '#3d4a44';
const BLUE_D = '#29332f';
const BLUE_L = '#5f6e63';
const SAGE = '#7f9a86';
const MUSTARD = '#b8975e';
const WINE = '#5a3a3e';
const CREAM = '#efe3cc';

function Patina({ id }: { id: string }) {
  return (
    <>
      <defs>
        <filter id={id} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.3  0 0 0 0 0.32  0 0 0 1.6 -0.75" />
        </filter>
      </defs>
    </>
  );
}

function Body() {
  return (
    <svg className="vmb-body" viewBox="0 0 260 400" aria-hidden="true">
      <Patina id="vmb-grain" />
      <defs>
        <clipPath id="vmb-shape">
          <path d="M14 384V100C14 44 62 18 130 18s116 26 116 82v284Z" />
        </clipPath>
        <linearGradient id="vmb-shade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".18" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".06" />
          <stop offset=".7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <radialGradient id="vmb-hole" cx=".5" cy=".3" r=".9">
          <stop offset="0" stopColor="#4a3238" />
          <stop offset="1" stopColor="#24171b" />
        </radialGradient>
      </defs>
      {/* wall shadow */}
      <path d="M22 396V108C22 52 70 26 138 26s116 26 116 82v288Z" fill="#3f2a30" opacity=".28" />
      <g clipPath="url(#vmb-shape)">
        <rect width="260" height="400" fill={BLUE} />
        {/* patina blotches */}
        <ellipse cx="40" cy="300" rx="30" ry="50" fill={SAGE} opacity=".45" />
        <ellipse cx="225" cy="150" rx="22" ry="40" fill={SAGE} opacity=".4" />
        <ellipse cx="200" cy="360" rx="40" ry="18" fill={MUSTARD} opacity=".35" />
        <ellipse cx="60" cy="60" rx="30" ry="14" fill={MUSTARD} opacity=".3" />
        {/* arch molding */}
        <path d="M24 104C24 56 66 30 130 30s106 26 106 74" fill="none" stroke={BLUE_L} strokeWidth="5" />
        <path d="M24 108C24 60 66 34 130 34s106 26 106 74" fill="none" stroke={BLUE_D} strokeWidth="3" />
        {/* top ornament */}
        <path d="M118 30c0-10 24-10 24 0-4 6-8 8-12 8s-8-2-12-8Z" fill={BLUE_L} />
        <circle cx="130" cy="22" r="5" fill={BLUE_L} />
        {/* name plate */}
        <rect x="44" y="58" width="172" height="34" rx="3" fill={BLUE_D} />
        <rect x="47" y="61" width="166" height="28" rx="2" fill="none" stroke={BLUE_L} strokeWidth="1.5" />
        <text x="130" y="82" textAnchor="middle" fontSize="19" letterSpacing="5" fill={MUSTARD} fontFamily="var(--font-serif), Georgia, serif">
          LETTERS
        </text>
        {/* pilasters */}
        <rect x="16" y="100" width="16" height="278" fill={BLUE_D} opacity=".55" />
        <rect x="228" y="100" width="16" height="278" fill={BLUE_D} opacity=".55" />
        <rect x="12" y="98" width="24" height="8" rx="2" fill={BLUE_L} />
        <rect x="224" y="98" width="24" height="8" rx="2" fill={BLUE_L} />
        {/* the opening behind the door */}
        <rect x="36" y="108" width="188" height="252" rx="3" fill="url(#vmb-hole)" />
        {/* base */}
        <rect x="4" y="364" width="252" height="20" rx="3" fill={BLUE_D} />
        <rect x="4" y="364" width="252" height="5" fill={BLUE_L} opacity=".6" />
        {/* rust specks */}
        {[
          [30, 140, 2.4],
          [238, 220, 3],
          [50, 350, 2],
          [210, 70, 2.2],
          [120, 376, 2.6],
          [244, 330, 1.8],
          [20, 210, 1.6],
        ].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={MUSTARD} opacity=".85" />
        ))}
        <rect width="260" height="400" filter="url(#vmb-grain)" opacity=".55" />
        <rect width="260" height="400" fill="url(#vmb-shade)" />
      </g>
    </svg>
  );
}

function Door({ peek }: { peek: boolean }) {
  return (
    <svg className="vmb-door-face" viewBox="0 0 188 252" aria-hidden="true">
      <defs>
        <linearGradient id="vmd-shade" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".08" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
        <clipPath id="vmd-peek">
          <rect x="0" y="0" width="188" height="181" />
        </clipPath>
      </defs>
      <rect x="0" y="0" width="188" height="252" rx="3" fill={BLUE} />
      <ellipse cx="150" cy="210" rx="34" ry="22" fill={SAGE} opacity=".4" />
      <ellipse cx="30" cy="60" rx="20" ry="28" fill={SAGE} opacity=".35" />
      <rect x="6" y="6" width="176" height="240" rx="3" fill="none" stroke={BLUE_L} strokeWidth="2.5" />
      <rect x="11" y="11" width="166" height="230" rx="2" fill="none" stroke={BLUE_D} strokeWidth="1.5" />
      {/* crest: a brass sunburst engraved “agni”, with wreath and ribbon */}
      <g transform="translate(94 72)">
        <path d="M-46 8c-6-30 10-52 30-58M46 8c6-30-10-52-30-58" fill="none" stroke={MUSTARD} strokeOpacity=".85" strokeWidth="4" strokeLinecap="round" />
        {[-40, -30, -20, 20, 30, 40].map((x, i) => (
          <ellipse key={x} cx={x} cy={-18 + Math.abs(x) * 0.2 - (i % 3) * 8} rx="5" ry="9" fill={MUSTARD} opacity=".8" transform={`rotate(${x > 0 ? 30 : -30} ${x} ${-18 + Math.abs(x) * 0.2 - (i % 3) * 8})`} />
        ))}
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d="M0 -34l4 10h-8Z" fill={MUSTARD} transform={`rotate(${i * 30})`} opacity=".9" />
        ))}
        <circle r="22" fill={MUSTARD} />
        <circle r="17" fill="none" stroke="#8a6d3e" strokeWidth="1.5" />
        <text y="5" textAnchor="middle" fontSize="15" fill="#4a3720" fontFamily="var(--font-script), 'Snell Roundhand', cursive">
          agni
        </text>
        <path d="M-30 30c20 8 40 8 60 0l-4 10c-18 6-34 6-52 0Z" fill={MUSTARD} opacity=".8" />
      </g>
      {/* keyhole */}
      <circle cx="94" cy="148" r="8" fill={MUSTARD} />
      <path d="M94 144a2.6 2.6 0 1 1 0 5l1.5 5h-3Z" fill={WINE} />
      {/* envelope peeking out of the slot */}
      {peek && (
        <g className="vmb-peek" clipPath="url(#vmd-peek)">
          <g transform="translate(70 152) rotate(-8)">
            <rect width="62" height="40" rx="2" fill={CREAM} stroke="#d8c6b2" />
            <path d="M0 0 31 20 62 0" fill="none" stroke="#d8c6b2" strokeWidth="1.5" />
            <rect x="46" y="4" width="11" height="13" fill="#D9A6A6" />
          </g>
        </g>
      )}
      {/* slot with curled lip */}
      <rect x="36" y="176" width="116" height="12" rx="6" fill="#24171b" />
      <path d="M30 186c0 22 128 22 128 0v-4c-8 10-120 10-128 0Z" fill={BLUE_L} />
      <path d="M34 194c14 10 106 10 120 0" fill="none" stroke={BLUE_D} strokeWidth="2" />
      {/* hinges */}
      <rect x="-2" y="36" width="8" height="22" rx="2" fill={BLUE_D} />
      <rect x="-2" y="194" width="8" height="22" rx="2" fill={BLUE_D} />
      <rect width="188" height="252" fill="url(#vmd-shade)" />
    </svg>
  );
}

/** The interactive letterbox. `children` is what's inside when the door opens. */
export function VintageMailbox({
  open = false,
  peek = true,
  badge,
  className = '',
  children,
}: {
  open?: boolean;
  peek?: boolean;
  badge?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={'vmb ' + (open ? 'is-open ' : '') + className}>
      <Body />
      <div className="vmb-inside">{children}</div>
      <div className="vmb-door">
        <Door peek={peek && !open} />
        <div className="vmb-door-back" />
      </div>
      {badge ? <span className="vmb-badge">{badge}</span> : null}
    </div>
  );
}
