'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { markPenPal, saveLetter } from '@/lib/saved-letters';

export function ClaimKey({ token, title, sentAt, justSent }: { token: string; title: string | null; sentAt: string; justSent: boolean }) {
  const router = useRouter();
  useEffect(() => {
    saveLetter({ token, title, sentAt });
    markPenPal();
    if (!justSent) router.replace('/?mail=1');
  }, [token, title, sentAt, justSent, router]);
  return (
    <div className="grid min-h-dvh place-items-center bg-paper p-6">
      <div className="paper torn-bottom max-w-md p-8 text-center" style={{ ['--r' as string]: '-1deg' }}>
        <span className="tape t-mustard -top-3 left-1/2 -translate-x-1/2" />
        {justSent ? (
          <>
            <h1 className="font-serif text-4xl font-semibold italic text-wine">Off it goes!</h1>
            <p className="mt-3">Your little letter is now somewhere in the world, waiting to be read. Thank you for writing. You’re lovely.</p>
            <p className="mt-3 text-sm">Keep this page’s link: it’s your mailbox key. Any reply will be waiting there.</p>
          </>
        ) : (
          <p className="hand text-3xl text-wine">Unlocking your mailbox…</p>
        )}
        <Link href="/?mail=1" className="btn-stamp small mt-6">
          Go to your mail ✉
        </Link>
      </div>
    </div>
  );
}
