'use client';
/* The little post office, seen from your chair: a long table runs away from you toward a wide,
   rain-streaked window on a cherry-red wall. An empty chair waits at the far end. */
import { useRef, useState } from 'react';
import { ambient } from '@/lib/ambient';
import { WindowView } from './window-view';
import { Cats } from './cats';
import { VintageMailbox } from './mailbox';

export type OfficeObject = 'write' | 'openwhen' | 'mail' | 'mailbag';

/** An old leather-bound diary lying open: gilt-edged pages, a satin ribbon, a brass-buckled strap,
    a dated entry in faded ink, a pressed fern, a fountain pen and an ink bottle beside it. */
function Notebook() {
  const rules = [78, 92, 106, 120, 134, 148, 162, 176, 190];
  return (
    <svg viewBox="0 0 312 224" aria-hidden="true">
      <defs>
        <filter id="dy-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 .42  0 0 0 0 .32  0 0 0 0 .2  0 0 0 .2 0" result="g" />
          <feComposite in="g" in2="SourceGraphic" operator="in" result="gi" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="gi" />
          </feMerge>
        </filter>
        <filter id="dy-leather" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="3" seed="2" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 0" result="g" />
          <feComposite in="g" in2="SourceGraphic" operator="in" result="gi" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="gi" />
          </feMerge>
        </filter>
        <filter id="dy-soft">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <linearGradient id="dy-cover" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5a2a1c" />
          <stop offset=".6" stopColor="#43200f" />
          <stop offset="1" stopColor="#2c140a" />
        </linearGradient>
        <radialGradient id="dy-wear" cx=".2" cy=".2" r=".5">
          <stop offset="0" stopColor="#9a6a48" stopOpacity=".35" />
          <stop offset="1" stopColor="#9a6a48" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dy-left" x1="0" x2="1">
          <stop offset="0" stopColor="#e0cfaa" />
          <stop offset=".72" stopColor="#ecdfbf" />
          <stop offset="1" stopColor="#b29c73" />
        </linearGradient>
        <linearGradient id="dy-right" x1="0" x2="1">
          <stop offset="0" stopColor="#ad9670" />
          <stop offset=".25" stopColor="#ebdec0" />
          <stop offset="1" stopColor="#dccaa4" />
        </linearGradient>
        <radialGradient id="dy-fox" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#8a6a3a" stopOpacity=".28" />
          <stop offset="1" stopColor="#8a6a3a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dy-gilt" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e6c886" />
          <stop offset="1" stopColor="#9c7a3e" />
        </linearGradient>
        <linearGradient id="dy-brass" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f0d394" />
          <stop offset=".5" stopColor="#b8914f" />
          <stop offset="1" stopColor="#6e5023" />
        </linearGradient>
        <linearGradient id="dy-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#1b1416" />
          <stop offset=".35" stopColor="#3a2c30" />
          <stop offset=".5" stopColor="#6b5a5e" stopOpacity=".8" />
          <stop offset=".65" stopColor="#2a1f22" />
          <stop offset="1" stopColor="#120c0e" />
        </linearGradient>
      </defs>

      <ellipse cx="140" cy="212" rx="150" ry="12" fill="#0d0507" opacity=".6" filter="url(#dy-soft)" />

      {/* the leather cover, worn at the corners, with a tooled gilt border */}
      <g filter="url(#dy-leather)">
        <rect x="2" y="32" width="272" height="182" rx="7" fill="url(#dy-cover)" />
      </g>
      <rect x="2" y="32" width="272" height="182" rx="7" fill="url(#dy-wear)" />
      <rect x="7" y="37" width="262" height="172" rx="4" fill="none" stroke="#b8914f" strokeOpacity=".55" strokeWidth=".8" strokeDasharray="3 2" />
      {[
        [2, 32, 1, 1],
        [274, 32, -1, 1],
        [2, 214, 1, -1],
        [274, 214, -1, -1],
      ].map(([x, y, sx, sy], i) => (
        <path key={i} d={`M${x} ${y}h${14 * sx}l${-14 * sx} ${14 * sy}Z`} fill="url(#dy-brass)" opacity=".9" />
      ))}

      {/* the strap and brass buckle, hanging open off the right cover */}
      <path d="M274 142h26c6 0 8 4 8 9s-2 9-8 9h-26Z" fill="#3a1b10" />
      <path d="M276 145h22" stroke="#6a3a26" strokeWidth=".8" strokeDasharray="2 2" />
      <rect x="294" y="139" width="12" height="24" rx="2.5" fill="none" stroke="url(#dy-brass)" strokeWidth="3" />
      <path d="M300 141v20" stroke="url(#dy-brass)" strokeWidth="1.6" />

      {/* page block: thickness and gilt edges */}
      {[6, 4, 2].map((o) => (
        <g key={o} transform={`translate(0 ${o})`}>
          <path d="M14 44C50 40 100 38 136 46V204C100 198 50 198 14 202Z" fill="#cdb995" />
          <path d="M262 44C226 40 176 38 140 46V204C176 198 226 198 262 202Z" fill="#cdb995" />
        </g>
      ))}
      <path d="M14 202c36-4 86-4 122 2v6c-36-6-86-6-122-2Z" fill="url(#dy-gilt)" opacity=".8" />
      <path d="M262 202c-36-4-86-4-122 2v6c36-6 86-6 122-2Z" fill="url(#dy-gilt)" opacity=".8" />

      {/* the two pages */}
      <g filter="url(#dy-grain)">
        <path d="M14 44C50 40 100 38 136 46V204C100 198 50 198 14 202Z" fill="url(#dy-left)" />
        <path d="M262 44C226 40 176 38 140 46V204C176 198 226 198 262 202Z" fill="url(#dy-right)" />
      </g>
      <ellipse cx="40" cy="170" rx="26" ry="18" fill="url(#dy-fox)" />
      <ellipse cx="236" cy="66" rx="22" ry="16" fill="url(#dy-fox)" />
      <ellipse cx="190" cy="186" rx="14" ry="9" fill="url(#dy-fox)" />
      <path d="M137 46V204M139 46V204" stroke="#7d6646" strokeWidth="1" opacity=".7" />

      {/* faint ruled lines and a red margin */}
      <g stroke="#6a5a4a" strokeOpacity=".16" strokeWidth=".7" fill="none">
        {rules.map((y) => (
          <g key={y}>
            <path d={`M24 ${y}c34-3 74-3 106 1`} />
            <path d={`M146 ${y + 1}c34-4 74-4 108-1`} />
          </g>
        ))}
      </g>
      <path d="M32 60V196M164 60V196" stroke="#9c4a55" strokeOpacity=".22" strokeWidth=".7" />

      {/* a dated entry, in faded brown-black ink */}
      <g fontFamily="var(--font-script), 'Snell Roundhand', cursive" fill="#2e1f1c" opacity=".82">
        <text x="36" y="64" fontSize="11" opacity=".75">the 14th of October</text>
        <text x="36" y="89" fontSize="10.5">It rained all afternoon.</text>
        <text x="36" y="103" fontSize="10.5">I sat by the window and</text>
        <text x="36" y="117" fontSize="10.5">counted the letters</text>
        <text x="36" y="131" fontSize="10.5">I never sent.</text>
        <text x="168" y="66" fontSize="11" opacity=".75">Sunday</text>
        <text x="168" y="90" fontSize="10.5">Perhaps a stranger</text>
        <text x="168" y="104" fontSize="10.5">will write back.</text>
        <text x="168" y="118" fontSize="10.5">Perhaps that is</text>
        <text x="168" y="132" fontSize="10.5">the whole point.</text>
      </g>
      <path d="M40 146c14-3 30 2 44-2" stroke="#2e1f1c" strokeOpacity=".45" strokeWidth=".8" fill="none" />

      {/* a pressed fern on the left page */}
      <g transform="translate(70 186) rotate(-62)" opacity=".7">
        <path d="M0 0c10-2 30-4 52-2" stroke="#6b6a44" strokeWidth="1.1" fill="none" />
        {[8, 16, 24, 32, 40, 47].map((x, i) => (
          <g key={x}>
            <path d={`M${x} ${-0.4 - i * 0.05}c2-5 5-7 8-7-1 4-4 6-8 7Z`} fill="#7c7a52" />
            <path d={`M${x} 0c2 5 5 7 8 7-1-4-4-6-8-7Z`} fill="#6f6d48" />
          </g>
        ))}
      </g>

      {/* satin ribbon bookmark */}
      <path d="M135 46v160c0 6-2 12-8 16l5-.5 2 4 2-6c2-4 3-9 3-14V46Z" fill="#6e1f2b" />
      <path d="M136.2 48v156" stroke="#a03a48" strokeWidth=".6" opacity=".7" />

    </svg>
  );
}

