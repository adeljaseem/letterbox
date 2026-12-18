'use client';
import { useEffect, useRef, useState } from 'react';
import { PressedFlower, Stamp, StampArt } from '../art';

type Phase = 'idle' | 'taking' | 'peel' | 'flap' | 'slide' | 'done';

/** The mysterious envelope. Click: it's lifted out, the seal peels, the flap opens and the letter slides out. */
export function MysteryEnvelope({
  label,
  sealText = 'B',
  onOpened,
}: {
  label: React.ReactNode;
  sealText?: string;
  onOpened: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const timers = useRef<number[]>([]);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  function open() {
    if (phase !== 'idle') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return onOpened();
    const steps: [Phase, number][] = [
      ['taking', 0],
      ['peel', 650],
      ['flap', 1250],
      ['slide', 1900],
      ['done', 2750],
    ];
    steps.forEach(([p, at]) => timers.current.push(window.setTimeout(() => setPhase(p), at)));
    timers.current.push(window.setTimeout(onOpened, 2950));
  }

  return (
    <div className="mystery-wrap">
      <button
        ref={btn}
        type="button"
        className={`mystery phase-${phase}`}
        onClick={open}
        aria-label="Open the envelope"
        disabled={phase !== 'idle'}
      >
        <span className="me-back" />
        <span className="me-letter">
          <span className="me-letter-lines" />
        </span>
        <span className="me-front">
          <span className="me-label">{label}</span>
          <PressedFlower className="me-sticker" />
          <span className="me-postmark" aria-hidden="true">
            By hand · with love
          </span>
        </span>
        <span className="me-flap" />
        <span className="me-stamp">
          <Stamp style={{ rotate: '7deg' }}>
            <StampArt kind="bird" />
          </Stamp>
        </span>
        <span className="me-seal" aria-hidden="true">
          <span>{sealText}</span>
        </span>
      </button>
      <span className={'open-me hand ' + (phase === 'idle' ? '' : 'is-gone')} aria-hidden="true">
        Open me!
      </span>
    </div>
  );
}
