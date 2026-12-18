'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ambient } from '@/lib/ambient';

/**
 * Leaning in to the window: the whole garden in the rain. A painted dusk landscape
 * (hills, poplars, a far village with lit windows, a garden wall and gate, a lamp,
 * a willow, spider lilies) under two canvases: falling rain with splashes and
 * ripples on the puddles, and beads of water that gather and run down the glass.
 */
export function WindowView({ onClose }: { onClose: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const rainCv = useRef<HTMLCanvasElement>(null);
  const glassCv = useRef<HTMLCanvasElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const [carriages, setCarriages] = useState<CarriageRun[]>([]);
  const [meteors, setMeteors] = useState<Meteor[]>([]);
  const [walkers, setWalkers] = useState<CarriageRun[]>([]);

  // shooting stars every so often
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    let t = 0;
    const shoot = () => {
      const ltr = Math.random() < 0.6;
      setMeteors((ms) => [
        ...ms,
        { id: ++id, x: 200 + Math.random() * 1200, y: 30 + Math.random() * 200, angle: (ltr ? 1 : -1) * (18 + Math.random() * 22), ltr, len: 110 + Math.random() * 90 },
      ]);
      t = window.setTimeout(shoot, 4500 + Math.random() * 9000);
    };
    t = window.setTimeout(shoot, 2500);
    return () => clearTimeout(t);
  }, []);

  // two people sharing an umbrella stroll along the lane now and then
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    let t = 0;
    const walk = () => {
      const secs = 55 + Math.random() * 15;
      setWalkers((ws) => [...ws, { id: ++id, ltr: Math.random() < 0.5, secs, lane: 1 }]);
      t = window.setTimeout(walk, (secs + 15 + Math.random() * 30) * 1000);
    };
    t = window.setTimeout(walk, 4000);
    return () => clearTimeout(t);
  }, []);

  // now and then a carriage goes by on the lane, one way or the other
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    let t = 0;
    const send = () => {
      const ltr = Math.random() < 0.5;
      const secs = 20 + Math.random() * 8;
      setCarriages((cs) => [...cs, { id: ++id, ltr, secs, lane: Math.random() < 0.5 ? 0 : 1 }]);
      ambient().hooves(secs, ltr);
      t = window.setTimeout(send, (secs * 0.6 + 6 + Math.random() * 14) * 1000);
    };
    t = window.setTimeout(send, 1800);
    return () => clearTimeout(t);
  }, []);

  const close = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onClose, 560);
  };

  // sound, keyboard and focus
  useEffect(() => {
    const a = ambient();
    a.setPlace('window');
    back.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      a.setPlace('office');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the rain and the glass
  useEffect(() => {
    const rc = rainCv.current;
    const gc = glassCv.current;
    if (!rc || !gc) return;
    const r = rc.getContext('2d');
    const g = gc.getContext('2d');
    if (!r || !g) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    let dpr = 1;

    type Drop = { x: number; y: number; z: number; len: number; v: number; ground: number };
    type Ripple = { x: number; y: number; r: number; max: number; life: number; z: number };
    type Bead = { x: number; y: number; r: number; run: boolean; vy: number; trail: number; wob: number };
    let drops: Drop[] = [];
    let ripples: Ripple[] = [];
    let beads: Bead[] = [];
    const WIND = 0.16;

    const newDrop = (top = false): Drop => {
      const z = Math.random() ** 1.6; // 0 = far, 1 = near
      return {
        x: Math.random() * (W + 200) - 100,
        y: top ? -Math.random() * H * 0.3 : Math.random() * H,
        z,
        len: 10 + z * 34,
        v: (520 + z * 980) * (0.85 + Math.random() * 0.3),
        // where it lands: far drops on the hills, near ones on the path and lawn
        ground: H * (0.6 + z * 0.4) + Math.random() * H * 0.06,
      };
    };
    const newBead = (): Bead => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.8 + Math.random() ** 3 * 4.2,
      run: false,
      vy: 0,
      trail: 0,
      wob: Math.random() * 6,
    });

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      for (const c of [rc, gc]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
        c.style.width = W + 'px';
        c.style.height = H + 'px';
      }
      r.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((W * H) / 2600);
      drops = Array.from({ length: n }, () => newDrop());
      beads = Array.from({ length: Math.round((W * H) / 9000) }, newBead);
      ripples = [];
    };
    size();
    window.addEventListener('resize', size);

    const drawRain = (dt: number) => {
      r.clearRect(0, 0, W, H);
      r.lineCap = 'round';
      for (const d of drops) {
        d.y += d.v * dt;
        d.x += d.v * WIND * dt;
        if (d.y > d.ground) {
          if (d.z > 0.25 && Math.random() < 0.7) {
            ripples.push({ x: d.x, y: d.ground, r: 0.5, max: 4 + d.z * 14, life: 1, z: d.z });
          }
          Object.assign(d, newDrop(true));
          continue;
        }
        const a = 0.12 + d.z * 0.32;
        r.strokeStyle = `rgba(214,222,236,${a})`;
        r.lineWidth = 0.6 + d.z * 1.1;
        r.beginPath();
        r.moveTo(d.x, d.y);
        r.lineTo(d.x - d.len * WIND, d.y - d.len);
        r.stroke();
      }
      // the pond is always pocked with rings
      {
        const sc = Math.max(W / 1600, H / 900);
        // on tall phone screens the view is centred on the willow (see .wv-land in room.css)
        const ox = W < H ? W / 2 - 1600 * sc * 0.42 : (W - 1600 * sc) / 2;
        const oy = (H - 900 * sc) / 2;
        let n = dt * 34;
        while (n > 0) {
          if (n < 1 && Math.random() > n) break;
          n -= 1;
          const t = Math.random() * Math.PI * 2;
          const rr = Math.sqrt(Math.random()) * 0.92;
          ripples.push({
            x: ox + (POND.cx + Math.cos(t) * POND.rx * rr) * sc,
            y: oy + (POND.cy + Math.sin(t) * POND.ry * rr) * sc,
            r: 0.5,
            max: (5 + Math.random() * 10) * sc,
            life: 1,
            z: 0.45,
          });
        }
      }
      // splashes and rings on the wet ground
      for (const p of ripples) {
        p.r += (p.max - p.r) * Math.min(1, dt * 6);
        p.life -= dt * 2.2;
        if (p.life <= 0) continue;
        r.strokeStyle = `rgba(220,228,240,${p.life * (0.18 + p.z * 0.3)})`;
        r.lineWidth = 0.7 + p.z * 0.6;
        r.beginPath();
        r.ellipse(p.x, p.y, p.r, p.r * 0.28, 0, 0, Math.PI * 2);
        r.stroke();
        if (p.life > 0.75 && p.z > 0.5) {
          // the little crown of a splash
          r.fillStyle = `rgba(230,236,246,${(p.life - 0.75) * 1.6})`;
          for (let k = -1; k <= 1; k++) r.fillRect(p.x + k * p.r * 0.6, p.y - (1 - p.life) * 26 - Math.abs(k) * 2, 1.2, 1.6);
        }
      }
      ripples = ripples.filter((p) => p.life > 0);
    };

    const drawGlass = (dt: number) => {
      g.clearRect(0, 0, W, H);
      for (const b of beads) {
        // beads slowly gather; big ones let go and run down, leaving a trail
        if (!b.run) {
          if (Math.random() < dt * 0.02) b.r += 0.5;
          if (b.r > 3.6 && Math.random() < dt * 0.5) {
            b.run = true;
            b.vy = 20;
          }
        } else {
          b.vy = Math.min(260, b.vy + dt * 220);
          b.y += b.vy * dt;
          b.wob += dt * 3;
          b.x += Math.sin(b.wob) * dt * 8;
          b.trail = Math.min(140, b.trail + b.vy * dt);
          b.r = Math.max(1.6, b.r - dt * 0.35);
          if (b.y - b.trail > H) Object.assign(b, newBead(), { y: -10 });
        }
        if (b.run && b.trail > 2) {
          const grad = g.createLinearGradient(b.x, b.y - b.trail, b.x, b.y);
          grad.addColorStop(0, 'rgba(230,236,245,0)');
          grad.addColorStop(1, 'rgba(230,236,245,0.16)');
          g.strokeStyle = grad;
          g.lineWidth = b.r * 0.9;
          g.beginPath();
          g.moveTo(b.x, b.y - b.trail);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
        // the bead: a dark rim below, a bright lens above, a glint
        g.fillStyle = 'rgba(20,24,34,0.22)';
        g.beginPath();
        g.ellipse(b.x, b.y + b.r * 0.25, b.r, b.r * 1.08, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(225,232,244,0.2)';
        g.beginPath();
        g.ellipse(b.x, b.y, b.r * 0.86, b.r * 0.92, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath();
        g.arc(b.x - b.r * 0.3, b.y - b.r * 0.35, Math.max(0.5, b.r * 0.22), 0, Math.PI * 2);
        g.fill();
      }
    };

    // now and then, a far-off flash of lightning
    let nextFlash = performance.now() + 9000 + Math.random() * 9000;
    const lightning = (now: number) => {
      if (reduced || now < nextFlash || !flash.current) return;
      nextFlash = now + 14000 + Math.random() * 16000;
      const el = flash.current;
      el.classList.remove('is-on');
      void el.offsetWidth;
      el.classList.add('is-on');
    };

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      drawRain(dt);
      drawGlass(dt);
      lightning(now);
      raf = requestAnimationFrame(tick);
    };
    if (reduced) {
      drawRain(0);
      drawGlass(0);
    } else raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
    };
  }, []);

  return createPortal(
    <div className={'wv' + (leaving ? ' is-leaving' : '')} role="dialog" aria-modal="true" aria-label="The view from the window">
      <div className="wv-world">
        <Landscape
          carriages={carriages}
          onCarriageDone={(id) => setCarriages((cs) => cs.filter((c) => c.id !== id))}
          walkers={walkers}
          onWalkerDone={(id) => setWalkers((ws) => ws.filter((w) => w.id !== id))}
          meteors={meteors}
          onMeteorDone={(id) => setMeteors((ms) => ms.filter((m) => m.id !== id))}
        />
        <canvas ref={rainCv} className="wv-rain" aria-hidden="true" />
        <div className="wv-mist wv-mist-a" aria-hidden="true" />
        <div className="wv-mist wv-mist-b" aria-hidden="true" />
        <div ref={flash} className="wv-flash" aria-hidden="true" />
      </div>
      <div className="wv-glass" aria-hidden="true" />
      <canvas ref={glassCv} className="wv-beads" aria-hidden="true" />
      <div className="wv-frame" aria-hidden="true">
        <div className="wv-curtain wv-curtain-l" />
        <div className="wv-curtain wv-curtain-r" />
        <div className="wv-sill" />
      </div>
      <p className="wv-caption" aria-hidden="true">
        listen…
      </p>
      <button ref={back} type="button" className="wv-back" onClick={close}>
        ← back to the table
      </button>
    </div>,
    document.body,
  );
}

