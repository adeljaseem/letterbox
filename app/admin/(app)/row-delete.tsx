'use client';
import { useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** A small delete control on an inbox row, with an inline "are you sure?" step. */
export function RowDelete({ id, action }: { id: string; action: (fd: FormData) => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const path = usePathname();
  const params = useSearchParams();
  const keep = new URLSearchParams(params);
  keep.delete('deleted');
  const back = path + (keep.toString() ? '?' + keep.toString() : '');
  if (!asking)
    return (
      <button type="button" className="row-delete" onClick={() => setAsking(true)} aria-label="Delete this letter">
        delete
      </button>
    );
  return (
    <form action={action} className="row-delete-confirm">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="confirm" value="yes" />
      <input type="hidden" name="back" value={back} />
      <span>Delete for good?</span>
      <button className="row-delete is-danger">Yes, delete</button>
      <button type="button" className="row-delete row-keep" onClick={() => setAsking(false)}>
        Keep it
      </button>
    </form>
  );
}
