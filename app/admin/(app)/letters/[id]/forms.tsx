'use client';
import { useActionState, useRef, useState } from 'react';
import { replyAction, type ActionState } from '../../../actions';

function Status({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role={state.error ? 'alert' : 'status'} className={'mt-3 rounded-md p-3 text-sm ' + (state.error ? 'err bg-[#fbeaea]' : 'bg-sage/30')}>
      {state.error ?? state.message}
    </p>
  );
}

export function ReplyForm({ id, again }: { id: string; again: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await replyAction(prev, fd);
    if (r?.ok) form.current?.reset();
    return r;
  }, null);
  return (
    <form ref={form} action={action} className="paper lined mt-6 p-6 pl-14">
      <input type="hidden" name="id" value={id} />
      <label htmlFor="reply" className="hand block text-2xl text-blue">
        {again ? 'Write another reply…' : 'Dear Stranger,'}
      </label>
      <textarea id="reply" name="body" required rows={8} className="mt-2 w-full resize-y bg-transparent leading-8 outline-none" placeholder="Write your reply here…" />
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className="btn-stamp small" disabled={pending}>
          {pending ? 'Sending…' : 'Send reply ✉'}
        </button>
        <span className="text-sm text-ink/70">
          It’ll be waiting in their mailbox: “Your mail” in the post office on the device they wrote from, or their private key link.
        </span>
      </div>
      <Status state={state} />
    </form>
  );
}

export function ConfirmDelete({ id, action }: { id: string; action: (fd: FormData) => Promise<void> }) {
  const [sure, setSure] = useState(false);
  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="confirm" value={sure ? 'yes' : 'no'} />
      {!sure ? (
        <button type="button" className="chip" onClick={() => setSure(true)}>
          Delete this letter…
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-wine">Delete for good?</span>
          <button className="btn-stamp small rose">Yes, delete</button>
          <button type="button" className="chip" onClick={() => setSure(false)}>
            Keep it
          </button>
        </div>
      )}
    </form>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="chip text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {}
      }}
    >
      {done ? 'Copied ✓' : 'Copy link'}
    </button>
  );
}
