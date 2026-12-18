'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * A fountain pen that stands in an ink bottle at the corner of the letter paper.
 * When the writer starts, it lifts out, dips, wipes the nib on the rim and glides
 * to the caret; while they type, the nib traces small strokes so the words seem
 * to come from it. Every couple of sentences it goes back for more ink.
 *
 * Motion runs on requestAnimationFrame with a critically damped spring (no
 * overshoot, no jitter) and eased, arcing paths for the dip, so it stays smooth
 * at any typing speed. Nothing re-renders per frame: styles are written directly.
 */

type Field = HTMLInputElement | HTMLTextAreaElement;
type Pt = { x: number; y: number };
type Leg = { to: Pt | (() => Pt | null); ms: number; arc?: number };

const INK_PER_DIP = 260; // characters of writing per dip
const PEN = 96; // rendered size of the pen box, px
const TIP = { x: 4, y: 92 }; // where the nib's point sits inside the pen box, px
const STIFF = 210; // spring stiffness while following the caret
const DAMP = 2 * Math.sqrt(STIFF); // critical damping

const COPY = [
  'boxSizing', 'width', 'height', 'overflowX', 'overflowY',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch', 'fontSize', 'lineHeight', 'fontFamily',
  'textAlign', 'textTransform', 'textIndent', 'letterSpacing', 'wordSpacing', 'tabSize',
] as const;

