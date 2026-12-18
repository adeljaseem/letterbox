'use client';
import { useMemo } from 'react';

const COLORS = ['#a3283a', '#b8313f', '#8f2032', '#e9c98a', '#c4434f', '#efe3cc'];
const SHAPES = ['petal', 'petal', 'gold', 'petal', 'heart'] as const;

/** A soft burst of spider-lily petals, a few gold flecks and the odd tiny heart. */
export function Confetti({ count = 70 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        shape: SHAPES[i % SHAPES.length],
        color: COLORS[(i * 7) % COLORS.length],
        x: (Math.random() - 0.5) * 120,
        y: -(40 + Math.random() * 50),
        r: Math.random() * 720 - 360,
        d: Math.random() * 0.25,
        s: 0.7 + Math.random() * 0.8,
      })),
    [count],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`cf cf-${p.shape}`}
          style={
            {
              '--x': `${p.x}vw`,
              '--y': `${p.y}vh`,
              '--r': `${p.r}deg`,
              '--c': p.color,
              '--s': p.s,
              animationDelay: `${p.d}s`,
            } as React.CSSProperties
          }
        >
          {p.shape === 'heart' ? '♥' : ''}
        </span>
      ))}
    </div>
  );
}
