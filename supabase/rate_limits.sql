-- =====================================================================
-- BloodSync — Server-Side Rate Limits (2 requests/hr & 2 donations/hr)
-- Run in Supabase Dashboard -> SQL Editor -> New query -> Run
-- Safe, idempotent, enforced strictly inside PostgreSQL (unbypassable).
-- =====================================================================

-- 1. Max 2 blood requests per user per hour
create or replace function public.enforce_request_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent_count integer;
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    select count(*) into v_recent_count
    from public.requests
    where user_id = auth.uid()
      and created_at >= now() - interval '1 hour';

    if v_recent_count >= 2 then
      raise exception 'Rate limit exceeded: maximum 2 blood requests per hour allowed.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_request_rate_limit on public.requests;
create trigger trg_request_rate_limit
  before insert on public.requests
  for each row execute function public.enforce_request_rate_limit();

revoke all on function public.enforce_request_rate_limit() from public, anon, authenticated;

-- 2. Max 2 donations per user per hour
create or replace function public.enforce_donation_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent_count integer;
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    select count(*) into v_recent_count
    from public.donations
    where user_id = auth.uid()
      and created_at >= now() - interval '1 hour';

    if v_recent_count >= 2 then
      raise exception 'Rate limit exceeded: maximum 2 donations per hour allowed.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_donation_rate_limit on public.donations;
create trigger trg_donation_rate_limit
  before insert on public.donations
  for each row execute function public.enforce_donation_rate_limit();

revoke all on function public.enforce_donation_rate_limit() from public, anon, authenticated;