/** "Open when…": a little oak letter rack holding sealed envelopes, each with its own wax seal. */
function OpenWhenTin() {
  const env: { x: number; y: number; r: number; paper: string; seal: string; row: number }[] = [
    { x: 58, y: 66, r: -8, paper: '#e6d6b4', seal: '#6e1f2b', row: 0 },
    { x: 96, y: 60, r: 3, paper: '#d9c29a', seal: '#2f4a3a', row: 0 },
    { x: 136, y: 64, r: 9, paper: '#ecdfc4', seal: '#2a3550', row: 0 },
    { x: 76, y: 92, r: -4, paper: '#cfb68c', seal: '#8a5a1e', row: 1 },
    { x: 118, y: 88, r: 6, paper: '#e9dcbf', seal: '#6e1f2b', row: 1 },
    { x: 158, y: 94, r: 12, paper: '#d4bd95', seal: '#3a2a44', row: 1 },
  ];
  const envelope = (e: (typeof env)[number], i: number) => (
    <g key={i} className="ow-env" transform={`translate(${e.x} ${e.y}) rotate(${e.r})`} style={{ animationDelay: `${i * 0.25}s` }}>
      <rect x="-26" y="-34" width="52" height="64" rx="1.5" fill={e.paper} stroke="#0000002a" />
      <path d="M-26-34 0-12 26-34" fill="none" stroke="#00000030" strokeWidth="1.2" />
      <circle cy="-12" r="6" fill={e.seal} />
      <circle cy="-12" r="3.6" fill="none" stroke="#ffffff40" strokeWidth=".8" />
      <path d={`M-6-12 ${-2 + (i % 2)}-7M5-14l3 4`} stroke={e.seal} strokeWidth="2" strokeLinecap="round" />
      <text y="12" textAnchor="middle" fontFamily="var(--font-script), cursive" fontSize="8.6" fill="#3f2a30">
        open when…
      </text>
      <path d="M-16 18h32" stroke="#3f2a30" strokeOpacity=".3" strokeWidth=".6" />
    </g>
  );
  return (
    <svg viewBox="0 0 220 200" aria-hidden="true">
      <defs>
        <linearGradient id="ow-oak" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7a4a2c" />
          <stop offset="1" stopColor="#3a2014" />
        </linearGradient>
        <linearGradient id="ow-brass" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6a34" />
          <stop offset=".5" stopColor="#e6c886" />
          <stop offset="1" stopColor="#8a6a34" />
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="188" rx="100" ry="9" fill="#0d0507" opacity=".35" />
      {/* back divider */}
      <path d="M34 150V90c0-14 10-24 22-24h108c12 0 22 10 22 24v60Z" fill="url(#ow-oak)" opacity=".85" />
      {env.filter((e) => e.row === 0).map(envelope)}
      {/* middle divider */}
      <path d="M28 162v-46c0-12 9-20 20-20h124c11 0 20 8 20 20v46Z" fill="url(#ow-oak)" />
      <path d="M36 112c0-6 6-10 12-10h124c6 0 12 4 12 10" stroke="#a8764c" strokeOpacity=".5" fill="none" />
      {env.filter((e) => e.row === 1).map((e, i) => envelope(e, i + 3))}
      {/* front, with a brass label plate */}
      <path d="M20 182v-34c0-8 6-14 14-14h152c8 0 14 6 14 14v34Z" fill="url(#ow-oak)" />
      <path d="M26 146c0-4 4-7 8-7h152c4 0 8 3 8 7" stroke="#a8764c" strokeOpacity=".55" fill="none" />
      <rect x="14" y="178" width="192" height="10" rx="2" fill="#2e180e" />
      <rect x="66" y="150" width="88" height="24" rx="3" fill="url(#ow-brass)" />
      <rect x="69" y="153" width="82" height="18" rx="2" fill="none" stroke="#6a4f22" strokeOpacity=".6" />
      <text x="110" y="167" textAnchor="middle" fontFamily="var(--font-script), cursive" fontSize="15" fill="#3a2a16">
        open when…
      </text>
      <circle cx="72" cy="162" r="1.4" fill="#6a4f22" />
      <circle cx="148" cy="162" r="1.4" fill="#6a4f22" />
    </svg>
  );
}

