'use client';
import { useEffect, useState } from 'react';
import { ambient, setSoundPref, soundPref } from '@/lib/ambient';

/** A small brass-and-paper switch for the music. Browsers only allow sound after a tap,
    so it starts on the visitor's first click (unless they turned it off before). */
export function SoundToggle({ place }: { place: 'wall' | 'office' }) {
  const [on, setOn] = useState(false);
  const [wanted, setWanted] = useState(true);

  useEffect(() => {
    const pref = soundPref();
    setWanted(pref);
    if (!pref) return;
    const first = () => {
      ambient()
        .start()
        .then(() => setOn(true))
        .catch(() => undefined);
    };
    window.addEventListener('pointerdown', first, { once: true });
    window.addEventListener('keydown', first, { once: true });
    return () => {
      window.removeEventListener('pointerdown', first);
      window.removeEventListener('keydown', first);
    };
  }, []);

  useEffect(() => {
    ambient().setPlace(place);
  }, [place]);

  async function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    if (on) {
      ambient().stop();
      setOn(false);
      setSoundPref(false);
      setWanted(false);
    } else {
      setSoundPref(true);
      setWanted(true);
      await ambient().start();
      setOn(true);
    }
  }

  return (
    <button
      type="button"
      className={'sound-toggle ' + (on ? 'is-on' : '')}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Turn music off' : 'Turn music on'}
      title={on ? 'Music on' : wanted ? 'Tap anywhere for music' : 'Music off'}
    >
      <span className="st-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="st-label">{on ? 'music' : wanted ? 'tap for music' : 'music off'}</span>
    </button>
  );
}