type CarriageRun = { id: number; ltr: boolean; secs: number; lane: number };
type Meteor = { id: number; x: number; y: number; angle: number; ltr: boolean; len: number };

function Landscape({
  carriages,
  onCarriageDone,
  walkers,
  onWalkerDone,
  meteors,
  onMeteorDone,
}: {
  carriages: CarriageRun[];
  onCarriageDone: (id: number) => void;
  walkers: CarriageRun[];
  onWalkerDone: (id: number) => void;
  meteors: Meteor[];
  onMeteorDone: (id: number) => void;
}) {
  const stars = Array.from({ length: 90 }, (_, i) => {
    const v = (k: number) => {
      const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    return { x: v(1) * 1600, y: v(2) * 330, r: 0.6 + v(3) * 1.3, d: (v(4) * 5).toFixed(2), t: (2.5 + v(5) * 4).toFixed(2) };
  });
  const poplars = [
    [612, 470, 9, 58],
    [628, 474, 8, 50],
    [645, 468, 10, 64],
    [1010, 478, 8, 46],
    [1024, 474, 9, 56],
    [1180, 482, 7, 40],
  ];
  const lilies = Array.from({ length: 15 }, (_, i) => {
    const v = Math.sin(i * 77.7 + 3) * 9301.17;
    const f = v - Math.floor(v);
    return { x: 1010 + i * 38 + f * 22, y: 872 + f * 24, h: 70 + f * 60, s: 1 + f * 0.45, tilt: (f - 0.5) * 16, d: (f * 4).toFixed(2) };
  });
  return (
    <svg className="wv-land" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wv-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#262e3c" />
          <stop offset=".38" stopColor="#47505f" />
          <stop offset=".54" stopColor="#7d7b86" />
          <stop offset=".62" stopColor="#a8908d" />
        </linearGradient>
        <linearGradient id="wv-meteor" x1="0" x2="1">
          <stop offset="0" stopColor="#fffbe8" stopOpacity="0" />
          <stop offset="1" stopColor="#fffbe8" stopOpacity=".95" />
        </linearGradient>
        <radialGradient id="wv-moonhalo" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#efe9dc" stopOpacity=".35" />
          <stop offset="1" stopColor="#efe9dc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="wv-lamp" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffe2a6" stopOpacity=".9" />
          <stop offset=".25" stopColor="#ffcf86" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffcf86" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wv-path" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5a5850" />
          <stop offset="1" stopColor="#3a3833" />
        </linearGradient>
        <linearGradient id="wv-puddle" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#9a96a0" />
          <stop offset="1" stopColor="#57545e" />
        </linearGradient>
        <linearGradient id="wv-refl" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffd68f" stopOpacity=".38" />
          <stop offset="1" stopColor="#ffd68f" stopOpacity="0" />
        </linearGradient>
        <filter id="wv-blur-l">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <filter id="wv-blur-s">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      <rect width="1600" height="900" fill="url(#wv-sky)" />
      {/* stars in the gaps between the clouds, and a veiled moon */}
      <g className="wv-stars">
        {stars.map((st, i) => (
          <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#f4f1ff" style={{ animationDelay: `-${st.d}s`, animationDuration: `${st.t}s` }} />
        ))}
      </g>
      <circle cx="1280" cy="110" r="120" fill="url(#wv-moonhalo)" />
      <circle cx="1280" cy="110" r="26" fill="#f1ecdc" opacity=".55" filter="url(#wv-blur-s)" />
      <circle cx="1290" cy="104" r="22" fill="#d8d2c2" opacity=".25" />
      {meteors.map((m) => (
        <g key={m.id} transform={`translate(${m.x.toFixed(0)} ${m.y.toFixed(0)}) rotate(${m.angle.toFixed(1)}) scale(${m.ltr ? 1 : -1} 1)`}>
          <g className="wv-meteor" onAnimationEnd={() => onMeteorDone(m.id)}>
            <path d={`M0 0H-${m.len.toFixed(0)}`} stroke="url(#wv-meteor)" strokeWidth="1.8" strokeLinecap="round" />
            <circle r="1.8" fill="#fffbe8" />
          </g>
        </g>
      ))}
      {/* drifting cloud banks */}
      <g className="wv-clouds" filter="url(#wv-blur-l)" opacity=".85">
        <ellipse cx="160" cy="150" rx="300" ry="56" fill="#353d4b" />
        <ellipse cx="860" cy="130" rx="300" ry="50" fill="#3a4250" />
        <ellipse cx="1380" cy="190" rx="260" ry="48" fill="#323947" opacity=".8" />
        <ellipse cx="620" cy="250" rx="380" ry="50" fill="#565c6b" />
        <ellipse cx="1250" cy="300" rx="330" ry="44" fill="#5f6372" />
      </g>

      {/* far hills, softened by the rain */}
      <g filter="url(#wv-blur-s)">
        <path d="M0 470c140-50 260-70 400-56s220-46 360-52 230 40 380 30 230-46 460-30v160H0Z" fill="#6b6f7e" opacity=".8" />
        <path d="M0 520c180-36 330-30 480-44s300 20 470 6 300-34 650-10v140H0Z" fill="#5a6170" opacity=".9" />
      </g>

      {/* a far village on the hill, with a spire and a few lit windows */}
      <g opacity=".9">
        <path d="M1088 500v-38l14-12 14 12v38Z" fill="#454b56" />
        <path d="M1122 500v-26h30v26Z" fill="#40464f" />
        <path d="M1158 500v-32l18-14 18 14v32Z" fill="#434952" />
        <path d="M1060 500V430l7-48 7 48v70Z" fill="#3e444d" />
        <g fill="#ffd590" className="wv-windows">
          <rect x="1096" y="470" width="4" height="5" />
          <rect x="1133" y="482" width="4" height="5" opacity=".7" />
          <rect x="1172" y="474" width="4" height="5" />
          <rect x="1182" y="486" width="3" height="4" opacity=".6" />
        </g>
      </g>

      {/* mid ground: meadow and poplars */}
      <path d="M0 560c220-30 420-24 640-38s420 8 560-4 260-10 400 0v280H0Z" fill="#4d5648" />
      {poplars.map(([x, y, rx, ry], i) => (
        <g key={i} className="wv-sway" style={{ animationDelay: `${-i * 0.7}s` }}>
          <ellipse cx={x} cy={y - ry} rx={rx} ry={ry} fill="#343d31" />
          <rect x={x - 1.2} y={y - 6} width="2.4" height="14" fill="#2a2a24" />
        </g>
      ))}
      <ellipse cx="300" cy="540" rx="70" ry="40" fill="#3c4638" />
      <ellipse cx="350" cy="548" rx="50" ry="30" fill="#36402f" />

      {/* far off in the meadow, crows bathing in a rain puddle */}
      <CrowPuddle x={470} y={568} />

      {/* the lane beyond the garden wall, where carriages pass */}
      <path d="M0 578c400-6 1200-6 1600 0v30H0Z" fill="#514b43" />
      <path d="M0 592c400-3 1200-3 1600 0" stroke="#6c665d" strokeWidth="2" opacity=".5" fill="none" />
      <path d="M0 600c400-2 1200-2 1600 0" stroke="#3f3a34" strokeWidth="3" opacity=".6" fill="none" />
      {carriages.map((c) => (
        <Carriage key={c.id} {...c} onDone={() => onCarriageDone(c.id)} />
      ))}
      {walkers.map((w) => (
        <Strollers key={w.id} {...w} onDone={() => onWalkerDone(w.id)} />
      ))}

      {/* garden wall with an iron gate */}
      <path d="M0 640h650v-36h-650Z" fill="#4b4741" />
      <path d="M950 640h650v-36H950Z" fill="#4b4741" />
      <path d="M0 604h650M950 604h650" stroke="#5e5952" strokeWidth="4" />
      <g stroke="#1f1c1d" strokeWidth="3">
        <path d="M650 640V560M950 640V560" strokeWidth="10" />
        <path d="M660 600c60-50 220-50 280 0M660 610h280" fill="none" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${672 + i * 20} 640v-${32 + Math.round(Math.sin((i / 13) * Math.PI) * 28)}`} />
        ))}
      </g>
      <circle cx="650" cy="554" r="8" fill="#1f1c1d" />
      <circle cx="950" cy="554" r="8" fill="#1f1c1d" />

      {/* lawn and the wet gravel path toward the gate */}
      <path d="M0 640h1600v260H0Z" fill="#3f4a3b" />
      <path d="M700 640h200l260 260H440Z" fill="url(#wv-path)" />
      <ellipse cx="800" cy="720" rx="70" ry="10" fill="url(#wv-puddle)" opacity=".55" />
      <ellipse cx="740" cy="800" rx="120" ry="18" fill="url(#wv-puddle)" opacity=".55" />
      <ellipse cx="880" cy="860" rx="150" ry="22" fill="url(#wv-puddle)" opacity=".5" />
      {/* the lamp's reflection, broken by the rain */}
      <g filter="url(#wv-blur-s)">
        <path className="wv-reflect" d="M1097 690c4 30-6 60 2 90s-8 70 4 110h-12c-10-40 4-80-4-110s8-60 4-90Z" fill="url(#wv-refl)" />
      </g>

      {/* garden lamp */}
      <g>
        <rect x="1096" y="470" width="8" height="200" fill="#1f1c1d" />
        <path d="M1086 470h28l-4-34h-20Z" fill="#2a2626" />
        <rect x="1092" y="440" width="16" height="26" fill="#ffd98f" />
        <path d="M1084 438h32l-16-14Z" fill="#1f1c1d" />
        <circle className="wv-glow" cx="1100" cy="454" r="120" fill="url(#wv-lamp)" />
      </g>

      {/* a small pond, foreground left */}
      <Pond />

      {/* a bed of red spider lilies along the bottom */}
      <path d="M940 880c200-24 460-30 660-14v34H940Z" fill="#2a2f24" />
      {lilies.map((l, i) => (
        <g key={i} className="wv-lily" style={{ animationDelay: `-${l.d}s`, transformOrigin: `${l.x}px ${l.y}px` }}>
          <path d={`M${l.x} ${l.y}c2-${l.h * 0.4} -2-${l.h * 0.7} ${l.tilt * 0.3}-${l.h}`} stroke="#3f4c30" strokeWidth="2.6" fill="none" />
          <g transform={`translate(${l.x + l.tilt * 0.3} ${l.y - l.h}) rotate(${l.tilt}) scale(${l.s})`} strokeLinecap="round" fill="none">
            {/* long, upswept stamens */}
            {[-150, -128, -106, -84, -62, -40, -18].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M0 0c10-1 22-6 30-14" stroke="#c42a3c" strokeWidth=".9" />
                <circle cx="30" cy="-14" r="1.1" fill="#e9b07a" />
              </g>
            ))}
            {/* narrow petals curling back */}
            {[-170, -135, -100, -70, -40, -8].map((a) => (
              <path key={a} transform={`rotate(${a})`} d="M0 0c6-1 12-1 15 2s0 6-3 4" stroke="#a5172b" strokeWidth="2.4" />
            ))}
            <circle r="2.2" fill="#7e1020" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** A coach-and-pair seen from the side, as a dusk silhouette with a lit lantern and window. */
function Carriage({ ltr, secs, lane, onDone }: CarriageRun & { onDone: () => void }) {
  const y = 600 - lane * 4;
  const s = 1 - lane * 0.08;
  return (
    <g
      className={'wv-carriage ' + (ltr ? 'is-ltr' : 'is-rtl')}
      style={{ animationDuration: `${secs}s` }}
      onAnimationEnd={onDone}
    >
      <g transform={`translate(0 ${y}) scale(${ltr ? s : -s} ${s})`}>
        <g className="wv-bob">
          {/* the pair of horses */}
          <Horse x={40} shade="#26221f" />
          <Horse x={33} shade="#1c1917" lead />
          <path d="M-36-34 30-30" stroke="#1a1716" strokeWidth="1.4" />
          {/* the coach */}
          <path d="M-128-26c0-24 4-38 14-40h52c8 0 12 8 14 18l6 20c1 4-2 6-6 6h-72c-5 0-8-1-8-4Z" fill="#1e1a1a" />
          <path d="M-122-66h58" stroke="#2c2626" strokeWidth="3" />
          <path d="M-120-70v-4M-110-70v-4M-98-70v-4M-86-70v-4M-74-70v-4M-122-74h52" stroke="#2c2626" strokeWidth="1.4" />
          <rect x="-104" y="-58" width="22" height="20" rx="2" fill="#f2c779" opacity=".85" />
          <path d="M-93-58v20" stroke="#1e1a1a" strokeWidth="1.6" />
          {/* driver on the box, in a top hat */}
          <path d="M-46-40c0-8 2-14 8-16h8l2 10-4 6Z" fill="#1e1a1a" />
          <circle cx="-34" cy="-62" r="4.5" fill="#1e1a1a" />
          <rect x="-39" y="-75" width="10" height="10" fill="#1e1a1a" />
          <rect x="-41.5" y="-66" width="15" height="2" fill="#1e1a1a" />
          <path d="M-30-52 20-44" stroke="#1a1716" strokeWidth=".8" />
          {/* lantern */}
          <circle cx="-48" cy="-46" r="16" fill="url(#wv-lamp)" />
          <rect x="-50.5" y="-50" width="5" height="7" fill="#ffd98f" />
          {/* carriage lamp light on the wet lane */}
          <ellipse cx="-48" cy="-1" rx="26" ry="3" fill="#ffd68f" opacity=".14" />
        </g>
        {/* wheels */}
        <Wheel cx={-112} r={15} />
        <Wheel cx={-58} r={11} />
      </g>
    </g>
  );
}

function Wheel({ cx, r }: { cx: number; r: number }) {
  return (
    <g transform={`translate(${cx} ${-r})`}>
      <circle r={r} fill="none" stroke="#1a1716" strokeWidth="2.4" />
      <g className="wv-spokes" style={{ animationDuration: `${(r / 15) * 0.9}s` }}>
        {[0, 30, 60, 90, 120, 150].map((a) => (
          <path key={a} d={`M${-r} 0H${r}`} transform={`rotate(${a})`} stroke="#1a1716" strokeWidth="1" />
        ))}
      </g>
      <circle r="2.4" fill="#1a1716" />
    </g>
  );
}

/** A trotting horse, facing right, standing on y = 0. */
function Horse({ x, shade, lead }: { x: number; shade: string; lead?: boolean }) {
  const leg = (lx: number, cls: string) => (
    <g className={'wv-leg ' + cls} style={{ transformOrigin: `${lx}px -20px` }}>
      <path d={`M${lx}-21v11l1.4 9`} stroke={shade} strokeWidth="2.8" strokeLinecap="round" fill="none" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${lead ? 0 : -1})`}>
      {leg(-16, 'a')}
      {leg(13, 'b')}
      <path
        d="M-22-27C-24-33-14-35 0-34c10 0 14-1 18-6 3-6 7-9 10-8 4 1 7 5 6 8-2 2-5 1-7 3-2 4-4 10-8 15-6 4-28 4-36 2-3-1-4-3-3-7Z"
        fill={shade}
      />
      <path d="M27-48l1-5 2 4" fill={shade} />
      <path d="M-22-27c-7 3-9 12-7 19" stroke={shade} strokeWidth="3" strokeLinecap="round" fill="none" className="wv-tail" />
      <path d="M17-40c2-4 6-7 9-7" stroke="#3a3330" strokeWidth="1.2" fill="none" />
      {leg(-13, 'b')}
      {leg(16, 'a')}
    </g>
  );
}

