-- =====================================================================
-- BloodSync — Security Hardening Patch V2
-- Safe to run on your EXISTING Supabase database via SQL Editor -> Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- FIX 1 (HIGH): Prevent Client Role Escalation (still allows SQL Editor/admin)
-- ---------------------------------------------------------------------
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Block role changes originating from browser JWT sessions ('authenticated' / 'anon'),
  -- while still allowing legitimate admin promotion from SQL Editor / service_role.
  if new.role is distinct from old.role
     and coalesce(current_setting('request.jwt.claim.role', true), '') in ('authenticated', 'anon') then
    raise exception 'Changing role is not allowed from client requests.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_change on public.profiles;
create trigger trg_prevent_profile_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- Restrict self-signup to 'user' by default (verified hospitals/banks approved by admin)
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
-- FIX 2 (HIGH): Restrict Request Status Transitions to Safe RPCs
-- ---------------------------------------------------------------------
drop policy if exists "Requesters or assigned centers can update requests" on public.requests;
drop policy if exists "Only assigned centers can update requests" on public.requests;

-- Revoke direct UPDATE so status transitions MUST go through RPCs below
revoke update on public.requests from authenticated, anon;

-- Restricted RPC: requester can ONLY transition completed -> received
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

  if v_req.user_id <> auth.uid() then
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

-- Explicitly revoke PUBLIC/anon execute permissions on both RPCs
revoke all on function public.mark_request_received(bigint) from public, anon;
grant execute on function public.mark_request_received(bigint) to authenticated;

revoke all on function public.fulfill_blood_request(bigint) from public, anon;
grant execute on function public.fulfill_blood_request(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- FIX 3 (MEDIUM): Minimize Public Profile Data Exposure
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
