-- Shanghai Trip Map: accounts, shared trips and plans (Supabase).
-- Run once: Supabase dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again (it drops and re-creates its functions and policies, never your data tables).
--
-- Tables
--   profiles      one row per account: username (login name) and display name
--   trips         a trip; shared pins (places) live here; invite_code lets people join
--   trip_members  who is on which trip (owner / member)
--   plans         one shared "Co-Plan" per trip + one personal plan per traveller
-- Every table has row-level security: you only ever see trips you are a member of.

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_.-]{2,23}$'),
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  invite_code text not null unique default substr(md5(gen_random_uuid()::text), 1, 10),
  places jsonb,                       -- shared pins; null = use the app's built-in list
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table if not exists public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);
create index if not exists trip_members_user on public.trip_members (user_id);

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  kind text not null check (kind in ('shared', 'personal')),
  owner_id uuid references auth.users (id) on delete cascade,     -- null for the shared Co-Plan
  data jsonb not null default '{"days": []}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  check ((kind = 'shared' and owner_id is null) or (kind = 'personal' and owner_id is not null)),
  check (pg_column_size(data) < 500000)
);
create unique index if not exists plans_one_shared on public.plans (trip_id) where kind = 'shared';
create unique index if not exists plans_one_personal on public.plans (trip_id, owner_id) where kind = 'personal';

-- ---------- helpers (security definer so policies don't recurse) ----------
create or replace function public.is_trip_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trip_members where trip_id = t and user_id = auth.uid());
$$;

create or replace function public.shares_a_trip(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.trip_members a join public.trip_members b on a.trip_id = b.trip_id
    where a.user_id = auth.uid() and b.user_id = u);
$$;

-- ---------- triggers ----------
-- New account -> profile (the app sends the username in the sign-up metadata).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id,
          lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1))),
          nullif(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- New trip -> owner becomes a member, and the trip gets its (empty) Co-Plan.
create or replace function public.handle_new_trip() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.trip_members (trip_id, user_id, role) values (new.id, new.owner_id, 'owner');
  insert into public.plans (trip_id, kind) values (new.id, 'shared');
  return new;
end $$;
drop trigger if exists on_trip_created on public.trips;
create trigger on_trip_created after insert on public.trips
  for each row execute function public.handle_new_trip();

-- Stamp who changed what, when.
create or replace function public.touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists trips_touch on public.trips;
create trigger trips_touch before update on public.trips for each row execute function public.touch();
drop trigger if exists plans_touch on public.plans;
create trigger plans_touch before update on public.plans for each row execute function public.touch();

-- ---------- invite / join (the only ways to add members) ----------
create or replace function public.join_trip(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into t from public.trips where invite_code = trim(code);
  if t is null then raise exception 'No trip with that invite code'; end if;
  insert into public.trip_members (trip_id, user_id) values (t, auth.uid()) on conflict do nothing;
  return t;
end $$;

create or replace function public.add_trip_member(trip uuid, uname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not public.is_trip_member(trip) then raise exception 'You are not on this trip'; end if;
  select id into u from public.profiles where username = lower(trim(uname));
  if u is null then raise exception 'No traveller with username %', uname; end if;
  insert into public.trip_members (trip_id, user_id) values (trip, u) on conflict do nothing;
  return u;
end $$;

create or replace function public.new_invite_code(trip uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text := substr(md5(gen_random_uuid()::text), 1, 10);
begin
  update public.trips set invite_code = c where id = trip and owner_id = auth.uid();
  if not found then raise exception 'Only the trip owner can change the invite code'; end if;
  return c;
end $$;

revoke all on function public.join_trip(text), public.add_trip_member(uuid, text), public.new_invite_code(uuid),
  public.is_trip_member(uuid), public.shares_a_trip(uuid) from public, anon;
grant execute on function public.join_trip(text), public.add_trip_member(uuid, text), public.new_invite_code(uuid),
  public.is_trip_member(uuid), public.shares_a_trip(uuid) to authenticated;

-- ---------- row-level security ----------
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.plans enable row level security;

-- Signed-out visitors get nothing.
revoke all on public.profiles, public.trips, public.trip_members, public.plans from anon;
-- Signed-in users: only these columns can be changed.
revoke insert, update on public.profiles, public.trips, public.trip_members, public.plans from authenticated;
grant select, delete on public.profiles, public.trips, public.trip_members, public.plans to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant insert (name, places) on public.trips to authenticated;
grant update (name, places) on public.trips to authenticated;
grant insert (trip_id, kind, owner_id, data) on public.plans to authenticated;
grant update (data) on public.plans to authenticated;

drop policy if exists "profiles: me and my co-travellers" on public.profiles;
create policy "profiles: me and my co-travellers" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_a_trip(id));
drop policy if exists "profiles: edit my own" on public.profiles;
create policy "profiles: edit my own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "trips: members read" on public.trips;
create policy "trips: members read" on public.trips for select to authenticated
  using (public.is_trip_member(id) or owner_id = auth.uid());
drop policy if exists "trips: create my own" on public.trips;
create policy "trips: create my own" on public.trips for insert to authenticated
  with check (owner_id = auth.uid());
drop policy if exists "trips: members edit" on public.trips;
create policy "trips: members edit" on public.trips for update to authenticated
  using (public.is_trip_member(id)) with check (public.is_trip_member(id));
drop policy if exists "trips: owner deletes" on public.trips;
create policy "trips: owner deletes" on public.trips for delete to authenticated
  using (owner_id = auth.uid());

drop policy if exists "members: co-travellers read" on public.trip_members;
create policy "members: co-travellers read" on public.trip_members for select to authenticated
  using (public.is_trip_member(trip_id));
drop policy if exists "members: leave, or owner removes" on public.trip_members;
create policy "members: leave, or owner removes" on public.trip_members for delete to authenticated
  using (role <> 'owner' and (user_id = auth.uid()
         or exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())));

drop policy if exists "plans: members read" on public.plans;
create policy "plans: members read" on public.plans for select to authenticated
  using (public.is_trip_member(trip_id));
drop policy if exists "plans: start my own" on public.plans;
create policy "plans: start my own" on public.plans for insert to authenticated
  with check (kind = 'personal' and owner_id = auth.uid() and public.is_trip_member(trip_id));
drop policy if exists "plans: edit Co-Plan or my own" on public.plans;
create policy "plans: edit Co-Plan or my own" on public.plans for update to authenticated
  using (public.is_trip_member(trip_id) and (kind = 'shared' or owner_id = auth.uid()))
  with check (public.is_trip_member(trip_id) and (kind = 'shared' or owner_id = auth.uid()));
drop policy if exists "plans: delete my own" on public.plans;
create policy "plans: delete my own" on public.plans for delete to authenticated
  using (kind = 'personal' and owner_id = auth.uid());

-- ---------- live updates ----------
do $$
begin
  begin alter publication supabase_realtime add table public.plans; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.trips; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.trip_members; exception when duplicate_object then null; end;
end $$;
