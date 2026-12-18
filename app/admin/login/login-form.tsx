'use client';
import { useActionState } from 'react';
import { loginAction } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="mt-6 grid gap-3">
      <label htmlFor="password" className="font-semibold text-wine">
        Password
      </label>
      <input id="password" name="password" type="password" autoComplete="current-password" required className="field-box" />
      {state?.error && (
        <p role="alert" className="err text-sm">
          {state.error}
        </p>
      )}
      <button className="btn-stamp mt-3" disabled={pending}>
        {pending ? 'Opening…' : 'Open the mailbox'}
      </button>
    </form>
  );
}
