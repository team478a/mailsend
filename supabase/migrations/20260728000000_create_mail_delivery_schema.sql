-- MailSend Phase 1 schema. No provider call or email body rendering occurs in SQL.
create extension if not exists citext with schema extensions;

create type public.campaign_status as enum ('draft', 'ready', 'sending', 'completed', 'cancelled');
create type public.delivery_status as enum ('pending', 'processing', 'sent', 'failed', 'skipped_unsubscribed');
create type public.delivery_attempt_status as enum ('started', 'succeeded', 'failed');

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email extensions.citext not null,
  name text,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_email_not_blank check (btrim(email::text) <> ''),
  constraint customers_name_length check (name is null or char_length(name) <= 200),
  unique (owner_id, email)
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  subject text not null,
  html_body text not null,
  text_body text,
  status public.campaign_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campaigns_name_not_blank check (btrim(name) <> ''),
  constraint campaigns_subject_not_blank check (btrim(subject) <> ''),
  constraint campaigns_name_length check (char_length(name) <= 200),
  constraint campaigns_subject_length check (char_length(subject) <= 998)
);

create table public.delivery_jobs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  recipient_email extensions.citext not null,
  recipient_name text,
  idempotency_key text not null,
  status public.delivery_status not null default 'pending',
  provider_message_id text,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint delivery_jobs_idempotency_key_not_blank check (btrim(idempotency_key) <> ''),
  unique (campaign_id, customer_id),
  unique (idempotency_key),
  unique (provider_message_id)
);

create table public.delivery_attempts (
  id bigint generated always as identity primary key,
  delivery_job_id uuid not null references public.delivery_jobs(id) on delete cascade,
  attempt_number smallint not null,
  status public.delivery_attempt_status not null default 'started',
  provider_message_id text,
  error_code text,
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint delivery_attempts_number_positive check (attempt_number > 0),
  unique (delivery_job_id, attempt_number)
);

