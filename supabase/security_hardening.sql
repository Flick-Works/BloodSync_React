-- =====================================================================
-- BloodSync — Security Hardening Patch (Fixes Issues 1, 2 & 3)
-- Safe to run on your EXISTING Supabase database via SQL Editor -> Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- FIX 1 (HIGH): Prevent Role Escalation on public.profiles
-- ---------------------------------------------------------------------
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'Changing role is not allowed from client requests.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_change on public.profiles;
create trigger trg_prevent_profile_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- Tighten signup trigger: prevent arbitrary privileged roles via metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested_role text := coalesce(new.raw_user_meta_data->>'role', 'user');
  v_safe_role text;
begin
  -- Restrict self-signup to 'user' by default.
  -- Promote verified hospitals/banks manually via Supabase SQL Editor or Admin panel.
  if v_requested_role in ('user') then
    v_safe_role := v_requested_role;
  else
    v_safe_role := 'user';
  end if;

  insert into public.profiles (id, name, email, role, phone, city, address)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    v_safe_role,
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'address'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- FIX 2 (HIGH): Restrict Request Status Transitions via Safe RPCs
-- ---------------------------------------------------------------------
drop policy if exists "Requesters or assigned centers can update requests" on public.requests;

-- Only allow direct updates by the assigned center for non-status metadata if needed;
-- requesters must use mark_request_received() RPC below.
create policy "Only assigned centers can update requests"
  on public.requests for update
  using (auth.uid() = center_id)
  with check (auth.uid() = center_id);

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

grant execute on function public.mark_request_received(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- FIX 3 (MEDIUM): Minimize Public Profile Data Exposure
-- ---------------------------------------------------------------------
drop policy if exists "Public can view blood banks and hospitals" on public.profiles;

-- Safe public view exposing ONLY non-sensitive center directory info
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
