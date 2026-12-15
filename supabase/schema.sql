create table if not exists public.study (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null,
 revision integer not null default 1
);
alter table public.study enable row level security;
revoke all on public.study from anon, authenticated;
grant select,insert,update on public.study to authenticated;
drop policy if exists own_study on public.study;
create policy own_study on public.study for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

-- Cap each user's row (~1 MB) so one account cannot fill the database.
alter table public.study drop constraint if exists study_data_size;
alter table public.study add constraint study_data_size
 check (pg_column_size(data) < 1000000) not valid;

-- Profile photos: public read, each user writes only <uid>/avatar (max 1 MB, images only).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/webp','image/png','image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
 allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists avatar_select on storage.objects;
drop policy if exists avatar_insert on storage.objects;
drop policy if exists avatar_update on storage.objects;
drop policy if exists avatar_delete on storage.objects;
create policy avatar_select on storage.objects for select to authenticated
using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar');
create policy avatar_insert on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar');
create policy avatar_update on storage.objects for update to authenticated
using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar')
with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar');
create policy avatar_delete on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar');

-- Cloud AI tutor: per-user daily request counter (20 questions = 40 calls incl. answer check).
-- No table policies: only the security-definer function below can touch it.
create table if not exists public.ai_usage (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null,
 count integer not null default 0,
 primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
create or replace function public.use_ai_quota()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
 uid uuid := auth.uid();
 used integer;
 today date := (now() at time zone 'Europe/Istanbul')::date;
begin
 if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
 insert into public.ai_usage (user_id, day, count) values (uid, today, 1)
 on conflict (user_id, day) do update set count = public.ai_usage.count + 1
 returning count into used;
 delete from public.ai_usage where day < today - 7;
 return 40 - used; -- remaining calls; negative means over the limit
end;
$$;
revoke all on function public.use_ai_quota() from public, anon;
grant execute on function public.use_ai_quota() to authenticated;

-- Admin dashboard
create table if not exists public.dashboard_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.dashboard_invites (
  email text primary key
);
alter table public.dashboard_invites enable row level security;
revoke all on public.dashboard_invites from public, anon, authenticated;
alter table public.dashboard_admins enable row level security;
revoke all on public.dashboard_admins from public, anon, authenticated;

create or replace function public.dashboard_stats()
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.dashboard_admins where user_id = auth.uid()) then
    with claimed as (
      delete from public.dashboard_invites d using auth.users u, auth.identities i
      where u.id=auth.uid() and u.deleted_at is null and u.email_confirmed_at is not null
        and lower(u.email)=d.email and i.user_id=u.id and i.provider='google'
        and lower(i.identity_data->>'email')=d.email and i.identity_data->>'email_verified'='true'
      returning u.id
    ) insert into public.dashboard_admins(user_id) select id from claimed on conflict do nothing;
    if not found then return null; end if;
  end if;
  return jsonb_build_object(
    'accounts', (select count(*) from auth.users where deleted_at is null),
    'students', (select count(*) from public.study),
    'calls', (select coalesce(sum(count),0) from public.ai_usage
              where day = (now() at time zone 'Europe/Istanbul')::date)
  );
end;
$$;
revoke all on function public.dashboard_stats() from public, anon;
grant execute on function public.dashboard_stats() to authenticated;