/** Red tulips in a cut-glass vase, stems showing through the water. */
function TulipVase() {
  const tulips = [
    { x: 50, y: 22, r: 0, s: 1 },
    { x: 34, y: 34, r: -16, s: 0.95 },
    { x: 66, y: 30, r: 14, s: 0.95 },
    { x: 24, y: 54, r: -30, s: 0.88 },
    { x: 78, y: 50, r: 28, s: 0.9 },
    { x: 42, y: 12, r: -6, s: 0.92 },
    { x: 60, y: 10, r: 8, s: 0.9 },
  ];
  return (
    <svg viewBox="0 0 100 220" aria-hidden="true">
      <defs>
        <linearGradient id="tv-red" x1="0" x2="1">
          <stop offset="0" stopColor="#6e0f1c" />
          <stop offset=".45" stopColor="#c21f33" />
          <stop offset=".7" stopColor="#a3172a" />
          <stop offset="1" stopColor="#5a0c17" />
        </linearGradient>
        <linearGradient id="tv-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#b9c8cc" stopOpacity=".35" />
          <stop offset=".25" stopColor="#ffffff" stopOpacity=".55" />
          <stop offset=".55" stopColor="#c9d6da" stopOpacity=".18" />
          <stop offset=".8" stopColor="#ffffff" stopOpacity=".35" />
          <stop offset="1" stopColor="#8fa2a8" stopOpacity=".4" />
        </linearGradient>
        <linearGradient id="tv-leaf" x1="0" x2="1">
          <stop offset="0" stopColor="#3e5a34" />
          <stop offset="1" stopColor="#6a8a58" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="214" rx="26" ry="4" fill="#050203" opacity=".5" />
      <g className="tulip-sway" style={{ transformOrigin: '50px 150px' }}>
        {/* stems and leaves */}
        {tulips.map((t, i) => (
          <path key={'s' + i} d={`M${50 + (t.x - 50) * 0.12} 196Q${50 + (t.x - 50) * 0.4} 120 ${t.x} ${t.y + 14}`} stroke="#4a6a3a" strokeWidth="2.2" fill="none" />
        ))}
        <path d="M44 160C30 140 22 116 26 96 36 116 44 136 48 158Z" fill="url(#tv-leaf)" />
        <path d="M56 160C70 138 80 118 76 98 66 116 56 136 52 158Z" fill="url(#tv-leaf)" />
        <path d="M48 150C44 126 46 106 54 90 56 112 54 132 51 150Z" fill="#4e6e40" />
        {/* the tulip heads */}
        {tulips.map((t, i) => (
          <g key={'t' + i} transform={`translate(${t.x} ${t.y}) rotate(${t.r}) scale(${t.s})`}>
            <path d="M-9 2C-11-8-7-17 0-19 7-17 11-8 9 2 5 6-5 6-9 2Z" fill="url(#tv-red)" />
            <path d="M-9 2C-10-6-8-13-3-17-2-10-3-3-1 4Z" fill="#d7354a" opacity=".55" />
            <path d="M0-19C2-12 2-4 0 4" stroke="#5a0c17" strokeOpacity=".45" strokeWidth=".8" fill="none" />
            <path d="M4-16C7-10 7-3 5 3" stroke="#ff8a96" strokeOpacity=".35" strokeWidth=".8" fill="none" />
          </g>
        ))}
      </g>
      {/* cut-glass vase with water */}
      <path d="M30 150C26 166 26 190 34 206H66C74 190 74 166 70 150Z" fill="#c9d6da" opacity=".18" />
      <path d="M31 170C29 182 30 196 35 204H65C70 196 71 182 69 170Z" fill="#9fb6bc" opacity=".25" />
      <path d="M30 150C26 166 26 190 34 206H66C74 190 74 166 70 150Z" fill="url(#tv-glass)" />
      <path d="M38 150 36 206M50 150v56M62 150l2 56" stroke="#ffffff" strokeOpacity=".22" />
      <path d="M28 172h44M29 190h42" stroke="#ffffff" strokeOpacity=".18" />
      <ellipse cx="50" cy="150" rx="21" ry="4" fill="none" stroke="#e9f0f2" strokeOpacity=".7" strokeWidth="1.4" />
      <rect x="32" y="204" width="36" height="6" rx="2" fill="#c9d6da" opacity=".5" />
    </svg>
  );
}

