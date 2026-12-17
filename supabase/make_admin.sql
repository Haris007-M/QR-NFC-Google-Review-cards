-- Run AFTER you have created your admin user in
-- Supabase → Authentication → Users → "Add user" (email + password).
-- Replace the email below with the one you used, then Run.

insert into public.admin_users (user_id)
select id from auth.users where email = 'azan6743@gmail.com'
on conflict do nothing;

-- Check it worked (should return one row):
select u.email from public.admin_users a join auth.users u on u.id = a.user_id;