create index customers_owner_created_idx on public.customers (owner_id, created_at desc);
create index campaigns_owner_created_idx on public.campaigns (owner_id, created_at desc);
create index delivery_jobs_campaign_status_idx on public.delivery_jobs (campaign_id, status);
create index delivery_attempts_job_started_idx on public.delivery_attempts (delivery_job_id, started_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger customers_set_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger campaigns_set_updated_at before update on public.campaigns
for each row execute function public.set_updated_at();
create trigger delivery_jobs_set_updated_at before update on public.delivery_jobs
for each row execute function public.set_updated_at();

-- Serialize inserts for one owner, then enforce the MVP limit without a race.
create function public.enforce_customer_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
  if (select count(*) from public.customers where owner_id = new.owner_id) >= 100 then
    raise exception using
      errcode = 'check_violation',
      message = 'A maximum of 100 customers is allowed per owner.';
  end if;
  return new;
end;
$$;

create trigger customers_enforce_limit before insert on public.customers
for each row execute function public.enforce_customer_limit();

-- Snapshot the recipient from the customer record and reject cross-owner jobs.
create function public.prepare_delivery_job()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  customer_owner uuid;
  campaign_owner uuid;
  customer_unsubscribed_at timestamptz;
begin
  if tg_op = 'UPDATE' and (
    new.campaign_id is distinct from old.campaign_id
    or new.customer_id is distinct from old.customer_id
    or new.idempotency_key is distinct from old.idempotency_key
    or new.recipient_email is distinct from old.recipient_email
    or new.recipient_name is distinct from old.recipient_name
  ) then
    raise exception using errcode = 'check_violation', message = 'Delivery job identity is immutable.';
  end if;

  if tg_op = 'INSERT' then
    select owner_id, email, name, unsubscribed_at
      into customer_owner, new.recipient_email, new.recipient_name, customer_unsubscribed_at
      from public.customers where id = new.customer_id;
    select owner_id into campaign_owner from public.campaigns where id = new.campaign_id;

    if customer_owner is null or campaign_owner is null or customer_owner <> campaign_owner then
      raise exception using errcode = 'foreign_key_violation', message = 'Campaign and customer must have the same owner.';
    end if;
    if customer_unsubscribed_at is not null then
      new.status = 'skipped_unsubscribed';
    end if;
  end if;
  return new;
end;
$$;

create trigger delivery_jobs_prepare before insert or update on public.delivery_jobs
for each row execute function public.prepare_delivery_job();

alter table public.customers enable row level security;
alter table public.campaigns enable row level security;
alter table public.delivery_jobs enable row level security;
alter table public.delivery_attempts enable row level security;

create policy customers_select_own on public.customers for select to authenticated
using ((select auth.uid()) = owner_id);
create policy customers_insert_own on public.customers for insert to authenticated
with check ((select auth.uid()) = owner_id);
create policy customers_update_own on public.customers for update to authenticated
using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy customers_delete_own on public.customers for delete to authenticated
using ((select auth.uid()) = owner_id);

create policy campaigns_select_own on public.campaigns for select to authenticated
using ((select auth.uid()) = owner_id);
create policy campaigns_insert_own on public.campaigns for insert to authenticated
with check ((select auth.uid()) = owner_id);
create policy campaigns_update_own on public.campaigns for update to authenticated
using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy campaigns_delete_own on public.campaigns for delete to authenticated
using ((select auth.uid()) = owner_id);

create policy delivery_jobs_select_own on public.delivery_jobs for select to authenticated
using (exists (select 1 from public.campaigns where campaigns.id = campaign_id and campaigns.owner_id = (select auth.uid())));
create policy delivery_jobs_insert_own on public.delivery_jobs for insert to authenticated
with check (
  exists (select 1 from public.campaigns where campaigns.id = campaign_id and campaigns.owner_id = (select auth.uid()))
  and exists (select 1 from public.customers where customers.id = customer_id and customers.owner_id = (select auth.uid()))
);
create policy delivery_jobs_update_own on public.delivery_jobs for update to authenticated
using (exists (select 1 from public.campaigns where campaigns.id = campaign_id and campaigns.owner_id = (select auth.uid())))
with check (
  exists (select 1 from public.campaigns where campaigns.id = campaign_id and campaigns.owner_id = (select auth.uid()))
  and exists (select 1 from public.customers where customers.id = customer_id and customers.owner_id = (select auth.uid()))
);
create policy delivery_jobs_delete_own on public.delivery_jobs for delete to authenticated
using (exists (select 1 from public.campaigns where campaigns.id = campaign_id and campaigns.owner_id = (select auth.uid())));

create policy delivery_attempts_select_own on public.delivery_attempts for select to authenticated
using (exists (
  select 1 from public.delivery_jobs
  join public.campaigns on campaigns.id = delivery_jobs.campaign_id
  where delivery_jobs.id = delivery_job_id and campaigns.owner_id = (select auth.uid())
));
create policy delivery_attempts_insert_own on public.delivery_attempts for insert to authenticated
with check (exists (
  select 1 from public.delivery_jobs
  join public.campaigns on campaigns.id = delivery_jobs.campaign_id
  where delivery_jobs.id = delivery_job_id and campaigns.owner_id = (select auth.uid())
));
create policy delivery_attempts_update_own on public.delivery_attempts for update to authenticated
using (exists (
  select 1 from public.delivery_jobs
  join public.campaigns on campaigns.id = delivery_jobs.campaign_id
  where delivery_jobs.id = delivery_job_id and campaigns.owner_id = (select auth.uid())
));

revoke all on function public.set_updated_at() from public;
revoke all on function public.enforce_customer_limit() from public;
revoke all on function public.prepare_delivery_job() from public;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.customers, public.campaigns, public.delivery_jobs to authenticated;
grant select, insert, update on public.delivery_attempts to authenticated;
grant usage, select on sequence public.delivery_attempts_id_seq to authenticated;
