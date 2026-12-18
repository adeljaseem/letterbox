-- Beautiful Chaos Letterbox · database schema
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to re-run on a fresh project.
--
-- No email addresses are collected. Letters are anonymous.
-- New letters go into the public "mailbag", where any visitor can read them and write back
-- (the website's server decides what is shown; the database itself is never reachable from browsers).
-- Visitors read the keeper's replies with a secret "mailbox key" link; only its hash is used for lookups.

create extension if not exists pgcrypto;

create table if not exists public.letters (
  id                    uuid primary key default gen_random_uuid(),
  created_at            timestamptz not null default now(),
  title                 text check (char_length(title) <= 200),
  body                  text not null check (char_length(body) between 2 and 50000),
  nickname              text check (char_length(nickname) <= 40),   -- null = sent anonymously
  category              text check (category in ('Random thoughts', 'Life updates', 'Questions',
                                                 'Happy things', 'Beautiful disasters', 'Just because')),
  status                text not null default 'unread' check (status in ('unread', 'read', 'replied')),
  reply_token_hash      text not null unique,   -- SHA-256 of the visitor's secret mailbox key
  reply_token_encrypted text,                   -- the same key, AES-256-GCM encrypted, so the owner can copy it
  read_at               timestamptz,
  replied_at            timestamptz,
  is_public             boolean not null default false  -- shown in the public mailbag
);
alter table public.letters add column if not exists is_public boolean not null default false;
create index if not exists letters_public_idx on public.letters (is_public, created_at desc);
create index if not exists letters_created_idx on public.letters (created_at desc);

create table if not exists public.replies (
  id         uuid primary key default gen_random_uuid(),
  letter_id  uuid not null references public.letters (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 50000),
  created_at timestamptz not null default now()
);
create index if not exists replies_letter_idx on public.replies (letter_id, created_at);

-- Strangers' public answers to letters in the mailbag. The keeper can hide or delete any of them.
create table if not exists public.responses (
  id         uuid primary key default gen_random_uuid(),
  letter_id  uuid not null references public.letters (id) on delete cascade,
  body       text not null check (char_length(body) between 2 and 10000),
  nickname   text check (char_length(nickname) <= 40),
  hidden     boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists responses_letter_idx on public.responses (letter_id, created_at);

create table if not exists public.rate_events (
  id         bigserial primary key,
  kind       text not null,
  key_hash   text not null,                     -- keyed hash of the IP address, never the IP itself
  created_at timestamptz not null default now()
);
create index if not exists rate_events_lookup_idx on public.rate_events (kind, key_hash, created_at desc);

-- Row-level security: ON for every table, with NO policies for anon or authenticated users.
-- The public Supabase API can read or write nothing. Only the website's server, using the
-- secret service-role key, can reach the data.
alter table public.letters     enable row level security;
alter table public.replies     enable row level security;
alter table public.rate_events enable row level security;
alter table public.responses   enable row level security;
alter table public.responses   force row level security;
alter table public.letters     force row level security;
alter table public.replies     force row level security;
alter table public.rate_events force row level security;
revoke all on public.letters, public.replies, public.responses, public.rate_events from anon, authenticated;
revoke all on sequence public.rate_events_id_seq from anon, authenticated;

-- Optional housekeeping (needs the pg_cron extension):
-- select cron.schedule('prune-rate-events', '0 3 * * *', $$delete from public.rate_events where created_at < now() - interval '2 days'$$);
