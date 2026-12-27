-- =====================================================================
-- BloodSync — Database Cleanup for Launch
-- * KEEPS all auth.users and public.profiles (user, hospital, bank)
-- * CLEARS all test donations, requests, notifications, inventory_logs
-- * KEEPS only 4 demo centers (IDs: 1, 2, 7, 9) in public.centers
-- =====================================================================

-- 1. Clear all test activity records (users & profiles stay untouched!)
truncate table
  public.notifications,
  public.inventory_logs,
  public.donations,
  public.requests
restart identity cascade;

-- 2. Keep only 4 demo centers (Ahmedabad Bank, Ahmedabad Hospital, Surat Bank, Vadodara Bank)
delete from public.centers
where id not in (1, 2, 7, 9);

-- (center_inventory rows for deleted centers are removed automatically via ON DELETE CASCADE)

-- 3. Verify remaining counts
select 'profiles (kept)' as table_name, count(*) as row_count from public.profiles
union all
select 'centers (kept)', count(*) from public.centers
union all
select 'donations (cleared)', count(*) from public.donations
union all
select 'requests (cleared)', count(*) from public.requests
union all
select 'notifications (cleared)', count(*) from public.notifications;
