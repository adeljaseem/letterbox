import Link from 'next/link';
import { notFound } from 'next/navigation';
import { store } from '@/lib/store';
import { decryptText } from '@/lib/security';
import { siteUrl } from '@/lib/config';
import { deleteAction, deleteResponseAction, setPublicAction, setResponseHiddenAction, setStatusAction } from '../../../actions';
import { ReplyForm, ConfirmDelete, CopyButton } from './forms';

function when(d: string) {
  return new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = store();
  let letter = await s.getLetter(id);
  if (!letter) notFound();
  // Opening a letter marks it read.
  if (letter.status === 'unread') {
    await s.updateLetter(id, { status: 'read', read_at: new Date().toISOString() });
    letter = { ...letter, status: 'read' };
  }
  const replies = await s.listReplies(id);
  const responses = await s.listResponses(id, true);
  const token = decryptText(letter.reply_token_encrypted);
  const link = token ? `${siteUrl()}/reply/${token}` : null;

  return (
    <div>
      <Link href="/admin" className="text-sm underline">
        ← Back to the inbox
      </Link>
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-10">
          <article className="paper lined torn-bottom p-7 pl-14 pt-10" style={{ ['--r' as string]: '-0.3deg' }}>
            <p className="text-sm text-ink/60">{when(letter.created_at)}</p>
            <h1 className="mt-2 text-4xl italic">{letter.title || 'Untitled letter'}</h1>
            <p className="hand mt-4 text-2xl text-blue">Dear Stranger,</p>
            <div className="mt-2 whitespace-pre-wrap text-[1.08rem] leading-8">{letter.body}</div>
            <p className="note wine mt-6 text-right">— {letter.nickname || 'a stranger (anonymous)'}</p>
          </article>

          <section aria-labelledby="replies-title">
            <h2 id="replies-title" className="text-3xl italic">
              {replies.length ? 'Your replies' : 'Write back'}
            </h2>
            {replies.map((r) => (
              <div key={r.id} className="paper mt-4 p-5">
                <p className="text-sm text-ink/60">{when(r.created_at)}</p>
                <div className="mt-2 whitespace-pre-wrap">{r.body}</div>
              </div>
            ))}
            <ReplyForm id={letter.id} again={replies.length > 0} />
          </section>

          <section aria-labelledby="responses-title">
            <h2 id="responses-title" className="text-3xl italic">
              Strangers who wrote back {responses.length ? `(${responses.length})` : ''}
            </h2>
            {!responses.length && <p className="mt-2 text-ink/70">Nobody has answered this one in the mailbag yet.</p>}
            {responses.map((r) => (
              <div key={r.id} className={'paper mt-4 p-5 ' + (r.hidden ? 'opacity-60' : '')}>
                <p className="text-sm text-ink/60">
                  {when(r.created_at)} · {r.nickname ? `signed “${r.nickname}”` : 'anonymous'}
                  {r.hidden && ' · hidden from the mailbag'}
                </p>
                <div className="mt-2 whitespace-pre-wrap">{r.body}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={setResponseHiddenAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="letter" value={letter.id} />
                    <input type="hidden" name="hidden" value={r.hidden ? 'no' : 'yes'} />
                    <button className="chip">{r.hidden ? 'Show it again' : 'Hide it'}</button>
                  </form>
                  <form action={deleteResponseAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="letter" value={letter.id} />
                    <button className="chip">Delete</button>
                  </form>
                </div>
              </div>
            ))}
          </section>
        </div>

        <aside className="space-y-6">
          <div className="paper kraft p-5">
            <h2 className="text-2xl italic">Details</h2>
            <dl className="mt-3 grid gap-2 text-sm">
              <div>
                <dt className="font-semibold text-wine">From</dt>
                <dd>{letter.nickname ? `Signed “${letter.nickname}”` : 'Anonymous'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-wine">Category</dt>
                <dd>{letter.category ?? 'None chosen'}</dd>
              </div>
              {link && (
                <div>
                  <dt className="font-semibold text-wine">Their mailbox key (private link)</dt>
                  <dd className="mt-1">
                    <CopyButton text={link} />
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="paper p-5">
            <h2 className="text-2xl italic">Status</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(['unread', 'read', 'replied'] as const).map((st) => (
                <form key={st} action={setStatusAction}>
                  <input type="hidden" name="id" value={letter.id} />
                  <input type="hidden" name="status" value={st} />
                  <button className="chip capitalize" aria-pressed={letter.status === st}>
                    {st}
                  </button>
                </form>
              ))}
            </div>
          </div>

          <div className="paper p-5">
            <h2 className="text-2xl italic">The mailbag</h2>
            <p className="mt-2 text-sm">
              {letter.is_public
                ? 'This letter is in the public mailbag, where anyone can read it and write back.'
                : 'This letter is private: only you can read it.'}
            </p>
            <form action={setPublicAction} className="mt-3">
              <input type="hidden" name="id" value={letter.id} />
              <input type="hidden" name="public" value={letter.is_public ? 'no' : 'yes'} />
              <button className="chip">{letter.is_public ? 'Take it out of the mailbag' : 'Put it in the mailbag'}</button>
            </form>
          </div>

          <div className="paper p-5">
            <h2 className="text-2xl italic">Delete</h2>
            <p className="mt-2 text-sm">Removes the letter and any replies for good. Their mailbox key will stop working.</p>
            <ConfirmDelete id={letter.id} action={deleteAction} />
          </div>
        </aside>
      </div>
    </div>
  );
}
