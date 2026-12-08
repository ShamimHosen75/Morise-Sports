-- Shop-facing functions. Prices, delivery fees, print fees and coupons are worked out here,
-- never trusted from the browser.

create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c jsonb := p -> 'customer';
  v_phone text := regexp_replace(coalesce(c ->> 'phone', ''), '\D', '', 'g');
  v_line jsonb;
  v_prod jsonb;
  v_lines jsonb := '[]'::jsonb;
  v_unit int; v_fee int; v_qty int; v_size text; v_sleeve text; v_cz jsonb;
  v_subtotal int := 0;
  v_delivery jsonb;
  v_zone text; v_fee_delivery int;
  v_discount int := 0;
  v_coupon record;
  v_code text := upper(trim(coalesce(p ->> 'couponCode', '')));
  v_payment text := coalesce(p ->> 'payment', 'cod');
  v_total int;
  v_order public.orders;
  v_has_print boolean;
  v_trx text := nullif(trim(coalesce(p ->> 'trxId', '')), '');
begin
  if v_phone like '880%' then v_phone := '0' || substr(v_phone, 4); end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' then raise exception 'invalid phone'; end if;
  if length(trim(coalesce(c ->> 'name', ''))) < 2 or length(trim(coalesce(c ->> 'address', ''))) < 6
     or coalesce(c ->> 'district', '') = '' then raise exception 'missing address'; end if;
  if v_payment not in ('cod', 'whatsapp', 'bkash', 'nagad') then raise exception 'invalid payment'; end if;
  if jsonb_typeof(p -> 'lines') <> 'array' or jsonb_array_length(p -> 'lines') = 0 or jsonb_array_length(p -> 'lines') > 30 then
    raise exception 'invalid lines';
  end if;
  -- Simple flood guard: at most 5 orders per phone per hour.
  if (select count(*) from public.orders where phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many orders';
  end if;

  for v_line in select * from jsonb_array_elements(p -> 'lines') loop
    select data into v_prod from public.products where id = v_line ->> 'productId' and status = 'active';
    if v_prod is null then raise exception 'product unavailable: %', v_line ->> 'productId'; end if;
    v_qty := greatest(1, least(20, coalesce((v_line ->> 'qty')::int, 1)));
    v_size := coalesce(v_line ->> 'size', '');
    v_sleeve := nullif(v_line ->> 'sleeve', '');
    v_unit := (v_prod ->> 'price')::int + case when v_sleeve = 'full' then coalesce((v_prod ->> 'fullSleeveFee')::int, 0) else 0 end;
    v_cz := case when jsonb_typeof(v_line -> 'customization') = 'object' and coalesce((v_prod ->> 'customizable')::boolean, false)
                 then v_line -> 'customization' else null end;
    v_fee := 0;
    if v_cz is not null then
      if length(coalesce(v_cz ->> 'name', '')) > 12 or coalesce(v_cz ->> 'number', '') !~ '^[0-9]{0,2}$' then raise exception 'invalid print'; end if;
      v_fee := (case when coalesce(v_cz ->> 'name', '') <> '' then 150 else 0 end)
             + (case when coalesce(v_cz ->> 'number', '') <> '' then 100 else 0 end)
             + (case v_cz ->> 'badge' when 'league' then 200 when 'champions' then 250 else 0 end);
      if v_fee = 0 then v_cz := null; end if;
    end if;
    v_has_print := v_cz is not null;
    v_lines := v_lines || jsonb_strip_nulls(jsonb_build_object(
      'productId', v_line ->> 'productId', 'name', v_prod ->> 'name', 'team', v_prod ->> 'team', 'size', v_size, 'sleeve', v_sleeve,
      'qty', v_qty, 'unitPrice', v_unit, 'customization', v_cz, 'customizationFee', v_fee,
      'printStage', case when v_has_print then 'todo' end, 'kitGroup', v_line ->> 'kitGroup'));
    v_subtotal := v_subtotal + (v_unit + v_fee) * v_qty;
    update public.stock set qty = greatest(0, qty - v_qty) where product_id = v_line ->> 'productId' and size = v_size;
  end loop;

  select value into v_delivery from public.settings where key = 'delivery';
  v_zone := case when coalesce(v_delivery -> 'insideDhakaDistricts', '["Dhaka"]'::jsonb) ? (c ->> 'district') then 'inside-dhaka' else 'outside-dhaka' end;
  select (z.v ->> 'fee')::int into v_fee_delivery
    from jsonb_array_elements(coalesce(v_delivery -> 'zones', '[]'::jsonb)) as z(v) where z.v ->> 'id' = v_zone;
  v_fee_delivery := coalesce(v_fee_delivery, case v_zone when 'inside-dhaka' then 70 else 130 end);
  if (v_delivery ->> 'freeDeliveryOver') is not null and v_subtotal >= (v_delivery ->> 'freeDeliveryOver')::int then v_fee_delivery := 0; end if;

  if v_code <> '' then
    select id, data into v_coupon from public.records where kind = 'coupon' and upper(data ->> 'code') = v_code
      and coalesce((data ->> 'active')::boolean, false)
      and (data ->> 'startsAt' is null or (data ->> 'startsAt')::timestamptz <= now())
      and (data ->> 'endsAt' is null or (data ->> 'endsAt')::timestamptz >= now())
      and v_subtotal >= coalesce((data ->> 'minOrder')::int, 0)
      and ((data ->> 'limit') is null or coalesce((data ->> 'uses')::int, 0) < (data ->> 'limit')::int)
      for update;
    if found then
      if v_coupon.data ->> 'kind' = 'percent' then v_discount := round(v_subtotal * least(100, (v_coupon.data ->> 'value')::numeric) / 100);
      elsif v_coupon.data ->> 'kind' = 'fixed' then v_discount := least(v_subtotal, (v_coupon.data ->> 'value')::int);
      elsif v_coupon.data ->> 'kind' = 'free-delivery' then v_fee_delivery := 0;
      end if;
      update public.records set data = jsonb_set(data, '{uses}', to_jsonb(coalesce((data ->> 'uses')::int, 0) + 1))
        where kind = 'coupon' and id = v_coupon.id;
    else
      v_code := '';
    end if;
  end if;

  v_total := v_subtotal - v_discount + v_fee_delivery;
  insert into public.orders (phone, total, data) values (v_phone, v_total, jsonb_strip_nulls(jsonb_build_object(
    'customer', jsonb_build_object('name', trim(c ->> 'name'), 'phone', v_phone, 'division', coalesce(c ->> 'division', ''),
      'district', c ->> 'district', 'area', coalesce(c ->> 'area', ''), 'address', trim(c ->> 'address')),
    'email', nullif(trim(coalesce(c ->> 'email', '')), ''),
    'landmark', nullif(trim(coalesce(c ->> 'landmark', '')), ''),
    'lines', v_lines, 'zone', v_zone, 'deliveryFee', v_fee_delivery, 'payment', v_payment,
    'trxId', v_trx,
    'subtotal', v_subtotal, 'discount', v_discount, 'total', v_total,
    'couponCode', nullif(v_code, ''), 'campaign', nullif(left(coalesce(p ->> 'campaign', ''), 60), ''),
    'notes', nullif(left(trim(coalesce(c ->> 'notes', '')), 500), ''),
    'history', jsonb_build_array(jsonb_build_object('at', now(), 'status', 'requested'))
  ))) returning * into v_order;

  if nullif(p ->> 'leadId', '') is not null then
    update public.records set data = jsonb_set(data, '{status}', '"converted"') where kind = 'lead' and id = p ->> 'leadId';
  end if;

  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', v_total, 'deliveryFee', v_fee_delivery,
    'discount', v_discount, 'subtotal', v_subtotal, 'lines', v_lines);