/** A cut-glass inkwell with its brass lid open, and a dip pen standing in it. */
function PenAndInk() {
  return (
    <svg viewBox="0 0 80 130" aria-hidden="true">
      <defs>
        <linearGradient id="pi-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#1a1820" />
          <stop offset=".22" stopColor="#5a5866" />
          <stop offset=".35" stopColor="#e9eef2" stopOpacity=".7" />
          <stop offset=".5" stopColor="#2a2833" />
          <stop offset=".78" stopColor="#6a6878" />
          <stop offset="1" stopColor="#15131a" />
        </linearGradient>
        <linearGradient id="pi-brass" x1="0" x2="1">
          <stop offset="0" stopColor="#7a5a24" />
          <stop offset=".5" stopColor="#f0d394" />
          <stop offset="1" stopColor="#7a5a24" />
        </linearGradient>
        <linearGradient id="pi-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#2a1208" />
          <stop offset=".5" stopColor="#6a3418" />
          <stop offset="1" stopColor="#2a1208" />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="122" rx="30" ry="5" fill="#0d0507" opacity=".5" />
      {/* the dip pen, its nib in the ink */}
      <g transform="rotate(16 40 74)">
        <rect x="37.5" y="2" width="5" height="66" rx="2.5" fill="url(#pi-wood)" />
        <rect x="37" y="56" width="6" height="10" rx="1" fill="url(#pi-brass)" />
        <path d="M38.5 66h3l-1.5 10Z" fill="#9a9aa4" />
      </g>
      {/* cut-glass body */}
      <path d="M14 78L66 78L62 118L18 118Z" fill="url(#pi-glass)" />
      <path d="M18 92L62 92L60 116L20 116Z" fill="#141a33" opacity=".75" />
      <path d="M14 78L18 118M26 78l2 40M40 78v40M54 78l-2 40M66 78l-4 40" stroke="#ffffff" strokeOpacity=".16" />
      <path d="M16 98h48M17 108h46" stroke="#ffffff" strokeOpacity=".1" />
      {/* neck, collar and the open hinged lid */}
      <rect x="29" y="68" width="22" height="11" fill="url(#pi-glass)" opacity=".9" />
      <rect x="27" y="65" width="26" height="5" rx="1" fill="url(#pi-brass)" />
      <path d="M27 66 17 50l7-3 10 18Z" fill="url(#pi-brass)" />
      <path d="M19 49c2-1 4-2 6-2" stroke="#fff1c4" strokeOpacity=".7" strokeWidth="1" />
    </svg>
  );
}

/** A tall parlour palm in a brass jardinière. */
function ParlourPalm() {
  const fronds = [-70, -48, -28, -10, 8, 26, 46, 66, -84, 82];
  return (
    <svg viewBox="0 0 140 240" aria-hidden="true">
      <defs>
        <linearGradient id="pp-pot" x1="0" x2="1">
          <stop offset="0" stopColor="#5a4420" />
          <stop offset=".45" stopColor="#d8b46a" />
          <stop offset=".7" stopColor="#9c7a3c" />
          <stop offset="1" stopColor="#4a3818" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="234" rx="40" ry="5" fill="#050203" opacity=".55" />
      <g className="plant-sway" style={{ transformOrigin: '70px 176px' }}>
        {fronds.map((a, i) => {
          const len = 92 - Math.abs(a) * 0.3 + (i % 3) * 8;
          const rad = ((a - 90) * Math.PI) / 180;
          const ex = 70 + Math.cos(rad) * len;
          const ey = 176 + Math.sin(rad) * len + Math.abs(a) * 0.5;
          const cx = 70 + Math.cos(rad) * len * 0.5;
          const cy = 176 + Math.sin(rad) * len * 0.6 - 18;
          const leaves = Array.from({ length: 11 }, (_, k) => {
            const u = 0.25 + k * 0.07;
            const px = (1 - u) * (1 - u) * 70 + 2 * (1 - u) * u * cx + u * u * ex;
            const py = (1 - u) * (1 - u) * 176 + 2 * (1 - u) * u * cy + u * u * ey;
            const l = 16 - k * 0.8;
            return `M${px.toFixed(1)} ${py.toFixed(1)}l${(-l * 0.6).toFixed(1)} ${(l * 0.75).toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}l${(l * 0.6).toFixed(1)} ${(l * 0.75).toFixed(1)}`;
          }).join('');
          return (
            <g key={i} className="frond" style={{ animationDelay: `${-i * 0.4}s`, transformOrigin: '70px 176px' }}>
              <path d={`M70 176Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`} stroke="#3f5a2c" strokeWidth="1.6" fill="none" />
              <path d={leaves} stroke={i % 2 ? '#2f4a24' : '#3e5c2e'} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </g>
          );
        })}
      </g>
      <path d="M36 176h68l-8 56H44Z" fill="url(#pp-pot)" />
      <rect x="32" y="170" width="76" height="10" rx="3" fill="url(#pp-pot)" />
      <path d="M40 196h60M42 214h56" stroke="#4a3818" strokeOpacity=".6" strokeWidth="2" />
      <g fill="#4a3818" opacity=".45">
        <circle cx="56" cy="205" r="3" />
        <circle cx="70" cy="205" r="3" />
        <circle cx="84" cy="205" r="3" />
      </g>
    </svg>
  );
}

