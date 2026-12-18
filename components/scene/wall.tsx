/* An old garden wall at golden hour: brass house plate, ivy, a carriage lamp, red spider lilies,
   letters tied with ribbon and fallen petals on the path, dust motes in the light. Decorative. */

const IVY = '#4a5640';
const IVY_L = '#5d6a4c';
const IVY_D = '#323a2b';
const ROSE = '#a3283a';
const PINK = '#b8313f';
const WINE = '#6A454D';
const BRASS = '#b8975e';
const PARCH = '#efe3cc';

export function NumberTile({ className = '' }: { className?: string }) {
  return (
    <svg className={'wall-tile ' + className} viewBox="0 0 110 80" aria-hidden="true">
      <ellipse cx="55" cy="40" rx="52" ry="37" fill="#8a6d3e" />
      <ellipse cx="55" cy="40" rx="48" ry="33" fill={BRASS} />
      <ellipse cx="55" cy="40" rx="42" ry="27" fill="none" stroke="#8a6d3e" strokeWidth="1.5" />
      <text x="55" y="52" textAnchor="middle" fontSize="34" fontStyle="italic" fontFamily="var(--font-serif), Georgia, serif" fill="#4a3720">
        No. 10
      </text>
      <ellipse cx="40" cy="22" rx="16" ry="5" fill="#fff" opacity=".25" />
    </svg>
  );
}

function Leaf({ x, y, r, s = 1, d = 0, light = false }: { x: number; y: number; r: number; s?: number; d?: number; light?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <g className="leaf-sway" style={{ animationDelay: `${d}s` }}>
        <path d="M0 0C-4 -6 -16 -8 -20 -2-24 4-18 12-12 14-8 22 6 22 8 14 16 14 22 6 18-2 14-8 4-6 0 0Z" fill={light ? IVY_L : IVY} />
        <path d="M0 0 -2 16M0 0-12 4M0 0 12 4" stroke={IVY_D} strokeWidth="0.8" strokeOpacity=".6" fill="none" />
      </g>
    </g>
  );
}

export function Vine({ className = '' }: { className?: string }) {
  const leaves: [number, number, number, number, number, boolean][] = [
    [190, 30, 10, 1.3, 0, false],
    [160, 60, -30, 1.1, 0.4, true],
    [176, 98, 20, 1.2, 0.8, false],
    [140, 120, -10, 1, 1.2, true],
    [150, 160, 30, 1.15, 0.2, false],
    [118, 190, -40, 0.95, 0.6, true],
    [128, 232, 15, 1.05, 1, false],
    [96, 262, -20, 0.9, 1.4, true],
    [104, 300, 30, 0.85, 0.3, false],
    [214, 70, 40, 1, 0.9, true],
    [228, 120, 0, 1.1, 0.5, false],
    [206, 160, -20, 0.9, 1.1, true],
  ];
  return (
    <svg className={'wall-vine ' + className} viewBox="0 0 240 330" aria-hidden="true">
      <path d="M240 0C200 20 190 60 170 100S140 170 132 220 100 290 100 320M240 40c-10 30-10 60-14 90M226 130c-6 20-16 30-20 40" fill="none" stroke={IVY_D} strokeWidth="3" strokeLinecap="round" />
      {leaves.map(([x, y, r, s, d, l]) => (
        <Leaf key={`${x}-${y}`} x={x} y={y} r={r} s={s} d={d} light={l} />
      ))}
    </svg>
  );
}

