'use client';
import { useEffect, useRef, useState } from 'react';
import { PressedFlower, Stamp, StampArt } from '../art';
import { Confetti } from './confetti';

type Mode = 'reading' | 'declined' | 'accepting';

/** The keeper's letter, handwritten on old paper, ending with the invitation to be pen pals. */
export function IntroLetter({
  onAccept,
  onLeave,
  alreadyPenPal = false,
}: {
  onAccept: () => void;
  onLeave: () => void;
  alreadyPenPal?: boolean;
}) {
  const [mode, setMode] = useState<Mode>('reading');
  const [fold, setFold] = useState(false);
  const [page, setPage] = useState<1 | 2>(1);
  const [turning, setTurning] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const declinedRef = useRef<HTMLDivElement>(null);
  const t = useRef<number[]>([]);
  useEffect(() => {
    const timers = t.current;
    scroller.current?.focus({ preventScroll: true });
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (mode === 'declined') declinedRef.current?.focus();
  }, [mode]);

  function turnTo(p: 1 | 2) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setPage(p);
      scroller.current?.scrollTo({ top: 0 });
      return;
    }
    setTurning(true);
    t.current.push(
      window.setTimeout(() => {
        setPage(p);
        setTurning(false);
        scroller.current?.scrollTo({ top: 0 });
      }, 520),
    );
  }

  function accept() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setMode('accepting');
    if (reduce) return onAccept();
    t.current.push(window.setTimeout(() => setFold(true), 1900));
    t.current.push(window.setTimeout(onAccept, 2800));
  }

  return (
    <div className="letter-scroller" ref={scroller} tabIndex={-1} aria-label="A letter for you">
      <article
        key={page}
        className={'intro-letter parchment ' + (fold ? 'is-folding ' : '') + (turning ? 'is-turning ' : '') + (page === 2 ? 'is-page-2' : 'is-page-1')}
        aria-label={page === 1 ? 'The letter, page one' : 'The letter, page two'}
      >
        <div className="il-stamp">
          <Stamp style={{ rotate: page === 1 ? '6deg' : '-4deg' }}>
            <StampArt kind={page === 1 ? 'bird' : 'heart'} />
          </Stamp>
        </div>
        <div className="il-postmark" aria-hidden="true">
          <span>RECEIVED</span>
          <span>with care</span>
        </div>
        <PressedFlower className="il-flower" />
        {page === 1 && <span className="il-blot" aria-hidden="true" />}

        {page === 1 ? (
          <>
            <h2 className="il-hey">Hey, you!</h2>
            <div className="il-body">
              <p>The concept of having pen pals really delighted me as a child. Obviously I couldn’t do that then.</p>
              <p>For some reason, the coffee during my weekend reminded me of this again. And so I made this, because I can.</p>
              <p className="il-so">I love thoughts.</p>
              <p>Other’s, more than mine. The ones that creep up in silence or the ones that breeze past us on a simple rainy day.</p>
              <p>I would love to live vicariously through your words to expand my sense of being.</p>
              <p className="il-big">So if you don’t mind, drop a letter for me.</p>
              <p>
                If I find it delightful, I shall write back.
                <span className="il-note">And between us, I find almost everything delightful.</span>
              </p>
            </div>
            <div className="il-turn-row">
              <button className="il-turn" onClick={() => turnTo(2)} disabled={turning}>
                turn the page <span aria-hidden="true">→</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="il-hey il-hey-small">A few things to know</h2>
            <div className="il-body">
              <ul className="il-rules">
                <li>
                  <span className="il-num">i.</span>
                  <span>This letterbox is <em>anonymous</em>. No names, no email addresses, nothing to sign up for.</span>
                </li>
                <li>
                  <span className="il-num">ii.</span>
                  <span>Anyone who comes across it can drop in a letter.</span>
                </li>
                <li>
                  <span className="il-num">iii.</span>
                  <span>
                    Every letter goes into the mailbag on the desk, where anyone can read it. Visible to anyone, but always fully anonymous.
                  </span>
                </li>
                <li>
                  <span className="il-num">iv.</span>
                  <span>Anyone who comes across it can also choose to respond to any letter.</span>
                </li>
                <li>
                  <span className="il-num">v.</span>
                  <span>No promises of a reply. But it’s always good to write your thoughts out.</span>
                </li>
              </ul>
              <p className="il-sign">
                With much kindness,
                <span>Me.</span>
              </p>
            </div>
            <div className="il-turn-row">
              <button className="il-turn il-turn-back" onClick={() => turnTo(1)} disabled={turning}>
                <span aria-hidden="true">←</span> back to page one
              </button>
            </div>
          </>
        )}

        {mode === 'accepting' && (
          <div className="il-accepted" aria-hidden="true">
            <span>Accepted</span>
            <small>pen pals · {new Date().getFullYear()}</small>
          </div>
        )}
      </article>

      {page === 2 && (
      <section className="invite" aria-labelledby="invite-q">
        {mode === 'declined' ? (
          <div className="invite-card parchment" ref={declinedRef} tabIndex={-1} role="status">
            <p className="script text-4xl text-wine">That’s alright!</p>
            <p className="mt-2 text-lg">The mailbox isn’t going anywhere. Drop by whenever you feel like it.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                className="sticker-btn sb-cream"
                onClick={() => {
                  setMode('reading');
                  turnTo(1);
                }}
              >
                Back to the letter
              </button>
              <button className="sticker-btn sb-sage" onClick={onLeave}>
                Close the mailbox
              </button>
            </div>
          </div>
        ) : (
          <div className="invite-card parchment">
            <p id="invite-q" className="font-serif text-2xl italic text-wine md:text-3xl">
              {alreadyPenPal ? 'Still up for this little correspondence adventure?' : 'Shall we make this little correspondence adventure happen?'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <button className="sticker-btn sb-rose sb-big" onClick={accept} disabled={mode === 'accepting'}>
                YES! LET’S BE PEN PALS ✉
              </button>
              <button className="sticker-btn sb-cream" onClick={() => setMode('declined')} disabled={mode === 'accepting'}>
                Maybe another time…
              </button>
            </div>
          </div>
        )}
      </section>
      )}
      {mode === 'accepting' && <Confetti />}
    </div>
  );
}
