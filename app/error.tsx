'use client';
import Link from 'next/link';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-16 text-center">
      <p className="hand text-3xl text-rose">oh dear, the glue came unstuck</p>
      <h1 className="mt-2 text-5xl italic">Something went wrong.</h1>
      <p className="mt-4">Please try again in a moment. If you were writing a letter, your draft is still saved on this device.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button className="btn-stamp small" onClick={reset}>
          Try again
        </button>
        <Link className="link-hand text-xl" href="/">
          back home
        </Link>
      </div>
    </div>
  );
}
