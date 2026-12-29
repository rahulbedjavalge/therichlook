-- The Rich Look: customer accounts, services, opening hours, offers and bookings.
-- All access goes through row level security. Bookings are only ever written by
-- the functions at the end of this file, so the booking rules cannot be skipped.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  category text not null default '',
  price_cents integer not null check (price_cents >= 0),
  duration_min integer not null check (duration_min between 5 and 600),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Exactly one row.
create table public.salon_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Europe/Berlin',
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  capacity integer not null default 2 check (capacity between 1 and 100),
  slot_step_min integer not null default 30 check (slot_step_min between 5 and 240),
  min_notice_min integer not null default 60 check (min_notice_min >= 0),
  max_days_ahead integer not null default 60 check (max_days_ahead between 1 and 365)
);

-- weekday follows Postgres: 0 is Sunday, 6 is Saturday.
create table public.business_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  closed boolean not null default false,
  opens time not null default '09:00',
  closes time not null default '18:00',
  check (opens < closes)
);

create table public.closures (
  day date primary key,
  reason text not null default ''
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  discount_percent integer not null check (discount_percent between 1 and 100),
  starts_on date not null,
  ends_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'booked'
    check (status in ('booked', 'completed', 'cancelled', 'no_show')),
  price_cents integer not null check (price_cents >= 0),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  check (starts_at < ends_at)
);

create index appointments_customer_idx on public.appointments (customer_id, starts_at desc);
create index appointments_service_idx on public.appointments (service_id);
create index appointments_starts_idx on public.appointments (starts_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Every new account gets a customer profile. The role is never read from the
-- signup data, because the person signing up controls it.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 40)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

create function private.check_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger salon_settings_timezone
  before insert or update of timezone on public.salon_settings
  for each row execute function private.check_timezone();

