import Link from 'next/link';
import { store, type Letter } from '@/lib/store';
import { excerpt } from '@/lib/letters';
import { deleteAction } from '../actions';
import { RowDelete } from './row-delete';

const FILTERS = [
  ['all', 'All'],
  ['unread', 'Unread'],
  ['read', 'Read'],
  ['replied', 'Replied'],
  ['not-replied', 'Not replied yet'],
  ['signed', 'Signed'],
  ['anonymous', 'Anonymous'],
] as const;

function matches(l: Letter, f: string) {
  switch (f) {
    case 'unread':
    case 'read':
    case 'replied':
      return l.status === f;
    case 'not-replied':
      return l.status !== 'replied';
    case 'signed':
      return Boolean(l.nickname);
    case 'anonymous':
      return !l.nickname;
    default:
      return true;
  }
}
function when(d: string) {
  return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default async function Inbox({ searchParams }: { searchParams: Promise<{ f?: string; q?: string; deleted?: string }> }) {
  const { f = 'all', q = '', deleted } = await searchParams;
  const all = await store().listLetters();
  const query = q.trim().toLowerCase();
  const letters = all.filter((l) => matches(l, f) && (!query || `${l.title ?? ''} ${l.body}`.toLowerCase().includes(query)));
  const count = (key: string) => all.filter((l) => matches(l, key)).length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl italic">Inbox</h1>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="f" value={f} />
          <label htmlFor="q" className="sr-only">
            Search letters
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Search letters…" className="field-box w-56" />
          <button className="btn-stamp small blue">Search</button>
        </form>
      </div>
      {deleted && (
        <p role="status" className="mt-4 rounded-md bg-sage/30 p-3 text-sm">
          The letter was deleted.
        </p>
      )}
      <nav aria-label="Filter letters" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map(([key, label]) => (
          <Link key={key} href={`/admin?f=${key}${q ? `&q=${encodeURIComponent(q)}` : ''}`} className="chip" aria-current={f === key ? 'page' : undefined}>
            {label} <span className="ml-1 opacity-70">{count(key)}</span>
          </Link>
        ))}
      </nav>

      {letters.length === 0 ? (
        <div className="paper mt-10 p-8 text-center">
          <p className="hand text-3xl text-wine">{all.length ? 'Nothing matches that.' : 'The mailbox is empty… for now.'}</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-3">
          {letters.map((l) => (
            <li key={l.id} className="inbox-item">
              <Link href={`/admin/letters/${l.id}`} className={'inbox-row paper ' + (l.status === 'unread' ? 'is-unread' : '')}>
                <span className="inbox-dot" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl text-wine">{l.title || excerpt(l.body, 60)}</span>
                    {l.status === 'unread' && <span className="badge bg-rose text-cream">Unread</span>}
                    {l.status === 'replied' && <span className="badge bg-sage/60">Replied</span>}
                    {l.category && <span className="badge bg-blue/20">{l.category}</span>}
                  </span>
                  <span className="mt-1 block truncate text-ink/75">{excerpt(l.body, 180)}</span>
                </span>
                <span className="shrink-0 text-sm text-ink/60">
                  {when(l.created_at)}
                  <span className="block text-right">{l.nickname ? `from “${l.nickname}”` : 'anonymous'}</span>
                </span>
              </Link>
              <RowDelete id={l.id} action={deleteAction} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
