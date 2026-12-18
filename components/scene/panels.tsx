'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, MAX_BODY, OPEN_WHEN, PROMPTS } from '@/lib/letters';
import { forgetLetter, loadSaved, markRepliesRead, saveLetter, tokenFrom } from '@/lib/saved-letters';
import { Stamp, StampArt } from '../art';
import { VintageMailbox } from './mailbox';
import { deleteMyLetter, fetchMailbox, postLetter } from '@/lib/api-client';
import { QuillPen } from './quill';

export type MailLetter = {
  token: string;
  title: string | null;
  body: string;
  sentAt: string;
  replies: { id: string; body: string; createdAt: string }[];
  /** Strangers' answers from the public mailbag. */
  responses?: { id: string; body: string; nickname: string | null; createdAt: string }[];
};

const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** A paper sheet that slides up over the desk. Escape or the ✕ closes it. */
export function Sheet({
  title,
  onClose,
  children,
  wide = false,
  tone = '',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  tone?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="sheet-layer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={'sheet-card paper torn-bottom ' + (wide ? 'is-wide ' : '') + tone}>
        <span className="tape -top-3 left-12 -rotate-6" />
        <button className="sheet-close" onClick={onClose} aria-label="Back to the desk">
          ✕ <span className="hidden sm:inline">back to the desk</span>
        </button>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Writing                                                             */
/* ------------------------------------------------------------------ */
const DRAFT = 'bc-letter-draft-v2';
type WriteStage = 'writing' | 'sending' | 'posting' | 'sent';

export function WritePanel({
  initialPrompt,
  initialError,
  onClose,
  onPosted,
}: {
  initialPrompt?: string | null;
  initialError?: string | null;
  onClose: () => void;
  onPosted: () => void;
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [signed, setSigned] = useState(false);
  const [nickname, setNickname] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string | null>(initialPrompt ?? null);
  const [stage, setStage] = useState<WriteStage>('writing');
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [restored, setRestored] = useState(false);
  const started = useRef(Date.now());
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const penFields = useMemo(() => [titleRef, bodyRef], []);
  const honeypot = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) || 'null');
      if (d?.body || d?.title) {
        setTitle(d.title || '');
        setBody(d.body || '');
        setRestored(true);
      }
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current || stage !== 'writing') return;
    const t = setTimeout(() => {
      try {
        if (body || title) localStorage.setItem(DRAFT, JSON.stringify({ title, body }));
        else localStorage.removeItem(DRAFT);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [title, body, stage]);
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.max(el.scrollHeight, 320) + 'px';
  }, [body, stage]);

  function surprise() {
    let p = prompt;
    while (p === prompt) p = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    setPrompt(p);
    bodyRef.current?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (body.trim().length < 2) {
      setError('Your letter is still blank. Write a few words first.');
      bodyRef.current?.focus();
      return;
    }
    setStage('sending');
    try {
      const data = await postLetter({
        title,
        body: prompt && !body.includes(prompt) ? `[${prompt}]\n\n${body}` : body,
        nickname: signed ? nickname : '',
        category,
        website: honeypot.current?.value ?? '',
        startedAt: started.current,
      });
      if (!data?.ok) {
        setError(data?.error || 'The mailbox jammed for a moment. Please try again.');
        setStage('writing');
        return;
      }
      try {
        localStorage.removeItem(DRAFT);
      } catch {}
      if (data.token) saveLetter({ token: data.token, title: title.trim() || null, sentAt: new Date().toISOString() });
      setToken(data.token ?? null);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setStage('posting');
      setTimeout(
        () => {
          setStage('sent');
          onPosted();
        },
        reduce ? 50 : 3900,
      );
    } catch {
      setError('Couldn’t reach the mailbox. Check your connection and try again; your words are still here.');
      setStage('writing');
    }
  }

  const keyLink = token ? `${window.location.origin}/reply/${token}` : '';

  if (stage === 'posting')
    return (
      <div className="sheet-layer posting-layer" role="status" aria-label="Posting your letter">
        <div className="post-anim" aria-hidden="true">
          <div className="post-env">
            <div className="pe-back" />
            <div className="pe-sheet" />
            <div className="pe-front" />
            <div className="pe-flap" />
            <div className="pe-stamp">
              <Stamp>
                <StampArt kind="heart" />
              </Stamp>
            </div>
          </div>
          <div className="post-box">
            <VintageMailbox peek={false} />
          </div>
        </div>
        <p className="hand mt-4 text-center text-3xl text-cream">folding… stamping… posting…</p>
      </div>
    );

  if (stage === 'sent')
    return (
      <Sheet title="Sent" onClose={onClose} tone="is-sent">
        <div className="sent-stamp" aria-hidden="true">
          POSTED ♥
        </div>
        <h2 className="font-serif text-5xl font-semibold italic text-wine">OFF IT GOES!</h2>
        <p className="mt-4 font-serif text-xl leading-relaxed text-wine md:text-2xl">
          Your little letter is now somewhere in the world, waiting to be read.
          <br />
          Thank you for writing. You’re lovely.
        </p>
        <div className="mt-7 rounded-md border-2 border-dashed border-rose/60 bg-cream/70 p-4">
          <p className="font-semibold text-wine">If I write back, where does it go?</p>
          <p className="mt-1 text-sm">
            Right here. Come back any time and check <strong>Your mail</strong> (the letterbox on the study wall). This browser remembers your letter,
            so there’s nothing to sign up for.
          </p>
          <p className="mt-2 text-sm">Reading on another phone or laptop later? Keep your private mailbox key:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input readOnly value={keyLink} aria-label="Your mailbox key" className="field-box min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
            <button
              type="button"
              className="sticker-btn sb-blue"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(keyLink);
                  setCopied(true);
                } catch {}
              }}
            >
              {copied ? 'Copied ✓' : 'Copy key'}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink/70">Anyone with this key can read the reply, so keep it to yourself.</p>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            className="sticker-btn sb-rose"
            onClick={() => {
              setTitle('');
              setBody('');
              setPrompt(null);
              setToken(null);
              setCopied(false);
              started.current = Date.now();
              setStage('writing');
            }}
          >
            Write another ✎
          </button>
          <button className="sticker-btn sb-cream" onClick={onClose}>
            Back to the desk
          </button>
        </div>
      </Sheet>
    );

  const sending = stage === 'sending';
  return (
    <Sheet title="Write me a letter" onClose={onClose} wide tone="is-stationery">
      <form onSubmit={submit} method="post" action="/api/letters" noValidate aria-busy={sending}>
        <div className="flex flex-wrap items-center gap-3 pr-10">
          <span className="hand text-xl text-wine">need a nudge?</span>
          <button type="button" className="sticker-btn sb-mustard sb-small" onClick={surprise}>
            Surprise me ⚄
          </button>
        </div>
        <p className="house-rules-line type">
          House rules: no personal bonding · no small talk · no expectations
        </p>
        <p className="bag-note-small">
          Your letter goes into the mailbag on the desk, where anyone who finds this letterbox can read it and write back. It stays completely
          anonymous.
        </p>
        {prompt && (
          <p className="prompt-card reveal" key={prompt}>
            <span className="hand text-lg text-rose">today’s prompt:</span> {prompt}
            <button type="button" className="ml-2 text-sm underline" onClick={() => setPrompt(null)}>
              remove
            </button>
          </p>
        )}

        <div className="stationery lined" ref={paperRef}>
          <QuillPen paper={paperRef} fields={penFields} />
          <label htmlFor="title" className="sr-only">
            Letter title (optional)
          </label>
          <input id="title" name="title" ref={titleRef} className="sheet-title" placeholder="A title, if you like…" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
          <p className="sheet-dear" aria-hidden="true">
            Dear keeper of the letterbox,
          </p>
          <label htmlFor="body" className="sr-only">
            Your letter
          </label>
          <textarea
            id="body"
            name="body"
            ref={bodyRef}
            className="sheet-body"
            placeholder={prompt ?? 'Start anywhere. Nobody’s grading this.'}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={MAX_BODY}
            required
            aria-describedby="body-help"
          />
          <p id="body-help" className="sheet-foot">
            <span>{body.trim() ? body.trim().split(/\s+/).length : 0} words · write a little or a lot</span>
            {restored && <span className="text-rose">found your unfinished draft ✿</span>}
          </p>
        </div>

        <div className="write-options">
          <fieldset>
            <legend className="font-semibold text-wine">Sign it?</legend>
            <label className="check mt-2">
              <input type="checkbox" checked={!signed} onChange={(e) => setSigned(!e.target.checked)} />
              <span>
                Send anonymously <span className="block text-sm text-ink/70">The default. No names needed.</span>
              </span>
            </label>
            {signed && (
              <div className="reveal mt-2">
                <label htmlFor="nickname" className="text-sm font-semibold text-wine">
                  Sign it as <span className="font-normal">(a nickname is perfect; it’s shown in the mailbag)</span>
                </label>
                <input id="nickname" name="nickname" className="field-box mt-1" maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. a sleepy owl" autoComplete="off" />
              </div>
            )}
          </fieldset>
          <fieldset>
            <legend className="font-semibold text-wine">
              What kind of letter? <span className="font-normal text-ink/70">(optional)</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button type="button" key={c} className="chip" aria-pressed={category === c} onClick={() => setCategory(category === c ? null : c)}>
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor="website">Leave this empty</label>
          <input id="website" name="website" ref={honeypot} tabIndex={-1} autoComplete="off" defaultValue="" />
          <input type="hidden" name="startedAt" value={started.current} />
        </div>

        {error && (
          <p role="alert" className="err mt-5 rounded-md border-2 border-dashed border-[#9b2c3b]/50 bg-[#fbeaea] p-3 text-sm">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="submit" className="sticker-btn sb-rose sb-big" disabled={sending}>
            {sending ? (
              <>
                <span className="spinner" aria-hidden="true" /> Folding…
              </>
            ) : (
              'FOLD IT & SEND IT ✉'
            )}
          </button>
          <span className="text-sm text-ink/70">Always private. I read every letter; I reply when it sparks something.</span>
        </div>
      </form>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Open when…                                                           */
/* ------------------------------------------------------------------ */
export function OpenWhenPanel({ onClose, onWrite }: { onClose: () => void; onWrite: (prompt: string) => void }) {
  const [opened, setOpened] = useState<number | null>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // on a phone the opened prompt sits below the envelopes: bring it into view
    if (opened !== null) window.setTimeout(() => revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 250);
  }, [opened]);
  return (
    <Sheet title="Open when…" onClose={onClose} wide>
      <p className="script text-5xl text-wine">Open when…</p>
      <p className="mt-1 text-ink/80">Little envelopes for little moods. Pick one.</p>
      <ul className="ow-grid mt-6">
        {OPEN_WHEN.map((o, i) => (
          <li key={o.label}>
            <button
              className={'ow-card ' + (opened === i ? 'is-open' : '')}
              style={{ ['--ow' as string]: o.color, ['--r' as string]: `${((i * 5) % 7) - 3}deg` }}
              onClick={() => setOpened(i)}
              aria-expanded={opened === i}
            >
              <span className="ow-flap" />
              <span className="ow-seal" aria-hidden="true" />
              <span className="ow-post" aria-hidden="true">
                no. {i + 1}
              </span>
              <span className="ow-label hand">{o.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {opened !== null && (
        <div ref={revealRef} className="ow-reveal paper lined reveal" role="status">
          <span className="tape t-mustard -top-3 left-8 -rotate-3" />
          <p className="hand text-xl text-rose">{OPEN_WHEN[opened].label}</p>
          <p className="mt-2 font-serif text-2xl italic leading-snug text-wine">{OPEN_WHEN[opened].prompt}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className="sticker-btn sb-rose" onClick={() => onWrite(OPEN_WHEN[opened].prompt)}>
              Write about this ✎
            </button>
            <button className="sticker-btn sb-cream" onClick={() => setOpened(null)}>
              Pick another
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Your mail                                                            */
/* ------------------------------------------------------------------ */
export function MailPanel({
  letters,
  loading,
  error,
  onClose,
  onRefresh,
  readIds,
  onRead,
  onWrite,
}: {
  letters: MailLetter[];
  loading: boolean;
  error: string;
  onClose: () => void;
  onRefresh: () => void;
  readIds: string[];
  onRead: (ids: string[]) => void;
  onWrite: () => void;
}) {
  const [openToken, setOpenToken] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const [pasteMsg, setPasteMsg] = useState('');
  const [showOwn, setShowOwn] = useState(false);
  const [forgetting, setForgetting] = useState<string | null>(null);
  const opened = letters.find((l) => l.token === openToken);

  async function addKey(e: React.FormEvent) {
    e.preventDefault();
    setPasteMsg('');
    const token = tokenFrom(paste);
    if (!token) return setPasteMsg('That doesn’t look like a mailbox key. It ends in a long string of letters and numbers.');
    const data = await fetchMailbox([token]).catch(() => null);
    const found = data?.letters?.[0];
    if (!found) return setPasteMsg('Couldn’t find a letter for that key. Check that you copied the whole thing.');
    saveLetter({ token, title: found.title, sentAt: found.sentAt });
    setPaste('');
    setPasteMsg('Found it! Added to your mail.');
    onRefresh();
  }

  if (opened) {
    const replies = opened.replies;
    return (
      <Sheet title="A reply" onClose={() => setOpenToken(null)} wide tone="is-stationery">
        <button className="text-sm underline" onClick={() => setOpenToken(null)}>
          ← all your mail
        </button>
        {replies.length ? (
          replies.map((r, i) => (
            <article key={r.id} className="reply-letter lined reveal" style={{ ['--d' as string]: `${i * 0.15}s` }}>
              <div className="absolute -right-2 -top-5 w-14" aria-hidden="true">
                <Stamp style={{ rotate: '8deg' }}>
                  <StampArt kind="bird" />
                </Stamp>
              </div>
              <p className="text-sm text-ink/60">{fmt(r.createdAt)}</p>
              <p className="script mt-1 text-4xl text-wine">My dear pen pal,</p>
              <div className="mt-2 whitespace-pre-wrap leading-8">{r.body}</div>
              <p className="script mt-4 text-right text-3xl text-wine">the keeper of the letterbox</p>
            </article>
          ))
        ) : (
          <p className="mt-6 rounded-md bg-cream p-5">
            No reply to this one yet. Every letter gets read; if it sparks something (it probably will), the reply will land right here.
          </p>
        )}
        {(opened.responses?.length ?? 0) > 0 && (
          <section className="mt-8">
            <h3 className="font-serif text-2xl italic text-wine">Strangers wrote back from the mailbag</h3>
            <ul className="bag-responses mt-3">
              {opened.responses!.map((r) => (
                <li key={r.id} className="bag-response">
                  <p className="text-xs text-ink/60">{fmt(r.createdAt)}</p>
                  <div className="mt-1 whitespace-pre-wrap">{r.body}</div>
                  <p className="hand mt-2 text-right text-lg text-wine">— {r.nickname || 'a stranger'}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <button className="mt-6 text-sm underline" onClick={() => setShowOwn((v) => !v)} aria-expanded={showOwn}>
          {showOwn ? 'Hide' : 'Show'} the letter you sent ({fmt(opened.sentAt)})
        </button>
        {showOwn && (
          <div className="mt-3 rounded-md bg-cream/70 p-4">
            {opened.title && <p className="font-serif text-xl italic text-wine">{opened.title}</p>}
            <div className="mt-1 whitespace-pre-wrap text-sm">{opened.body}</div>
          </div>
        )}
      </Sheet>
    );
  }

  return (
    <Sheet title="Your mail" onClose={onClose} wide>
      <p className="hand text-xl text-rose">your very own</p>
      <h2 className="font-serif text-4xl font-semibold italic text-wine">Mail</h2>
      <p className="mt-2 max-w-xl text-ink/85">
        No email needed. This browser remembers every letter you post from here, and if I write back, the reply lands right in this pile.
      </p>
      {loading && <p className="mt-6">Checking the pigeonhole…</p>}
      {error && (
        <p role="alert" className="err mt-6">
          {error}
        </p>
      )}
      {!loading && letters.length === 0 && (
        <div className="mt-6 rounded-md bg-cream p-6 text-center">
          <p className="hand text-3xl text-wine">Nothing here yet.</p>
          <p className="mt-1">Write me a letter and this is where my reply will turn up.</p>
          <button className="sticker-btn sb-rose mt-4" onClick={onWrite}>
            Write me a letter ✎
          </button>
        </div>
      )}
      {letters.length > 0 && (
        <ul className="mail-pile mt-6">
          {letters.map((l, i) => {
            const fresh = l.replies.filter((r) => !readIds.includes(r.id)).length;
            return (
              <li key={l.token} style={{ ['--r' as string]: `${((i * 3) % 5) - 2}deg` }}>
                <button
                  className={'mail-env ' + (l.replies.length ? 'has-reply ' : '') + (fresh ? 'is-new' : '')}
                  onClick={() => {
                    setOpenToken(l.token);
                    if (l.replies.length) onRead(l.replies.map((r) => r.id));
                  }}
                >
                  <span className="mail-env-flap" />
                  <span className="text-xs text-ink/60">you wrote on {fmt(l.sentAt)}</span>
                  <span className="block truncate font-serif text-xl text-wine">{l.title || 'Untitled letter'}</span>
                  <span className="mt-1 block text-sm">
                    {fresh ? <strong className="text-wine">✉ A reply is waiting!</strong> : l.replies.length ? 'Replied ✓ (read again)' : 'No reply yet'}
                  </span>
                  {(l.responses?.length ?? 0) > 0 && (
                    <span className="block text-sm text-ink/75">
                      {l.responses!.length} {l.responses!.length === 1 ? 'stranger' : 'strangers'} wrote back from the mailbag
                    </span>
                  )}
                  {fresh > 0 && <span className="mail-new">new</span>}
                </button>
                {forgetting === l.token ? (
                  <span className="mail-forget-confirm">
                    Delete this letter for good? It disappears from the mailbag too.{' '}
                    <button
                      className="mail-forget is-danger"
                      onClick={async () => {
                        await deleteMyLetter(l.token).catch(() => false);
                        forgetLetter(l.token);
                        setForgetting(null);
                        onRefresh();
                      }}
                    >
                      yes, delete it
                    </button>{' '}
                    <button
                      className="mail-forget"
                      onClick={() => {
                        forgetLetter(l.token);
                        setForgetting(null);
                        onRefresh();
                      }}
                    >
                      only remove it from this device
                    </button>{' '}
                    <button className="mail-forget" onClick={() => setForgetting(null)}>
                      keep it
                    </button>
                  </span>
                ) : (
                  <button className="mail-forget mail-delete" onClick={() => setForgetting(l.token)} aria-label={`Delete “${l.title || 'Untitled letter'}”`}>
                    🗑 delete
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={addKey} className="key-form mt-8">
        <label htmlFor="key" className="font-semibold text-wine">
          Wrote from another device? Use your mailbox key
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input id="key" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste your key link here" className="field-box min-w-0 flex-1" autoComplete="off" />
          <button className="sticker-btn sb-blue">Unlock</button>
        </div>
        {pasteMsg && (
          <p role="status" className="mt-2 text-sm">
            {pasteMsg}
          </p>
        )}
      </form>
    </Sheet>
  );
}

export { loadSaved, markRepliesRead };
