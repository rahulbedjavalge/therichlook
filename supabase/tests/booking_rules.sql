-- Checks the booking, salon and access rules. Run against a database with the
-- migrations applied; everything is rolled back at the end:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/booking_rules.sql
\set QUIET on
\pset tuples_only on
\pset format unaligned
\o /dev/null
begin;

create function pg_temp.act_as(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-00000000000' || p_user, 'role', 'authenticated')::text, true);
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

-- Setup ---------------------------------------------------------------------
delete from public.sales;
delete from public.appointments;
delete from public.offers;
delete from public.closures;
delete from public.expenses;
update public.staff_members set active = false;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@test.invalid', '{"full_name":"Ana","role":"admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'ben@test.invalid', '{"full_name":"Ben"}'),
  ('00000000-0000-0000-0000-00000000000c', 'owner@test.invalid', '{}');
select pg_temp.is_true((select role = 'user' and full_name = 'Ana' from public.profiles
  where email = 'ana@test.invalid'), 'signup data cannot set the role');
select pg_temp.is_true((select count(*) = 3 from public.clients where email like '%@test.invalid'), 'accounts become clients');
update public.profiles set role = 'admin' where email = 'owner@test.invalid';

update public.salon_settings set timezone = 'Europe/Berlin', slot_step_min = 30, min_notice_min = 60,
  max_days_ahead = 60, cancel_notice_hours = 24;
update public.business_hours set closed = false, opens = '09:00', closes = '12:00';
insert into public.service_categories (slug, name) values ('t-cat', 'Test');
insert into public.services (slug, name, category_slug, price_cents, duration_min, buffer_min) values
  ('t-hour', 'Hour', 't-cat', 5000, 60, 0), ('t-half', 'Half', null, 3000, 30, 0), ('t-messy', 'Messy', null, 1000, 30, 30);
insert into public.staff_members (id, name, sort_order) values
  ('00000000-0000-0000-0000-0000000000d1', 'Dee', 1), ('00000000-0000-0000-0000-0000000000d2', 'Eli', 2);
insert into public.staff_hours select id, d, '09:00', '12:00' from public.staff_members, generate_series(0, 6) d where name = 'Dee';
insert into public.staff_services select m.id, s.id from public.staff_members m, public.services s
  where m.name in ('Dee', 'Eli') and s.slug like 't-%';
insert into public.staff_pay values ('00000000-0000-0000-0000-0000000000d1', 40);
insert into public.products (id, name, price_cents, stock) values ('00000000-0000-0000-0000-0000000000f1', 'Oil', 2000, 5);

create temp table d on commit drop as
  select t.day, (t.day + time '09:00') at time zone 'Europe/Berlin' as nine
  from (select (now() at time zone 'Europe/Berlin')::date + 7 as day) t;
grant select on d to authenticated, anon;

-- Free times ------------------------------------------------------------------
set local role anon;
select pg_temp.is_true((select count(*) = 5 and min(starts_at) = (select nine from d)
  from d, public.get_available_slots('{t-hour}', d.day)), 'an hour fits at 09:00 to 11:00');
select pg_temp.is_true((select count(*) = 4 and min(price_cents) = 8000
  from d, public.get_available_slots('{t-hour,t-half}', d.day)), 'two services take their time and price together');
select pg_temp.is_true((select count(*) = 0 from public.get_available_slots('{t-hour,nope}', (select day from d))), 'unknown service gives no times');
select pg_temp.is_true((select count(*) = 0 from public.get_available_slots('{t-hour}', current_date - 2)), 'no past days');
select pg_temp.is_true((select count(*) = 0 from public.get_available_slots('{t-hour}', current_date + 90)), 'not too far ahead');
select pg_temp.fails(format('select * from public.%I', t), 'permission denied%')
  from unnest(array['appointments', 'appointment_items', 'profiles', 'clients', 'client_cards', 'client_notes', 'sales',
    'sale_items', 'products', 'expenses', 'staff_pay', 'staff_hours', 'time_off', 'waitlist']) t;
select pg_temp.fails('select public.book_appointment(''{t-hour}'', now())', 'permission denied%');

-- Booking -----------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('a');
select public.book_appointment('{t-hour}', (select nine from d), null, 'first');
create temp table first_booking on commit drop as select id from public.appointments;
select pg_temp.is_true((select count(*) = 3 from d, public.get_available_slots('{t-hour}', d.day)), 'a booked hour blocks its overlaps');
select pg_temp.act_as('b');
select pg_temp.fails('select public.book_appointment(''{t-hour}'', (select nine from d))', 'That time is no longer free%');
select pg_temp.fails('select public.book_appointment(''{t-half}'', (select nine + interval ''67 minutes'' from d))', 'That time is no longer free%');
select pg_temp.is_true((select count(*) = 0 from public.appointments), 'customers cannot see others'' visits');
select pg_temp.is_true((select count(*) = 0 from public.appointment_items), 'nor their services');
select pg_temp.is_true((select count(*) = 1 from public.profiles), 'customers see only their own profile');
select pg_temp.is_true((select count(*) = 1 from public.clients), 'customers see only their own client row');
select pg_temp.is_true((select count(*) = 0 from public.client_cards)
  and (select count(*) = 0 from public.staff_pay) and (select count(*) = 0 from public.products), 'salon records are hidden');
select pg_temp.fails('update public.profiles set role = ''admin''', 'permission denied%');
select pg_temp.fails('insert into public.appointments select * from public.appointments', 'permission denied%');
select pg_temp.fails('insert into public.offers (title, discount_percent, starts_on, ends_on) values (''x'', 99, current_date, current_date)', '%row-level security%');
select pg_temp.fails('insert into public.expenses (day, category, amount_cents) values (current_date, ''x'', 1)', '%row-level security%');
select pg_temp.fails(q, 'Staff only%') from unnest(array[
  'select public.admin_report(current_date, current_date)', 'select * from public.admin_clients('''')',
  'select public.admin_set_user_role(auth.uid(), ''admin'')', 'select public.admin_void_sale(null)',
  'select public.admin_checkout(null, null, ''[]'', 0, 0, ''cash'')', 'select public.admin_delete_client(null)',
  'select public.admin_merge_clients(null, null)', 'select public.admin_mark_reminded(null)',
  'select public.admin_move_appointment(null, null, now(), true)', 'select public.admin_set_appointment_status(null, ''booked'')',
  'select public.admin_save_appointment(null, null, null, now(), ''[]'', '''', true)']) q;
update public.services set price_cents = 0;
select pg_temp.is_true((select min(price_cents) > 0 from public.services), 'customers cannot change prices');

-- Changing a visit ------------------------------------------------------------
select pg_temp.fails(format('select public.cancel_appointment(%L)', id), 'Only your own%') from first_booking;
select pg_temp.act_as('a');
select pg_temp.is_true((select count(*) = 5 from d, public.get_reschedule_slots((select id from first_booking), d.day)), 'own visit does not block moving it');
select public.reschedule_appointment((select id from first_booking), (select nine + interval '30 minutes' from d));
select pg_temp.is_true((select starts_at = nine + interval '30 minutes' and ends_at = nine + interval '90 minutes'
  from public.appointments, d), 'moving may overlap the old time and keeps the length');
select public.cancel_appointment((select id from first_booking));
select pg_temp.is_true((select count(*) = 5 from d, public.get_available_slots('{t-hour}', d.day)), 'cancelling frees the time');
select public.join_waitlist('{t-hour}', (select day from d), 'mornings');
select pg_temp.is_true((select wants = 'Hour' from public.waitlist), 'waitlist entry is saved');

-- The salon's own bookings ------------------------------------------------------
select pg_temp.act_as('c');
create function pg_temp.items(p_minutes integer) returns jsonb language sql as
  $$ select jsonb_build_array(jsonb_build_object('service_id', null, 'name', 'Custom', 'price_cents', 4000, 'duration_min', p_minutes)) $$;
create temp table walk_in on commit drop as select public.admin_save_appointment(null, null,
  '00000000-0000-0000-0000-0000000000d1', (select nine from d), pg_temp.items(60), '', false) as id;
select pg_temp.fails('select public.admin_save_appointment(null, null, ''00000000-0000-0000-0000-0000000000d1'', (select nine from d), pg_temp.items(30), '''', false)', 'Dee already has%');
select pg_temp.fails('select public.admin_save_appointment(null, null, ''00000000-0000-0000-0000-0000000000d1'', (select nine + interval ''5 hours'' from d), pg_temp.items(30), '''', false)', 'Dee is not working%');
select pg_temp.fails('select public.admin_set_appointment_status((select id from first_booking), ''booked'')', 'That time has been taken%');
create temp table doubled on commit drop as select public.admin_save_appointment(null, null,
  '00000000-0000-0000-0000-0000000000d1', (select nine from d), pg_temp.items(30), '', true) as id;
select pg_temp.is_true((select count(*) = 2 from public.appointments where status = 'booked'), 'the salon can double-book on purpose');
select public.admin_set_appointment_status((select id from doubled), 'cancelled');
select pg_temp.fails('select public.admin_move_appointment((select id from walk_in), ''00000000-0000-0000-0000-0000000000d2'', (select nine from d), false)', 'Eli is not working%');

-- Clean-up time, time off and a second person
select public.admin_save_appointment(null, null, '00000000-0000-0000-0000-0000000000d1', (select nine + interval '1 hour' from d),
  (select jsonb_build_array(jsonb_build_object('service_id', id, 'name', name, 'price_cents', 1000, 'duration_min', 30)) from public.services where slug = 't-messy'), '', false);
select pg_temp.is_true((select array_agg(starts_at) = array[nine + interval '2 hours'] from d, public.get_available_slots('{t-hour}', d.day) group by nine), 'clean-up time stays free');
insert into public.time_off (staff_id, starts_at, ends_at) select '00000000-0000-0000-0000-0000000000d1', nine + interval '2 hours', nine + interval '3 hours' from d;
select pg_temp.is_true((select count(*) = 0 from d, public.get_available_slots('{t-hour}', d.day)), 'time off blocks booking');
insert into public.staff_hours select '00000000-0000-0000-0000-0000000000d2', extract(dow from day), '10:00', '20:00' from d;
select pg_temp.is_true((select min(starts_at) = min(nine) + interval '1 hour' and count(*) = 3 from d, public.get_available_slots('{t-hour}', d.day)), 'second person works within salon hours');
select pg_temp.is_true((select count(*) = 0 from d, public.get_available_slots('{t-hour}', d.day, '00000000-0000-0000-0000-0000000000d1')), 'a chosen person counts alone');
delete from public.staff_services where staff_id = '00000000-0000-0000-0000-0000000000d2' and service_id = (select id from public.services where slug = 't-hour');
select pg_temp.is_true((select count(*) = 0 from d, public.get_available_slots('{t-hour}', d.day)), 'only people who do the service');

-- Checkout, stock and reports ----------------------------------------------------
create temp table paid on commit drop as select public.admin_checkout((select id from walk_in), null,
  '[{"kind":"service","name":"Custom","unit_cents":4000,"quantity":1,"staff_id":"00000000-0000-0000-0000-0000000000d1"},
    {"kind":"product","name":"Oil","unit_cents":2000,"quantity":2,"product_id":"00000000-0000-0000-0000-0000000000f1"}]', 800, 500, 'cash') as id;
select pg_temp.is_true((select stock = 3 from public.products where name = 'Oil'), 'selling lowers the stock');
select pg_temp.fails('select public.admin_checkout((select id from walk_in), null, ''[{"kind":"service","name":"x","unit_cents":1,"quantity":1}]'', 0, 0, ''cash'')', 'This visit is already paid%');
select pg_temp.fails('select public.admin_set_appointment_status((select id from walk_in), ''cancelled'')', 'This visit is paid%');
insert into public.expenses (day, category, amount_cents) select (now() at time zone 'Europe/Berlin')::date, 'Rent', 1000;
create temp table r on commit drop as select public.admin_report((now() at time zone 'Europe/Berlin')::date, (now() at time zone 'Europe/Berlin')::date) as j;
select pg_temp.is_true((select (j ->> 'revenue_cents')::int = 7200 and (j ->> 'tips_cents')::int = 500 and (j ->> 'expenses_cents')::int = 1000 from r), 'revenue, tips and expenses add up');
select pg_temp.is_true((select sum((x ->> 'cents')::int) = 7200 from r, json_array_elements(j -> 'by_item') x), 'the discount is shared over the lines');
select pg_temp.is_true((select (x ->> 'commission_cents')::int = 1440 from r, json_array_elements(j -> 'by_staff') x where x ->> 'name' = 'Dee'), 'commission is on services after discount');
select public.admin_void_sale((select id from paid));
select pg_temp.is_true((select stock = 5 from public.products where name = 'Oil'), 'undoing a payment restores the stock');
select pg_temp.fails('select public.admin_void_sale((select id from paid))', 'This payment was already undone%');

-- Clients -----------------------------------------------------------------
insert into public.clients (id, full_name, phone) values ('00000000-0000-0000-0000-0000000000e1', 'Ana by phone', '123');
insert into public.client_notes (client_id, kind, body) values ('00000000-0000-0000-0000-0000000000e1', 'formula', '7.4 + 20 vol');
insert into public.client_cards (client_id, alerts, online_blocked) values ('00000000-0000-0000-0000-0000000000e1', 'Ammonia', true);
select public.admin_merge_clients((select id from public.clients where email = 'ana@test.invalid'), '00000000-0000-0000-0000-0000000000e1');
select pg_temp.is_true((select phone = '123' and alerts = 'Ammonia' and has_account from public.admin_clients('ana@test')), 'merging keeps both sides');
select pg_temp.fails('select public.admin_merge_clients((select id from public.clients where email = ''ana@test.invalid''), (select id from public.clients where email = ''ben@test.invalid''))', 'Both have an online account%');
select pg_temp.is_true((select count(*) = 0 from public.admin_clients('100%')), 'search takes signs literally');
select pg_temp.act_as('a');
select pg_temp.fails('select public.book_appointment(''{t-half}'', (select nine from d))', 'Please call the salon%');
select pg_temp.is_true((select count(*) = 0 from public.client_notes), 'customers never see salon notes');

-- Offers, closures, notice and limits ---------------------------------------------
select pg_temp.act_as('c');
insert into public.offers (title, discount_percent, starts_on, ends_on, category_slug) select 'Offer', 20, day, day, 't-cat' from d;
delete from public.time_off;
select pg_temp.is_true((select (select min(price_cents) from public.get_available_slots('{t-hour}', d.day)) = 4000
  and (select min(price_cents) from public.get_available_slots('{t-half}', d.day)) = 3000 from d), 'an offer lowers only its category');
insert into public.closures (day) select day from d;
select pg_temp.is_true((select count(*) = 0 from d, public.get_available_slots('{t-half}', d.day)), 'closed on closure days');
delete from public.closures;
select pg_temp.fails('update public.salon_settings set timezone = ''Mars/Base''', 'Unknown time zone%');
select pg_temp.fails('select public.admin_set_user_role(auth.uid(), ''user'')', 'You cannot change your own%');
select pg_temp.act_as('b');
select public.book_appointment('{t-half}', ((day + n) + time '09:00') at time zone 'Europe/Berlin') from d, generate_series(1, 5) n;
select pg_temp.fails('select public.book_appointment(''{t-half}'', (select nine from d))', 'You already have 5%');
reset role;
update public.salon_settings set cancel_notice_hours = 336;
set local role authenticated;
select pg_temp.fails(format('select public.cancel_appointment(%L)', id), 'Changes are possible until%') from public.appointments;
select pg_temp.act_as('c');
select public.admin_delete_client((select id from public.clients where email = 'ben@test.invalid'));
select pg_temp.is_true((select count(*) = 0 from public.appointments where status = 'booked' and client_id is null and source = 'online'), 'deleting a client cancels upcoming visits');

rollback;
\o
\echo 'All rules hold.'
