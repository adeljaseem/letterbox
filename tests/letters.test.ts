import { test } from 'node:test';
import assert from 'node:assert/strict';
import { letterSchema, excerpt, CATEGORIES, OPEN_WHEN, PROMPTS } from '../lib/letters.ts';

const base = { title: '', body: 'Hello there, keeper of the mailbox.', nickname: '', category: null, website: '', startedAt: 1 };

test('a plain letter is valid, anonymous by default, blanks become null', () => {
  const r = letterSchema.parse(base);
  assert.equal(r.title, null);
  assert.equal(r.nickname, null);
});

test('an empty letter is rejected', () => {
  assert.equal(letterSchema.safeParse({ ...base, body: '   ' }).success, false);
});

test('personal fields like email are never accepted into the data', () => {
  const r = letterSchema.parse({ ...base, email: 'me@example.com', name: 'Mira' } as never);
  assert.equal('email' in r, false);
  assert.equal('name' in r, false);
});

test('nicknames are short', () => {
  assert.equal(letterSchema.safeParse({ ...base, nickname: 'x'.repeat(41) }).success, false);
  assert.equal(letterSchema.parse({ ...base, nickname: ' sleepy owl ' }).nickname, 'sleepy owl');
});

test('the honeypot must stay empty', () => {
  const r = letterSchema.safeParse({ ...base, website: 'http://spam' });
  assert.equal(r.success, false);
  assert.equal(r.error?.issues[0]?.path[0], 'website');
});

test('very long letters are allowed up to the ceiling', () => {
  assert.equal(letterSchema.safeParse({ ...base, body: 'a'.repeat(50_000) }).success, true);
  assert.equal(letterSchema.safeParse({ ...base, body: 'a'.repeat(50_001) }).success, false);
});

test('only known categories', () => {
  assert.equal(letterSchema.safeParse({ ...base, category: 'Gossip' }).success, false);
  assert.equal(letterSchema.safeParse({ ...base, category: CATEGORIES[0] }).success, true);
});

test('six open-when envelopes, all in the surprise pool', () => {
  assert.equal(OPEN_WHEN.length, 6);
  for (const o of OPEN_WHEN) assert.ok(PROMPTS.includes(o.prompt));
});

test('excerpt trims and adds an ellipsis', () => {
  assert.equal(excerpt('a  b\n c', 10), 'a b c');
  assert.equal(excerpt('x'.repeat(20), 10).length, 10);
});
