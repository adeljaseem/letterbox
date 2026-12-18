import Link from 'next/link';
import { Envelope } from '@/components/art';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-10 text-center">
      <div className="mx-auto w-64 -rotate-6">
        <Envelope color="#A6A18A" note={<>return to sender?</>} />
      </div>
      <h1 className="mt-10 text-5xl italic">Lost in the post.</h1>
      <p className="mt-4">This page doesn’t exist, or the link has gone a little crumpled. If it was a reply link, check that you copied the whole thing.</p>
      <Link href="/" className="btn-stamp small mt-8">
        Back to the mailbox
      </Link>
    </div>
  );
}
