-- =====================================================================
-- BloodSync — Final Security Hardening Migration (V3)
-- Safe to run on your EXISTING Supabase database via SQL Editor -> Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Prevent Client Role Escalation (using auth.role() helper)
--    Blocks browser sessions ('authenticated'/'anon'); allows SQL Editor/admin.
-- ---------------------------------------------------------------------
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    raise exception 'Changing role is not allowed from client requests.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_change on public.profiles;
create trigger trg_prevent_profile_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- Restrict self-signup to 'user' by default.
-- Promote verified hospitals/banks manually via Supabase SQL Editor (admin approval).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role, phone, city, address)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    'user',
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'address'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Revoke direct UPDATE on public.requests from PUBLIC, anon, authenticated
--    All status changes must go through the SECURITY DEFINER RPCs below.
-- ---------------------------------------------------------------------
drop policy if exists "Requesters or assigned centers can update requests" on public.requests;
drop policy if exists "Only assigned centers can update requests" on public.requests;

revoke update on table public.requests from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Hardened RPC: fulfill_blood_request (IS DISTINCT FROM auth.uid())
-- ---------------------------------------------------------------------
create or replace function public.fulfill_blood_request(p_request_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.requests%rowtype;
  v_old_units integer;
  v_new_units integer;
begin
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

-- ---------------------------------------------------------------------
-- 4. Hardened RPC: mark_request_received (IS DISTINCT FROM auth.uid())
-- ---------------------------------------------------------------------
create or replace function public.mark_request_received(p_request_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.requests%rowtype;
begin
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
-- 5. Minimize Public Profile Exposure via safe view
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
where role in ('bank', 'hospital');

grant select on public.public_centers_view to anon, authenticated;
