-- Morise Sports: core schema for the shop and the admin.
-- Shoppers never read or write tables directly except public reads of products, stock and public settings.
-- Every write from the shop goes through a security-definer function that checks its input.

create extension if not exists pgcrypto;

-- ---------- Admin access ----------
create table public.admin_users (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create policy "admins read admins" on public.admin_users for select to authenticated using (public.is_admin());

-- ---------- Catalogue ----------
create table public.products (
  id text primary key,
  data jsonb not null,
  status text not null default 'active' check (status in ('active', 'draft', 'hidden')),
  position int not null default 0,
  created_in_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
create policy "shop reads active products" on public.products for select to anon, authenticated using (status = 'active' or public.is_admin());
create policy "admins write products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.stock (
  product_id text not null references public.products(id) on delete cascade,
  size text not null,
  qty int not null default 0 check (qty >= 0),
  primary key (product_id, size)
);
alter table public.stock enable row level security;
create policy "anyone reads stock" on public.stock for select to anon, authenticated using (true);
create policy "admins write stock" on public.stock for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Settings (site content, delivery, menu, templates...) ----------
create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
create policy "shop reads public settings" on public.settings for select to anon, authenticated using (is_public or public.is_admin());
create policy "admins write settings" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Integration secrets: no policies at all, so only the service role (edge functions) can read them.
create table public.integration_secrets (
  integration text not null,
  name text not null,
  value text not null,
  updated_at timestamptz not null default now(),
  primary key (integration, name)
);
alter table public.integration_secrets enable row level security;

create or replace function public.set_integration_secret(p_integration text, p_name text, p_value text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(trim(p_value), '') = '' then
    delete from public.integration_secrets where integration = p_integration and name = p_name;
  else
    insert into public.integration_secrets (integration, name, value) values (p_integration, p_name, trim(p_value))
    on conflict (integration, name) do update set value = excluded.value, updated_at = now();
  end if;
end $$;

create or replace function public.integration_secret_flags() returns table (integration text, name text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select s.integration, s.name from public.integration_secrets s;
end $$;

-- ---------- Orders ----------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('MS-' || nextval('public.order_number_seq')),
  created_at timestamptz not null default now(),
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'printing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned')),
  phone text not null,
  total int not null,
  data jsonb not null
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (phone);
alter table public.orders enable row level security;
create policy "admins manage orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Small collections: leads, returns, coupons, campaigns, messages, webhooks, api keys, sign-ins ----------
create table public.records (
  kind text not null check (kind in ('lead', 'return', 'coupon', 'campaign', 'message', 'webhook', 'apikey', 'signin')),
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (kind, id)
);
create index records_kind_created_idx on public.records (kind, created_at desc);
alter table public.records enable row level security;
create policy "admins manage records" on public.records for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.wishlist_counts (
  product_id text primary key references public.products(id) on delete cascade,
  count int not null default 0 check (count >= 0)
);
alter table public.wishlist_counts enable row level security;
create policy "admins read wishlist counts" on public.wishlist_counts for select to authenticated using (public.is_admin());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings for each row execute function public.touch_updated_at();
