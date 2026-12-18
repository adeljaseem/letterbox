import 'server-only';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA_DIR, siteUrl } from './config';

/** Optional: emails YOU (the owner) when a new letter arrives, via Resend. Senders never get email.
    Without RESEND_API_KEY (local trial), emails are saved to .data/outbox instead. */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<{ ok: boolean; error?: string; preview?: boolean }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Dear Stranger <letters@example.com>';
  if (!key) {
    if (process.env.NODE_ENV === 'production') return { ok: false, error: 'Email is not set up (RESEND_API_KEY missing).' };
    const dir = path.join(DATA_DIR, 'outbox');
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${Date.now()}.html`);
    writeFileSync(file, `<!-- To: ${to}\nSubject: ${subject} -->\n${html}`);
    console.log(`[email preview] "${subject}" saved to ${file}`);
    return { ok: true, preview: true };
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) return { ok: false, error: `Resend said ${r.status}: ${(await r.text()).slice(0, 200)}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Email could not be sent.' };
  }
}

function frame(inner: string) {
  return `<!doctype html><html><body style="margin:0;background:#F7EFE5;padding:32px 16px;font-family:Georgia,serif;color:#3F2A30">
<div style="max-width:520px;margin:0 auto;background:#fffaf3;border:1px solid #E8D9CB;border-radius:6px;padding:32px 28px;box-shadow:0 2px 0 #E8D9CB">
${inner}
<p style="margin-top:32px;font-size:13px;color:#6A454D;font-family:Arial,sans-serif">Beautiful Chaos · a little letter-writing corner of the internet</p>
</div></body></html>`;
}

/** Optional heads-up to the site owner. Contains no letter content. */
export function newLetterEmail() {
  const link = `${siteUrl()}/admin`;
  return {
    subject: 'A new letter arrived ✉',
    html: frame(`<p style="font-size:20px">A new letter just landed in the mailbox.</p><p><a href="${link}">Open your inbox</a></p>`),
    text: `A new letter just landed in the mailbox.\n${link}`,
  };
}
