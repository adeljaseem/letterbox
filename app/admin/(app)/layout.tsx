import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { logoutAction } from '../actions';
import { LogoStamp } from '@/components/art';
import { AdminNav } from './admin-nav';

export const metadata: Metadata = { title: 'Private inbox', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const s = store();
  const letters = await s.listLetters();
  const unread = letters.filter((l) => l.status === 'unread').length;
  return (
    <div className="admin min-h-dvh">
      <header className="border-b-2 border-dashed border-wine/25 bg-paper/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link href="/admin" className="flex items-center gap-3">
            <LogoStamp />
            <span>
              <span className="block font-serif text-xl italic text-wine">The private inbox</span>
              <span className="hand block text-lg text-blue">{unread ? `${unread} unread letter${unread === 1 ? '' : 's'}` : 'all caught up ✿'}</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <AdminNav />
            {s.kind === 'local' && <span className="rounded bg-mustard/40 px-2 py-1 text-xs font-semibold text-ink">Local trial storage</span>}
            <Link href="/" className="text-sm underline">
              View site
            </Link>
            <form action={logoutAction}>
              <button className="chip">Log out</button>
            </form>
          </div>
        </div>
      </header>
      <div className="page-paper mx-auto max-w-6xl px-5 py-8">{children}</div>
    </div>
  );
}