/** A wall-mounted Victorian carriage lamp: scrolled iron bracket, crown, bevelled glass and a candle. */
export function CarriageLamp({ className = '' }: { className?: string }) {
  const IRON = '#1f1a18';
  const IRON_L = '#3a332e';
  const BRASS_D = '#8a6d3e';
  return (
    <svg className={'carriage-lamp ' + className} viewBox="0 0 160 260" aria-hidden="true">
      <defs>
        <radialGradient id="cl-glow">
          <stop offset="0" stopColor="#ffd98f" stopOpacity=".75" />
          <stop offset=".45" stopColor="#ffcf7a" stopOpacity=".25" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cl-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#fbe3a8" stopOpacity=".55" />
          <stop offset=".5" stopColor="#ffeec4" stopOpacity=".85" />
          <stop offset="1" stopColor="#f0cf8a" stopOpacity=".5" />
        </linearGradient>
      </defs>
      <circle className="lantern-glow" cx="92" cy="130" r="90" fill="url(#cl-glow)" />
      {/* wall plate and scrolled bracket */}
      <rect x="4" y="96" width="14" height="70" rx="3" fill={IRON} />
      <circle cx="11" cy="104" r="2.5" fill={BRASS_D} />
      <circle cx="11" cy="158" r="2.5" fill={BRASS_D} />
      <path d="M16 116H72" stroke={IRON} strokeWidth="6" strokeLinecap="round" />
      <path d="M16 150c22 0 30-10 34-24 4-12 14-14 20-8" fill="none" stroke={IRON} strokeWidth="5" strokeLinecap="round" />
      <path d="M30 116c-8 10-2 20 8 16" fill="none" stroke={IRON} strokeWidth="4" strokeLinecap="round" />
      {/* hanging hook */}
      <path d="M92 116v-4" stroke={IRON} strokeWidth="4" />
      {/* crown */}
      <path d="M92 44l6 12H86Z" fill={IRON} />
      <circle cx="92" cy="40" r="5" fill={BRASS} />
      <path d="M64 86c4-18 16-30 28-30s24 12 28 30Z" fill={IRON_L} />
      <path d="M68 84c6-14 14-22 24-24" stroke="#5a5048" strokeWidth="2" fill="none" />
      <rect x="58" y="84" width="68" height="8" rx="2" fill={IRON} />
      <rect x="58" y="92" width="68" height="3" fill={BRASS} opacity=".8" />
      {/* glass case */}
      <path d="M62 96h60l-6 84H68Z" fill="url(#cl-glass)" />
      <path d="M62 96l6 84M122 96l-6 84M92 96v84" stroke={IRON} strokeWidth="3.5" />
      <path d="M74 100l3 76" stroke="#fff" strokeWidth="2" opacity=".35" />
      {/* candle */}
      <rect x="86" y="140" width="12" height="34" rx="1.5" fill="#efe3cc" />
      <path className="flame" d="M92 116c6 9 7 16 0 22-7-6-6-13 0-22Z" fill="#ffc861" />
      <path className="flame" d="M92 124c3 5 3 8 0 11-3-3-3-6 0-11Z" fill="#fff4d4" />
      {/* base and finial */}
      <rect x="64" y="180" width="56" height="8" rx="2" fill={IRON} />
      <path d="M70 188h44l-8 14H78Z" fill={IRON_L} />
      <path d="M92 202v14" stroke={IRON} strokeWidth="4" />
      <circle cx="92" cy="220" r="5" fill={BRASS} />
    </svg>
  );
}

/** Red spider lilies (Lycoris radiata): bare stems, curling petals, long arching stamens. */
function Lily({ x, h, tilt = 0, s = 1, d = 0 }: { x: number; h: number; tilt?: number; s?: number; d?: number }) {
  const petal = 'M0 0C6 -3 14 -4 20 -1C24 1 25 5 22 6C20 4 17 2 13 2C9 2 4 2 0 0Z';
  const florets = [-70, -25, 20, 65, 110, 155, 200];
  return (
    <g transform={`translate(${x} 300) rotate(${tilt})`}>
      <g className="lily-sway" style={{ animationDelay: `${d}s` }}>
        <path d={`M0 0C2 -${h * 0.4} -2 -${h * 0.7} 0 -${h}`} stroke="#4b5a37" strokeWidth={2.6 * s} fill="none" />
        <g transform={`translate(0 -${h}) scale(${s})`}>
          {florets.map((a, i) => (
            <g key={a} transform={`rotate(${a})`}>
              {/* stamens arc outward and up */}
              <path d={`M2 0C14 -10 28 -24 34 -40`} stroke="#b02f3e" strokeWidth="0.9" fill="none" />
              <path d={`M2 0C18 -6 32 -16 40 -30`} stroke="#b02f3e" strokeWidth="0.9" fill="none" />
              <circle cx="34" cy="-40" r="1.3" fill="#e2b04a" />
              <circle cx="40" cy="-30" r="1.3" fill="#e2b04a" />
              {/* curled petals */}
              <g transform="translate(3 0)">
                <path d={petal} fill={i % 2 ? '#a3283a' : '#b8313f'} transform="rotate(-18)" />
                <path d={petal} fill="#8f2032" transform="rotate(14) scale(0.9)" />
              </g>
            </g>
          ))}
          <circle r="3" fill="#7d1c2b" />
        </g>
      </g>
    </g>
  );
}

export function SpiderLilies({ className = '', variant = 0 }: { className?: string; variant?: number }) {
  const sets = [
    [
      [30, 150, -6, 1, 0],
      [62, 190, 3, 1.1, 0.6],
      [92, 130, 8, 0.9, 1.2],
      [118, 170, -2, 1, 0.3],
      [148, 120, 10, 0.85, 0.9],
    ],
    [
      [26, 120, -8, 0.9, 0.4],
      [56, 170, -2, 1.05, 1],
      [86, 200, 4, 1.15, 0.2],
      [120, 150, 7, 1, 0.7],
      [150, 110, 12, 0.85, 1.3],
    ],
  ][variant % 2];
  return (
    <svg className={'spider-lilies ' + className} viewBox="0 0 180 300" aria-hidden="true">
      <ellipse cx="90" cy="298" rx="80" ry="6" fill="#1f1517" opacity=".25" />
      {sets.map(([x, h, t, s, d]) => (
        <Lily key={`${x}`} x={x} h={h} tilt={t} s={s} d={d} />
      ))}
      <path d="M20 300c10-20 14-30 12-44M150 300c-6-16-6-26-2-36M90 300c0-14 4-20 8-26" stroke="#4b5a37" strokeWidth="2" fill="none" opacity=".7" />
    </svg>
  );
}

