import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DATA_DIR, localModeAllowed, supabaseConfigured } from './config';
import type { Category } from './letters';

export type LetterStatus = 'unread' | 'read' | 'replied';

export interface Letter {
  id: string;
  created_at: string;
  title: string | null;
  body: string;
  nickname: string | null;
  category: Category | null;
  status: LetterStatus;
  reply_token_hash: string;
  reply_token_encrypted: string | null;
  read_at: string | null;
  replied_at: string | null;
  /** Shown in the public mailbag for anyone to read and answer. Letters written before the mailbag existed stay private. */
  is_public?: boolean;
}
/** A stranger's public answer to a letter in the mailbag. */
export interface Response {
  id: string;
  letter_id: string;
  body: string;
  nickname: string | null;
  created_at: string;
  hidden: boolean;
}
export interface Reply {
  id: string;
  letter_id: string;
  body: string;
  created_at: string;
}
export type NewLetter = Pick<
  Letter,
  'title' | 'body' | 'nickname' | 'category' | 'reply_token_hash' | 'reply_token_encrypted' | 'is_public'
>;
export type LetterPatch = Partial<
  Pick<Letter, 'status' | 'read_at' | 'replied_at' | 'is_public'>
>;
export type NewResponse = Pick<Response, 'letter_id' | 'body' | 'nickname'>;

export interface Store {
  kind: 'supabase' | 'local';
  createLetter(l: NewLetter): Promise<{ id: string }>;
  listLetters(): Promise<Letter[]>;
  getLetter(id: string): Promise<Letter | null>;
  updateLetter(id: string, patch: LetterPatch): Promise<void>;
  deleteLetter(id: string): Promise<void>;
  addReply(letterId: string, body: string): Promise<Reply>;
  listReplies(letterId: string): Promise<Reply[]>;
  findByTokenHash(hash: string): Promise<Letter | null>;
  findManyByTokenHash(hashes: string[]): Promise<{ hash: string; letter: Letter; replies: Reply[]; responses: Response[] }[]>;
  listPublicLetters(limit: number, beforeIso?: string): Promise<Letter[]>;
  countResponses(letterIds: string[]): Promise<Record<string, number>>;
  listResponses(letterId: string, includeHidden?: boolean): Promise<Response[]>;
  addResponse(r: NewResponse): Promise<Response>;
  setResponseHidden(id: string, hidden: boolean): Promise<void>;
  deleteResponse(id: string): Promise<void>;
  recordEvent(kind: string, keyHash: string): Promise<void>;
  countEvents(kind: string, keyHash: string, sinceIso: string): Promise<number>;
}

const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
/* ---------------- Supabase (production) ----------------
   Uses the service-role key on the server only. Row-level security is on for every
   table with no public policies, so the browser (anon key) can read or write nothing. */
