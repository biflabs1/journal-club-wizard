-- =========================================================================
-- FIX: "infinite recursion detected in policy for relation profiles"
-- =========================================================================
-- Root cause: a SELECT policy on public.profiles referenced public.profiles
-- again (e.g. "user belongs to org X where X is looked up from profiles"),
-- which re-triggers RLS on profiles, recursing forever. Result: every
-- RLS-bound SELECT from the browser returns NULL, so the app thinks the
-- user has no profile and renders "Setup" in the top-right.
--
-- This script drops ALL existing policies on public.profiles and replaces
-- them with a simple, recursion-free set. A SECURITY DEFINER helper is
-- provided for org-scoped reads so org policies don't have to re-query
-- profiles under RLS.
--
-- Safe to re-run.
-- =========================================================================

begin;

-- 1. Drop every existing policy on public.profiles.
do $$
declare pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', pol.policyname);
  end loop;
end $$;

-- 2. Make sure RLS is on.
alter table public.profiles enable row level security;

-- 3. SECURITY DEFINER helper: returns the caller's organization_id without
--    triggering RLS on profiles. Use this in any policy on OTHER tables
--    that needs "is in my org?" checks. Do NOT use this inside a policy
--    on profiles itself (not needed; the simple user_id policy suffices).
create or replace function public.current_user_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where user_id = auth.uid() limit 1;
$$;

grant execute on function public.current_user_org_id() to authenticated;
grant execute on function public.current_user_org_id() to anon;

-- 4. Recreate a minimal, non-recursive policy set.

-- SELECT own profile.
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (user_id = auth.uid());

-- INSERT own profile (covers manual inserts; the on-signup trigger runs as
-- the postgres role and bypasses RLS anyway).
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (user_id = auth.uid());

-- UPDATE own profile.
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- (Intentionally NO org-based policy on profiles to avoid recursion.
--  PD/admin cross-member reads should go through server actions using the
--  service-role client, which bypasses RLS cleanly.)

commit;

-- 5. Verify.
select policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'profiles'
order by policyname;
