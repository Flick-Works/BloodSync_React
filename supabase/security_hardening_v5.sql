-- =====================================================================
-- BloodSync — Security Hardening Patch V5 (Audit-Fix Follow-Up)
-- Run AFTER security_hardening_v4.sql in Supabase SQL Editor -> Run
-- Safe, idempotent, non-destructive (preserves all data and tables).
-- =====================================================================

-- 1. Revoke direct execution of signup trigger function
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 2. Lock down public.centers (demo directory) to read-only for clients
do $$
begin
  if to_regclass('public.centers') is not null then
    execute 'alter table public.centers enable row level security';
    execute 'revoke insert, update, delete on table public.centers from public, anon, authenticated';
    execute 'grant select on table public.centers to anon, authenticated';
  end if;
end $$;

-- 3. Lock down public.donations: revoke direct UPDATE / DELETE
drop policy if exists "Assigned centers can update donation status" on public.donations;
revoke update, delete on table public.donations from public, anon, authenticated;

-- 4. Atomic verify_donation RPC (pending -> completed + stock increment + log)
create or replace function public.verify_donation(p_donation_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller public.profiles%rowtype;
  v_don public.donations%rowtype;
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
    return jsonb_build_object('ok', false, 'error', 'Only approved centers can verify donations');
  end if;

  select * into v_don
  from public.donations
  where id = p_donation_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Donation not found');
  end if;

  if v_don.center_id is distinct from auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized');
  end if;

  if v_don.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'Donation is already processed');
  end if;

  select units into v_old_units
  from public.inventory
  where center_id = v_don.center_id
    and blood_type = v_don.blood_type
  for update;

  if not found then
    v_old_units := 0;
    v_new_units := v_don.units;
    insert into public.inventory (center_id, blood_type, units, updated_at)
    values (v_don.center_id, v_don.blood_type, v_new_units, now());
  else
    v_new_units := v_old_units + v_don.units;
    update public.inventory
    set units = v_new_units, updated_at = now()
    where center_id = v_don.center_id
      and blood_type = v_don.blood_type;
  end if;

  update public.donations
  set status = 'completed'
  where id = p_donation_id;

  insert into public.inventory_logs (center_id, blood_type, old_units, new_units, action)
  values (v_don.center_id, v_don.blood_type, v_old_units, v_new_units, 'donation_verified');

  return jsonb_build_object(
    'ok', true,
    'donation_id', p_donation_id,
    'blood_type', v_don.blood_type,
    'new_units', v_new_units
  );
end;
$$;

revoke all on function public.verify_donation(bigint) from public, anon;
grant execute on function public.verify_donation(bigint) to authenticated;