class SupabaseStore implements Store {
  kind = 'supabase' as const;
  db: SupabaseClient;
  constructor() {
    this.db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  private ok<T>(r: { data: T; error: { message: string } | null }): T {
    if (r.error) throw new Error('Database error: ' + r.error.message);
    return r.data;
  }
  async createLetter(l: NewLetter) {
    const d = this.ok(await this.db.from('letters').insert(l).select('id').single());
    return { id: (d as { id: string }).id };
  }
  async listLetters() {
    return this.ok(await this.db.from('letters').select('*').order('created_at', { ascending: false }).limit(1000)) as Letter[];
  }
  async getLetter(id: string) {
    if (!isUuid(id)) return null;
    return this.ok(await this.db.from('letters').select('*').eq('id', id).maybeSingle()) as Letter | null;
  }
  async updateLetter(id: string, patch: LetterPatch) {
    this.ok(await this.db.from('letters').update(patch).eq('id', id));
  }
  async deleteLetter(id: string) {
    this.ok(await this.db.from('letters').delete().eq('id', id));
  }
  async addReply(letterId: string, body: string) {
    return this.ok(await this.db.from('replies').insert({ letter_id: letterId, body }).select('*').single()) as Reply;
  }
  async listReplies(letterId: string) {
    return this.ok(await this.db.from('replies').select('*').eq('letter_id', letterId).order('created_at')) as Reply[];
  }
  async findByTokenHash(hash: string) {
    return this.ok(await this.db.from('letters').select('*').eq('reply_token_hash', hash).maybeSingle()) as Letter | null;
  }
  async findManyByTokenHash(hashes: string[]) {
    if (!hashes.length) return [];
    const letters = this.ok(await this.db.from('letters').select('*').in('reply_token_hash', hashes)) as Letter[];
    if (!letters.length) return [];
    const reps = this.ok(
      await this.db
        .from('replies')
        .select('*')
        .in(
          'letter_id',
          letters.map((l) => l.id),
        )
        .order('created_at'),
    ) as Reply[];
    const resp = this.ok(
      await this.db
        .from('responses')
        .select('*')
        .in(
          'letter_id',
          letters.map((l) => l.id),
        )
        .eq('hidden', false)
        .order('created_at'),
    ) as Response[];
    return letters.map((l) => ({
      hash: l.reply_token_hash,
      letter: l,
      replies: reps.filter((r) => r.letter_id === l.id),
      responses: resp.filter((r) => r.letter_id === l.id),
    }));
  }
  async listPublicLetters(limit: number, beforeIso?: string) {
    let q = this.db.from('letters').select('*').eq('is_public', true).order('created_at', { ascending: false }).limit(limit);
    if (beforeIso) q = q.lt('created_at', beforeIso);
    return this.ok(await q) as Letter[];
  }
  async countResponses(letterIds: string[]) {
    const out: Record<string, number> = {};
    if (!letterIds.length) return out;
    const rows = this.ok(await this.db.from('responses').select('letter_id').in('letter_id', letterIds).eq('hidden', false)) as { letter_id: string }[];
    for (const r of rows) out[r.letter_id] = (out[r.letter_id] ?? 0) + 1;
    return out;
  }
  async listResponses(letterId: string, includeHidden = false) {
    if (!isUuid(letterId)) return [];
    let q = this.db.from('responses').select('*').eq('letter_id', letterId).order('created_at');
    if (!includeHidden) q = q.eq('hidden', false);
    return this.ok(await q) as Response[];
  }
  async addResponse(r: NewResponse) {
    return this.ok(await this.db.from('responses').insert(r).select('*').single()) as Response;
  }
  async setResponseHidden(id: string, hidden: boolean) {
    if (!isUuid(id)) return;
    this.ok(await this.db.from('responses').update({ hidden }).eq('id', id));
  }
  async deleteResponse(id: string) {
    if (!isUuid(id)) return;
    this.ok(await this.db.from('responses').delete().eq('id', id));
  }
  async recordEvent(kind: string, keyHash: string) {
    this.ok(await this.db.from('rate_events').insert({ kind, key_hash: keyHash }));
  }
  async countEvents(kind: string, keyHash: string, sinceIso: string) {
    const r = await this.db
      .from('rate_events')
      .select('id', { count: 'exact', head: true })
      .eq('kind', kind)
      .eq('key_hash', keyHash)
      .gte('created_at', sinceIso);
    if (r.error) throw new Error('Database error: ' + r.error.message);
    return r.count ?? 0;
  }
}

/* ---------------- Local JSON file (for trying it on your own computer) ---------------- */
interface LocalData {
  letters: Letter[];
  replies: Reply[];
  responses?: Response[];
  events: { kind: string; key_hash: string; created_at: string }[];
}
class LocalStore implements Store {
  kind = 'local' as const;
  file = path.join(DATA_DIR, 'letters.json');
  private queue: Promise<unknown> = Promise.resolve();
  private read(): LocalData {
    if (!existsSync(this.file)) return { letters: [], replies: [], events: [] };
    return JSON.parse(readFileSync(this.file, 'utf8')) as LocalData;
  }
  private write(d: LocalData) {
    mkdirSync(DATA_DIR, { recursive: true });
    const tmp = this.file + '.tmp';
    writeFileSync(tmp, JSON.stringify(d, null, 2), { mode: 0o600 });
    renameSync(tmp, this.file);
  }
  /** Serialise read-modify-write so parallel requests can't lose data. */
  private tx<T>(fn: (d: LocalData) => T): Promise<T> {
    const run = this.queue.then(() => {
      const d = this.read();
      const out = fn(d);
      this.write(d);
      return out;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
  async createLetter(l: NewLetter) {
    return this.tx((d) => {
      const row: Letter = {
        ...l,
        id: randomUUID(),
        created_at: new Date().toISOString(),
        status: 'unread',
        read_at: null,
        replied_at: null,
      };
      d.letters.push(row);
      return { id: row.id };
    });
  }
  async listLetters() {
    return [...this.read().letters].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async getLetter(id: string) {
    return this.read().letters.find((l) => l.id === id) ?? null;
  }
  async updateLetter(id: string, patch: LetterPatch) {
    await this.tx((d) => {
      const l = d.letters.find((x) => x.id === id);
      if (!l) return;
      Object.assign(l, patch);
    });
  }
  async deleteLetter(id: string) {
    await this.tx((d) => {
      d.letters = d.letters.filter((l) => l.id !== id);
      d.replies = d.replies.filter((r) => r.letter_id !== id);
      d.responses = (d.responses ?? []).filter((r) => r.letter_id !== id);
    });
  }
  async addReply(letterId: string, body: string) {
    return this.tx((d) => {
      const r: Reply = { id: randomUUID(), letter_id: letterId, body, created_at: new Date().toISOString() };
      d.replies.push(r);
      return r;
    });
  }
  async listReplies(letterId: string) {
    return this.read()
      .replies.filter((r) => r.letter_id === letterId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
  async findByTokenHash(hash: string) {
    return this.read().letters.find((l) => l.reply_token_hash === hash) ?? null;
  }
  async findManyByTokenHash(hashes: string[]) {
    const d = this.read();
    return d.letters
      .filter((l) => hashes.includes(l.reply_token_hash))
      .map((l) => ({
        hash: l.reply_token_hash,
        letter: l,
        replies: d.replies.filter((r) => r.letter_id === l.id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
        responses: (d.responses ?? []).filter((r) => r.letter_id === l.id && !r.hidden).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      }));
  }
  async listPublicLetters(limit: number, beforeIso?: string) {
    return this.read()
      .letters.filter((l) => l.is_public === true && (!beforeIso || l.created_at < beforeIso))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }
  async countResponses(letterIds: string[]) {
    const out: Record<string, number> = {};
    for (const r of this.read().responses ?? []) if (!r.hidden && letterIds.includes(r.letter_id)) out[r.letter_id] = (out[r.letter_id] ?? 0) + 1;
    return out;
  }
  async listResponses(letterId: string, includeHidden = false) {
    return (this.read().responses ?? [])
      .filter((r) => r.letter_id === letterId && (includeHidden || !r.hidden))
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
  async addResponse(r: NewResponse) {
    return this.tx((d) => {
      const row: Response = { ...r, id: randomUUID(), created_at: new Date().toISOString(), hidden: false };
      (d.responses ??= []).push(row);
      return row;
    });
  }
  async setResponseHidden(id: string, hidden: boolean) {
    await this.tx((d) => {
      const r = (d.responses ?? []).find((x) => x.id === id);
      if (r) r.hidden = hidden;
    });
  }
  async deleteResponse(id: string) {
    await this.tx((d) => {
      d.responses = (d.responses ?? []).filter((r) => r.id !== id);
    });
  }
  async recordEvent(kind: string, keyHash: string) {
    await this.tx((d) => {
      const cutoff = new Date(Date.now() - 2 * 86400_000).toISOString();
      d.events = d.events.filter((e) => e.created_at > cutoff);
      d.events.push({ kind, key_hash: keyHash, created_at: new Date().toISOString() });
    });
  }
  async countEvents(kind: string, keyHash: string, sinceIso: string) {
    return this.read().events.filter((e) => e.kind === kind && e.key_hash === keyHash && e.created_at >= sinceIso).length;
  }
}

let instance: Store | null = null;
export function store(): Store {
  if (instance) return instance;
  if (supabaseConfigured()) instance = new SupabaseStore();
  else if (localModeAllowed()) instance = new LocalStore();
  else throw new Error('Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  return instance;
}
