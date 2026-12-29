-- Checks the booking and access rules. Run against a database with the
-- migrations applied; everything is rolled back at the end:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/booking_rules.sql
begin;

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    coalesce(json_build_object('sub', p_user, 'role', 'authenticated')::text, ''), true);
end $$;

create function pg_temp.fails(p_sql text, p_like text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm not like p_like then
      raise exception 'wrong error for %: %', p_sql, sqlerrm;
    end if;
    return;
  end;
  raise exception 'should have failed: %', p_sql;
end $$;

create function pg_temp.is_true(p_ok boolean, p_what text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'FAILED: %', p_what; end if;
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@test.invalid', '{"full_name":"Ana","role":"admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'ben@test.invalid', '{"full_name":"Ben"}'),
  ('00000000-0000-0000-0000-00000000000c', 'staff@test.invalid', '{}');
select pg_temp.is_true((select role = 'user' and full_name = 'Ana' from public.profiles
  where email = 'ana@test.invalid'), 'signup data cannot set the role');
update public.profiles set role = 'admin' where email = 'staff@test.invalid';

update public.salon_settings set timezone = 'Europe/Berlin', capacity = 1, slot_step_min = 30,
  min_notice_min = 60, max_days_ahead = 60;
update public.business_hours set closed = false, opens = '09:00', closes = '12:00';
delete from public.closures;
delete from public.offers;
insert into public.services (slug, name, price_cents, duration_min) values
  ('t-hour', 'Hour', 5000, 60), ('t-half', 'Half', 3000, 30);

create temp table d on commit drop as
  select (now() at time zone 'Europe/Berlin')::date + 7 as day,
         ((now() at time zone 'Europe/Berlin')::date + 7 + time '09:00') at time zone 'Europe/Berlin' as nine;
grant select on d to authenticated, anon;

-- Slots -------------------------------------------------------------------
set local role anon;
select pg_temp.is_true((select count(*) = 5 and min(starts_at) = (select nine from d)
  from d, public.get_available_slots('t-hour', d.day)), 'an hour fits at 09:00 to 11:00');
select pg_temp.is_true((select count(*) = 0 from public.get_available_slots('t-hour', current_date - 2)), 'no past days');
select pg_temp.is_true((select count(*) = 0 from public.get_available_slots('t-hour', current_date + 90)), 'not too far ahead');
select pg_temp.fails('select * from public.appointments', 'permission denied%');
select pg_temp.fails('select * from public.profiles', 'permission denied%');
select pg_temp.fails('select public.book_appointment(''t-hour'', now(), '''')', 'permission denied%');

-- Booking -----------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.book_appointment('t-hour', (select nine from d), 'first');
create temp table first_booking on commit drop as select id from public.appointments;
select pg_temp.is_true((select count(*) = 3 from d, public.get_available_slots('t-hour', d.day)), 'booked hour blocks its overlaps');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.fails('select public.book_appointment(''t-hour'', (select nine from d))', 'That time is no longer free%');
select pg_temp.fails('select public.book_appointment(''t-half'', (select nine + interval ''7 minutes'' from d))', 'That time is no longer free%');
select pg_temp.is_true((select count(*) = 0 from public.appointments), 'customers cannot see others'' bookings');
select pg_temp.is_true((select count(*) = 1 from public.profiles), 'customers see only their own profile');
select pg_temp.fails('update public.profiles set role = ''admin''', 'permission denied%');
select pg_temp.fails('insert into public.appointments select * from public.appointments', 'permission denied%');
select pg_temp.fails('select public.admin_stats()', 'Staff only%');
select pg_temp.fails('select public.admin_set_user_role(auth.uid(), ''admin'')', 'Staff only%');
select pg_temp.fails('insert into public.offers (title, discount_percent, starts_on, ends_on) values (''x'', 99, current_date, current_date)', '%row-level security%');
update public.services set price_cents = 0;
select pg_temp.is_true((select min(price_cents) > 0 from public.services), 'customers cannot change prices');

-- Moving and cancelling ---------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.reschedule_appointment((select id from public.appointments), (select nine + interval '30 minutes' from d));
select pg_temp.is_true((select starts_at = nine + interval '30 minutes' and ends_at = nine + interval '90 minutes'
  from public.appointments, d), 'moving may overlap the old time and keeps the length');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.fails(format('select public.cancel_appointment(%L)', id), 'Only your own%') from first_booking;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.cancel_appointment((select id from public.appointments));
select pg_temp.is_true((select count(*) = 5 from d, public.get_available_slots('t-hour', d.day)), 'cancelling frees the time');

-- Staff -------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.book_appointment('t-hour', (select nine from d));
select public.book_appointment('t-hour', (select nine + interval '1 hour' from d));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select pg_temp.fails(format('select public.admin_set_appointment_status(%L, ''booked'')', id), 'That time has been taken%')
  from public.appointments where notes = 'first';
select pg_temp.is_true((select (public.admin_stats() ->> 'upcoming')::int = 2), 'staff see the numbers');
select pg_temp.fails('select public.admin_set_user_role(auth.uid(), ''user'')', 'You cannot change your own%');

-- Two short appointments one after the other use one place, not two.
update public.salon_settings set capacity = 2;
select pg_temp.is_true((select nine in (select starts_at from public.get_available_slots('t-hour', d.day))
  from d), 'second place is free');
select pg_temp.is_true((select count(*) = 5 from d, public.get_available_slots('t-hour', d.day)), 'back-to-back bookings count once');

-- Offers, closures and limits ---------------------------------------------
insert into public.offers (title, discount_percent, starts_on, ends_on)
  select 'Offer', 20, day, day from d;
select pg_temp.is_true((select min(price_cents) = 4000 from d, public.get_available_slots('t-hour', d.day)), 'offer lowers the price');
insert into public.closures (day) select day from d;
select pg_temp.is_true((select count(*) = 0 from d, public.get_available_slots('t-hour', d.day)), 'closed on closure days');
delete from public.closures;
select pg_temp.fails('update public.salon_settings set timezone = ''Mars/Base''', 'Unknown time zone%');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.book_appointment('t-half', ((day + n) + time '09:00') at time zone 'Europe/Berlin')
  from d, generate_series(1, 5) n;
select pg_temp.fails('select public.book_appointment(''t-half'', (select nine from d))', 'You already have 5%');

rollback;
\echo 'All booking rules hold.'
