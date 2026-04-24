-- =========================================================================
-- ADD: profiles.invite_code + profiles.linked_admin_id
-- =========================================================================
-- Two new columns on public.profiles to support the MVP PD dashboard:
--
--   invite_code      — short, human-shareable alphanumeric code owned by
--                      a PD/admin. Learners enter this to tie their
--                      account to that PD. Unique when set.
--
--   linked_admin_id  — points from a learner's profile row to the
--                      profile row of the PD they've joined. Simpler
--                      than the organizations table for 1-PD shops.
--
-- Safe to re-run.
-- =========================================================================

begin;

alter table public.profiles
  add column if not exists invite_code text;

-- Uniqueness is required so we can use invite_code as a lookup key.
-- WHERE clause allows many rows with NULL code without constraint pain.
create unique index if not exists profiles_invite_code_unique_idx
  on public.profiles (invite_code)
  where invite_code is not null;

alter table public.profiles
  add column if not exists linked_admin_id uuid;

-- Fast "who are my learners?" lookup for PD dashboards.
create index if not exists profiles_linked_admin_id_idx
  on public.profiles (linked_admin_id);

commit;

-- Verify
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name in ('invite_code', 'linked_admin_id')
order by column_name;
