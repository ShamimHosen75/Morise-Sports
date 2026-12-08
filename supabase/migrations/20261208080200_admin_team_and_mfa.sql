-- Admins manage the admin list; the last admin can't remove themselves.
create policy "admins add admins" on public.admin_users for insert to authenticated with check (public.is_admin());
create policy "admins remove admins" on public.admin_users for delete to authenticated
  using (public.is_admin() and email <> lower(coalesce(auth.jwt() ->> 'email', '')));

-- When an admin has turned on two-step login, their session must have passed it (aal2).
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.admin_users where email = lower(coalesce(auth.jwt() ->> 'email', '')))
    and (
      coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
    );
$$;
