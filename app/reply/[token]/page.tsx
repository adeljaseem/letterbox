import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { store } from '@/lib/store';
import { hashToken, looksLikeToken } from '@/lib/security';
import { ClaimKey } from './claim-key';

export const metadata: Metadata = { title: 'Your mailbox', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** A visitor's private mailbox key. Opening it remembers the letter on this device and
    walks them straight to "Your mail" in the post office. */
export default async function KeyPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ sent?: string }> }) {
  const { token } = await params;
  const { sent } = await searchParams;
  if (!looksLikeToken(token)) notFound();
  const letter = await store().findByTokenHash(hashToken(token));
  if (!letter) notFound();
  return <ClaimKey token={token} title={letter.title} sentAt={letter.created_at} justSent={sent === '1'} />;
}