/** A Boston fern spilling over the sides of its pot, on a tall wooden plant stand. */
function FernStand() {
  const fronds = Array.from({ length: 16 }, (_, i) => i);
  return (
    <svg viewBox="0 0 140 240" aria-hidden="true">
      <defs>
        <linearGradient id="fs-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#2a140a" />
          <stop offset=".5" stopColor="#5a3018" />
          <stop offset="1" stopColor="#2a140a" />
        </linearGradient>
        <linearGradient id="fs-pot" x1="0" x2="1">
          <stop offset="0" stopColor="#6a2a1c" />
          <stop offset=".45" stopColor="#b8644a" />
          <stop offset="1" stopColor="#5a2216" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="236" rx="36" ry="4" fill="#050203" opacity=".55" />
      {/* the stand */}
      <path d="M44 120l-14 114M96 120l14 114M70 120v114" stroke="url(#fs-wood)" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="70" cy="190" rx="30" ry="5" fill="none" stroke="#4a2614" strokeWidth="3" />
      <ellipse cx="70" cy="120" rx="34" ry="7" fill="#4a2614" />
      {/* pot */}
      <path d="M46 92h48l-6 28H52Z" fill="url(#fs-pot)" />
      <rect x="43" y="88" width="54" height="8" rx="2" fill="url(#fs-pot)" />
      {/* fronds arching up and spilling down */}
      <g className="plant-sway" style={{ transformOrigin: '70px 90px' }}>
        {fronds.map((i) => {
          const side = i % 2 ? 1 : -1;
          const spread = (i / fronds.length) * 1.0 + 0.15;
          const ex = 70 + side * (22 + spread * 40);
          const ey = 92 + 30 + spread * 70 - (i < 4 ? 70 : 0);
          const cx = 70 + side * (10 + spread * 30);
          const cy = 92 - 30 - spread * 10;
          return (
            <g key={i} className="frond" style={{ animationDelay: `${-i * 0.33}s`, transformOrigin: '70px 92px' }}>
              <path
                d={`M70 92Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                stroke={['#3e5c2e', '#4a6a34', '#33502a'][i % 3]}
                strokeWidth="7"
                strokeDasharray="2.4 1.6"
                fill="none"
                strokeLinecap="round"
              />
              <path d={`M70 92Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`} stroke="#2a3f1f" strokeWidth="1" fill="none" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** A little clay pot of red geraniums for the windowsill. */
function SillGeranium() {
  return (
    <svg viewBox="0 0 70 70" aria-hidden="true">
      <ellipse cx="35" cy="66" rx="18" ry="2.5" fill="#050203" opacity=".5" />
      <g className="plant-sway" style={{ transformOrigin: '35px 46px' }}>
        {[
          [18, 34, 9],
          [30, 30, 10],
          [44, 33, 9],
          [24, 22, 8],
          [40, 22, 8],
          [52, 40, 7],
          [14, 42, 7],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#3e5c2e' : '#4a6a34'} />
        ))}
        {[
          [26, 14],
          [42, 12],
          [34, 8],
        ].map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x} ${y + 4}Q${x + 1} ${y + 14} ${35} 44`} stroke="#3e5c2e" strokeWidth="1.2" fill="none" />
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 3} cy={y + Math.sin((a * Math.PI) / 180) * 3} r="2.6" fill={i === 1 ? '#a3182a' : '#c42a3c'} />
            ))}
          </g>
        ))}
      </g>
      <path d="M20 46h30l-4 20H24Z" fill="#a8583e" />
      <rect x="18" y="43" width="34" height="5" rx="1.5" fill="#b8644a" />
    </svg>
  );
}

function Candle() {
  return (
    <svg viewBox="0 0 90 160" aria-hidden="true">
      <defs>
        <radialGradient id="candle-glow">
          <stop offset="0" stopColor="#ffe2a6" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffe2a6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="lantern-glow" cx="45" cy="40" r="44" fill="url(#candle-glow)" />
      <path className="flame" d="M45 18c7 10 8 18 0 26-8-8-7-16 0-26Z" fill="#ffcf72" />
      <path className="flame" d="M45 28c3 5 3 9 0 12-3-3-3-7 0-12Z" fill="#fff4d4" />
      <path d="M45 44v6" stroke="#2c2522" strokeWidth="2" />
      <path d="M33 50h24v70H33Z" fill="#efe3cc" />
      <path d="M33 56c4 4 6 10 4 16" stroke="#e2d2b2" strokeWidth="3" fill="none" />
      <path d="M14 130h62l-6 10H20Z" fill="#b8975e" />
      <ellipse cx="45" cy="128" rx="20" ry="6" fill="#a3834f" />
      <path d="M76 132c10 0 10 12 0 12" stroke="#b8975e" strokeWidth="4" fill="none" />
    </svg>
  );
}

