'use client';
/* The whole journey, scene by scene:
   mailbox → (click) door opens → envelope → (click) letter slides out → introduction letter
   → invitation → accepted (petals, welcome) → the little post office (write, open when…, your mail). */
import { useCallback, useEffect, useRef, useState } from 'react';
import { VintageMailbox } from './mailbox';
import { useWallTouch } from './wall-touch';
import { CarriageLamp, Fireflies, Floaties, GroundClutter, MiniEnvelope, NumberTile, SpiderLilies, Vine, WindStreaks } from './wall';
import { SoundToggle } from './sound-toggle';
import { MysteryEnvelope } from './envelope';
import { IntroLetter } from './intro-letter';
import { PostOffice, type OfficeObject } from './office';
import { MailPanel, OpenWhenPanel, WritePanel, type MailLetter } from './panels';
import { MailbagPanel } from './mailbag';
import { isPenPal, loadSaved, markPenPal, markRepliesRead, readReplyIds } from '@/lib/saved-letters';
import { DEMO, fetchMailbox } from '@/lib/api-client';

type Scene = 'mailbox' | 'opening' | 'envelope' | 'letter' | 'welcome' | 'entering' | 'office';
type Panel = null | OfficeObject;

export function Experience() {
  const [scene, setScene] = useState<Scene>('mailbox');
  const [panel, setPanel] = useState<Panel>(null);
  const [penpal, setPenpal] = useState(false);
  const [mail, setMail] = useState<MailLetter[]>([]);
  const [mailLoading, setMailLoading] = useState(false);
  const [mailError, setMailError] = useState('');
  const [readIds, setReadIds] = useState<string[]>([]);
  const [writePrompt, setWritePrompt] = useState<string | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const timers = useRef<number[]>([]);
  const live = useRef<HTMLParagraphElement>(null);
  const wallRef = useRef<HTMLElement>(null);

  const later = (fn: () => void, ms: number) => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timers.current.push(window.setTimeout(fn, reduce ? 0 : ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const refreshMail = useCallback(async () => {
    const saved = loadSaved();
    setReadIds(readReplyIds());
    if (!saved.length) return setMail([]);
    setMailLoading(true);
    setMailError('');
    try {
      const data = await fetchMailbox(saved.map((s) => s.token));
      const order = new Map(saved.map((s, i) => [s.token, i]));
      setMail((data.letters as MailLetter[]).sort((a, b) => (order.get(a.token) ?? 0) - (order.get(b.token) ?? 0)));
    } catch {
      setMailError('Couldn’t check your mail just now. Try again in a moment.');
    } finally {
      setMailLoading(false);
    }
  }, []);

  // First load: remember pen pals, honour ?mail=1 (from a mailbox key) and ?error= (no-JS fallback).
  useEffect(() => {
    const pp = isPenPal();
    setPenpal(pp);
    refreshMail();
    const q = new URLSearchParams(window.location.search);
    if (q.get('mail') === '1') {
      markPenPal();
      setPenpal(true);
      setScene('office');
      setPanel('mail');
    } else if (q.get('error')) {
      setScene('office');
      setPanel('write');
      setWriteError(q.get('error')!.slice(0, 200));
    }
    if (q.toString()) window.history.replaceState(null, '', '/');
    setHydrated(true);
  }, [refreshMail]);

  const unread = mail.reduce((n, l) => n + l.replies.filter((r) => !readIds.includes(r.id)).length, 0);

  // Move focus to each new scene's main thing and announce it.
  useEffect(() => {
    const msg: Partial<Record<Scene, string>> = {
      opening: 'The mailbox door swings open.',
      envelope: 'There’s an envelope inside.',
      letter: 'A letter for you.',
      welcome: 'Well, look at us! We’ve officially started a correspondence.',
      office: 'You’re in the little post office.',
    };
    if (live.current && msg[scene]) live.current.textContent = msg[scene]!;
  }, [scene]);

  function clickMailbox() {
    if (scene !== 'mailbox') return;
    setScene('opening');
    later(() => setScene('envelope'), 1100);
  }
  function envelopeOpened() {
    if (penpal) {
      setScene('office');
      if (unread) setPanel('mail');
    } else setScene('letter');
  }
  function accepted() {
    markPenPal();
    setPenpal(true);
    setScene('welcome');
  }
  function enterOffice() {
    setScene('entering');
    later(() => setScene('office'), 900);
  }

  const wallVisible = scene !== 'office';
  useWallTouch(wallRef, wallVisible);
  const doorOpen = scene !== 'mailbox';
  const envelopeLabel = penpal ? (unread ? <>You’ve got a reply! ✉</> : <>Welcome back, pen pal ♥</>) : <>To whoever found this…</>;

  return (
    <div className={`experience scene-${scene}`}>
      <p ref={live} className="sr-only" aria-live="polite" />
      <SoundToggle place={scene === 'office' ? 'office' : 'wall'} />
      {DEMO && <p className="demo-note">Preview · letters stay in your browser</p>}

      {/* ---------- The wall & the letterbox ---------- */}
      {wallVisible && (
        <section ref={wallRef} className="wall-scene" aria-label="A sunny wall with a little letterbox">
          <div className="wall-bg" aria-hidden="true" />
          <div className="light-beams" aria-hidden="true" />
          <Vine className="edge-vine edge-vine-l" />
          <Vine className="edge-vine edge-vine-r" />
          <SpiderLilies className="edge-lilies edge-lilies-l" variant={1} />
          <SpiderLilies className="edge-lilies edge-lilies-r" />
          <div className="wall-stage">
            <NumberTile className="w-tile" />
            <Vine className="w-vine" />
            <div className="w-sign" aria-hidden="true">
              <span className="w-sign-string" />
              You’ve got mail!
            </div>
            <button
              className="w-mailbox"
              onClick={clickMailbox}
              disabled={scene !== 'mailbox'}
              aria-label={hydrated && penpal ? (unread ? `Open the mailbox. ${unread} new ${unread === 1 ? 'reply' : 'replies'}.` : 'Open the mailbox') : 'Open the mailbox. There’s one letter waiting.'}
            >
              <VintageMailbox open={doorOpen} badge={scene === 'mailbox' ? (penpal ? (unread || undefined) : 1) : undefined} peek={!penpal || unread > 0}>
                <MiniEnvelope className="inside-env" />
              </VintageMailbox>
            </button>
            <CarriageLamp className="w-lamp" />
            <SpiderLilies className="w-lilies w-lilies-l" />
            <SpiderLilies className="w-lilies w-lilies-r" variant={1} />
            <GroundClutter />
            <Floaties />
          </div>
          <div className="wall-ground" aria-hidden="true" />
          <WindStreaks />
          <Fireflies />
          <div className="film" aria-hidden="true" />
          {scene === 'mailbox' && (
            <p className="wall-hint" aria-hidden="true">
              <span className="hand">Well, well, well… someone has mail!</span>
            </p>
          )}

          {/* Scene two: the envelope comes out of the box */}
          {scene === 'envelope' && (
            <div className="overlay overlay-envelope">
              <MysteryEnvelope label={envelopeLabel} onOpened={envelopeOpened} />
            </div>
          )}

          {/* Scene three & four: the letter and the invitation */}
          {scene === 'letter' && (
            <div className="overlay overlay-letter">
              <IntroLetter onAccept={accepted} onLeave={() => setScene('mailbox')} alreadyPenPal={penpal} />
            </div>
          )}

          {/* Accepted: the mailbox opens again with a welcome */}
          {(scene === 'welcome' || scene === 'entering') && (
            <div className="overlay overlay-welcome">
              <div className="welcome-note paper torn-bottom" role="dialog" aria-label="Welcome">
                <span className="tape t-sage -top-3 left-1/2 -translate-x-1/2" />
                <p className="hand text-2xl text-rose">ta-da!</p>
                <h2 className="font-serif text-4xl font-semibold italic text-wine md:text-5xl">Well, look at us!</h2>
                <p className="mt-3 font-serif text-xl text-wine">We’ve officially started a correspondence.</p>
                <button className="sticker-btn sb-rose sb-big mt-7" onClick={enterOffice} autoFocus>
                  ENTER MY LITTLE POST OFFICE →
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ---------- Scene five: the post office ---------- */}
      {scene === 'office' && (
        <section className="office-scene" aria-label="The little post office">
          <PostOffice onOpen={(o) => setPanel(o)} unread={unread} />
          <button className="office-exit" onClick={() => { setPanel(null); setScene('mailbox'); }}>
            ← step outside
          </button>
          {panel === 'write' && (
            <WritePanel
              initialPrompt={writePrompt}
              initialError={writeError}
              onClose={() => {
                setPanel(null);
                setWritePrompt(null);
                setWriteError(null);
              }}
              onPosted={refreshMail}
            />
          )}
          {panel === 'openwhen' && (
            <OpenWhenPanel
              onClose={() => setPanel(null)}
              onWrite={(p) => {
                setWritePrompt(p);
                setPanel('write');
              }}
            />
          )}
          {panel === 'mail' && (
            <MailPanel
              letters={mail}
              loading={mailLoading}
              error={mailError}
              readIds={readIds}
              onClose={() => setPanel(null)}
              onRefresh={refreshMail}
              onRead={(ids) => {
                markRepliesRead(ids);
                setReadIds(readReplyIds());
              }}
              onWrite={() => setPanel('write')}
            />
          )}
          {panel === 'mailbag' && <MailbagPanel onClose={() => setPanel(null)} onWrite={() => setPanel('write')} />}
        </section>
      )}
    </div>
  );
}