export function MiniEnvelope({ color = PARCH, className = '', style }: { color?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={'mini-env ' + className} style={style} viewBox="0 0 60 40" aria-hidden="true">
      <rect width="60" height="40" rx="1.5" fill={color} stroke="#0000001f" />
      <path d="M0 0 30 22 60 0" fill="none" stroke="#0000002e" strokeWidth="1.2" />
      <circle cx="30" cy="22" r="4.5" fill={WINE} />
    </svg>
  );
}

/** Letters tied with ribbon and rose petals on the path. */
export function GroundClutter() {
  return (
    <div className="ground-clutter" aria-hidden="true">
      <svg className="gc-bundle" viewBox="0 0 120 70">
        <g transform="rotate(-6 60 35)">
          <rect x="10" y="22" width="96" height="40" rx="2" fill="#e6d6b8" />
          <rect x="6" y="14" width="96" height="40" rx="2" fill="#efe3cc" stroke="#0000001a" />
          <path d="M6 14 54 38 102 14" fill="none" stroke="#0000002a" />
          <path d="M40 10v48M6 30h96" stroke={WINE} strokeWidth="4" />
          <path d="M40 30c-10-10-18-4-12 2M40 30c10-10 18-4 12 2M40 30l-8 14M40 30l8 14" stroke={WINE} strokeWidth="3" fill="none" />
        </g>
      </svg>
      <MiniEnvelope className="gc-1" color="#e9dcc2" />
      {[
        [22, 4, 20],
        [48, 1, -30],
        [62, 6, 60],
        [80, 2, 10],
        [34, 9, -60],
      ].map(([l, b, r], i) => (
        <span key={i} className="petal" style={{ left: `${l}%`, bottom: `${b}%`, rotate: `${r}deg`, background: i % 2 ? PINK : ROSE }} />
      ))}
    </div>
  );
}

/** Dust motes and the odd drifting petal in the golden light. */
export function Floaties() {
  const motes: [number, number, number, number][] = [
    [12, 18, 0, 3],
    [24, 40, 2, 2],
    [70, 22, 1, 3],
    [84, 52, 3, 2],
    [40, 10, 4, 2],
    [60, 64, 1.5, 3],
    [16, 70, 2.5, 2],
    [90, 30, 0.5, 2],
  ];
  return (
    <div className="floaties" aria-hidden="true">
      {motes.map(([x, y, d, s], i) => (
        <span key={i} className="mote" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s`, width: s * 2, height: s * 2 }} />
      ))}
      <span className="drift-petal" style={{ left: '30%', animationDelay: '0s' }} />
      <span className="drift-petal" style={{ left: '72%', animationDelay: '5s' }} />
      <span className="drift-petal" style={{ left: '52%', animationDelay: '9s' }} />
    </div>
  );
}

/** Fireflies drifting in slow loops and blinking. Positions are fixed per index (no hydration jitter). */
export function Fireflies({ count = 16 }: { count?: number }) {
  const rand = (i: number, k: number) => {
    // Rounded so the server and the browser produce identical numbers.
    const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return Math.round((v - Math.floor(v)) * 1000) / 1000;
  };
  return (
    <div className="fireflies" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="firefly"
          style={
            {
              left: `${5 + rand(i, 1) * 90}%`,
              top: `${30 + rand(i, 2) * 60}%`,
              '--x1': `${(rand(i, 3) - 0.5) * 160}px`,
              '--y1': `${(rand(i, 4) - 0.5) * 120}px`,
              '--x2': `${(rand(i, 5) - 0.5) * 200}px`,
              '--y2': `${(rand(i, 6) - 0.5) * 140}px`,
              '--x3': `${(rand(i, 7) - 0.5) * 140}px`,
              '--y3': `${(rand(i, 8) - 0.5) * 100}px`,
              '--dur': `${14 + rand(i, 9) * 12}s`,
              '--blink': `${2.2 + rand(i, 10) * 2.8}s`,
              animationDelay: `${-rand(i, 11) * 20}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Faint streaks of air that sweep across during a gust. */
export function WindStreaks() {
  return (
    <svg className="wind-streaks" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="#fff6e0" strokeLinecap="round">
        <path className="ws ws1" d="M-50 180C150 150 300 210 520 170S860 150 1060 190" strokeWidth="1.6" pathLength={1} />
        <path className="ws ws2" d="M-50 330C180 300 360 360 560 320S880 300 1060 340" strokeWidth="1.2" pathLength={1} />
        <path className="ws ws3" d="M-50 470C200 440 380 500 600 460S900 440 1060 480" strokeWidth="1.4" pathLength={1} />
      </g>
    </svg>
  );
}
