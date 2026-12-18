'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_RESPONSE } from '@/lib/letters';
import { DEMO, fetchBagLetter, fetchMailbag, postResponse, type BagLetter, type BagLetterFull, type BagResponse } from '@/lib/api-client';
import { Stamp, StampArt } from '../art';
import { Sheet } from './panels';

const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const stampKinds = ['bird', 'flower', 'moon', 'heart'] as const;

/**
 * The mailbag: every letter posted here, anonymous, for anyone to read and write back to.
 * Strangers' answers sit under each letter.
 */
export function MailbagPanel({ onClose, onWrite }: { onClose: () => void; onWrite: () => void }) {
  const [letters, setLetters] = useState<BagLetter[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async (before?: string) => {
    setLoading(true);
    setError('');
    try {
      const d = await fetchMailbag(before);
      setLetters((prev) => (before ? [...prev, ...d.letters] : d.letters));
      setMore(d.more);
    } catch {
      setError('The mailbag is stuck shut for a moment. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (openId) {
    return (
      <OpenBagLetter
        id={openId}
        onBack={() => {
          setOpenId(null);
          load();
        }}
        onClose={onClose}
      />
    );
  }

  return (
    <Sheet title="Letters from strangers" onClose={onClose} wide>
      <p className="hand text-xl text-rose">the mailbag</p>
      <h2 className="font-serif text-4xl font-semibold italic text-wine">Letters from strangers</h2>
      <p className="bag-note mt-3 max-w-2xl">
        Every letter posted here lands in this mailbag, open for anyone who finds the letterbox to read and write back to. All of it is
        completely anonymous: no names, no accounts, nothing that leads back to anyone.
      </p>
      {DEMO && <p className="mt-2 text-sm text-ink/70">In this preview, a few sample letters are here so you can see how it works.</p>}

      {error && (
        <p role="alert" className="err mt-6">
          {error}
        </p>
      )}
      {!loading && !error && letters.length === 0 && (
        <div className="mt-6 rounded-md bg-cream p-6 text-center">
          <p className="hand text-3xl text-wine">The mailbag is empty.</p>
          <p className="mt-1">Be the first to drop a thought in.</p>
          <button className="sticker-btn sb-rose mt-4" onClick={onWrite}>
            Write a letter ✎
          </button>
        </div>
      )}

      <ul className="bag-list mt-6">
        {letters.map((l, i) => (
          <li key={l.id} style={{ ['--r' as string]: `${((i * 7) % 5) - 2}deg` }}>
            <button className="bag-env" onClick={() => setOpenId(l.id)}>
              <span className="bag-stamp" aria-hidden="true">
                <Stamp style={{ rotate: `${((i * 5) % 9) - 4}deg` }}>
                  <StampArt kind={stampKinds[i % stampKinds.length]} />
                </Stamp>
              </span>
              <span className="text-xs text-ink/60">
                {fmt(l.sentAt)}
                {l.category ? ` · ${l.category}` : ''}
              </span>
              <span className="block font-serif text-xl italic text-wine">{l.title || 'Untitled'}</span>
              <span className="bag-excerpt">{l.excerpt}</span>
              <span className="bag-foot">
                <span>— {l.nickname || 'a stranger'}</span>
                <span>{l.responses ? `${l.responses} ${l.responses === 1 ? 'stranger wrote' : 'strangers wrote'} back` : 'no answers yet'}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {loading && <p className="mt-6">Rummaging through the mailbag…</p>}
      {more && !loading && (
        <button className="sticker-btn sb-cream mt-6" onClick={() => load(letters[letters.length - 1]?.sentAt)}>
          Older letters
        </button>
      )}
    </Sheet>
  );
}

function OpenBagLetter({ id, onBack, onClose }: { id: string; onBack: () => void; onClose: () => void }) {
  const [letter, setLetter] = useState<BagLetterFull | null>(null);
  const [responses, setResponses] = useState<BagResponse[]>([]);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const [nickname, setNickname] = useState('');
  const [hp, setHp] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    fetchBagLetter(id)
      .then((d) => {
        setLetter(d.letter);
        setResponses(d.responses);
      })
      .catch((e: Error) => setError(e.message || 'That letter couldn’t be opened.'));
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (body.trim().length < 2) return setFormError('Write at least a few words.');
    setSending(true);
    const r = await postResponse(id, { body, nickname, website: hp, startedAt: startedAt.current }).catch(() => ({
      ok: false as const,
      error: 'Something went wrong. Please try again.',
    }));
    setSending(false);
    if (!r.ok) return setFormError(r.error || 'Something went wrong. Please try again.');
    if ('response' in r && r.response) setResponses((rs) => [...rs, r.response!]);
    setBody('');
    setSent(true);
    startedAt.current = Date.now();
  }

  return (
    <Sheet title={letter?.title || 'A letter from a stranger'} onClose={onClose} wide tone="is-stationery">
      <button className="text-sm underline" onClick={onBack}>
        ← back to the mailbag
      </button>
      {error && (
        <p role="alert" className="err mt-6">
          {error}
        </p>
      )}
      {!letter && !error && <p className="mt-6">Unfolding it…</p>}
      {letter && (
        <>
          <article className="bag-letter lined reveal">
            <p className="text-sm text-ink/60">
              {fmt(letter.sentAt)}
              {letter.category ? ` · ${letter.category}` : ''}
            </p>
            {letter.title && <h2 className="mt-1 font-serif text-3xl italic text-wine">{letter.title}</h2>}
            <p className="script mt-2 text-3xl text-wine">Dear whoever finds this,</p>
            <div className="mt-2 whitespace-pre-wrap leading-8">{letter.body}</div>
            <p className="script mt-4 text-right text-3xl text-wine">{letter.nickname || 'a stranger'}</p>
          </article>

          <h3 className="mt-8 font-serif text-2xl italic text-wine">
            {responses.length ? `Written back (${responses.length})` : 'No one has written back yet'}
          </h3>
          <ul className="bag-responses mt-3">
            {responses.map((r, i) => (
              <li key={r.id} className="bag-response reveal" style={{ ['--d' as string]: `${Math.min(i, 6) * 0.08}s` }}>
                <p className="text-xs text-ink/60">{fmt(r.createdAt)}</p>
                <div className="mt-1 whitespace-pre-wrap">{r.body}</div>
                <p className="hand mt-2 text-right text-lg text-wine">— {r.nickname || 'a stranger'}</p>
              </li>
            ))}
          </ul>

          <form className="bag-write mt-6" onSubmit={submit} noValidate>
            <label htmlFor="bag-body" className="font-semibold text-wine">
              Write back to this letter
            </label>
            <p className="text-sm text-ink/70">Your answer is anonymous and appears here for anyone to read.</p>
            <textarea
              id="bag-body"
              className="field-box mt-2 min-h-32 w-full"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setSent(false);
              }}
              maxLength={MAX_RESPONSE}
              placeholder="A thought, a kindness, a story of your own…"
            />
            <div className="mt-2 flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <label htmlFor="bag-nick" className="text-sm text-wine">
                  Sign it as <span className="text-ink/60">(optional, a nickname is perfect)</span>
                </label>
                <input
                  id="bag-nick"
                  className="field-box mt-1 w-full"
                  maxLength={40}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="a stranger"
                  autoComplete="off"
                />
              </div>
              <button className="sticker-btn sb-rose" disabled={sending}>
                {sending ? 'Posting…' : 'Post it ✉'}
              </button>
            </div>
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
              <label>
                Leave this empty <input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
              </label>
            </div>
            {formError && (
              <p role="alert" className="err mt-3">
                {formError}
              </p>
            )}
            {sent && (
              <p role="status" className="mt-3 text-wine">
                Posted. It’s tucked in under the letter now ✿
              </p>
            )}
          </form>
        </>
      )}
    </Sheet>
  );
}
