'use client';

import { useEffect, type RefObject } from 'react';
import { ambient } from '@/lib/ambient';

/**
 * Makes the wall answer the cursor (or a finger): spider lilies and ivy leaves ruffle
 * when brushed, with a soft rustle; fireflies flare up and dart away, then drift back.
 *
 * The decorations themselves ignore pointer events (so they never block the letterbox),
 * so this hit-tests them against the pointer from one listener on the scene.
 */
export function useWallTouch(root: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || !enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let last: { x: number; y: number } | null = null;
    let next: { x: number; y: number; touch: boolean } | null = null;
    let lastRustle = 0;
    let lastSparkle = 0;

    const ruffle = (node: Element, dir: number, cls: string) => {
      if (node.classList.contains(cls)) return false;
      (node as HTMLElement).style.setProperty('--rd', String(dir));
      node.classList.add(cls);
      const done = () => {
        node.classList.remove(cls);
        node.removeEventListener('animationend', onEnd);
      };
      const onEnd = (e: Event) => {
        if ((e as AnimationEvent).animationName.startsWith('touch-')) done();
      };
      node.addEventListener('animationend', onEnd);
      window.setTimeout(done, 1600); // in case animationend never comes
      return true;
    };

    const startle = (fly: HTMLElement, px: number, py: number) => {
      if (fly.dataset.startled) return false;
      fly.dataset.startled = '1';
      const r = fly.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = cx - px;
      let dy = cy - py;
      const len = Math.hypot(dx, dy) || 1;
      const dist = 140 + Math.random() * 120;
      dx = (dx / len) * dist + (Math.random() - 0.5) * 60;
      dy = (dy / len) * dist - 40 - Math.random() * 60; // they tend to rise as they flee
      fly.classList.add('is-startled');
      fly.style.transition = 'translate 1.5s cubic-bezier(0.15, 0.85, 0.25, 1)';
      fly.style.translate = `${dx.toFixed(0)}px ${dy.toFixed(0)}px`;
      window.setTimeout(() => fly.classList.remove('is-startled'), 1000);
      window.setTimeout(() => {
        fly.style.transition = 'translate 6s ease-in-out';
        fly.style.translate = '0px 0px';
      }, 5000 + Math.random() * 3000);
      window.setTimeout(() => delete fly.dataset.startled, 11500);
      return true;
    };

    const hit = (r: DOMRect, x: number, y: number, pad: number) =>
      x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;

    const frame = () => {
      raf = 0;
      if (!next) return;
      const { x, y, touch } = next;
      const vx = last ? x - last.x : 0;
      const speed = last ? Math.hypot(x - last.x, y - last.y) : 0;
      last = { x, y };
      next = null;
      if (!touch && speed < 1.5) return; // a still cursor doesn't disturb anything
      const dir = vx < 0 ? -1 : 1;
      const now = performance.now();
      let rustled = 0;

      // spider lilies: brush anywhere on the flower head or stem
      el.querySelectorAll('.lily-sway').forEach((n) => {
        const r = n.getBoundingClientRect();
        if (r.width && hit(r, x, y, 4) && ruffle(n, dir, 'is-ruffled')) rustled += 1;
      });
      // ivy leaves
      el.querySelectorAll('.leaf-sway').forEach((n) => {
        const r = n.getBoundingClientRect();
        if (r.width && hit(r, x, y, 6) && ruffle(n, dir, 'is-ruffled')) rustled += 0.6;
      });
      if (rustled && now - lastRustle > 110) {
        lastRustle = now;
        ambient().rustle(Math.min(1, 0.35 + rustled * 0.25));
      }

      // fireflies: get close and they flare and dart off
      let startled = 0;
      el.querySelectorAll<HTMLElement>('.firefly').forEach((f) => {
        const r = f.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
        if (d < 70 && startle(f, x, y)) startled += 1;
      });
      if (startled && now - lastSparkle > 160) {
        lastSparkle = now;
        ambient().sparkle();
      }
    };

    const onMove = (e: PointerEvent) => {
      next = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' || e.type === 'pointerdown' };
      if (!raf) raf = requestAnimationFrame(frame);
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerdown', onMove, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onMove);
      cancelAnimationFrame(raf);
    };
  }, [root, enabled]);
}
