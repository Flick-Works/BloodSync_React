-- =====================================================================
-- BloodSync — Fake Activity Seed (Donations, Requests & Notifications)
-- Run this AFTER schema.sql and AFTER creating at least 1 account
-- (e.g. user@bloodsync.com) via Register page.
-- =====================================================================

-- Confirm existing demo users (if email confirmation was left ON)
update auth.users
set email_confirmed_at = now()
where email in ('user@bloodsync.com', 'hospital@bloodsync.com', 'bank@bloodsync.com')
  and email_confirmed_at is null;

-- Seed sample donations & requests linked to existing profiles
do $$
declare
  v_user_id uuid;
  v_center_id uuid;
  v_req_id bigint;
begin
  select id into v_user_id from public.profiles order by created_at asc limit 1;
  select id into v_center_id from public.profiles where role in ('bank', 'hospital') order by created_at asc limit 1;

  if v_user_id is null then
    raise notice 'No profile found yet. Register at least 1 user first!';
    return;
  end if;

  if v_center_id is null then
    v_center_id := v_user_id;
  end if;

  -- Sample Donations (1 completed -> certificate verifiable, 1 pending)
  insert into public.donations (user_id, center_id, name, phone, age, blood_type, units, status)
  values
    (v_user_id, v_center_id, 'Vansh Demo Donor', '+91 9876543210', 22, 'O+', 1, 'completed'),
    (v_user_id, v_center_id, 'Aarav Patel', '+91 9825012345', 27, 'A+', 1, 'pending'),
    (v_user_id, v_center_id, 'Priya Shah', '+91 9898112233', 25, 'B-', 1, 'completed');

  -- Sample Requests (1 urgent pending, 1 standard completed)
  insert into public.requests (
    user_id, center_id, requester_name, requester_type, phone,
    blood_type, units, status, is_urgent, latitude, longitude, location_address
  )
  values (
    v_user_id, v_center_id, 'Civil Hospital Emergency Ward', 'hospital', '+91 7922683721',
    'O-', 3, 'pending', true, 23.05312000, 72.58554000, 'Asarwa, Ahmedabad'
  )
  returning id into v_req_id;

  insert into public.requests (
    user_id, center_id, requester_name, requester_type, phone,
    blood_type, units, status, is_urgent, latitude, longitude, location_address
  )
  values (
    v_user_id, v_center_id, 'Apollo Hospitals ICU', 'hospital', '+91 7966701800',
    'A+', 2, 'completed', false, 23.11120000, 72.61670000, 'Bhat, Gandhinagar Rd, Ahmedabad'
  );

  -- Sample Notification linked to the urgent request
  insert into public.notifications (request_id, recipient_name, recipient_phone, type, subject, message, status)
  values (
    v_req_id,
    'Civil Hospital Emergency Ward',
    '+91 7922683721',
    'emergency',
    'Urgent O- Blood Request Dispatched',
    'Priority alert: 3 units of O- requested at Asarwa, Ahmedabad.',
    'sent'
  );

  raise notice 'Demo donations, requests, and notifications inserted successfully!';
end $$;
