-- Transactional primitives for individual, retry-safe delivery. Provider calls remain in the app.
create function public.begin_campaign_delivery(p_campaign_id uuid)
returns boolean
language sql
set search_path = ''
as $$
  update public.campaigns
  set status = 'sending'
  where id = p_campaign_id
    and owner_id = (select auth.uid())
    and status in ('ready', 'sending')
    and exists (select 1 from public.delivery_jobs where campaign_id = p_campaign_id)
  returning true;
$$;

create function public.claim_delivery_job(p_job_id uuid)
returns table (
  job_id uuid,
  recipient_id uuid,
  recipient_email text,
  email_subject text,
  email_html text,
  email_text text,
  idempotency_key text,
  attempt_number smallint
)
language plpgsql
set search_path = ''
as $$
declare
  claimed record;
  next_attempt smallint;
begin
  select jobs.id, jobs.customer_id, jobs.recipient_email::text, jobs.idempotency_key, jobs.status,
         campaigns.subject, campaigns.html_body, campaigns.text_body,
         customers.unsubscribed_at
  into claimed
  from public.delivery_jobs as jobs
  join public.campaigns as campaigns on campaigns.id = jobs.campaign_id
  join public.customers as customers on customers.id = jobs.customer_id
  where jobs.id = p_job_id
    and campaigns.owner_id = (select auth.uid())
    and campaigns.status = 'sending'
    and (
      jobs.status in ('pending', 'failed')
      or (jobs.status = 'processing' and jobs.updated_at < now() - interval '10 minutes')
    )
    and (select count(*) from public.delivery_attempts where delivery_job_id = jobs.id) < 3
  for update of jobs skip locked;

  if not found then return; end if;

  if claimed.status = 'processing' then
    update public.delivery_attempts
    set status = 'failed', error_message = 'Delivery lease expired.', finished_at = now()
    where delivery_job_id = claimed.id and status = 'started';
  end if;

  -- The authoritative unsubscribe check occurs immediately before the provider call.
  if claimed.unsubscribed_at is not null then
    update public.delivery_jobs set status = 'skipped_unsubscribed', last_error = null
    where id = claimed.id;
    return;
  end if;

  select (count(*) + 1)::smallint into next_attempt
  from public.delivery_attempts where delivery_job_id = claimed.id;

  insert into public.delivery_attempts (delivery_job_id, attempt_number, status)
  values (claimed.id, next_attempt, 'started');
  update public.delivery_jobs set status = 'processing', last_error = null where id = claimed.id;

  job_id := claimed.id;
  recipient_id := claimed.customer_id;
  recipient_email := claimed.recipient_email;
  email_subject := claimed.subject;
  email_html := claimed.html_body;
  email_text := claimed.text_body;
  idempotency_key := claimed.idempotency_key;
  attempt_number := next_attempt;
  return next;
end;
$$;

create function public.finish_delivery_job(
  p_job_id uuid,
  p_attempt_number smallint,
  p_succeeded boolean,
  p_provider_message_id text default null,
  p_error_message text default null
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.delivery_jobs jobs
    join public.campaigns campaigns on campaigns.id = jobs.campaign_id
    where jobs.id = p_job_id and campaigns.owner_id = (select auth.uid())
  ) then return false; end if;

  update public.delivery_attempts
  set status = case when p_succeeded then 'succeeded'::public.delivery_attempt_status else 'failed'::public.delivery_attempt_status end,
      provider_message_id = p_provider_message_id,
      error_message = left(p_error_message, 2000),
      finished_at = now()
  where delivery_job_id = p_job_id and attempt_number = p_attempt_number and status = 'started';
  if not found then return false; end if;

  update public.delivery_jobs
  set status = case when p_succeeded then 'sent'::public.delivery_status else 'failed'::public.delivery_status end,
      provider_message_id = p_provider_message_id,
      last_error = left(p_error_message, 2000),
      sent_at = case when p_succeeded then now() else null end
  where id = p_job_id and status = 'processing';
  return found;
end;
$$;

create function public.finalize_campaign_delivery(p_campaign_id uuid)
returns public.campaign_status
language plpgsql
set search_path = ''
as $$
declare next_status public.campaign_status;
begin
  if not exists (select 1 from public.campaigns where id = p_campaign_id and owner_id = (select auth.uid())) then
    raise exception using errcode = 'insufficient_privilege', message = 'Campaign not found.';
  end if;
  if exists (select 1 from public.delivery_jobs where campaign_id = p_campaign_id and status in ('pending', 'processing', 'failed')) then
    next_status := 'sending';
  else
    next_status := 'completed';
  end if;
  update public.campaigns set status = next_status where id = p_campaign_id;
  return next_status;
end;
$$;

revoke all on function public.begin_campaign_delivery(uuid) from public;
revoke all on function public.claim_delivery_job(uuid) from public;
revoke all on function public.finish_delivery_job(uuid, smallint, boolean, text, text) from public;
revoke all on function public.finalize_campaign_delivery(uuid) from public;
grant execute on function public.begin_campaign_delivery(uuid) to authenticated;
grant execute on function public.claim_delivery_job(uuid) to authenticated;
grant execute on function public.finish_delivery_job(uuid, smallint, boolean, text, text) to authenticated;
grant execute on function public.finalize_campaign_delivery(uuid) to authenticated;
