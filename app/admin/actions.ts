'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { login, logout, requireAdmin } from '@/lib/auth';
import { store, type LetterStatus } from '@/lib/store';
import { replySchema } from '@/lib/letters';

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

function refresh(id?: string) {
  revalidatePath('/admin', 'layout');
  if (id) revalidatePath(`/admin/letters/${id}`);
}

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  const r = await login(String(form.get('password') ?? ''));
  if (!r.ok) return { error: r.error };
  redirect('/admin');
}

export async function logoutAction() {
  await logout();
  redirect('/admin/login');
}

export async function setStatusAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get('id'));
  const status = String(form.get('status')) as LetterStatus;
  if (!['unread', 'read', 'replied'].includes(status)) return;
  await store().updateLetter(id, { status, read_at: status === 'unread' ? null : new Date().toISOString() });
  refresh(id);
  // Opening a letter marks it read, so after "mark unread" go back to the inbox.
  if (status === 'unread') redirect('/admin?f=unread');
}

export async function replyAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(form.get('id'));
  const parsed = replySchema.safeParse({ body: form.get('body') });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Write a reply first.' };
  const s = store();
  const letter = await s.getLetter(id);
  if (!letter) return { error: 'That letter no longer exists.' };

  await s.addReply(id, parsed.data.body);
  const now = new Date().toISOString();
  await s.updateLetter(id, { status: 'replied', replied_at: now, read_at: letter.read_at ?? now });
  refresh(id);
  return { ok: true, message: 'Reply sent. It’s now waiting in their mailbox (“Your mail” in the post office, or their private key link).' };
}

export async function deleteAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get('id'));
  if (form.get('confirm') !== 'yes') return;
  await store().deleteLetter(id);
  refresh();
  const back = String(form.get('back') ?? '');
  redirect(back.startsWith('/admin') ? back + (back.includes('?') ? '&' : '?') + 'deleted=1' : '/admin?deleted=1');
}

/** Show a letter in the public mailbag, or take it out. */
export async function setPublicAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get('id'));
  await store().updateLetter(id, { is_public: form.get('public') === 'yes' });
  refresh(id);
}

/** Hide or show a stranger's answer in the mailbag. */
export async function setResponseHiddenAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get('id'));
  await store().setResponseHidden(id, form.get('hidden') === 'yes');
  refresh(String(form.get('letter')));
}

export async function deleteResponseAction(form: FormData) {
  await requireAdmin();
  await store().deleteResponse(String(form.get('id')));
  refresh(String(form.get('letter')));
}
