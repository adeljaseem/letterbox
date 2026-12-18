'use client';
import { useEffect, useRef, useState } from 'react';
import { ambient } from '@/lib/ambient';

/**
 * Two cats who live in the post office, a black one and a white one.
 *
 * Mostly they keep to the floor between the far wall and the table: they wander, chase
 * each other, pounce and bat paws, stretch, nap on the rug, hop up onto the windowsill to
 * watch the rain, leap at moths on the wall, and once in a while jump up onto the table.
 * Click one to pet it: it purrs.
 *
 * Every pose is drawn with jointed legs and a three-part tail, so walking, galloping and
 * tail-swishing are articulated rather than sliding. Movement uses the Web Animations API
 * (with real arcs for jumps), so it stays smooth and costs React nothing per frame.
 */

type Pose = 'walk' | 'run' | 'stand' | 'sit' | 'groom' | 'back' | 'sleep' | 'stretch' | 'crouch' | 'leap' | 'bat';
type Name = 'black' | 'white';
type Level = 'floor' | 'sill' | 'table' | 'air';
type Pt = { x: number; y: number };
type View = { pose: Pose; facing: 1 | -1; level: Level; pets: number; tilt: number };
type Zones = {
  floor: { x0: number; x1: number; y0: number; y1: number };
  sill: { x0: number; x1: number; y: number; avoid: [number, number] } | null;
  table: { x0: number; x1: number; y0: number; y1: number };
  rug: { x0: number; x1: number; y0: number; y1: number } | null;
  wall: { spots: Pt[] };
};

const STOP = Symbol('stop');
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const chance = (p: number) => Math.random() < p;

