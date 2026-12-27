-- =====================================================================
-- BloodSync — Final Production Security Hardening Migration (V4)
-- Safe, idempotent migration for an EXISTING V3 Supabase database.
-- Does NOT drop tables, delete users, reset data, or break inventory.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. PROFILES: Add verification_status, requested_role & 'admin' role
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists verification_status text not null default 'not_applicable';

alter table public.profiles
  add column if not exists requested_role text;

-- Allow 'admin' in role constraint (idempotent)
do $$
declare
  v_con text;
begin
  for v_con in
    select conname from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
      and pg_get_constraintdef(oid) not ilike '%requested_role%'
      and pg_get_constraintdef(oid) not ilike '%verification_status%'
  loop
    execute format('alter table public.profiles drop constraint if exists %I', v_con);
  end loop;
end $$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'hospital', 'bank', 'admin'));

-- Ensure verification_status & requested_role constraints exist (idempotent)
alter table public.profiles
  drop constraint if exists profiles_verification_status_check;
alter table public.profiles
  add constraint profiles_verification_status_check
  check (verification_status in ('not_applicable', 'pending', 'approved', 'rejected'));

alter table public.profiles
  drop constraint if exists profiles_requested_role_check;
alter table public.profiles
  add constraint profiles_requested_role_check
  check (requested_role is null or requested_role in ('hospital', 'bank'));

-- Backfill existing legitimate centers so they do NOT lose access
update public.profiles
set verification_status = 'approved'
where role in ('bank', 'hospital')
  and verification_status = 'not_applicable';

-- ---------------------------------------------------------------------
-- 2. ROLE & VERIFICATION ESCALATION TRIGGER
--    Blocks browser sessions ('authenticated' / 'anon') from changing
--    role, verification_status, or requested_role.
--    Still allows legitimate admin promotion from SQL Editor / service_role.
-- ---------------------------------------------------------------------
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    if new.role is distinct from old.role then
      raise exception 'Changing role is not allowed from client requests.';
    end if;
    if new.verification_status is distinct from old.verification_status then
      raise exception 'Changing verification_status is not allowed from client requests.';
    end if;
    if new.requested_role is distinct from old.requested_role then
      raise exception 'Changing requested_role is not allowed from client requests.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_change on public.profiles;
create trigger trg_prevent_profile_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- Signup trigger: ALL self-signups start as role = 'user'.
-- Hospital/Bank applications are stored in requested_role with verification_status = 'pending'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req_role text := lower(coalesce(new.raw_user_meta_data->>'role', 'user'));
  v_requested_role text := null;
  v_verif_status text := 'not_applicable';
