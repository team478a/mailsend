-- Atomically replace a draft campaign's audience without sending any email.
create function public.set_campaign_audience(p_campaign_id uuid, p_customer_ids uuid[])
returns integer
language plpgsql
set search_path = ''
as $$
declare
  inserted_count integer;
begin
  if coalesce(array_length(p_customer_ids, 1), 0) > 100 then
    raise exception using errcode = 'check_violation', message = 'A campaign can have at most 100 recipients.';
  end if;

  if not exists (
    select 1 from public.campaigns
    where id = p_campaign_id
      and owner_id = (select auth.uid())
      and status in ('draft', 'ready')
  ) then
    raise exception using errcode = 'insufficient_privilege', message = 'Campaign cannot be prepared.';
  end if;

  delete from public.delivery_jobs
  where campaign_id = p_campaign_id;

  insert into public.delivery_jobs (campaign_id, customer_id, idempotency_key)
  select p_campaign_id, customers.id, p_campaign_id::text || ':' || customers.id::text
  from public.customers
  where customers.owner_id = (select auth.uid())
    and customers.unsubscribed_at is null
    and customers.id = any(coalesce(p_customer_ids, array[]::uuid[]));

  get diagnostics inserted_count = row_count;

  update public.campaigns
  set status = case when inserted_count > 0 then 'ready'::public.campaign_status else 'draft'::public.campaign_status end
  where id = p_campaign_id;

  return inserted_count;
end;
$$;

revoke all on function public.set_campaign_audience(uuid, uuid[]) from public;
grant execute on function public.set_campaign_audience(uuid, uuid[]) to authenticated;