export function Cats() {
  const [view, setView] = useState<Record<Name, View>>({
    black: { pose: 'sit', facing: 1, level: 'floor', pets: 0, tilt: 0 },
    white: { pose: 'sleep', facing: -1, level: 'floor', pets: 0, tilt: 0 },
  });
  const [moth, setMoth] = useState<Pt | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const els = useRef<Record<Name, HTMLDivElement | null>>({ black: null, white: null });
  const pos = useRef<Record<Name, Pt & { s: number }>>({ black: { x: 30, y: 57, s: 0.8 }, white: { x: 52, y: 54, s: 0.7 } });
  const lvl = useRef<Record<Name, Level>>({ black: 'floor', white: 'floor' });
  const posture = useRef<Record<Name, Pose>>({ black: 'sit', white: 'sleep' });
  const anims = useRef<Record<Name, Animation | null>>({ black: null, white: null });
  const tokens = useRef<Record<Name, number>>({ black: 0, white: 0 });
  const orders = useRef<Record<Name, null | ((t: number) => Promise<void>)>>({ black: null, white: null });
  const zones = useRef<Zones | null>(null);
  const alive = useRef(true);
  const sillTaken = useRef<Name | null>(null);
  const awakeSince = useRef<Record<Name, number>>({ black: Date.now(), white: Date.now() - 30000 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const interruptRef = useRef<(n: Name) => void>(() => undefined);
  const showRef = useRef<(n: Name, p: Partial<View>) => void>(() => undefined);

  useEffect(() => {
    alive.current = true;
    const host = root.current;
    const stage = host?.parentElement;
    if (!host || !stage) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------------- where things are, measured from the room itself ---------------- */
    const measure = () => {
      const R = stage.getBoundingClientRect();
      if (!R.width) return;
      const px = (r: DOMRect) => ({
        l: ((r.left - R.left) / R.width) * 100,
        r: ((r.right - R.left) / R.width) * 100,
        t: ((r.top - R.top) / R.height) * 100,
        b: ((r.bottom - R.top) / R.height) * 100,
      });
      const q = (sel: string) => stage.querySelector(sel)?.getBoundingClientRect();
      const floor = q('.po-floor');
      const table = q('.po-table');
      const win = q('.po-window .rw-frame') ?? q('.po-window');
      const chair = q('.po-chair');
      const rug = q('.po-rug');
      const write = q('.po-write');
      if (!floor || !table) return;
      const F = px(floor);
      const T = px(table);
      const phone = R.width / R.height < 0.85;
      const z: Zones = {
        floor: { x0: phone ? 8 : 12, x1: phone ? 92 : 88, y0: F.t + 1.6, y1: T.t - 0.8 },
        sill: null,
        table: { x0: write ? px(write).r + 2 : 44, x1: phone ? 86 : 84, y0: T.t + (phone ? 6 : 5), y1: T.t + (phone ? 10 : 11) },
        rug: null,
        wall: { spots: [] },
      };
      if (win) {
        const W = px(win);
        const C = chair ? px(chair) : null;
        z.sill = { x0: W.l + (W.r - W.l) * 0.26, x1: W.r - (W.r - W.l) * 0.1, y: W.b + 0.4, avoid: C ? [C.l - 4, C.r + 4] : [50, 50] };
      }
      if (rug) {
        const G = px(rug);
        const y0 = Math.max(G.t, z.floor.y0);
        const y1 = Math.min(G.b, z.floor.y1);
        if (y1 > y0) z.rug = { x0: Math.max(G.l, 20) + 4, x1: Math.min(G.r, 80) - 4, y0, y1 };
      }
      const wy = F.t;
      const winBottom = z.sill ? z.sill.y : wy - 8;
      for (let i = 0; i < 6; i++) {
        const left = i % 2 === 0;
        const x = phone ? rand(12, 88) : left ? rand(10, 22) : rand(78, 90);
        const y = phone ? rand(winBottom + 2, wy - 3) : rand(wy - 11, wy - 5);
        z.wall.spots.push({ x, y });
      }
      zones.current = z;
    };
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(stage);

    /* ---------------- helpers ---------------- */
    const facingNow: Record<Name, 1 | -1> = { black: 1, white: -1 };
    const view0 = (n: Name) => ({ facing: facingNow[n] });
    const scaleAt = (level: Level, y: number) => {
      const z = zones.current!;
      if (level === 'table') return 1.05 + Math.min(1, Math.max(0, (y - z.table.y0) / (z.table.y1 - z.table.y0))) * 0.2;
      if (level === 'sill') return 0.62;
      const d = Math.min(1, Math.max(0, (y - z.floor.y0) / (z.floor.y1 - z.floor.y0)));
      return 0.66 + d * 0.22;
    };
    const place = (n: Name) => {
      const el = els.current[n];
      if (!el) return;
      const p = pos.current[n];
      el.style.left = p.x + '%';
      el.style.top = p.y + '%';
      el.style.transform = `scale(${p.s})`;
    };
    const show = (n: Name, patch: Partial<View>) => {
      if (patch.facing) facingNow[n] = patch.facing;
      if (patch.pose) posture.current[n] = patch.pose;
      if (patch.level) lvl.current[n] = patch.level;
      setView((v) => ({ ...v, [n]: { ...v[n], ...patch } }));
    };
    const check = (n: Name, t: number) => {
      if (!alive.current || tokens.current[n] !== t) throw STOP;
    };
    const wait = async (n: Name, t: number, ms: number) => {
      await new Promise((r) => setTimeout(r, ms));
      check(n, t);
    };
    /** Animate along points (each with optional scale); `arc` lifts the middle for a jump. */
    const travel = async (n: Name, t: number, pts: (Pt & { s?: number; e?: string })[], ms: number, easing = 'linear') => {
      const el = els.current[n];
      if (!el) return;
      const from = pos.current[n];
      const frames: Keyframe[] = [{ left: from.x + '%', top: from.y + '%', transform: `scale(${from.s})` }];
      for (const p of pts) {
        const f: Keyframe = { left: p.x + '%', top: p.y + '%', transform: `scale(${p.s ?? from.s})` };
        frames[frames.length - 1].easing = p.e ?? 'linear';
        frames.push(f);
      }
      const a = el.animate(frames, { duration: ms, easing, fill: 'forwards' });
      anims.current[n] = a;
      try {
        await a.finished;
      } catch {
        /* cancelled */
      }
      if (anims.current[n] === a) {
        const last = pts[pts.length - 1];
        pos.current[n] = { x: last.x, y: last.y, s: last.s ?? from.s };
        place(n);
        a.cancel();
        anims.current[n] = null;
      }
      check(n, t);
    };
    /** Walk (or gallop) along a gentle curve, legs keeping time with the ground speed. */
    const walkTo = async (n: Name, t: number, x: number, y: number, run = false) => {
      const el = els.current[n];
      const p = pos.current[n];
      const level = lvl.current[n];
      const dx = x - p.x;
      const dy = (y - p.y) * 2.2;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.8 || !el) return;
      const facing: 1 | -1 = dx >= 0 ? 1 : -1;
      if (facing !== view0(n).facing) {
        // turn round first, unhurried
        show(n, { pose: 'stand', facing });
        await wait(n, t, run ? 160 : 360);
      }
      const speed = (run ? rand(20, 27) : rand(4, 5.6)) * (level === 'table' ? 1.25 : 1);
      // the body moves about 0.55 of its own width per stride; keep the feet planted
      const stage = el.parentElement!.parentElement!;
      const widthPct = (el.offsetWidth / stage.clientWidth) * 100;
      const stride = widthPct * 0.55 * ((p.s + scaleAt(level, y)) / 2) * (run ? 1.9 : 1);
      el.style.setProperty('--gait', `${Math.round(Math.max(run ? 280 : 650, Math.min(run ? 460 : 1300, (stride / speed) * 1000)))}ms`);
      show(n, { pose: run ? 'run' : 'walk', facing });
      // a soft curve: one control point off to the side
      const bend = (Math.random() - 0.5) * Math.min(dist, 30) * 0.35;
      const cx = (p.x + x) / 2 + (-dy / (dist || 1)) * bend * 0.4;
      const cy = (p.y + y) / 2 + (dx / (dist || 1)) * bend * 0.12;
      const pts: (Pt & { s: number })[] = [];
      const N = 6;
      for (let i = 1; i <= N; i++) {
        const u = i / N;
        const px = (1 - u) * (1 - u) * p.x + 2 * (1 - u) * u * cx + u * u * x;
        const py = (1 - u) * (1 - u) * p.y + 2 * (1 - u) * u * cy + u * u * y;
        pts.push({ x: px, y: py, s: scaleAt(level, py) });
      }
      const ms = (dist / speed) * 1000;
      await travel(n, t, pts, ms, run ? 'cubic-bezier(.45,.05,.35,1)' : 'cubic-bezier(.4,.08,.4,1)');
    };
    /** A real cat's amble: a few legs of a journey with pauses to sniff or look about. */
    const amble = async (n: Name, t: number, x: number, y: number) => {
      const p = pos.current[n];
      if (chance(0.45) && Math.hypot(x - p.x, y - p.y) > 14) {
        const u = rand(0.35, 0.65);
        await walkTo(n, t, p.x + (x - p.x) * u, p.y + (y - p.y) * u + rand(-1, 1));
        show(n, { pose: 'stand' });
        await wait(n, t, rand(700, 1800));
      }
      await walkTo(n, t, x, y);
    };
    /** A crouch, a gather, and a leap in an arc. */
    const jump = async (n: Name, t: number, x: number, y: number, to: Level, height: number, tilt = 0) => {
      const p = pos.current[n];
      const f: 1 | -1 = x >= p.x ? 1 : -1;
      if (f !== facingNow[n]) {
        show(n, { pose: 'stand', facing: f });
        await wait(n, t, 320);
      }
      show(n, { pose: 'crouch' });
      await wait(n, t, rand(500, 900));
      const peak = Math.min(p.y, y) - height;
      const s1 = scaleAt(to === 'table' ? 'table' : lvl.current[n], y);
      show(n, { pose: 'leap', level: 'air', tilt });
      const dur = 380 + Math.abs(y - p.y) * 18 + Math.abs(x - p.x) * 6;
      await travel(
        n,
        t,
        [
          { x: (p.x + x) / 2, y: peak, s: (p.s + s1) / 2, e: 'cubic-bezier(.2,.6,.4,1)' },
          { x, y, s: s1, e: 'cubic-bezier(.6,0,.8,.4)' },
        ],
        dur,
      );
      show(n, { level: to, tilt: 0, pose: 'crouch' });
      await wait(n, t, 260);
    };

    /* ---------------- things a cat likes to do ---------------- */
    const other = (n: Name): Name => (n === 'black' ? 'white' : 'black');
    const randFloor = (): Pt => {
      const f = zones.current!.floor;
      return { x: rand(f.x0, f.x1), y: rand(f.y0, f.y1) };
    };

    const sitAWhile = async (n: Name, t: number, ms: number) => {
      show(n, { pose: 'sit' });
      if (ms > 3000 && chance(0.4)) {
        await wait(n, t, ms * 0.3);
        show(n, { pose: 'groom' });
        await wait(n, t, rand(2400, 4200));
        show(n, { pose: 'sit' });
        await wait(n, t, ms * 0.4);
        return;
      }
      await wait(n, t, ms);
    };

    const nap = async (n: Name, t: number) => {
      const z = zones.current!;
      const o = other(n);
      let spot: Pt;
      const op = pos.current[o];
      if (posture.current[o] === 'sleep' && lvl.current[o] === 'floor' && chance(0.6)) spot = { x: op.x + (op.x > 50 ? -6 : 6), y: op.y + 0.6 };
      else if (z.rug) {
        // on the rug, but to one side, so the "Open when…" box doesn't hide the cat
        const left = chance(0.5);
        spot = { x: left ? rand(z.rug.x0, 43) : rand(57, z.rug.x1), y: rand(z.rug.y0, z.rug.y1) };
      }
      else spot = randFloor();
      await amble(n, t, spot.x, spot.y);
      // turn about once or twice, settle, then curl up
      show(n, { pose: 'stand', facing: chance(0.5) ? 1 : -1 });
      await wait(n, t, 600);
      show(n, { pose: 'sit' });
      await wait(n, t, rand(900, 1600));
      show(n, { pose: 'sleep' });
      await wait(n, t, rand(16000, 32000));
      show(n, { pose: 'stretch' });
      awakeSince.current[n] = Date.now();
      await wait(n, t, 2800);
      await sitAWhile(n, t, rand(1200, 2500));
    };

    const watchRain = async (n: Name, t: number) => {
      const z = zones.current!;
      if (!z.sill || sillTaken.current) return sitAWhile(n, t, 2000);
      sillTaken.current = n;
      try {
        let x = rand(z.sill.x0, z.sill.x1);
        if (x > z.sill.avoid[0] && x < z.sill.avoid[1]) x = x < 50 ? z.sill.avoid[0] - 2 : z.sill.avoid[1] + 2;
        await walkTo(n, t, x + (pos.current[n].x < x ? -4 : 4), z.floor.y0 + 0.4);
        await jump(n, t, x, z.sill.y, 'sill', 6);
        show(n, { pose: 'back' });
        await wait(n, t, rand(15000, 30000));
        // down again
        const down = { x: x + (chance(0.5) ? -7 : 7), y: z.floor.y0 + rand(0.5, 2.5) };
        show(n, { pose: 'sit', facing: down.x > x ? 1 : -1 });
        await wait(n, t, 700);
        await jump(n, t, down.x, down.y, 'floor', 2.5);
        await sitAWhile(n, t, rand(1000, 2000));
      } finally {
        if (sillTaken.current === n) sillTaken.current = null;
      }
    };

    const mothHunt = async (n: Name, t: number) => {
      const z = zones.current!;
      const spot = z.wall.spots[Math.floor(Math.random() * z.wall.spots.length)];
      setMoth({ ...spot });
      try {
        await walkTo(n, t, spot.x + (pos.current[n].x < spot.x ? -2 : 2), z.floor.y0 + 0.3);
        show(n, { pose: 'sit', facing: pos.current[n].x < spot.x ? 1 : -1 });
        await wait(n, t, 1100);
        const tries = chance(0.5) ? 2 : 1;
        for (let i = 0; i < tries; i++) {
          const base = { ...pos.current[n] };
          show(n, { pose: 'crouch' });
          await wait(n, t, rand(500, 900));
          // straight up the wall, paws reaching, then a slide back down
          show(n, { pose: 'leap', level: 'air', tilt: base.x < spot.x ? -64 : 64 });
          await travel(n, t, [{ x: spot.x, y: spot.y + 6, s: base.s, e: 'cubic-bezier(.15,.7,.35,1)' }], 360);
          await wait(n, t, 180);
          await travel(n, t, [{ x: base.x, y: base.y, s: base.s, e: 'cubic-bezier(.55,0,.85,.4)' }], 430);
          show(n, { pose: 'crouch', level: 'floor', tilt: 0 });
          await wait(n, t, 300);
          if (i === 0 && tries > 1) {
            setMoth({ x: spot.x + rand(-3, 3), y: spot.y - rand(1, 3) });
            show(n, { pose: 'sit' });
            await wait(n, t, 900);
          }
        }
      } finally {
        setMoth(null);
      }
      await sitAWhile(n, t, rand(1500, 2500));
    };

    const tableVisit = async (n: Name, t: number) => {
      const z = zones.current!;
      const x = rand(z.table.x0 + 4, z.table.x1 - 4);
      await walkTo(n, t, x + (chance(0.5) ? -5 : 5), z.floor.y1);
      await jump(n, t, x, z.table.y0 + 1, 'table', 7);
      await sitAWhile(n, t, rand(2500, 5000));
      if (chance(0.6)) await walkTo(n, t, rand(z.table.x0, z.table.x1), rand(z.table.y0, z.table.y1));
      await sitAWhile(n, t, rand(2000, 4000));
      // back down behind the table
      const back = { x: rand(z.floor.x0 + 10, z.floor.x1 - 10), y: z.floor.y1 - rand(0.5, 2) };
      await walkTo(n, t, pos.current[n].x, z.table.y0);
      await jump(n, t, back.x, back.y, 'floor', 5);
      await sitAWhile(n, t, 1200);
    };

    /** Chase: this cat gives chase, the other bolts; a pounce, then a round of paw-batting. */
    const play = async (n: Name, t: number) => {
      const o = other(n);
      const f = zones.current!.floor;
      const op = pos.current[o];
      const flee = { x: op.x > 50 ? rand(f.x0, f.x0 + 18) : rand(f.x1 - 18, f.x1), y: rand(f.y0, f.y1) };
      orders.current[o] = async (ot: number) => {
        await wait(o, ot, 250);
        await walkTo(o, ot, flee.x, flee.y, true);
        show(o, { pose: 'stand', facing: pos.current[n].x > flee.x ? 1 : -1 });
        await wait(o, ot, 450);
        show(o, { pose: 'sit' });
        await wait(o, ot, 1300);
        for (let i = 0; i < 2; i++) {
          show(o, { pose: 'bat' });
          await wait(o, ot, 1100);
          show(o, { pose: 'sit' });
          await wait(o, ot, 700);
        }
        await wait(o, ot, rand(800, 1800));
      };
      interrupt(o);
      await wait(n, t, 500);
      const near = { x: flee.x + (flee.x > pos.current[n].x ? -14 : 14), y: flee.y };
      await walkTo(n, t, near.x, near.y, true);
      await jump(n, t, flee.x + (flee.x > near.x ? -6 : 6), flee.y, 'floor', 2.2);
      show(n, { pose: 'sit', facing: flee.x > pos.current[n].x ? 1 : -1 });
      await wait(n, t, 500);
      for (let i = 0; i < 2; i++) {
        show(n, { pose: 'bat' });
        await wait(n, t, 1100);
        show(n, { pose: 'sit' });
        await wait(n, t, 700);
      }
      await sitAWhile(n, t, rand(1000, 2000));
    };

    const choose = async (n: Name, t: number) => {
      const order = orders.current[n];
      if (order) {
        orders.current[n] = null;
        return order(t);
      }
      const level = lvl.current[n];
      // if a pet interrupted it up somewhere, settle back to the floor first
      if (level === 'table') {
        const z = zones.current!;
        await walkTo(n, t, pos.current[n].x, z.table.y0);
        return jump(n, t, rand(z.floor.x0 + 8, z.floor.x1 - 8), z.floor.y1 - 1, 'floor', 5);
      }
      if (level === 'sill') {
        const z = zones.current!;
        return jump(n, t, pos.current[n].x + 7, z.floor.y0 + 1, 'floor', 2.5);
      }
      const o = other(n);
      const sleepy = Date.now() - awakeSince.current[n] > 45000;
      const otherFree = posture.current[o] !== 'sleep' && lvl.current[o] === 'floor';
      const r = Math.random();
      if (sleepy && r < 0.55) return nap(n, t);
      if (r < 0.2 && otherFree) return play(n, t);
      if (r < 0.34) return watchRain(n, t);
      if (r < 0.44) return mothHunt(n, t);
      if (r < 0.52) {
        show(n, { pose: 'stretch' });
        await wait(n, t, 2800);
        return sitAWhile(n, t, rand(1000, 2000));
      }
      if (r < 0.57) return tableVisit(n, t);
      if (r < 0.72) return sitAWhile(n, t, rand(3000, 6500));
      const p = randFloor();
      if (chance(0.15)) await walkTo(n, t, p.x, p.y, true);
      else await amble(n, t, p.x, p.y);
      return sitAWhile(n, t, rand(1500, 3500));
    };

    const interrupt = (n: Name) => {
      tokens.current[n] += 1;
      const a = anims.current[n];
      const el = els.current[n];
      if (a && el) {
        try {
          a.commitStyles();
        } catch {}
        a.cancel();
        anims.current[n] = null;
        const R = stage.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        // read back where it actually is (the element is anchored at its feet, centred)
        const x = ((r.left + r.width / 2 - R.left) / R.width) * 100;
        const y = (parseFloat(el.style.top) || pos.current[n].y);
        pos.current[n] = { ...pos.current[n], x, y };
        place(n);
        if (lvl.current[n] === 'air') show(n, { level: 'floor', tilt: 0 });
      }
    };
    interruptRef.current = interrupt;
    showRef.current = show;

    const life = async (n: Name) => {
      while (alive.current) {
        const t = tokens.current[n];
        try {
          await choose(n, t);
        } catch (e) {
          if (e !== STOP) console.error(e);
        }
        await new Promise((r) => setTimeout(r, 60));
      }
    };

    // start: place them where they are, then begin
    const start = () => {
      measure();
      const z = zones.current;
      if (!z) return window.setTimeout(start, 200);
      const f = z.floor;
      pos.current.black = { x: f.x0 + (f.x1 - f.x0) * 0.22, y: f.y0 + (f.y1 - f.y0) * 0.75, s: 0 };
      pos.current.black.s = scaleAt('floor', pos.current.black.y);
      const bed = z.rug ? { x: Math.max(z.rug.x0, 40), y: (z.rug.y0 + z.rug.y1) / 2 } : { x: 40, y: f.y0 + 2 };
      pos.current.white = { ...bed, s: scaleAt('floor', bed.y) };
      place('black');
      place('white');
      if (reduced) return;
      window.setTimeout(() => life('black'), 2200);
      window.setTimeout(() => {
        // the white cat is mid-nap when you arrive
        const t = tokens.current.white;
        wait('white', t, rand(9000, 16000))
          .then(() => {
            show('white', { pose: 'stretch' });
            awakeSince.current.white = Date.now();
            return wait('white', t, 2800);
          })
          .catch(() => undefined)
          .finally(() => life('white'));
      }, 100);
    };
    const t0 = window.setTimeout(start, 150);

    return () => {
      alive.current = false;
      clearTimeout(t0);
      ro.disconnect();
      for (const n of ['black', 'white'] as Name[]) anims.current[n]?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastPurr = useRef<Record<Name, number>>({ black: 0, white: 0 });
  function stroke(n: Name) {
    const now = Date.now();
    if (now - lastPurr.current[n] < 2600) return;
    lastPurr.current[n] = now;
    ambient().purr(2.4);
    setView((v) => ({ ...v, [n]: { ...v[n], pets: v[n].pets + 1 } }));
  }

  function pet(n: Name) {
    lastPurr.current[n] = Date.now();
    ambient().purr(2.6);
    const asleep = posture.current[n] === 'sleep';
    const onSill = lvl.current[n] === 'sill';
    setView((v) => ({ ...v, [n]: { ...v[n], pets: v[n].pets + 1 } }));
    if (asleep || onSill) return; // purrs in its sleep, or keeps watching the rain
    interruptRef.current(n);
    showRef.current(n, { pose: 'sit' });
    // the life loop picks up again on its own after a short, contented pause
    const t = tokens.current[n];
    orders.current[n] = async () => {
      await new Promise((r) => setTimeout(r, 3200));
      if (tokens.current[n] !== t) throw STOP;
    };
  }

  return (
    <div className="cats" ref={root}>
      {(['black', 'white'] as Name[]).map((n) => {
        const v = view[n];
        return (
          <div
            key={n}
            ref={(el) => {
              els.current[n] = el;
            }}
            className={`cat cat-${n} pose-${v.pose} lvl-${v.level}`}
            style={{ left: `${pos.current[n].x}%`, top: `${pos.current[n].y}%` }}
          >
            <div className="cat-face" style={{ scale: `${v.facing} 1` }}>
              <div className="cat-tilt" style={{ rotate: `${v.tilt * v.facing}deg` }}>
                <CatArt name={n} />
              </div>
            </div>
            {v.pose === 'sleep' && (
              <span className="cat-z" aria-hidden="true">
                <span>z</span>
                <span>z</span>
                <span>z</span>
              </span>
            )}
            {v.pets > 0 && (
              <span className="cat-heart" key={v.pets} aria-hidden="true">
                ♥
              </span>
            )}
            <button
              type="button"
              className="cat-hit"
              onPointerEnter={(e) => e.pointerType === 'mouse' && stroke(n)}
              onClick={() => pet(n)}
              aria-label={`Pet the ${n} cat`}
            />
          </div>
        );
      })}
      {moth && (
        <span className="cat-moth" style={{ left: `${moth.x}%`, top: `${moth.y}%` }} aria-hidden="true">
          <svg viewBox="0 0 20 14">
            <path className="w1" d="M10 7C6 1 1 1 1 5s5 4 9 2Z" />
            <path className="w2" d="M10 7c4-6 9-6 9-2s-5 4-9 2Z" />
            <path d="M10 4v7" stroke="#3a2a22" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </span>
      )}
    </div>
  );
}

/* ================================================================== */
/* The drawing: every pose, facing right, standing on y = 86.         */
/* ================================================================== */
function Head({ name, x = 0, y = 0, r = 0, lid = false }: { name: Name; x?: number; y?: number; r?: number; lid?: boolean }) {
  return (
    <g className="head" transform={`translate(${x} ${y}) rotate(${r} 110 38)`}>
      <g className="head-in" style={{ transformOrigin: '108px 40px' }}>
        <path className="fur2" d="M104 27L105 11L113 21Z" />
        <path fill={`url(#cf-${name})`} d="M100 36C100 27 106 21 115 21C123 21 129 26 129 33C129 35 130 37 133 39C134 41 133 43 130 44C127 46 122 47 116 47C107 47 100 43 100 36Z" />
        <g className="ear" style={{ transformOrigin: '119px 24px' }}>
          <path fill={`url(#cf-${name})`} d="M114 23L122 8L125 25Z" />
          <path className="ear-in" d="M117 21.5L121.8 12.5L123 23Z" />
        </g>
        {lid ? (
          <path className="lid" d="M117 31.5q3 2 6 0" />
        ) : (
          <g className="eye-g">
            <path className="eye" d="M116.6 30.6c1.6-1.9 5-1.9 6.6 0-1.6 1.9-5 1.9-6.6 0Z" />
            <path className="pupil" d="M120 28.9v3.4" />
            <circle className="glint" cx="121.2" cy="29.8" r=".55" />
          </g>
        )}
        <path className="nose" d="M131.4 39.4l1.9 1.3-2.3.7Z" />
        <path className="mouth" d="M131.5 41.6c-.6 1.6-2.2 2-3.4 1.4" />
        <path className="whisk" d="M127 41l15-2M127 42.4l14 1.6M126 43.6l12 4.4" />
      </g>
    </g>
  );
}

function Leg({ cls, hip, knee, upper, lower, paw, far }: { cls: string; hip: string; knee: string; upper: string; lower: string; paw: [number, number]; far?: boolean }) {
  return (
    <g className={`lg ${cls}`} style={{ transformOrigin: hip }}>
      <path className={far ? 'fur2' : 'furf'} d={upper} />
      <g className="shin" style={{ transformOrigin: knee }}>
        <path className={far ? 'fur2' : 'furf'} d={lower} />
        <ellipse className={far ? 'fur2' : 'furf'} cx={paw[0]} cy={paw[1]} rx="4.4" ry="2" />
      </g>
    </g>
  );
}

/** A tail in three hinged segments, so it can ripple. */
function Tail({ segs, pivots, w = [6.5, 5.6, 4.6] }: { segs: [string, string, string]; pivots: [string, string, string]; w?: number[] }) {
  return (
    <g className="tl t1" style={{ transformOrigin: pivots[0] }}>
      <path className="tail-s" d={segs[0]} strokeWidth={w[0]} />
      <g className="tl t2" style={{ transformOrigin: pivots[1] }}>
        <path className="tail-s" d={segs[1]} strokeWidth={w[1]} />
        <g className="tl t3" style={{ transformOrigin: pivots[2] }}>
          <path className="tail-s tip" d={segs[2]} strokeWidth={w[2]} />
        </g>
      </g>
    </g>
  );
}

const HIND_U = (dx: number) => `M${33 + dx} 50C${33 + dx} 45 ${44 + dx} 45 ${45 + dx} 51L${47 + dx} 66C${47 + dx} 70 ${41 + dx} 71 ${40 + dx} 67Z`;
const HIND_L = (dx: number) => `M${40 + dx} 65L${46.5 + dx} 65.5L${42 + dx} 84C${41.5 + dx} 86 ${35.5 + dx} 86 ${36 + dx} 84Z`;
const FRONT_U = (dx: number) => `M${88 + dx} 49C${88 + dx} 45 ${97 + dx} 45 ${97 + dx} 50L${96 + dx} 68C${96 + dx} 71 ${90 + dx} 71 ${90 + dx} 68Z`;
const FRONT_L = (dx: number) => `M${90 + dx} 67L${96 + dx} 67L${95.5 + dx} 84C${95 + dx} 86 ${89.5 + dx} 86 ${90 + dx} 84Z`;

function CatArt({ name }: { name: Name }) {
  const fur = `url(#cf-${name})`;
  return (
    <svg className="cat-svg" viewBox="0 0 140 90" aria-hidden="true">
      <defs>
        <linearGradient id={`cf-${name}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" className="c-top" />
          <stop offset=".55" className="c-mid" />
          <stop offset="1" className="c-low" />
        </linearGradient>
      </defs>
      <ellipse className="cat-shadow" cx="66" cy="86.6" rx="40" ry="3.2" />

      {/* -------- walking and galloping -------- */}
      <g className="p p-move">
        <g className="spine" style={{ transformOrigin: '66px 60px' }}>
          <Leg cls="hf" far hip="40px 50px" knee="45px 66px" upper={HIND_U(-5)} lower={HIND_L(-5)} paw={[33.5, 85]} />
          <Leg cls="ff" far hip="88px 50px" knee="88px 68px" upper={FRONT_U(-5)} lower={FRONT_L(-5)} paw={[87.5, 85]} />
          <Tail
            segs={['M32 47Q24 44 20 38', 'M20 38Q16 31 16 24', 'M16 24Q16 16 21 12']}
            pivots={['32px 47px', '20px 38px', '16px 24px']}
          />
          <path fill={fur} d="M30 52C27 41 37 34 51 34C63 34 72 36 85 35C97 34 106 39 107 48C108 56 102 61 94 62C82 64 72 63 60 63C47 63 35 62 31 58C30 56 30 54 30 52Z" />
          <path className="sheen" d="M40 38C52 35 70 37 86 36.5" />
          <Leg cls="hn" hip="40px 50px" knee="45px 66px" upper={HIND_U(0)} lower={HIND_L(0)} paw={[38.5, 85]} />
          <Leg cls="fn" hip="93px 50px" knee="93px 68px" upper={FRONT_U(0)} lower={FRONT_L(0)} paw={[92.5, 85]} />
          <Head name={name} />
        </g>
      </g>

      {/* -------- sitting (and batting a paw) -------- */}
      <g className="p p-sit">
        <path className="fur2" d="M67 60L72 60L71.5 85L66.5 85Z" />
        <path fill={fur} d="M40 86C26 86 22 74 25 64C28 52 38 45 52 43C62 41 72 44 76 52C80 60 79 70 77 78C76 82 77 85 79 86Z" />
        <path className="sheen" d="M32 60C36 50 46 45 56 44" />
        <ellipse fill={fur} cx="36" cy="85" rx="8" ry="2.4" />
        <g className="bat-leg" style={{ transformOrigin: '76px 58px' }}>
          <path className="furf" d="M73 57L79.5 57L78.8 84C78.5 86 73.2 86 73.4 84Z" />
          <ellipse className="furf" cx="76.2" cy="85" rx="4.4" ry="2" />
        </g>
        <Tail
          segs={['M33 84Q44 89.5 56 88.5', 'M56 88.5Q66 88 72 86', 'M72 86Q78 84 80 80.5']}
          pivots={['33px 84px', '56px 88.5px', '72px 86px']}
          w={[6, 5.4, 4.6]}
        />
        {/* the neck, joining head to chest */}
        <path fill={fur} d="M54 46C56 38 63 33 70 33C75 33 78 36 79 41C79 47 76 52 72 55C66 52 59 50 54 46Z" />
        <Head name={name} x={-38} y={-5} />
      </g>

      {/* -------- sitting seen from behind, on the sill, watching the rain -------- */}
      <g className="p p-back">
        <Tail
          segs={['M70 84Q72 90 71 97', 'M71 97Q70 103 72 109', 'M72 109Q74 114 71 118']}
          pivots={['70px 84px', '71px 97px', '72px 109px']}
          w={[6.4, 5.6, 4.8]}
        />
        <path fill={fur} d="M70 86C52 86 46 74 49 62C52 50 60 44 70 43C80 44 88 50 91 62C94 74 88 86 70 86Z" />
        <path className="sheen" d="M58 52C64 47 76 47 82 52" />
        <g className="back-head" style={{ transformOrigin: '70px 40px' }}>
          <path fill={fur} d="M58 30C58 21 63 16 70 16C77 16 82 21 82 30C82 37 77 41 70 41C63 41 58 37 58 30Z" />
          <g className="ear" style={{ transformOrigin: '63px 20px' }}>
            <path fill={fur} d="M59 24L60 8.5L67.5 18Z" />
          </g>
          <g className="ear ear-b" style={{ transformOrigin: '77px 20px' }}>
            <path fill={fur} d="M72.5 18L80 8.5L81 24Z" />
          </g>
        </g>
      </g>

      {/* -------- curled up asleep -------- */}
      <g className="p p-sleep">
        <g className="breath" style={{ transformOrigin: '66px 86px' }}>
          <path fill={fur} d="M28 86C22 72 36 60 62 60C88 60 104 68 104 78C104 84 99 86 90 86Z" />
          <path className="sheen" d="M38 68C48 62 64 61 80 62" />
          <path fill={fur} d="M84 76C84 69 89 64 96 64C103 64 108 69 107 75C106 81 101 85 95 85C89 85 84 81 84 76Z" />
          <path className="fur2" d="M87 69L88 58.5L94 65Z" />
          <g className="ear" style={{ transformOrigin: '101px 62px' }}>
            <path fill={fur} d="M98 64L104 55.5L105.5 70Z" />
            <path className="ear-in" d="M100 64L103.6 58.6L104.4 67Z" />
          </g>
          <path className="lid" d="M97 75q3 2.2 6 0" />
          <path className="tail-s" d="M30 84C46 91 80 91 98 86.5" strokeWidth="6" />
        </g>
      </g>

      {/* -------- the long play-bow stretch -------- */}
      <g className="p p-stretch">
        <g className="stretch-body" style={{ transformOrigin: '36px 84px' }}>
          <path className="fur2" d="M29 52L35 52L34 84L28 84Z" />
          <path className="fur2" d="M82 66L117 80L116 84.5L80 72Z" />
          <Tail
            segs={['M30 46Q24 36 26 26', 'M26 26Q28 17 34 13', 'M34 13Q39 10 43 11']}
            pivots={['30px 46px', '26px 26px', '34px 13px']}
          />
          <path fill={fur} d="M28 44C30 34 44 32 58 40C70 47 82 57 94 64C100 68 100 73 93 73C78 73 46 63 34 58C29 56 27 50 28 44Z" />
          <path className="sheen" d="M34 38C42 35 52 37 60 42" />
          <path className="furf" d="M34 52L41 52L40 84L33 84Z" />
          <ellipse className="furf" cx="36.5" cy="85" rx="4.6" ry="2" />
          <path className="furf" d="M86 68L123 82L122 86.5L84 74Z" />
          <ellipse className="furf" cx="123" cy="84.8" rx="4.6" ry="2" />
          <Head name={name} x={6} y={32} r={8} lid />
        </g>
      </g>

      {/* -------- crouched, wiggling, about to spring -------- */}
      <g className="p p-crouch">
        <g className="crouch-body" style={{ transformOrigin: '40px 86px' }}>
          <path className="fur2" d="M82 76L88 76L90 85L84 85Z" />
          <Tail
            segs={['M31 68Q20 68 12 71', 'M12 71Q6 73 3 71', 'M3 71Q1 68 3 65']}
            pivots={['31px 68px', '12px 71px', '3px 71px']}
          />
          <path fill={fur} d="M30 72C28 61 40 55 54 55C68 55 80 57 92 59C102 61 108 67 106 75C104 81 96 83 86 83C70 84 50 84 38 82C32 81 30 77 30 72Z" />
          <path className="sheen" d="M40 59C52 56 70 57 86 59" />
          <ellipse fill={fur} cx="42" cy="85" rx="9" ry="2.6" />
          <path className="furf" d="M88 76L95 76L97 84.5L91 84.5Z" />
          <ellipse className="furf" cx="94.5" cy="85.2" rx="4.4" ry="1.9" />
          <Head name={name} x={6} y={28} r={4} />
        </g>
      </g>

      {/* -------- mid-leap -------- */}
      <g className="p p-leap">
        <path className="fur2" d="M94 46L122 52L121 56.5L93 53Z" />
        <path className="fur2" d="M30 52L6 66L4 62L26 48.5Z" />
        <Tail
          segs={['M22 48Q12 44 4 41', 'M4 41Q-2 39 -6 35', 'M-6 35Q-8 31 -6 28']}
          pivots={['22px 48px', '4px 41px', '-6px 35px']}
        />
        <path fill={fur} d="M20 50C22 42 34 38 50 38C66 38 82 36 96 36C106 36 112 40 110 46C108 52 100 54 90 54C74 55 50 56 34 56C26 56 20 55 20 50Z" />
        <path className="sheen" d="M30 42C46 39 70 39 92 38" />
        <path className="furf" d="M98 44L127 48.5L126 53.5L97 51Z" />
        <path className="furf" d="M33 50L9 62L7 57.5L29 46Z" />
        <Head name={name} x={2} y={-2} r={-6} />
      </g>
    </svg>
  );
}