/** Where the caret is inside a field, in px from the field's top-left corner (on the text's baseline). */
function caretPoint(el: Field): Pt {
  const cs = getComputedStyle(el);
  const div = document.createElement('div');
  for (const p of COPY) div.style[p] = cs[p];
  div.style.position = 'absolute';
  div.style.visibility = 'hidden';
  div.style.top = '0';
  div.style.left = '-9999px';
  div.style.whiteSpace = el.tagName === 'INPUT' ? 'pre' : 'pre-wrap';
  div.style.overflowWrap = 'break-word';
  if (el.tagName === 'INPUT') div.style.height = 'auto';
  const pos = el.selectionEnd ?? el.value.length;
  div.textContent = el.value.slice(0, pos);
  const mark = document.createElement('span');
  mark.textContent = el.value.slice(pos, pos + 1) || '.';
  div.appendChild(mark);
  document.body.appendChild(div);
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
  const x = mark.offsetLeft - el.scrollLeft;
  const y = mark.offsetTop - el.scrollTop + lh * 0.74;
  div.remove();
  return { x: Math.min(Math.max(x, 0), el.clientWidth), y: Math.min(Math.max(y, lh * 0.6), el.clientHeight) };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease-in-out cubic
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function QuillPen({ paper, fields }: { paper: RefObject<HTMLElement | null>; fields: RefObject<Field | null>[] }) {
  const pen = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const well = useRef<HTMLDivElement>(null);
  const [low, setLow] = useState(false);
  const [ready, setReady] = useState(false);

  // all motion state lives in refs
  const s = useRef({
    cur: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    rot: -4,
    lift: 0,
    mode: 'rest' as 'rest' | 'seq' | 'write',
    legs: [] as Leg[],
    legFrom: { x: 0, y: 0 },
    legStart: 0,
    legTo: null as Pt | null,
    onDone: null as null | (() => void),
    ink: 0,
    typedAt: -1e9,
    spaceAt: -1e9,
    phase: 0,
    active: null as Field | null,
    caret: null as Pt | null,
    reduced: false,
    placed: false,
  });

  /** The mouth of the ink bottle, relative to the paper. */
  const wellPoint = useCallback((): Pt => {
    const p = paper.current?.getBoundingClientRect();
    const w = well.current?.getBoundingClientRect();
    if (!p || !w) return { x: 0, y: 0 };
    return { x: w.left - p.left + w.width * 0.5, y: w.top - p.top + w.height * 0.2 };
  }, [paper]);

  const caretOnPaper = useCallback((): Pt | null => {
    const el = s.current.active;
    const p = paper.current?.getBoundingClientRect();
    if (!el || !p) return null;
    const r = el.getBoundingClientRect();
    const c = caretPoint(el);
    return { x: r.left - p.left + c.x, y: r.top - p.top + c.y };
  }, [paper]);

  const restPoint = useCallback(() => {
    const w = wellPoint();
    return { x: w.x, y: w.y + 16 };
  }, [wellPoint]);

  /** Play a path of legs, then call done. */
  const run = useCallback((legs: Leg[], done: () => void) => {
    const st = s.current;
    if (st.reduced) {
      const last = legs[legs.length - 1].to;
      const p = typeof last === 'function' ? last() : last;
      if (p) st.cur = { ...p };
      st.mode = 'rest';
      done();
      return;
    }
    st.mode = 'seq';
    st.legs = legs.slice();
    st.legFrom = { ...st.cur };
    st.legStart = performance.now();
    st.legTo = null;
    st.onDone = done;
  }, []);

  const dip = useCallback(() => {
    const st = s.current;
    if (st.mode === 'seq') return;
    const w = wellPoint();
    const legs: Leg[] = [
      { to: { x: w.x, y: w.y - 30 }, ms: 520, arc: 46 }, // lift and carry over the bottle
      { to: { x: w.x, y: w.y + 18 }, ms: 330 }, // down into the ink
      { to: { x: w.x, y: w.y + 18 }, ms: 140 }, // let it fill
      { to: { x: w.x, y: w.y + 6 }, ms: 220 },
      { to: { x: w.x, y: w.y + 16 }, ms: 240 }, // a second, shallower dip
      { to: { x: w.x + 5, y: w.y - 3 }, ms: 300 }, // up to the rim
      { to: { x: w.x - 5, y: w.y - 1 }, ms: 200 }, // wipe the nib on the glass
      { to: { x: w.x + 2, y: w.y - 14 }, ms: 220 },
      { to: () => caretOnPaper(), ms: 620, arc: 38 }, // glide back to the words
    ];
    run(legs, () => {
      st.ink = INK_PER_DIP;
      setLow(false);
      st.mode = st.active ? 'write' : 'rest';
      st.vel = { x: 0, y: 0 };
    });
  }, [caretOnPaper, run, wellPoint]);

  const putAway = useCallback(() => {
    const st = s.current;
    const w = wellPoint();
    run(
      [
        { to: { x: w.x, y: w.y - 26 }, ms: 560, arc: 40 },
        { to: restPoint(), ms: 420 },
      ],
      () => {
        st.mode = 'rest';
        st.vel = { x: 0, y: 0 };
      },
    );
  }, [restPoint, run, wellPoint]);

  // the animation loop
  useEffect(() => {
    const st = s.current;
    st.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!st.placed) {
        const r = restPoint();
        if (r.x || r.y) {
          st.cur = { ...r };
          st.placed = true;
          setReady(true);
        }
      }
      let lift = 0;
      let wobX = 0;
      let wobY = 0;
      const prev = { ...st.cur };

      if (st.mode === 'seq' && st.legs.length) {
        const leg = st.legs[0];
        if (!st.legTo) {
          const t = typeof leg.to === 'function' ? leg.to() : leg.to;
          st.legTo = t ?? restPoint();
        }
        const p = clamp((now - st.legStart) / leg.ms, 0, 1);
        const e = ease(p);
        const to = st.legTo;
        st.cur = { x: st.legFrom.x + (to.x - st.legFrom.x) * e, y: st.legFrom.y + (to.y - st.legFrom.y) * e };
        lift = (leg.arc ?? 0) * Math.sin(Math.PI * e);
        if (p >= 1) {
          st.legs.shift();
          st.legFrom = { ...to };
          st.legStart = now;
          st.legTo = null;
          if (!st.legs.length) {
            const done = st.onDone;
            st.onDone = null;
            done?.();
          }
        }
      } else {
        const target = st.mode === 'write' ? (st.caret ?? st.cur) : restPoint();
        if (st.reduced) {
          st.cur = { ...target };
        } else {
          // critically damped spring toward the target
          st.vel.x += (STIFF * (target.x - st.cur.x) - DAMP * st.vel.x) * dt;
          st.vel.y += (STIFF * (target.y - st.cur.y) - DAMP * st.vel.y) * dt;
          st.cur.x += st.vel.x * dt;
          st.cur.y += st.vel.y * dt;
        }
        if (st.mode === 'write' && !st.reduced) {
          // lift the nib when travelling (a new line, a click elsewhere)
          const dist = Math.hypot(target.x - st.cur.x, target.y - st.cur.y);
          lift = clamp(dist * 0.22, 0, 22);
          // tiny looping strokes while letters are being written
          const since = now - st.typedAt;
          const a = clamp(1 - since / 260, 0, 1);
          st.phase += dt * Math.PI * 2 * 6.5;
          wobX = Math.sin(st.phase) * 1.7 * a;
          wobY = Math.cos(st.phase * 1.35) * 2.1 * a;
          // a little lift between words
          const sp = now - st.spaceAt;
          if (sp < 240) lift += Math.sin((sp / 240) * Math.PI) * 4;
        }
      }

      // lean the pen a touch in the direction it moves, smoothed
      const vx = (st.cur.x - prev.x) / Math.max(dt, 1e-3);
      const lean = st.mode === 'rest' ? -2 : -7 + clamp(vx * 0.012, -6, 6);
      st.rot += (lean - st.rot) * (1 - Math.exp(-dt * 8));
      st.lift += (lift - st.lift) * (1 - Math.exp(-dt * 14));

      const el = pen.current;
      const h = hand.current;
      if (el && h) {
        const x = st.cur.x + wobX - TIP.x;
        const y = st.cur.y + wobY - st.lift - TIP.y;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        h.style.transform = `rotate(${st.rot.toFixed(2)}deg)`;
        const L = st.lift;
        h.style.filter = `drop-shadow(${(3 + L * 0.5).toFixed(1)}px ${(5 + L * 0.9).toFixed(1)}px ${(3 + L * 0.25).toFixed(1)}px rgba(42,20,25,${(0.32 - L * 0.006).toFixed(3)}))`;
        // behind the bottle's glass while it is in the ink
        const w = wellPoint();
        el.classList.toggle('in-bottle', Math.abs(st.cur.x - w.x) < 9 && st.cur.y > w.y - 4);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [restPoint, wellPoint]);

  // listen to the fields
  useEffect(() => {
    const st = s.current;
    const els = fields.map((f) => f.current).filter(Boolean) as Field[];
    const lengths = new Map<Field, number>();
    let blurTimer = 0;
    const measure = () => {
      if (st.active) st.caret = caretOnPaper();
    };
    const onFocus = (e: Event) => {
      clearTimeout(blurTimer);
      st.active = e.target as Field;
      lengths.set(st.active, st.active.value.length);
      measure();
      if (st.mode === 'rest' || st.ink <= 0) dip();
    };
    const onBlur = () => {
      blurTimer = window.setTimeout(() => {
        if (els.includes(document.activeElement as Field)) return;
        st.active = null;
        st.caret = null;
        if (st.mode === 'write') putAway();
        else if (st.mode === 'seq') st.onDone = () => putAway();
      }, 180);
    };
    const onInput = (e: Event) => {
      const el = e.target as Field;
      const before = lengths.get(el) ?? el.value.length;
      const grew = el.value.length - before;
      lengths.set(el, el.value.length);
      measure();
      if (grew > 0) {
        const now = performance.now();
        st.typedAt = now;
        const ch = el.value[(el.selectionEnd ?? 1) - 1];
        if (ch === ' ' || ch === '\n') st.spaceAt = now;
        st.ink -= grew;
        if (st.ink < INK_PER_DIP * 0.25) setLow(true);
      }
      // run dry at the end of a word, like a person would
      if (st.ink <= 0 && st.mode === 'write' && /\s$/.test(el.value.slice(0, el.selectionEnd ?? 0))) dip();
    };
    const onMove = () => requestAnimationFrame(measure);
    for (const el of els) {
      el.addEventListener('focus', onFocus);
      el.addEventListener('blur', onBlur);
      el.addEventListener('input', onInput);
      el.addEventListener('keyup', onMove);
      el.addEventListener('click', onMove);
      el.addEventListener('scroll', onMove);
    }
    window.addEventListener('resize', onMove);
    return () => {
      clearTimeout(blurTimer);
      for (const el of els) {
        el.removeEventListener('focus', onFocus);
        el.removeEventListener('blur', onBlur);
        el.removeEventListener('input', onInput);
        el.removeEventListener('keyup', onMove);
        el.removeEventListener('click', onMove);
        el.removeEventListener('scroll', onMove);
      }
      window.removeEventListener('resize', onMove);
    };
  }, [fields, caretOnPaper, dip, putAway]);

  return (
    <>
      <div ref={well} className="quill-well" aria-hidden="true">
        <InkBottle low={low} />
      </div>
      <div ref={pen} className="quill" aria-hidden="true" style={{ opacity: ready ? 1 : 0 }}>
        <div ref={hand} className="quill-hand">
          <FountainPen />
        </div>
      </div>
    </>
  );
}

function FountainPen() {
  return (
    <svg width={PEN} height={PEN} viewBox="0 0 96 96">
      <defs>
        <linearGradient id="qp-body" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5a4146" />
          <stop offset=".3" stopColor="#24161a" />
          <stop offset="1" stopColor="#0d0708" />
        </linearGradient>
        <linearGradient id="qp-gold" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f4dca2" />
          <stop offset=".5" stopColor="#bb9452" />
          <stop offset="1" stopColor="#6e5023" />
        </linearGradient>
      </defs>
      {/* the pen lies along a line from the nib (bottom-left) up to the cap end (top-right) */}
      <g transform="translate(4 92) rotate(-50)">
        {/* nib */}
        <path d="M0 0C5-1.6 12-4.6 19-5.4V5.4C12 4.6 5 1.6 0 0Z" fill="url(#qp-gold)" />
        <path d="M1.5 0H15" stroke="#4f3816" strokeWidth=".6" />
        <circle cx="13.5" cy="0" r="1.1" fill="#4f3816" />
        <path d="M0 0 .6-.4" stroke="#1a1d33" strokeWidth="1.2" strokeLinecap="round" />
        {/* grip and band */}
        <path d="M18.5-5.7h13.5l2 1.1V4.6l-2 1.1H18.5Z" fill="url(#qp-body)" />
        <rect x="32" y="-6.3" width="4" height="12.6" rx="1" fill="url(#qp-gold)" />
        {/* barrel */}
        <path d="M36-6.7h68c4 0 6 3 6 6.7s-2 6.7-6 6.7H36Z" fill="url(#qp-body)" />
        <rect x="39" y="-4.8" width="66" height="1.5" rx=".75" fill="#fff" opacity=".2" />
        <rect x="77" y="-6.9" width="3" height="13.8" fill="url(#qp-gold)" />
        <rect x="83" y="-6.9" width="1.1" height="13.8" fill="url(#qp-gold)" />
      </g>
    </svg>
  );
}

function InkBottle({ low }: { low: boolean }) {
  return (
    <svg viewBox="0 0 48 52" width="44" height="48">
      <defs>
        <linearGradient id="qb-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#140c0e" />
          <stop offset=".3" stopColor="#33262a" />
          <stop offset=".46" stopColor="#7d6a6e" />
          <stop offset=".6" stopColor="#261b1e" />
          <stop offset="1" stopColor="#0e0809" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="49" rx="20" ry="3" fill="#1a0a0c" opacity=".3" />
      <path d="M6 22c0-8 7-10 18-10s18 2 18 10v20c0 5-7 7-18 7S6 47 6 42Z" fill="url(#qb-glass)" />
      <path
        className="quill-inklevel"
        d={low ? 'M8 38c5 2 27 2 32 0v4c0 4-7 5-16 5S8 46 8 42Z' : 'M8 26c5 2 27 2 32 0v16c0 4-7 5-16 5S8 46 8 42Z'}
        fill="#1d2440"
        opacity=".55"
      />
      <rect x="16" y="5" width="16" height="9" rx="2" fill="#241a1d" />
      <ellipse cx="24" cy="5.5" rx="8" ry="2.4" fill="#0b0607" />
      <rect x="15" y="10" width="18" height="2.4" fill="#b8914f" />
      <path d="M11 22c2-4 6-5 10-5" stroke="#fff" strokeOpacity=".4" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