end $$;

-- Checkout leads: saved while the shopper fills the form, so staff can follow up if they don't finish.
create or replace function public.save_lead(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_phone text := regexp_replace(coalesce(p ->> 'phone', ''), '\D', '', 'g'); v_id text := left(coalesce(p ->> 'id', ''), 40);
begin
  if v_phone like '880%' then v_phone := '0' || substr(v_phone, 4); end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' or v_id !~ '^[a-z0-9-]{8,40}$' then return; end if;
  if jsonb_typeof(p -> 'items') <> 'array' or jsonb_array_length(p -> 'items') > 30 then return; end if;
  insert into public.records (kind, id, data) values ('lead', v_id, jsonb_build_object(
    'id', v_id, 'createdAt', now(), 'name', left(coalesce(p ->> 'name', ''), 80), 'phone', v_phone,
    'district', left(coalesce(p ->> 'district', ''), 40), 'items', p -> 'items',
    'value', greatest(0, least(1000000, coalesce((p ->> 'value')::int, 0))), 'status', 'new'))
  on conflict (kind, id) do update set data = public.records.data || jsonb_build_object(
    'name', left(coalesce(p ->> 'name', ''), 80), 'phone', v_phone, 'district', left(coalesce(p ->> 'district', ''), 40),
    'items', p -> 'items', 'value', greatest(0, least(1000000, coalesce((p ->> 'value')::int, 0))))
  where public.records.data ->> 'status' = 'new';
end $$;

-- Contact form messages.
create or replace function public.send_message(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_id text := 'm' || replace(gen_random_uuid()::text, '-', '');
begin
  if length(trim(coalesce(p ->> 'name', ''))) < 2 or length(trim(coalesce(p ->> 'text', ''))) < 5 then raise exception 'missing fields'; end if;
  if (select count(*) from public.records where kind = 'message' and created_at > now() - interval '10 minutes') > 30 then raise exception 'busy'; end if;
  insert into public.records (kind, id, data) values ('message', v_id, jsonb_build_object(
    'id', v_id, 'createdAt', now(), 'channel', 'contact-form', 'name', left(trim(p ->> 'name'), 80),
    'phone', left(regexp_replace(coalesce(p ->> 'phone', ''), '[^0-9+ ]', '', 'g'), 20),
    'topic', case when p ->> 'topic' in ('size', 'delivery', 'print', 'stock', 'order', 'other') then p ->> 'topic' else 'other' end,
    'text', left(trim(p ->> 'text'), 2000), 'read', false, 'replied', false));
end $$;

-- Return or exchange requests from the shop's returns page.
create or replace function public.request_return(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := regexp_replace(coalesce(p ->> 'phone', ''), '\D', '', 'g');
  v_order public.orders; v_line jsonb; v_id text := 'r' || replace(gen_random_uuid()::text, '-', '');
begin
  if v_phone like '880%' then v_phone := '0' || substr(v_phone, 4); end if;
  select * into v_order from public.orders where upper(number) = upper(trim(coalesce(p ->> 'orderNumber', ''))) and phone = v_phone;
  if v_order.id is null then raise exception 'order not found'; end if;
  if exists (select 1 from public.records where kind = 'return' and data ->> 'orderId' = v_order.id::text and data ->> 'status' in ('requested', 'approved')) then
    raise exception 'already requested';
  end if;
  v_line := v_order.data -> 'lines' -> greatest(0, coalesce((p ->> 'lineIndex')::int, 0));
  if v_line is null then raise exception 'item not found'; end if;
  insert into public.records (kind, id, data) values ('return', v_id, jsonb_strip_nulls(jsonb_build_object(
    'id', v_id, 'orderId', v_order.id, 'orderNumber', v_order.number, 'createdAt', now(),
    'customer', v_order.data -> 'customer' ->> 'name', 'phone', v_phone, 'productName', v_line ->> 'name', 'size', v_line ->> 'size',
    'newSize', nullif(left(coalesce(p ->> 'newSize', ''), 10), ''), 'personalised', v_line -> 'customization' is not null,
    'type', case when p ->> 'type' = 'refund' then 'refund' else 'exchange' end,
    'reason', case when p ->> 'reason' in ('too-small', 'too-large', 'wrong-item', 'print-fault', 'defect', 'changed-mind') then p ->> 'reason' else 'changed-mind' end,
    'status', 'requested')));
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.bump_wishlist(p_product text, p_delta int) returns void
language sql security definer set search_path = public as $$
  insert into public.wishlist_counts (product_id, count)
  select p_product, greatest(0, sign(p_delta)::int) where exists (select 1 from public.products where id = p_product)
  on conflict (product_id) do update set count = greatest(0, public.wishlist_counts.count + sign(p_delta)::int);
$$;

-- Admin sign-in log (called by the admin right after a successful sign-in).
create or replace function public.log_sign_in(p_device text) returns void
language plpgsql security definer set search_path = public as $$
declare v_id text := 's' || replace(gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then return; end if;
  insert into public.records (kind, id, data) values ('signin', v_id, jsonb_build_object(
    'at', now(), 'device', left(coalesce(p_device, ''), 120), 'place', coalesce(auth.jwt() ->> 'email', ''), 'ok', true));
end $$;

revoke all on function public.place_order(jsonb), public.save_lead(jsonb), public.send_message(jsonb), public.request_return(jsonb),
  public.bump_wishlist(text, int) from public;
grant execute on function public.place_order(jsonb), public.save_lead(jsonb), public.send_message(jsonb), public.request_return(jsonb),
  public.bump_wishlist(text, int) to anon, authenticated;
revoke all on function public.set_integration_secret(text, text, text), public.integration_secret_flags(), public.log_sign_in(text) from public, anon;
grant execute on function public.set_integration_secret(text, text, text), public.integration_secret_flags(), public.log_sign_in(text) to authenticated;

-- Product photos.
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
create policy "anyone reads product images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "admins upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "admins change product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "admins delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
