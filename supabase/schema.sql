-- =====================================================================
-- BloodSync (React + Supabase) — PostgreSQL Schema, RLS Policies & RPC
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> Run
-- =====================================================================

-- Enable UUID extension (usually already enabled in Supabase)
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PROFILES (Linked to Supabase Auth — NO passwords stored here!)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text unique not null,
  phone text,
  date_of_birth date,
  age smallint check (age is null or (age >= 0 and age <= 120)),
  role text not null check (role in ('user', 'hospital', 'bank')),
  city text,
  address text,
  latitude numeric(10, 8),
  longitude numeric(11, 8),
  created_at timestamptz not null default now()
);

-- Auto-create profile when a new user signs up via Supabase Auth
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
    coalesce(new.raw_user_meta_data->>'role', 'user'),
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'address'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. INVENTORY (Blood stock per bank/hospital center)
-- ---------------------------------------------------------------------
create table if not exists public.inventory (
  center_id uuid not null references public.profiles(id) on delete cascade,
  blood_type text not null check (blood_type in ('O+','A+','B+','AB+','O-','A-','B-','AB-')),
  units integer not null default 0 check (units >= 0),
  updated_at timestamptz not null default now(),
  primary key (center_id, blood_type)
);

-- ---------------------------------------------------------------------
-- 3. DONATIONS
-- ---------------------------------------------------------------------
create table if not exists public.donations (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  center_id uuid not null references public.profiles(id) on delete cascade,
  name text,
  phone text,
  age smallint check (age is null or (age >= 18 and age <= 75)),
  blood_type text not null check (blood_type in ('O+','A+','B+','AB+','O-','A-','B-','AB-')),
  units integer not null default 1 check (units > 0),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_donations_center_created
  on public.donations (center_id, created_at desc);
create index if not exists idx_donations_user_status
  on public.donations (user_id, status);

-- ---------------------------------------------------------------------
-- 4. REQUESTS
-- ---------------------------------------------------------------------
create table if not exists public.requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  center_id uuid not null references public.profiles(id) on delete cascade,
  requester_name text,
  requester_type text not null default 'user' check (requester_type in ('user', 'hospital')),
  phone text,
  blood_type text not null check (blood_type in ('O+','A+','B+','AB+','O-','A-','B-','AB-')),
  units integer not null default 1 check (units > 0),
  status text not null default 'pending' check (status in ('pending', 'completed', 'received')),
  is_urgent boolean not null default false,
  latitude numeric(10, 8),
  longitude numeric(11, 8),
  location_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_requests_center_urgent_status
  on public.requests (center_id, is_urgent desc, status, created_at desc);
create index if not exists idx_requests_user_status
  on public.requests (user_id, status);

-- ---------------------------------------------------------------------
-- 5. INVENTORY LOGS (Audit trail)
-- ---------------------------------------------------------------------
create table if not exists public.inventory_logs (
  id bigint generated always as identity primary key,
  center_id uuid not null references public.profiles(id) on delete cascade,
  blood_type text not null,
  old_units integer not null,
  new_units integer not null,
  action text not null default 'manual_adjustment',
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_logs_center
  on public.inventory_logs (center_id, created_at desc);

-- ---------------------------------------------------------------------
-- 6. NOTIFICATIONS
-- ---------------------------------------------------------------------
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  request_id bigint references public.requests(id) on delete cascade,
  recipient_name text,
  recipient_phone text,
  recipient_email text,
  type text not null default 'in_app',
  subject text,
  message text,
  status text not null default 'sent' check (status in ('sent', 'logged', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_request
  on public.notifications (request_id);

-- ---------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.inventory enable row level security;
alter table public.donations enable row level security;
alter table public.requests enable row level security;
alter table public.inventory_logs enable row level security;
alter table public.notifications enable row level security;

-- PROFILES policies
create policy "Public can view blood banks and hospitals"
  on public.profiles for select
  using (role in ('bank', 'hospital'));

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- INVENTORY policies
create policy "Anyone can view blood inventory availability"
  on public.inventory for select
  using (true);

create policy "Centers can insert own inventory"
  on public.inventory for insert
  with check (auth.uid() = center_id);

create policy "Centers can update own inventory"
  on public.inventory for update
  using (auth.uid() = center_id)
  with check (auth.uid() = center_id);

-- DONATIONS policies
create policy "Users and assigned centers can view donations"
  on public.donations for select
  using (auth.uid() = user_id or auth.uid() = center_id);

create policy "Authenticated users can create own donations"
  on public.donations for insert
  with check (auth.uid() = user_id);

create policy "Assigned centers can update donation status"
  on public.donations for update
  using (auth.uid() = center_id)
  with check (auth.uid() = center_id);

-- REQUESTS policies
create policy "Requesters and assigned centers can view requests"
  on public.requests for select
  using (auth.uid() = user_id or auth.uid() = center_id);

create policy "Authenticated users can create own requests"
  on public.requests for insert
  with check (auth.uid() = user_id);

create policy "Requesters or assigned centers can update requests"
  on public.requests for update
  using (auth.uid() = user_id or auth.uid() = center_id)
  with check (auth.uid() = user_id or auth.uid() = center_id);

-- INVENTORY LOGS policies
create policy "Centers can view own inventory logs"
  on public.inventory_logs for select
  using (auth.uid() = center_id);

create policy "Centers can insert own inventory logs"
  on public.inventory_logs for insert
  with check (auth.uid() = center_id);

-- NOTIFICATIONS policies
create policy "Involved users can view request notifications"
  on public.notifications for select
  using (
    exists (
      select 1 from public.requests r
      where r.id = notifications.request_id
        and (r.user_id = auth.uid() or r.center_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------
-- 8. ATOMIC RPC: Fulfill blood request safely (prevents double-deduct)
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

  if v_req.center_id <> auth.uid() then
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

grant execute on function public.fulfill_blood_request(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- 9. REALTIME SUBSCRIPTIONS
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.inventory;
alter publication supabase_realtime add table public.requests;
alter publication supabase_realtime add table public.donations;
