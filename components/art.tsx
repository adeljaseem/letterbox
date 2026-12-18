/* Hand-drawn style illustrations, all original inline SVG. Decorative unless noted. */
import type { CSSProperties, ReactNode } from 'react';

const C = {
  paper: '#E8D9CB',
  rose: '#B77B83',
  pink: '#D9A6A6',
  wine: '#6A454D',
  blue: '#65778B',
  sage: '#A6A18A',
  mustard: '#D4AF72',
  cream: '#F7EFE5',
};
type P = { className?: string; style?: CSSProperties };

/** Site logo: a little postage stamp with an envelope inside. */
export function LogoStamp({ className = '' }: P) {
  return (
    <span className={'stamp stamp-sm ' + className} aria-hidden="true">
      <svg viewBox="0 0 48 40" width="40" height="34">
        <rect x="4" y="8" width="40" height="26" rx="3" fill={C.cream} stroke={C.wine} strokeWidth="2.4" />
        <path d="M5 10 24 24 43 10" fill="none" stroke={C.wine} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M30 4c3-3 7 1 4 4l-4 4-4-4c-3-3 1-7 4-4Z" fill={C.rose} />
      </svg>
    </span>
  );
}

export function Stamp({ children, color = C.pink, className = '', style }: P & { children: ReactNode; color?: string }) {
  return (
    <span className={'stamp ' + className} style={{ ...style, ['--stamp' as string]: color }} aria-hidden="true">
      {children}
    </span>
  );
}