-- The most appointments that run at the same moment within [p_start, p_end).
-- That peak is reached either at p_start or when another appointment begins.
create function private.peak_load(p_start timestamptz, p_end timestamptz, p_ignore uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  with busy as (
    select a.starts_at, a.ends_at
    from public.appointments a
    where a.status in ('booked', 'completed')
      and a.starts_at < p_end
      and a.ends_at > p_start
      and a.id is distinct from p_ignore
  ),
  moments as (
    select p_start as at
    union
    select starts_at from busy where starts_at > p_start
  )
  select coalesce(max(load), 0)::integer
  from (
    select count(b.starts_at) as load
    from moments m
    left join busy b on b.starts_at <= m.at and b.ends_at > m.at
    group by m.at
  ) loads;
$$;

create function private.free_slots(p_service public.services, p_day date, p_ignore uuid)
returns setof timestamptz
language plpgsql
stable
set search_path = ''
as $$
declare
  cfg public.salon_settings;
  hours public.business_hours;
  today date;
  length interval := make_interval(mins => p_service.duration_min);
  slot timestamptz;
  closing timestamptz;
begin
  select * into strict cfg from public.salon_settings;
  today := (now() at time zone cfg.timezone)::date;
  if p_day is null or p_day < today or p_day > today + cfg.max_days_ahead then
    return;
  end if;

  select * into hours from public.business_hours
  where weekday = extract(dow from p_day) and not closed;
  if not found or exists (select 1 from public.closures where day = p_day) then
    return;
  end if;

  slot := (p_day + hours.opens) at time zone cfg.timezone;
  closing := (p_day + hours.closes) at time zone cfg.timezone;
  while slot + length <= closing loop
    if slot >= now() + make_interval(mins => cfg.min_notice_min)
      and private.peak_load(slot, slot + length, p_ignore) < cfg.capacity
    then
      return next slot;
    end if;
    slot := slot + make_interval(mins => cfg.slot_step_min);
  end loop;
end;
$$;

-- The best running offer applies to the day of the appointment.
create function private.price_on(p_price_cents integer, p_day date)
returns integer
language sql
stable
set search_path = ''
as $$
  select round(p_price_cents * (100 - coalesce(max(discount_percent), 0)) / 100.0)::integer
  from public.offers
  where active and p_day between starts_on and ends_on;
$$;

-- Serialises bookings, so two people cannot take the last free place at once.
create function private.lock_bookings()
returns void
language sql
set search_path = ''
as $$
  select pg_catalog.pg_advisory_xact_lock(728301);
$$;

-- ---------------------------------------------------------------------------
-- Functions the website calls
-- ---------------------------------------------------------------------------

create function public.get_available_slots(p_service_slug text, p_day date)
returns table (starts_at timestamptz, price_cents integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  svc public.services;
begin
  select * into svc from public.services where slug = p_service_slug and active;
  if not found then
    return;
  end if;
  return query
    select s, private.price_on(svc.price_cents, p_day)
    from private.free_slots(svc, p_day, null) as s;
end;
$$;

create function public.book_appointment(p_service_slug text, p_starts_at timestamptz, p_notes text default '')
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  svc public.services;
  day date;
  result public.appointments;
begin
  if me is null then
    raise exception 'Please log in to book.' using errcode = '42501';
  end if;
  perform private.lock_bookings();

  select * into svc from public.services where slug = p_service_slug and active;
  if not found then
    raise exception 'This service is not available.' using errcode = 'P0001';
  end if;

  if (select count(*) from public.appointments
      where customer_id = me and status = 'booked' and starts_at > now()) >= 5 then
    raise exception 'You already have 5 upcoming appointments. Please call us to book more.'
      using errcode = 'P0001';
  end if;

  select (p_starts_at at time zone timezone)::date into day from public.salon_settings;
  if not exists (select 1 from private.free_slots(svc, day, null) s where s = p_starts_at) then
    raise exception 'That time is no longer free. Please pick another.' using errcode = 'P0001';
  end if;

  insert into public.appointments (customer_id, service_id, starts_at, ends_at, price_cents, notes)
  values (
    me, svc.id, p_starts_at, p_starts_at + make_interval(mins => svc.duration_min),
    private.price_on(svc.price_cents, day), left(coalesce(p_notes, ''), 500)
  )
  returning * into result;
  return result;
end;
$$;

create function public.reschedule_appointment(p_id uuid, p_starts_at timestamptz)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  appt public.appointments;
  svc public.services;
  day date;
begin
  perform private.lock_bookings();
  select * into appt from public.appointments
  where id = p_id and (customer_id = auth.uid() or private.is_admin());
  if not found then
    raise exception 'Appointment not found.' using errcode = 'P0001';
  end if;
  if appt.status <> 'booked' or appt.starts_at <= now() then
    raise exception 'Only upcoming appointments can be moved.' using errcode = 'P0001';
  end if;

  select * into svc from public.services where id = appt.service_id;
  -- Keep the length that was booked, even if the service has changed since.
  svc.duration_min := extract(epoch from appt.ends_at - appt.starts_at) / 60;
  select (p_starts_at at time zone timezone)::date into day from public.salon_settings;
  if not exists (select 1 from private.free_slots(svc, day, appt.id) s where s = p_starts_at) then
    raise exception 'That time is no longer free. Please pick another.' using errcode = 'P0001';
  end if;

  update public.appointments
  set starts_at = p_starts_at,
      ends_at = p_starts_at + (appt.ends_at - appt.starts_at)
  where id = p_id
  returning * into appt;
  return appt;
end;
$$;

create function public.cancel_appointment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.appointments set status = 'cancelled'
  where id = p_id
    and customer_id = auth.uid()
    and status = 'booked'
    and starts_at > now();
  if not found then
    raise exception 'Only your own upcoming appointments can be cancelled.' using errcode = 'P0001';
  end if;
end;
$$;

create function public.admin_set_appointment_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appt public.appointments;
begin
  if not private.is_admin() then
    raise exception 'Staff only.' using errcode = '42501';
  end if;
  perform private.lock_bookings();
  select * into appt from public.appointments where id = p_id;
  if not found then
    raise exception 'Appointment not found.' using errcode = 'P0001';
  end if;
  -- Bringing back a cancelled appointment needs a free place again.
  if appt.status in ('cancelled', 'no_show') and p_status in ('booked', 'completed')
    and private.peak_load(appt.starts_at, appt.ends_at, appt.id)
      >= (select capacity from public.salon_settings) then
    raise exception 'That time has been taken since.' using errcode = 'P0001';
  end if;
  update public.appointments set status = p_status where id = p_id;
end;
$$;

create function public.admin_set_user_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Staff only.' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'You cannot change your own access.' using errcode = 'P0001';
  end if;
  update public.profiles set role = p_role where id = p_user;
end;
$$;

create function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz text;
  today date;
begin
  if not private.is_admin() then
    raise exception 'Staff only.' using errcode = '42501';
  end if;
  select timezone into tz from public.salon_settings;
  today := (now() at time zone tz)::date;
  return json_build_object(
    'today', (select count(*) from public.appointments
      where status in ('booked', 'completed') and (starts_at at time zone tz)::date = today),
    'upcoming', (select count(*) from public.appointments
      where status = 'booked' and starts_at > now()),
    'customers', (select count(*) from public.profiles where role = 'user'),
    'month_revenue_cents', (select coalesce(sum(price_cents), 0) from public.appointments
      where status = 'completed'
        and date_trunc('month', starts_at at time zone tz) = date_trunc('month', today::timestamp))
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Access rules
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.salon_settings enable row level security;
alter table public.business_hours enable row level security;
alter table public.closures enable row level security;
alter table public.offers enable row level security;
alter table public.appointments enable row level security;

revoke all on all tables in schema public from anon, authenticated;

grant select on public.services, public.salon_settings, public.business_hours,
  public.closures, public.offers to anon, authenticated;
grant insert, update, delete on public.services, public.closures, public.offers to authenticated;
grant update on public.salon_settings, public.business_hours to authenticated;
grant select on public.profiles, public.appointments to authenticated;
-- Role and email are deliberately left out.
grant update (full_name, phone) on public.profiles to authenticated;

create policy "Own profile or staff" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Update own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Own appointments or staff" on public.appointments
  for select to authenticated using (customer_id = (select auth.uid()) or (select private.is_admin()));

create policy "Visitors see active services" on public.services
  for select to anon using (active);
-- Signed-in customers also need the names of retired services they booked.
create policy "Customers see services" on public.services
  for select to authenticated using (true);
create policy "Staff add services" on public.services
  for insert to authenticated with check ((select private.is_admin()));
create policy "Staff change services" on public.services
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Staff delete services" on public.services
  for delete to authenticated using ((select private.is_admin()));

create policy "Everyone sees settings" on public.salon_settings
  for select to anon, authenticated using (true);
create policy "Staff change settings" on public.salon_settings
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Everyone sees hours" on public.business_hours
  for select to anon, authenticated using (true);
create policy "Staff change hours" on public.business_hours
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Everyone sees closures" on public.closures
  for select to anon, authenticated using (true);
create policy "Staff add closures" on public.closures
  for insert to authenticated with check ((select private.is_admin()));
create policy "Staff change closures" on public.closures
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Staff delete closures" on public.closures
  for delete to authenticated using ((select private.is_admin()));

create policy "Everyone sees offers" on public.offers
  for select to anon, authenticated using (active or (select private.is_admin()));
create policy "Staff add offers" on public.offers
  for insert to authenticated with check ((select private.is_admin()));
create policy "Staff change offers" on public.offers
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Staff delete offers" on public.offers
  for delete to authenticated using ((select private.is_admin()));

grant usage on schema private to anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_available_slots(text, date) to anon, authenticated;
grant execute on function public.book_appointment(text, timestamptz, text) to authenticated;
grant execute on function public.reschedule_appointment(uuid, timestamptz) to authenticated;
grant execute on function public.cancel_appointment(uuid) to authenticated;
grant execute on function public.admin_set_appointment_status(uuid, text) to authenticated;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;
grant execute on function public.admin_stats() to authenticated;

-- ---------------------------------------------------------------------------
-- Defaults, all editable on the staff page
-- ---------------------------------------------------------------------------

insert into public.salon_settings default values;
insert into public.business_hours (weekday, closed) values
  (0, true), (1, false), (2, false), (3, false), (4, false), (5, false), (6, false);