/** A tall sash window: a rainy dusk garden beyond, drops running down the glass, velvet curtains. */
function RainWindow() {
  const r = (i: number, k: number) => {
    const v = Math.sin(i * 91.7 + k * 13.3) * 9301.17;
    return Math.round((v - Math.floor(v)) * 1000) / 1000;
  };
  return (
    <div className="rw rw-wide">
      <div className="rw-frame">
        <div className="rw-sky" />
        <svg className="rw-garden" viewBox="0 0 600 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path d="M0 120c80-20 150-14 230-26s160-10 240-24 100-4 130 0v150H0Z" fill="#5c6352" opacity=".75" />
          <path d="M0 160c120-22 240-8 340-24s180-6 260-12v96H0Z" fill="#434a3c" />
          <path d="M60 170c6-50 0-90 8-130" stroke="#2f3529" strokeWidth="5" fill="none" />
          <ellipse cx="68" cy="56" rx="54" ry="38" fill="#394132" opacity=".9" />
          <ellipse cx="520" cy="80" rx="46" ry="32" fill="#3c4434" opacity=".85" />
          <path d="M520 180c2-40 0-70 4-100" stroke="#2f3529" strokeWidth="4" fill="none" />
          <rect x="300" y="104" width="6" height="52" fill="#2a2724" />
          <circle cx="303" cy="100" r="7" fill="#ffd98f" opacity=".95" />
          <circle cx="303" cy="100" r="26" fill="#ffd98f" opacity=".16" />
          <path d="M150 196c60-6 120-4 200 2" stroke="#8a8f84" strokeWidth="3" opacity=".35" fill="none" />
        </svg>
        <div className="rw-rain rw-rain-far" />
        <div className="rw-rain rw-rain-near" />
        <div className="rw-fog" />
        <div className="rw-drops">
          {Array.from({ length: 22 }).map((_, i) => (
            <span
              key={i}
              style={
                {
                  left: `${2 + r(i, 1) * 96}%`,
                  '--d': `${4 + r(i, 2) * 6}s`,
                  '--delay': `${-r(i, 3) * 10}s`,
                  '--s': 0.6 + r(i, 4) * 0.8,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <div className="rw-mullions" />
        <div className="rw-glass" />
      </div>
      <div className="rw-sill" />
      <div className="rw-curtain rw-curtain-l" />
      <div className="rw-curtain rw-curtain-r" />
      <div className="rw-pelmet" />
    </div>
  );
}

/** The empty chair at the far end of the table: the pen pal's seat. */
function FarChair() {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true">
      <defs>
        <linearGradient id="chair-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#2a1712" />
          <stop offset=".45" stopColor="#4a2a20" />
          <stop offset="1" stopColor="#24140f" />
        </linearGradient>
        <radialGradient id="chair-velvet" cx=".45" cy=".35" r=".8">
          <stop offset="0" stopColor="#7a2430" />
          <stop offset="1" stopColor="#3e0f18" />
        </radialGradient>
      </defs>
      {/* balloon back */}
      <path d="M40 230V120C40 50 66 14 100 14s60 36 60 106v110h-14V122c0-58-20-92-46-92s-46 34-46 92v108Z" fill="url(#chair-wood)" />
      <path d="M58 200V124c0-46 18-76 42-76s42 30 42 76v76Z" fill="url(#chair-velvet)" />
      <path d="M100 52v148M76 70c-6 30-6 80-4 128M124 70c6 30 6 80 4 128" stroke="#2a0b12" strokeOpacity=".35" strokeWidth="1.5" />
      <circle cx="100" cy="14" r="7" fill="#4a2a20" />
      <path d="M86 20c4-8 24-8 28 0" stroke="#b8975e" strokeOpacity=".4" strokeWidth="2" fill="none" />
    </svg>
  );
}

/** A tall brass candlestick for the far end of the table. */
/** The single candle on the table: brush or tap it and the flame flares and throws sparks. */
function TouchCandle({ side }: { side: 'l' | 'r' }) {
  const [spark, setSpark] = useState(0);
  const last = useRef(0);
  const flare = () => {
    const now = Date.now();
    if (now - last.current < 700) return;
    last.current = now;
    setSpark((n) => n + 1);
    ambient().crackle();
  };
  return (
    <button
      type="button"
      className={`po-cs po-cs-${side} po-candle` + (spark ? ' is-sparking' : '')}
      onPointerEnter={(e) => e.pointerType === 'mouse' && flare()}
      onClick={flare}
      aria-label={`The ${side === 'l' ? 'left' : 'right'} candle`}
    >
      <Candlestick />
      {spark > 0 && (
        <span className="cs-sparks" key={spark} aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              style={
                {
                  '--dx': `${Math.round((Math.sin(i * 7.7 + spark) * 0.5) * 60)}px`,
                  '--dy': `${-30 - Math.round(Math.abs(Math.cos(i * 3.1 + spark)) * 50)}px`,
                  '--d': `${(i % 6) * 0.04}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      )}
    </button>
  );
}

function Candlestick() {
  return (
    <svg viewBox="0 0 60 200" aria-hidden="true">
      <defs>
        <radialGradient id="cs-glow">
          <stop offset="0" stopColor="#ffdc9c" stopOpacity=".8" />
          <stop offset="1" stopColor="#ffdc9c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="lantern-glow" cx="30" cy="30" r="30" fill="url(#cs-glow)" />
      <g className="cs-flame">
        <path className="flame" d="M30 12c5 8 6 14 0 20-6-6-5-12 0-20Z" fill="#ffc861" />
        <path d="M30 20c2 4 2.5 7 0 10-2.5-3-2-6 0-10Z" fill="#fff4d4" />
      </g>
      <rect x="25" y="34" width="10" height="56" rx="1.5" fill="#efe3cc" />
      <path d="M18 90h24l-4 8H22Z" fill="#b8975e" />
      <path d="M27 98h6v60h-6Z" fill="#9c7b45" />
      <ellipse cx="30" cy="120" rx="8" ry="4" fill="#b8975e" />
      <path d="M12 192c4-16 10-26 18-34 8 8 14 18 18 34Z" fill="#a3834f" />
    </svg>
  );
}


/** A bone-china teacup with a gold rim and painted roses, and a bundle of old letters tied with twine. */
function TeaAndLetters() {
  return (
    <svg viewBox="0 0 300 190" aria-hidden="true">
      <defs>
        <filter id="tl-soft">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="tl-steam">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id="tl-paper" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="9" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 .45  0 0 0 0 .34  0 0 0 0 .2  0 0 0 .22 0" result="g" />
          <feComposite in="g" in2="SourceGraphic" operator="in" result="gi" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="gi" />
          </feMerge>
        </filter>
        <linearGradient id="tl-cup" x1="0" x2="1">
          <stop offset="0" stopColor="#bdb3a3" />
          <stop offset=".3" stopColor="#f4efe6" />
          <stop offset=".55" stopColor="#fbf8f2" />
          <stop offset="1" stopColor="#a99f90" />
        </linearGradient>
        <linearGradient id="tl-tea" x1="0" x2="1">
          <stop offset="0" stopColor="#7a3a12" />
          <stop offset=".3" stopColor="#c9792e" />
          <stop offset=".7" stopColor="#a55a1e" />
          <stop offset="1" stopColor="#5a2a0c" />
        </linearGradient>
        <linearGradient id="tl-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#d9e2e6" stopOpacity=".35" />
          <stop offset=".2" stopColor="#ffffff" stopOpacity=".55" />
          <stop offset=".6" stopColor="#d9e2e6" stopOpacity=".2" />
          <stop offset="1" stopColor="#9fb0b8" stopOpacity=".4" />
        </linearGradient>
        <linearGradient id="tl-silver" x1="0" x2="1">
          <stop offset="0" stopColor="#8a857c" />
          <stop offset=".25" stopColor="#e9e6df" />
          <stop offset=".5" stopColor="#b9b4aa" />
          <stop offset=".75" stopColor="#f2efe8" />
          <stop offset="1" stopColor="#77726a" />
        </linearGradient>
        <linearGradient id="tl-saucer" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f6f1e8" />
          <stop offset="1" stopColor="#b5ab9b" />
        </linearGradient>
        <linearGradient id="tl-env" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#e8dbbd" />
          <stop offset="1" stopColor="#c9b590" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="176" rx="148" ry="13" fill="#0d0507" opacity=".55" filter="url(#tl-soft)" />

      {/* bundle of letters */}
      <g transform="rotate(-9 80 130)" filter="url(#tl-paper)">
        <rect x="12" y="106" width="134" height="58" rx="1.5" fill="#cdb995" />
        <rect x="6" y="98" width="134" height="58" rx="1.5" fill="#dccaa6" />
        <rect x="0" y="90" width="134" height="58" rx="1.5" fill="url(#tl-env)" />
      </g>
      <g transform="rotate(-9 80 130)">
        <path d="M0 90 67 122 134 90" fill="none" stroke="#7a6446" strokeOpacity=".35" />
        <text x="30" y="132" fontFamily="var(--font-script), cursive" fontSize="11" fill="#2b1d22" opacity=".75">
          to whoever finds this
        </text>
        <text x="44" y="144" fontFamily="var(--font-script), cursive" fontSize="9" fill="#2b1d22" opacity=".6">
          No. 10, the lane with lilies
        </text>
        <rect x="108" y="96" width="18" height="22" fill="#8a3c48" opacity=".75" />
        <rect x="110" y="98" width="14" height="18" fill="none" stroke="#efe3cc" strokeOpacity=".6" strokeDasharray="1.5 1.5" />
        <circle cx="104" cy="110" r="11" fill="none" stroke="#3a2a2a" strokeOpacity=".35" />
        {/* twine */}
        <path d="M52 86v66M0 118h134" stroke="#a88f62" strokeWidth="2.2" />
        <path d="M52 118c-12-12-24-8-16 2M52 118c14-12 24-8 16 2M52 118l-10 16M52 118l8 18" stroke="#a88f62" strokeWidth="2" fill="none" />
        {/* wax seal */}
        <circle cx="52" cy="118" r="6.5" fill="#6e1f2b" />
        <circle cx="52" cy="118" r="4" fill="none" stroke="#a65763" strokeOpacity=".6" />
      </g>

      {/* a tea glass in an ornate silver holder, with lemon and a twisted spoon */}
      <ellipse cx="222" cy="170" rx="40" ry="7" fill="#0d0507" opacity=".45" filter="url(#tl-soft)" />
      {/* the glass, above the holder */}
      <path d="M194 72h56l-3 44h-50Z" fill="url(#tl-glass)" />
      <path d="M196 86h52l-2.4 30h-47.2Z" fill="url(#tl-tea)" opacity=".92" />
      <ellipse cx="222" cy="86" rx="26" ry="4" fill="#c9792e" opacity=".8" />
      {/* a slice of lemon floating */}
      <g transform="translate(232 85)">
        <ellipse rx="11" ry="3" fill="#f2d35a" />
        <ellipse rx="9" ry="2.2" fill="#f7e48e" />
        <path d="M-8 0h16M0 -2v4M-5-1.6l10 3.2M-5 1.6l10-3.2" stroke="#e8c447" strokeWidth=".6" />
      </g>
      {/* twisted silver spoon */}
      <path d="M206 44l20 70" stroke="#c9c5bd" strokeWidth="3" strokeLinecap="round" />
      <path d="M206 44l20 70" stroke="#7f7a72" strokeWidth="3" strokeDasharray="1.5 2.5" strokeLinecap="round" />
      <circle cx="205" cy="41" r="3.6" fill="#d8d4cc" stroke="#8a857c" strokeWidth=".8" />
      <ellipse cx="222" cy="72" rx="28" ry="4.2" fill="none" stroke="#f4f1ea" strokeOpacity=".75" strokeWidth="1.4" />
      <path d="M198 76c0 12 1 28 2 38" stroke="#ffffff" strokeOpacity=".35" strokeWidth="2.4" strokeLinecap="round" />
      {/* the silver holder: openwork lattice, a beaded rim and a scrolled handle */}
      <path d="M190 112h64l-4 50c-1 5-8 8-28 8s-27-3-28-8Z" fill="url(#tl-silver)" />
      <g fill="#5a2a14" opacity=".85">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g key={i}>
            <path d={`M${197 + i * 8} 126l3.2 6-3.2 6-3.2-6Z`} />
            <circle cx={201 + i * 8} cy={147} r="2.1" />
          </g>
        ))}
      </g>
      <path d="M192 124h60M193 141h58M195 154h54" stroke="#7f7a72" strokeWidth="1" opacity=".8" />
      <g fill="#ece8df">
        {Array.from({ length: 16 }, (_, i) => (
          <circle key={i} cx={191 + i * 4.2} cy="113.5" r="1.5" />
        ))}
      </g>
      <ellipse cx="222" cy="168" rx="34" ry="5" fill="url(#tl-silver)" />
      <path d="M190 166c10 4 54 4 64 0" stroke="#7f7a72" strokeWidth="1" fill="none" />
      <path d="M253 118c22-3 28 22 8 36" stroke="url(#tl-silver)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M256 124c10 0 12 10 6 14-4 3-8 0-6-4" stroke="#8a857c" strokeWidth="1.4" fill="none" />
      {/* soft steam */}
      <g className="steam" filter="url(#tl-steam)" stroke="#f6efe4" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".32">
        <path d="M214 66c-10-12 8-20-2-34s8-20 2-30" />
        <path d="M232 64c-8-12 10-18 0-30" />
      </g>
    </svg>
  );
}

function Tag({ children, color = '#efe3cc' }: { children: React.ReactNode; color?: string }) {
  return (
    <span className="po-tag" style={{ ['--tag' as string]: color }}>
      {children}
    </span>
  );
}

export function PostOffice({ onOpen, unread }: { onOpen: (o: OfficeObject) => void; unread: number }) {
  const [looking, setLooking] = useState(false);
  return (
    <div className="office room">
      <div className="room-wall" aria-hidden="true" />
      <div className="room-stage">
        <h1 className="po-sign">
          <span className="po-sign-small">the little</span>
          Post Office
        </h1>

        <div className="po-rules">
          <p className="po-rules-title">House rules</p>
          <ol>
            <li>No personal bonding.</li>
            <li>No small talk.</li>
            <li>No expectations.</li>
          </ol>
        </div>

        <button type="button" className="po-window po-look" onClick={() => setLooking(true)} aria-label="Look out of the window">
          <RainWindow />
          <span className="po-sill-plant" aria-hidden="true">
            <SillGeranium />
          </span>
          <span className="po-look-hint" aria-hidden="true">
            look outside
          </span>
        </button>

        <button className="po-obj po-mail" onClick={() => onOpen('mail')} aria-label={`Your mail${unread ? `, ${unread} new` : ''}`}>
          <VintageMailbox peek={unread > 0} badge={unread > 0 ? unread : undefined} />
          <Tag>Your mail{unread ? ' ✉' : ''}</Tag>
        </button>

        <div className="po-decor po-plant po-palm" aria-hidden="true">
          <ParlourPalm />
        </div>
        <div className="po-decor po-plant po-fern" aria-hidden="true">
          <FernStand />
        </div>

        {/* the floorboards between the far wall and the table, with an old rug */}
        <div className="po-floor" aria-hidden="true">
          <div className="po-floor-plane">
            <div className="po-rug" />
          </div>
        </div>

        <div className="po-decor po-chair" aria-hidden="true">
          <FarChair />
        </div>

        {/* the long table, in true perspective, running away from you toward the window */}
        <div className="po-table" aria-hidden="true">
          <div className="po-table-plane">
            <div className="po-runner" />
          </div>
        </div>
        <div className="po-window-light" aria-hidden="true" />

        <TouchCandle side="l" />
        <TouchCandle side="r" />

        <button className="po-obj po-openwhen" onClick={() => onOpen('openwhen')}>
          <OpenWhenTin />
          <Tag>Open when…</Tag>
        </button>


        <div className="po-decor po-vase" aria-hidden="true">
          <TulipVase />
        </div>

        <div className="po-decor po-ink" aria-hidden="true">
          <PenAndInk />
        </div>

        <button className="po-obj po-write" onClick={() => onOpen('write')}>
          <Notebook />
          <Tag>Write me a letter</Tag>
        </button>

        <button className="po-obj po-tea" onClick={() => onOpen('mailbag')}>
          <TeaAndLetters />
          <Tag>Letters from strangers</Tag>
        </button>

        <Cats />

      </div>
      <div className="film" aria-hidden="true" />
      {looking && <WindowView onClose={() => setLooking(false)} />}
    </div>
  );
}
