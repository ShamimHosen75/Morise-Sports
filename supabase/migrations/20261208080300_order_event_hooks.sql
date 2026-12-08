-- Fire the order-events edge function when orders arrive or change status,
-- and when customers send messages or return requests.
create extension if not exists pg_net;

-- Shared secret the edge function checks (x-hook-token). Generated once, never shown.
insert into public.integration_secrets (integration, name, value)
values ('system', 'hookToken', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict do nothing;

create or replace function public.notify_order_events(body jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare tok text;
begin
  select value into tok from public.integration_secrets where integration = 'system' and name = 'hookToken';
  if tok is null then return; end if;
  perform net.http_post(
    url := 'https://bxahlyfhczqrfphrdsty.supabase.co/functions/v1/order-events',
    body := body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-token', tok)
  );
exception when others then
  -- Never block an order because a notification failed.
  raise warning 'order-events hook failed: %', sqlerrm;
end $$;
revoke all on function public.notify_order_events(jsonb) from public, anon, authenticated;

create or replace function public.orders_hook()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    perform public.notify_order_events(jsonb_build_object('table', 'orders', 'op', lower(tg_op), 'id', new.id, 'status', new.status));
  end if;
  return null;
end $$;
revoke all on function public.orders_hook() from public, anon, authenticated;

create or replace function public.records_hook()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kind in ('message', 'return') then
    perform public.notify_order_events(jsonb_build_object('table', 'records', 'op', 'insert', 'id', new.id, 'kind', new.kind));
  end if;
  return null;
end $$;
revoke all on function public.records_hook() from public, anon, authenticated;

drop trigger if exists orders_events on public.orders;
create trigger orders_events after insert or update of status on public.orders
  for each row execute function public.orders_hook();

drop trigger if exists records_events on public.records;
create trigger records_events after insert on public.records
  for each row execute function public.records_hook();
