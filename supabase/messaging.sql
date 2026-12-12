-- Threadcore Studios: admin area (clients, WhatsApp offers, saved messages)
-- Run this once in the Supabase SQL editor, after schema.sql. Safe to re-run.
--
-- Access model: same as enquiries. Row Level Security is ON and there are NO
-- policies, so only the server (service-role key, used by /api/admin/*) can
-- read or write these tables. Client phone numbers are personal data: never
-- put them in the code repository, which is public.

create table if not exists public.clients (
  id             uuid primary key default gen_random_uuid(),
  name           text not null default '' check (char_length(name) <= 120),
  -- What to call them in messages when it differs from the saved contact name.
  preferred_name text check (preferred_name is null or char_length(preferred_name) <= 120),
  -- Digits only, international format, e.g. 254712345678.
  phone          text not null unique check (phone ~ '^[0-9]{8,15}$'),
  tags           text[] not null default '{}',
  notes          text check (notes is null or char_length(notes) <= 1000),
  -- Clients who asked to stop. They are skipped by every send.
  opted_out      boolean not null default false,
  opted_out_at   timestamptz,
  created_at     timestamptz not null default now()
);

-- One offer sent to many clients.
--   mode 'manual': you send each message yourself from your phone (wa.me links).
--   mode 'api':    sent automatically through the WhatsApp Business API.
create table if not exists public.campaigns (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 120),
  mode       text not null default 'manual' check (mode in ('manual', 'api')),
  body       text not null check (char_length(body) between 1 and 1600),
  tag        text,  -- audience filter used when the campaign was created
  created_at timestamptz not null default now()
);

create table if not exists public.message_log (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete set null,
  phone       text not null,
  -- The exact personalised text for this client.
  rendered    text not null,
  status      text not null default 'queued'
                check (status in ('queued', 'sending', 'sent', 'failed', 'skipped')),
  provider_id text,
  error       text,
  sent_at     timestamptz,
  created_at  timestamptz not null default now()
);

-- Reusable offer texts.
create table if not exists public.message_templates (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 80),
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists clients_created_at_idx on public.clients (created_at desc);
create index if not exists clients_tags_idx on public.clients using gin (tags);
create index if not exists campaigns_created_at_idx on public.campaigns (created_at desc);
create index if not exists message_log_campaign_idx on public.message_log (campaign_id, status, created_at);
create index if not exists message_log_client_idx on public.message_log (client_id, created_at desc);

alter table public.clients           enable row level security;
alter table public.campaigns         enable row level security;
alter table public.message_log       enable row level security;
alter table public.message_templates enable row level security;

-- Counts per campaign for the history page. security_invoker makes the view
-- obey the Row Level Security of message_log, so it exposes nothing publicly.
create or replace view public.campaign_stats
with (security_invoker = on) as
select
  campaign_id,
  count(*)                                   as total,
  count(*) filter (where status = 'queued')  as queued,
  count(*) filter (where status = 'sending') as sending,
  count(*) filter (where status = 'sent')    as sent,
  count(*) filter (where status = 'failed')  as failed,
  count(*) filter (where status = 'skipped') as skipped
from public.message_log
group by campaign_id;

-- Belt and braces: the public API roles get no access to any of these.
revoke all on public.clients, public.campaigns, public.message_log,
              public.message_templates, public.campaign_stats
  from anon, authenticated;

-- Newer Supabase projects don't grant table access automatically: the server
-- (service role, used only by /api/admin/*) needs it explicitly.
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.clients, public.campaigns, public.message_log, public.message_templates
  to service_role;
grant select on public.campaign_stats to service_role;