// where the pond sits, in the landscape's 1600 x 900 coordinates
export const POND = { cx: 385, cy: 800, rx: 205, ry: 30 };

/** A small pond with a pebble rim; the willow is mirrored in it, broken up by the rain. */
function Pond() {
  const { cx, cy, rx, ry } = POND;
  const stones = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    const v = Math.sin(i * 91.3) * 43758.5;
    const f = v - Math.floor(v);
    return {
      x: cx + Math.cos(a) * (rx + 6 + f * 6),
      y: cy + Math.sin(a) * (ry + 4 + f * 3),
      r: 5 + f * 6,
      c: ['#77736d', '#8a867f', '#65625d', '#9a958c'][i % 4],
    };
  });
  return (
    <g>
      <defs>
        <clipPath id="wv-pondclip">
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
        </clipPath>
        <linearGradient id="wv-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6b7181" />
          <stop offset="1" stopColor="#3b4150" />
        </linearGradient>
      </defs>
      {/* back rim of stones */}
      {stones
        .filter((st) => st.y < cy)
        .map((st, i) => (
          <ellipse key={'b' + i} cx={st.x.toFixed(1)} cy={st.y.toFixed(1)} rx={st.r.toFixed(1)} ry={(st.r * 0.55).toFixed(1)} fill={st.c} />
        ))}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#wv-water)" />
      {/* the willow's reflection */}
      <g clipPath="url(#wv-pondclip)">
        {/* the sky and the moon's glow, mirrored */}
        <ellipse className="wv-pond-reflect" cx={cx - 40} cy={cy - 6} rx={rx * 0.55} ry={ry * 0.35} fill="#d9d6cf" opacity=".16" filter="url(#wv-blur-s)" />
        <ellipse cx={cx + 60} cy={cy - 10} rx={rx * 0.5} ry={ry * 0.25} fill="#c9ccd6" opacity=".12" />
      </g>
      {/* front rim of stones and a few grass tufts */}
      {stones
        .filter((st) => st.y >= cy)
        .map((st, i) => (
          <ellipse key={'f' + i} cx={st.x.toFixed(1)} cy={st.y.toFixed(1)} rx={st.r.toFixed(1)} ry={(st.r * 0.6).toFixed(1)} fill={st.c} />
        ))}
      {[150, 260, 520, 590].map((x, i) => (
        <g key={x} stroke={['#6b7a4e', '#7d8a58', '#5e6c46', '#748251'][i]} strokeWidth="1.6" fill="none" strokeLinecap="round">
          {[-14, -8, -3, 2, 7, 13].map((d) => (
            <path key={d} d={`M${x} 846q${d * 0.6} -14 ${d * 1.5} -${26 + Math.abs(d)}`} />
          ))}
        </g>
      ))}
    </g>
  );
}