begin
  if v_req_role in ('hospital', 'bank') then
    v_requested_role := v_req_role;
    v_verif_status := 'pending';
  end if;

  insert into public.profiles (
    id, name, email, role, requested_role, verification_status, phone, city, address
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    'user',
    v_requested_role,
    v_verif_status,
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'address'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. ADMIN APPROVAL RPCs (Enforced strictly inside PostgreSQL)
-- ---------------------------------------------------------------------
create or replace function public.approve_center_application(
  p_profile_id uuid,
  p_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_role text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select role into v_caller_role
  from public.profiles
  where id = auth.uid();

  if v_caller_role is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'Admin authorization required');
  end if;

  if p_role not in ('hospital', 'bank') then
    return jsonb_build_object('ok', false, 'error', 'Invalid center role');
  end if;

  update public.profiles
  set role = p_role,
      verification_status = 'approved'
  where id = p_profile_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profile not found');
  end if;

  return jsonb_build_object(
    'ok', true,
    'profile_id', p_profile_id,
    'role', p_role,
    'verification_status', 'approved'
  );
end;
$$;

revoke all on function public.approve_center_application(uuid, text) from public, anon;
grant execute on function public.approve_center_application(uuid, text) to authenticated;

create or replace function public.reject_center_application(p_profile_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_role text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select role into v_caller_role
  from public.profiles
  where id = auth.uid();

  if v_caller_role is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'Admin authorization required');
  end if;

  update public.profiles
  set role = 'user',
      verification_status = 'rejected'
  where id = p_profile_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profile not found');
  end if;

  return jsonb_build_object(
    'ok', true,
    'profile_id', p_profile_id,
    'verification_status', 'rejected'
  );
end;
$$;

revoke all on function public.reject_center_application(uuid) from public, anon;
grant execute on function public.reject_center_application(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 4. INVENTORY SECURITY (inventory, center_inventory, inventory_logs)
--    Revoke direct client writes; route mutations through RPC below.
-- ---------------------------------------------------------------------
drop policy if exists "Centers can insert own inventory" on public.inventory;
drop policy if exists "Centers can update own inventory" on public.inventory;
drop policy if exists "Centers can insert own inventory logs" on public.inventory_logs;

revoke insert, update, delete on table public.inventory from public, anon, authenticated;
revoke insert, update, delete on table public.inventory_logs from public, anon, authenticated;

-- Ensure public.center_inventory (if present from seed_centers.sql) is read-only
do $$
begin
  if to_regclass('public.center_inventory') is not null then
    execute 'revoke insert, update, delete on table public.center_inventory from public, anon, authenticated';
  end if;
end $$;

create or replace function public.update_center_inventory(
  p_blood_type text,
  p_new_units integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller public.profiles%rowtype;
  v_old_units integer;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select * into v_caller
  from public.profiles
  where id = auth.uid();

  if not found
     or v_caller.role not in ('bank', 'hospital')
     or v_caller.verification_status is distinct from 'approved' then
    return jsonb_build_object('ok', false, 'error', 'Only approved centers can modify inventory');
  end if;

  if p_blood_type not in ('O+','A+','B+','AB+','O-','A-','B-','AB-') then
    return jsonb_build_object('ok', false, 'error', 'Invalid blood type');
  end if;

  if p_new_units is null or p_new_units < 0 then
    return jsonb_build_object('ok', false, 'error', 'Inventory units cannot be negative');
  end if;

  select units into v_old_units
  from public.inventory
  where center_id = auth.uid()
    and blood_type = p_blood_type
  for update;

  if not found then
    v_old_units := 0;
    insert into public.inventory (center_id, blood_type, units, updated_at)
    values (auth.uid(), p_blood_type, p_new_units, now());
  else
    update public.inventory
    set units = p_new_units, updated_at = now()
    where center_id = auth.uid()
      and blood_type = p_blood_type;
  end if;

  insert into public.inventory_logs (center_id, blood_type, old_units, new_units, action)
  values (auth.uid(), p_blood_type, v_old_units, p_new_units, 'manual_adjustment');

  return jsonb_build_object(
    'ok', true,
    'blood_type', p_blood_type,
    'old_units', v_old_units,
    'new_units', p_new_units
  );
end;
$$;

revoke all on function public.update_center_inventory(text, integer) from public, anon;
grant execute on function public.update_center_inventory(text, integer) to authenticated;

-- ---------------------------------------------------------------------
-- 5. REQUEST STATUS SECURITY (Strict RPC-only transitions)
-- ---------------------------------------------------------------------
drop policy if exists "Requesters or assigned centers can update requests" on public.requests;
drop policy if exists "Only assigned centers can update requests" on public.requests;

revoke update, delete on table public.requests from public, anon, authenticated;

-- Hardened fulfill_blood_request: checks auth, role, approval, assignment, stock & logs atomically
create or replace function public.fulfill_blood_request(p_request_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller public.profiles%rowtype;
  v_req public.requests%rowtype;
  v_old_units integer;
  v_new_units integer;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select * into v_caller
  from public.profiles
  where id = auth.uid();

  if not found
     or v_caller.role not in ('bank', 'hospital')
     or v_caller.verification_status is distinct from 'approved' then
    return jsonb_build_object('ok', false, 'error', 'Only approved centers can fulfill requests');
  end if;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Request not found');
  end if;

  if v_req.center_id is distinct from auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized');
  end if;

  if v_req.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'Request is already processed');
  end if;

  select units into v_old_units
  from public.inventory
  where center_id = v_req.center_id
    and blood_type = v_req.blood_type
  for update;

  if not found or v_old_units < v_req.units then
    return jsonb_build_object('ok', false, 'error', 'Insufficient blood units');
  end if;

  v_new_units := v_old_units - v_req.units;

  update public.inventory
  set units = v_new_units, updated_at = now()
  where center_id = v_req.center_id
    and blood_type = v_req.blood_type;

  update public.requests
  set status = 'completed'
  where id = p_request_id;

  insert into public.inventory_logs (center_id, blood_type, old_units, new_units, action)
  values (v_req.center_id, v_req.blood_type, v_old_units, v_new_units, 'request_fulfilled');

  return jsonb_build_object(
    'ok', true,
    'request_id', p_request_id,
    'blood_type', v_req.blood_type,
    'new_units', v_new_units
  );
end;
$$;

revoke all on function public.fulfill_blood_request(bigint) from public, anon;
grant execute on function public.fulfill_blood_request(bigint) to authenticated;

-- Hardened mark_request_received: only original requester, only completed -> received
create or replace function public.mark_request_received(p_request_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.requests%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Request not found');
  end if;

  if v_req.user_id is distinct from auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized');
  end if;

  if v_req.status <> 'completed' then
    return jsonb_build_object('ok', false, 'error', 'Only completed requests can be marked received');
  end if;

  update public.requests
  set status = 'received'
  where id = p_request_id;

  return jsonb_build_object('ok', true, 'request_id', p_request_id, 'status', 'received');
end;
$$;

revoke all on function public.mark_request_received(bigint) from public, anon;
grant execute on function public.mark_request_received(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- 6. PUBLIC CENTER DIRECTORY VIEW (Definer view — NOT security_invoker)
--    Because public.profiles RLS denies anon/other-user SELECTs, this view
--    intentionally runs with owner privileges and exposes ONLY approved
--    center directory columns (NO email, phone, DOB, or private fields).
-- ---------------------------------------------------------------------
drop policy if exists "Public can view blood banks and hospitals" on public.profiles;

create or replace view public.public_centers_view as
select
  id,
  name,
  role,
  city,
  address,
  latitude,
  longitude
from public.profiles
where role in ('bank', 'hospital')
  and verification_status = 'approved';

revoke all on public.public_centers_view from public;
grant select on public.public_centers_view to anon, authenticated;

-- ---------------------------------------------------------------------
-- ROLLBACK NOTES (manual only — do NOT run unless reverting V4):
--   * drop function if exists public.update_center_inventory(text, integer);
--   * drop function if exists public.approve_center_application(uuid, text);
--   * drop function if exists public.reject_center_application(uuid);
--   * Re-create previous policies/views from supabase/security_hardening.sql
--   * Do NOT drop profiles.verification_status without backing up first.
-- ---------------------------------------------------------------------