/** Stamp artwork pieces */
export function StampArt({ kind }: { kind: 'bird' | 'flower' | 'moon' | 'heart' }) {
  if (kind === 'bird')
    return (
      <svg viewBox="0 0 60 70">
        <rect width="60" height="70" fill={C.blue} />
        <circle cx="44" cy="16" r="7" fill={C.mustard} />
        <path d="M10 46c6-12 20-14 28-6 4-6 10-8 14-6-4 2-6 6-6 10-2 10-18 14-30 10Z" fill={C.cream} />
        <circle cx="40" cy="38" r="1.6" fill={C.wine} />
        <path d="M48 39l6 1-6 2" fill={C.mustard} />
        <path d="M0 60c15-6 30 6 60-2v12H0Z" fill={C.sage} />
        <text x="5" y="12" fontSize="9" fontFamily="var(--font-serif)" fill={C.cream}>
          12
        </text>
      </svg>
    );
  if (kind === 'flower')
    return (
      <svg viewBox="0 0 60 70">
        <rect width="60" height="70" fill={C.mustard} />
        <path d="M30 66V34" stroke={C.sage} strokeWidth="3" />
        <path d="M30 52c-8-2-12-8-12-12 6 0 12 4 12 12Z" fill={C.sage} />
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="30" cy="22" rx="6" ry="11" fill={C.pink} transform={`rotate(${a} 30 30)`} />
        ))}
        <circle cx="30" cy="30" r="5" fill={C.wine} />
        <text x="40" y="66" fontSize="9" fontFamily="var(--font-serif)" fill={C.wine}>
          5c
        </text>
      </svg>
    );
  if (kind === 'moon')
    return (
      <svg viewBox="0 0 60 70">
        <rect width="60" height="70" fill={C.wine} />
        <path d="M38 14a16 16 0 1 0 6 26 13 13 0 1 1-6-26Z" fill={C.mustard} />
        {[
          [12, 14],
          [48, 56],
          [16, 58],
          [50, 12],
        ].map(([x, y]) => (
          <path key={x} d={`M${x} ${y - 3}l1 2 3 1-3 1-1 2-1-2-3-1 3-1Z`} fill={C.cream} />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 60 70">
      <rect width="60" height="70" fill={C.pink} />
      <path d="M30 56C10 42 10 26 20 22c6-2 10 2 10 6 0-4 4-8 10-6 10 4 10 20-10 34Z" fill={C.wine} />
      <text x="6" y="64" fontSize="8" fontFamily="var(--font-hand)" fill={C.wine}>
        love
      </text>
    </svg>
  );
}

/** A circular postmark with wavy cancellation lines. */
export function Postmark({ className = '', style, label = 'BEAUTIFUL CHAOS' }: P & { label?: string }) {
  const id = 'pm' + label.length;
  return (
    <svg className={'postmark ' + className} style={style} viewBox="0 0 220 110" aria-hidden="true">
      <defs>
        <path id={id} d="M55 55m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" />
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="2.4">
        <circle cx="55" cy="55" r="48" />
        <circle cx="55" cy="55" r="28" />
        {[30, 46, 62, 78].map((y) => (
          <path key={y} d={`M110 ${y}c12-8 24 8 36 0s24 8 36 0 24 8 34 0`} />
        ))}
      </g>
      <text fontSize="10" letterSpacing="2" fill="currentColor" fontFamily="var(--font-sans)" fontWeight="700">
        <textPath href={`#${id}`}>{label} · 24/7 ·</textPath>
      </text>
      <text x="55" y="60" textAnchor="middle" fontSize="13" fill="currentColor" fontFamily="var(--font-serif)" fontWeight="700">
        ✉
      </text>
    </svg>
  );
}

export function Sticker({ kind, className = '', style }: P & { kind: 'star' | 'heart' | 'smile' | 'flower' | 'sparkle' }) {
  const body =
    kind === 'star' ? (
      <path d="M50 6l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 37l30-3Z" fill={C.mustard} />
    ) : kind === 'heart' ? (
      <path d="M50 88C14 62 8 36 24 24c11-8 22-2 26 8 4-10 15-16 26-8 16 12 10 38-26 64Z" fill={C.rose} />
    ) : kind === 'smile' ? (
      <>
        <circle cx="50" cy="50" r="40" fill={C.mustard} />
        <circle cx="37" cy="42" r="5" fill={C.wine} />
        <circle cx="63" cy="42" r="5" fill={C.wine} />
        <path d="M33 60c8 12 26 12 34 0" fill="none" stroke={C.wine} strokeWidth="5" strokeLinecap="round" />
      </>
    ) : kind === 'flower' ? (
      <>
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="50" cy="26" rx="13" ry="20" fill={C.pink} transform={`rotate(${a} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="13" fill={C.mustard} />
      </>
    ) : (
      <path d="M50 4c4 30 16 42 46 46-30 4-42 16-46 46-4-30-16-42-46-46 30-4 42-16 46-46Z" fill={C.blue} />
    );
  return (
    <svg className={'sticker ' + className} style={style} viewBox="0 0 100 100" aria-hidden="true">
      {body}
    </svg>
  );
}

export function PressedFlower({ className = '', style }: P) {
  return (
    <svg className={'pressed ' + className} style={style} viewBox="0 0 120 220" aria-hidden="true">
      <g opacity=".85">
        <path d="M62 214C58 160 64 110 56 58" stroke={C.sage} strokeWidth="3" fill="none" />
        <path d="M60 150c-22-6-34-22-34-36 18 2 32 14 34 36Z" fill={C.sage} />
        <path d="M60 120c20-8 32-24 30-38-18 4-30 18-30 38Z" fill={C.sage} opacity=".8" />
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="56" cy="30" rx="11" ry="20" fill={C.rose} opacity=".75" transform={`rotate(${a} 56 46)`} />
        ))}
        <circle cx="56" cy="46" r="8" fill={C.mustard} />
        <path d="M30 190c6-10 14-12 22-10" stroke={C.sage} strokeWidth="2" fill="none" />
      </g>
    </svg>
  );
}

/** Faded "photograph" scenes, illustrated (not real photos), with film grain via CSS. */
export function Scene({ kind }: { kind: 'sea' | 'window' | 'field' | 'tea' }) {
  if (kind === 'sea')
    return (
      <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">
        <rect width="200" height="160" fill={C.pink} />
        <rect y="70" width="200" height="90" fill={C.blue} />
        <circle cx="140" cy="66" r="24" fill={C.mustard} />
        <rect y="70" width="200" height="6" fill={C.cream} opacity=".5" />
        {[90, 104, 120, 138].map((y, i) => (
          <path key={y} d={`M${-10 + i * 8} ${y}c20-6 40 6 60 0s40 6 60 0 40 6 60 0 40 6 60 0`} stroke={C.cream} strokeWidth="2" fill="none" opacity=".55" />
        ))}
        <path d="M30 60c4-3 8-3 10 0M48 52c3-2 6-2 8 0" stroke={C.wine} strokeWidth="2" fill="none" />
      </svg>
    );
  if (kind === 'window')
    return (
      <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">
        <rect width="200" height="160" fill={C.wine} />
        <rect x="40" y="16" width="120" height="128" fill={C.blue} />
        <path d="M100 16v128M40 80h120" stroke={C.paper} strokeWidth="6" />
        <rect x="40" y="16" width="120" height="128" fill="none" stroke={C.paper} strokeWidth="8" />
        {Array.from({ length: 22 }).map((_, i) => (
          <path key={i} d={`M${48 + ((i * 37) % 108)} ${22 + ((i * 53) % 110)}l-3 10`} stroke={C.cream} strokeWidth="1.6" opacity=".7" />
        ))}
        <path d="M58 152c0-14 10-20 16-20h52c6 0 16 6 16 20" fill={C.mustard} />
        <path d="M86 132c0-12 28-12 28 0" fill={C.sage} />
      </svg>
    );
  if (kind === 'field')
    return (
      <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">
        <rect width="200" height="160" fill={C.cream} />
        <path d="M0 90c40-20 80-10 120-18s60 4 80 0v88H0Z" fill={C.sage} />
        <path d="M0 116c50-14 110 2 200-10v54H0Z" fill="#8f8a72" />
        {Array.from({ length: 14 }).map((_, i) => (
          <g key={i} transform={`translate(${10 + i * 14} ${120 + (i % 3) * 8})`}>
            <path d="M0 30V0" stroke={C.sage} strokeWidth="1.5" />
            <circle r="4" fill={i % 3 ? C.pink : C.mustard} />
          </g>
        ))}
        <circle cx="160" cy="36" r="14" fill={C.mustard} opacity=".8" />
      </svg>
    );
  return (
    <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="160" fill={C.sage} />
      <rect y="110" width="200" height="50" fill={C.paper} />
      <path d="M70 70h60l-6 50H76Z" fill={C.cream} />
      <path d="M130 80c16 0 16 24 0 24" fill="none" stroke={C.cream} strokeWidth="6" />
      <path d="M90 60c-6-8 6-12 0-22M108 60c-6-8 6-12 0-22" stroke={C.cream} strokeWidth="2.4" fill="none" opacity=".8" />
      <rect x="78" y="78" width="44" height="6" fill={C.rose} />
      <path d="M30 118h40v-4H30Z" fill={C.wine} />
    </svg>
  );
}

export function Doodle({ kind, className = '', style }: P & { kind: 'arrow' | 'swirl' | 'underline' | 'stars' | 'heart' | 'circle' }) {
  const d = {
    arrow: 'M8 60C30 20 70 10 104 30M92 16l14 14-18 6',
    swirl: 'M20 60c0-30 50-30 50 0s-30 26-30 6 26-24 40-4c10 14 30 14 40-6',
    underline: 'M4 20C60 4 130 30 196 10',
    stars: 'M20 20l4 10 10 4-10 4-4 10-4-10-10-4 10-4ZM80 50l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
    heart: 'M50 80C20 60 14 36 30 28c10-4 18 2 20 10 2-8 10-14 20-10 16 8 10 32-20 52Z',
    circle: 'M100 12C40 8 6 30 10 54c6 30 160 30 180 2 14-22-40-46-120-40',
  }[kind];
  const vb = { arrow: '0 0 120 70', swirl: '0 0 130 80', underline: '0 0 200 30', stars: '0 0 100 80', heart: '0 0 100 90', circle: '0 0 200 90' }[kind];
  return (
    <svg className={'doodle ' + className} style={style} viewBox={vb} aria-hidden="true" preserveAspectRatio="none">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
    </svg>
  );
}

/** Envelope that opens on hover; a note peeks out. */
export function Envelope({ note, className = '', style, color = C.pink }: P & { note?: ReactNode; color?: string }) {
  return (
    <div className={'envelope ' + className} style={{ ...style, ['--env' as string]: color }}>
      <div className="env-back" />
      <div className="env-letter">{note}</div>
      <div className="env-front" />
      <div className="env-flap" />
      <span className="env-received" aria-hidden="true">
        RECEIVED
      </span>
    </div>
  );
}

export function Mailbox({ className = '', flagUp = false }: { className?: string; flagUp?: boolean }) {
  return (
    <svg className={'mailbox ' + className} viewBox="0 0 220 240" aria-hidden="true">
      <rect x="100" y="140" width="20" height="100" fill={C.wine} />
      <path d="M30 70a50 50 0 0 1 100 0v80H30Z" fill={C.rose} />
      <path d="M80 20h80a50 50 0 0 1 50 50v80H130V70a50 50 0 0 0-50-50Z" fill="#a46a73" />
      <rect x="44" y="92" width="72" height="10" rx="5" fill={C.wine} />
      <g className={'mailbox-flag' + (flagUp ? ' up' : '')}>
        <rect x="196" y="84" width="8" height="60" fill={C.mustard} />
        <rect x="196" y="84" width="30" height="20" fill={C.mustard} />
      </g>
      <text x="80" y="132" textAnchor="middle" fontFamily="var(--font-hand)" fontSize="20" fill={C.cream}>
        letters
      </text>
    </svg>
  );
}

export const palette = C;

export function Polaroidish({ kind = 'tea', caption = 'where the letters get read' }: { kind?: 'sea' | 'window' | 'field' | 'tea'; caption?: string }) {
  return (
    <figure className="polaroid" style={{ ['--r' as string]: '4deg' }}>
      <span className="tape -top-3 left-1/2 -translate-x-1/2" />
      <div className="photo">
        <Scene kind={kind} />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