/** Two people sharing one umbrella, strolling along the lane in the rain. */
function Strollers({ ltr, secs, onDone }: CarriageRun & { onDone: () => void }) {
  const ink = '#1d1a19';
  return (
    <g className={'wv-carriage ' + (ltr ? 'is-ltr' : 'is-rtl')} style={{ animationDuration: `${secs}s` }} onAnimationEnd={onDone}>
      <g transform={`translate(0 599) scale(${ltr ? 1.05 : -1.05} 1.05)`}>
        <g className="wv-stroll">
          {/* her: long skirt, shawl, hair up, arm in his */}
          <g className="wv-skirt">
            <path d="M-17 0C-16-9-13-17-11-22h7c2 5 4 13 5 22Z" fill="#2a2124" />
          </g>
          <path d="M-11-22c-1-6 0-11 2-13h5c2 2 2 7 1 13Z" fill="#2a2124" />
          <path d="M-12-33c3-3 8-3 10 0l-1 5c-3 1-6 1-9 0Z" fill="#3a2a2e" />
          <circle cx="-6.5" cy="-38" r="3.3" fill={ink} />
          <circle cx="-9.4" cy="-39.4" r="2" fill={ink} />
          <path d="M-4-29 3-28" stroke="#2a2124" strokeWidth="2" strokeLinecap="round" />
          {/* him: coat, top hat, holding the umbrella */}
          <g className="wv-step-a" style={{ transformOrigin: '6px -18px' }}>
            <path d="M5-19v10l1 9" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </g>
          <g className="wv-step-b" style={{ transformOrigin: '8px -18px' }}>
            <path d="M8-19v10l1 9" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </g>
          <path d="M1-37h11l2 21H0Z" fill={ink} />
          <circle cx="6.5" cy="-41" r="3.5" fill={ink} />
          <rect x="3" y="-51" width="7" height="7" fill={ink} />
          <rect x="1.5" y="-45" width="10" height="1.6" fill={ink} />
          <path d="M10-33 5-46" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
          {/* the umbrella, held over them both */}
          <g className="wv-umbrella" style={{ transformOrigin: "4px -46px" }}>
            <path d="M4-46-1-68" stroke={ink} strokeWidth="1.2" />
            <path d="M-26-60C-24-74-12-80-1-80s23 6 25 20c-4-3-8-3-12 0-4-3-8-3-12 0-4-3-8-3-13 0-4-3-9-3-14 0Z" fill="#4b1820" />
            <path d="M-1-80v-3" stroke={ink} strokeWidth="1.2" />
            <path d="M-26-60l-.5 2M24-60l.6 2" stroke="#c9ccd6" strokeOpacity=".5" strokeWidth="1" className="wv-drips" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** A rain puddle in the meadow with three crows: one bathing, one dipping, one shaking off. */
function CrowPuddle({ x, y }: { x: number; y: number }) {
  const ink = '#141214';
  return (
    <g transform={`translate(${x} ${y}) scale(.62)`}>
      <ellipse rx="58" ry="6.5" fill="#8f919c" opacity=".55" />
      <ellipse rx="50" ry="4.5" fill="#a6a8b2" opacity=".35" />
      {/* rings where they splash */}
      <ellipse className="wv-ring" cx="-14" cy="1" rx="6" ry="1.4" fill="none" stroke="#d8dae2" strokeWidth=".7" />
      <ellipse className="wv-ring" cx="18" cy="0" rx="6" ry="1.4" fill="none" stroke="#d8dae2" strokeWidth=".7" style={{ animationDelay: '-.8s' }} />

      {/* the bather, low in the water, wings fluttering */}
      <g transform="translate(-14 1)">
        <path d="M-9-2c3-4 10-5 15-3l4-2 2 1-3 2c0 3-4 5-9 5s-8-1-9-3Z" fill={ink} />
        <g className="wv-flap" style={{ transformOrigin: '-1px -3px' }}>
          <path d="M-1-3c-4-6-10-8-14-6 3 2 6 4 8 6Z" fill={ink} />
        </g>
        <g className="wv-flap wv-flap-b" style={{ transformOrigin: '1px -3px' }}>
          <path d="M1-3c2-6 7-9 11-8-2 3-5 6-8 8Z" fill="#221e21" />
        </g>
        <g className="wv-spray">
          <circle cx="-8" cy="-4" r=".8" fill="#e5e7ee" />
          <circle cx="6" cy="-6" r=".7" fill="#e5e7ee" />
          <circle cx="-2" cy="-7" r=".6" fill="#e5e7ee" />
        </g>
      </g>

      {/* the dipper: dunks its head, then lifts it */}
      <g transform="translate(18 0)">
        <path d="M-8-5c2-4 8-5 12-3l3 3c-1 3-5 4-9 4s-6-1-6-4Z" fill={ink} />
        <path d="M-8-5-13-2" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        <path d="M-3 0v3M1 0v3" stroke={ink} strokeWidth=".8" />
        <g className="wv-dip" style={{ transformOrigin: '5px -6px' }}>
          <circle cx="7" cy="-8" r="2.6" fill={ink} />
          <path d="M9-8l4 1-4 1Z" fill="#2b2628" />
        </g>
      </g>

      {/* standing at the edge, shaking itself dry */}
      <g transform="translate(44 -2)">
        <g className="wv-shake" style={{ transformOrigin: '0px 0px' }}>
          <path d="M-5-4c0-5 3-9 7-9 3 0 4 3 4 6s-2 6-5 7-6 0-6-4Z" fill={ink} />
          <circle cx="4" cy="-14" r="2.5" fill={ink} />
          <path d="M6-14l4 .8-4 1.2Z" fill="#2b2628" />
          <path d="M-5-4-9 1" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        </g>
        <path d="M0 2v4M3 2v4" stroke={ink} strokeWidth=".8" />
      </g>
    </g>
  );
}
