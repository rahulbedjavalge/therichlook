-- Everything one salon owner needs to run the salon: a team with their own hours,
-- clients with or without an account, visits with several services, checkout,
-- products, expenses, a gallery and reports.

-- ---------------------------------------------------------------------------
-- Services and categories
-- ---------------------------------------------------------------------------

create table public.service_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  intro text not null default '',
  image_url text not null default '',
  sort_order integer not null default 0,
  active boolean not null default true
);

insert into public.service_categories (slug, name, sort_order)
select trim(both '-' from regexp_replace(lower(category), '[^a-z0-9]+', '-', 'g')), category, min(sort_order)
from public.services where category ~ '[A-Za-z0-9]' group by category;

alter table public.services
  add column category_slug text references public.service_categories (slug) on update cascade on delete set null,
  add column audience text not null default 'everyone' check (audience in ('everyone', 'women', 'men')),
  add column price_from boolean not null default false,
  add column image_url text not null default '',
  add column buffer_min integer not null default 0 check (buffer_min between 0 and 240);
update public.services set category_slug =
  nullif(trim(both '-' from regexp_replace(lower(category), '[^a-z0-9]+', '-', 'g')), '');
alter table public.services drop column category;
create index services_category_idx on public.services (category_slug);

alter table public.offers
  add column category_slug text references public.service_categories (slug) on update cascade on delete cascade;
create index offers_category_idx on public.offers (category_slug);

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------

alter table public.salon_settings
  drop column capacity,
  add column phone text not null default '',
  add column email text not null default '',
  add column address text not null default '',
  add column cancel_notice_hours integer not null default 24 check (cancel_notice_hours between 0 and 336),
  add column policy text not null default '',
  add column reminder_text text not null
    default 'Hi {name}, this is a reminder of your appointment at The Rich Look on {day} at {time}. See you soon!';

-- ---------------------------------------------------------------------------
-- Team
-- ---------------------------------------------------------------------------

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  title text not null default '',
  bio text not null default '',
  photo_url text not null default '',
  color text not null default '#b3123a' check (color ~ '^#[0-9a-f]{6}$'),
  online boolean not null default true,
  -- Introduced on the About page.
  on_site boolean not null default true,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- No row for a weekday means a day off.
create table public.staff_hours (
  staff_id uuid not null references public.staff_members (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null,
  primary key (staff_id, weekday),
  check (starts < ends)
);

create table public.staff_services (
  staff_id uuid not null references public.staff_members (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (staff_id, service_id)
);
create index staff_services_service_idx on public.staff_services (service_id);

create table public.staff_pay (
  staff_id uuid primary key references public.staff_members (id) on delete cascade,
  commission_percent numeric(5, 2) not null default 0 check (commission_percent between 0 and 100)
);

create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_members (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '' check (char_length(reason) <= 200),
  check (starts_at < ends_at)
);
create index time_off_staff_idx on public.time_off (staff_id, starts_at);

-- SAMPLE team, so that booking works until the real names are in.
insert into public.staff_members (name, on_site, color, sort_order) values
  ('Stylist 1', false, '#b3123a', 10),
  ('Stylist 2', false, '#3f6b63', 20);
insert into public.staff_hours (staff_id, weekday, starts, ends)
select s.id, h.weekday, h.opens, h.closes
from public.staff_members s cross join public.business_hours h where not h.closed;
insert into public.staff_services (staff_id, service_id)
select s.id, v.id from public.staff_members s cross join public.services v;

-- ---------------------------------------------------------------------------
-- Clients: people the salon serves. An online account is optional.
-- ---------------------------------------------------------------------------

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text not null default '' check (char_length(email) <= 320),
  phone text not null default '' check (char_length(phone) <= 40),
  created_at timestamptz not null default now()
);

insert into public.clients (id, user_id, full_name, email, phone, created_at)
select id, id, full_name, email, phone, created_at from public.profiles;

-- Kept apart from clients, because customers may read their own clients row.
create table public.client_cards (
  client_id uuid primary key references public.clients (id) on delete cascade,
  birthday date,
  alerts text not null default '' check (char_length(alerts) <= 1000),
  preferences text not null default '' check (char_length(preferences) <= 2000),
  online_blocked boolean not null default false
);

create table public.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  kind text not null default 'note' check (kind in ('note', 'formula', 'patch_test')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index client_notes_client_idx on public.client_notes (client_id, created_at desc);

create or replace function private.handle_new_user()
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
  -- A client the salon already knows is not linked by email here: that would show
  -- their history to anyone who types the address. Staff merge the two instead.
  insert into public.clients (user_id, email, full_name, phone)
  select id, email, full_name, phone from public.profiles where id = new.id;
  return new;
end;
$$;

create function private.sync_client()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.clients
  set full_name = new.full_name, email = new.email, phone = new.phone
  where user_id = new.id;
  return new;
end;
$$;

create trigger profiles_sync_client
  after update of full_name, email, phone on public.profiles
  for each row execute function private.sync_client();

-- ---------------------------------------------------------------------------
-- Appointments: a client (or a walk-in), a team member and one or more services
-- ---------------------------------------------------------------------------

drop policy "Own appointments or staff" on public.appointments;
drop index public.appointments_customer_idx;
alter table public.appointments drop constraint appointments_customer_id_fkey;
alter table public.appointments rename column customer_id to client_id;
alter table public.appointments
  alter column client_id drop not null,
  add constraint appointments_client_id_fkey
    foreign key (client_id) references public.clients (id) on delete set null,
  add column staff_id uuid references public.staff_members (id) on delete set null,
  add column staff_chosen boolean not null default false,
  add column buffer_min integer not null default 0 check (buffer_min >= 0),
  add column source text not null default 'online' check (source in ('online', 'salon')),
  add column reminded_at timestamptz,
  drop constraint appointments_status_check,
  add constraint appointments_status_check
    check (status in ('booked', 'arrived', 'completed', 'cancelled', 'no_show'));
create index appointments_client_idx on public.appointments (client_id, starts_at desc);
create index appointments_staff_idx on public.appointments (staff_id, starts_at);

create table public.appointment_items (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  duration_min integer not null check (duration_min between 5 and 600),
  position integer not null default 0
);
create index appointment_items_appointment_idx on public.appointment_items (appointment_id);
create index appointment_items_service_idx on public.appointment_items (service_id);

insert into public.appointment_items (appointment_id, service_id, name, price_cents, duration_min)
select a.id, s.id, s.name, a.price_cents, extract(epoch from a.ends_at - a.starts_at) / 60
from public.appointments a join public.services s on s.id = a.service_id;
alter table public.appointments drop column service_id;

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  day date not null,
  wants text not null default '' check (char_length(wants) <= 300),
  note text not null default '' check (char_length(note) <= 300),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  unique (client_id, day)
);

-- ---------------------------------------------------------------------------
-- Products, sales and expenses
-- ---------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  price_cents integer not null check (price_cents >= 0),
  cost_cents integer not null default 0 check (cost_cents >= 0),
  stock integer not null default 0,
  low_stock integer not null default 2 check (low_stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents between 0 and subtotal_cents),
  tip_cents integer not null default 0 check (tip_cents >= 0),
  method text not null check (method in ('cash', 'card', 'transfer', 'other')),
  created_at timestamptz not null default now(),
  voided_at timestamptz
);
create index sales_created_idx on public.sales (created_at);
create index sales_client_idx on public.sales (client_id);
-- One payment per visit, unless the earlier one was undone.
create unique index sales_appointment_idx on public.sales (appointment_id) where voided_at is null;

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  staff_id uuid references public.staff_members (id) on delete set null,
  kind text not null check (kind in ('service', 'product')),
  name text not null,
  unit_cents integer not null check (unit_cents >= 0),
  quantity integer not null default 1 check (quantity between 1 and 999)
);
create index sale_items_sale_idx on public.sale_items (sale_id);
create index sale_items_service_idx on public.sale_items (service_id);
create index sale_items_product_idx on public.sale_items (product_id);
create index sale_items_staff_idx on public.sale_items (staff_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  category text not null check (char_length(category) between 1 and 60),
  amount_cents integer not null check (amount_cents > 0),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index expenses_day_idx on public.expenses (day);

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  kind text not null default '',
  note text not null default '',
  image_url text not null,
  alt text not null default '',
  service_slug text references public.services (slug) on update cascade on delete set null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index portfolio_items_service_idx on public.portfolio_items (service_slug);

-- ---------------------------------------------------------------------------
-- When is a team member free?
-- ---------------------------------------------------------------------------

drop function public.get_available_slots(text, date);
drop function public.book_appointment(text, timestamptz, text);
drop function public.reschedule_appointment(uuid, timestamptz);
drop function public.admin_stats();
drop function private.free_slots(public.services, date, uuid);
drop function private.peak_load(timestamptz, timestamptz, uuid);
drop function private.price_on(integer, date);

-- Another visit or time off in the way. p_end includes the clean-up time.
create function private.is_busy(p_staff uuid, p_start timestamptz, p_end timestamptz, p_ignore uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.appointments a
    where a.staff_id = p_staff
      and a.status in ('booked', 'arrived', 'completed')
      and a.starts_at < p_end
      and a.ends_at + make_interval(mins => a.buffer_min) > p_start
      and a.id is distinct from p_ignore
  ) or exists (
    select 1 from public.time_off t
    where t.staff_id = p_staff and t.starts_at < p_end and t.ends_at > p_start
  );
$$;

-- Every start time on a day with each team member who could take it.
create function private.open_slots(
  p_services uuid[], p_minutes integer, p_buffer integer, p_staff uuid, p_day date, p_ignore uuid
)
returns table (slot timestamptz, staff_id uuid)
language sql
stable
set search_path = ''
as $$
  select t.slot, m.id
  from public.salon_settings cfg
  join public.business_hours h on h.weekday = extract(dow from p_day) and not h.closed
  join public.staff_hours sh on sh.weekday = h.weekday
  join public.staff_members m on m.id = sh.staff_id and m.active and m.online
  cross join lateral (
    select l as local_start, l at time zone cfg.timezone as slot
    from generate_series(p_day + h.opens, p_day + h.closes, make_interval(mins => cfg.slot_step_min)) l
  ) t
  where p_day between (now() at time zone cfg.timezone)::date
      and (now() at time zone cfg.timezone)::date + cfg.max_days_ahead
    and not exists (select 1 from public.closures c where c.day = p_day)
    and (p_staff is null or m.id = p_staff)
    and not exists (
      select 1 from unnest(p_services) v(id)
      where not exists (
        select 1 from public.staff_services x where x.staff_id = m.id and x.service_id = v.id
      )
    )
    and t.local_start >= p_day + greatest(h.opens, sh.starts)
    and t.local_start + make_interval(mins => p_minutes) <= p_day + least(h.closes, sh.ends)
    and t.slot >= now() + make_interval(mins => cfg.min_notice_min)
    and not private.is_busy(m.id, t.slot, t.slot + make_interval(mins => p_minutes + p_buffer), p_ignore);
$$;

-- For "anyone": the free person with the least booked that day.
create function private.pick_staff(
  p_services uuid[], p_minutes integer, p_buffer integer, p_staff uuid, p_starts_at timestamptz, p_ignore uuid
)
returns uuid
language sql
stable
set search_path = ''
as $$
  select o.staff_id
  from (select (p_starts_at at time zone timezone)::date as day, timezone from public.salon_settings) d
  cross join lateral private.open_slots(p_services, p_minutes, p_buffer, p_staff, d.day, p_ignore) o
  join public.staff_members m on m.id = o.staff_id
  where o.slot = p_starts_at
  order by (
    select coalesce(sum(a.ends_at - a.starts_at), interval '0')
    from public.appointments a
    where a.staff_id = o.staff_id
      and a.status in ('booked', 'arrived', 'completed')
      and (a.starts_at at time zone d.timezone)::date = d.day
  ), m.sort_order, m.id
  limit 1;
$$;

-- The best running offer for the service on the day of the visit.
create function private.price_on(p_service public.services, p_day date)
returns integer
language sql
stable
set search_path = ''
as $$
  select round(p_service.price_cents * (100 - coalesce(max(discount_percent), 0)) / 100.0)::integer
  from public.offers
  where active and p_day between starts_on and ends_on
    and (category_slug is null or category_slug = p_service.category_slug);
$$;

-- ---------------------------------------------------------------------------
-- What customers can do
-- ---------------------------------------------------------------------------

create function private.my_client_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.clients where user_id = (select auth.uid());
$$;

create function public.get_available_slots(p_service_slugs text[], p_day date, p_staff uuid default null)
returns table (starts_at timestamptz, price_cents integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ids uuid[];
  minutes integer;
  buffer integer;
  price integer;
begin
  select array_agg(s.id), sum(s.duration_min), max(s.buffer_min), sum(private.price_on(s, p_day))
  into ids, minutes, buffer, price
  from public.services s where s.slug = any (p_service_slugs) and s.active;
  if ids is null or cardinality(ids) <> cardinality(p_service_slugs) then
    return;
  end if;
  return query
    select distinct o.slot, price
    from private.open_slots(ids, minutes, buffer, p_staff, p_day, null) o
    order by o.slot;
end;
$$;

create function public.book_appointment(
  p_service_slugs text[], p_starts_at timestamptz, p_staff uuid default null, p_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_client_id();
  ids uuid[];
  minutes integer;
  buffer integer;
  day date;
  who uuid;
  result uuid;
begin
  if me is null then
    raise exception 'Please log in to book.' using errcode = '42501';
  end if;
  perform private.lock_bookings();

  if exists (select 1 from public.client_cards where client_id = me and online_blocked) then
    raise exception 'Please call the salon to book.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.appointments
      where client_id = me and status = 'booked' and starts_at > now()) >= 5 then
    raise exception 'You already have 5 upcoming appointments. Please call us to book more.'
      using errcode = 'P0001';
  end if;

  select array_agg(id), sum(duration_min), max(buffer_min) into ids, minutes, buffer
  from public.services where slug = any (p_service_slugs) and active;
  if ids is null or cardinality(ids) <> cardinality(p_service_slugs) then
    raise exception 'One of these services is no longer available.' using errcode = 'P0001';
  end if;

  who := private.pick_staff(ids, minutes, buffer, p_staff, p_starts_at, null);
  if who is null then
    raise exception 'That time is no longer free. Please pick another.' using errcode = 'P0001';
  end if;

  select (p_starts_at at time zone timezone)::date into day from public.salon_settings;
  insert into public.appointments
    (client_id, staff_id, staff_chosen, starts_at, ends_at, buffer_min, price_cents, notes, source)
  select me, who, p_staff is not null, p_starts_at, p_starts_at + make_interval(mins => minutes), buffer,
    sum(private.price_on(s, day)), left(coalesce(p_notes, ''), 500), 'online'
  from public.services s where s.id = any (ids)
  returning id into result;

  insert into public.appointment_items (appointment_id, service_id, name, price_cents, duration_min, position)
  select result, s.id, s.name, private.price_on(s, day), s.duration_min, array_position(p_service_slugs, s.slug)
  from public.services s where s.id = any (ids);
  return result;
end;
$$;

-- The customer's own visit, if it can still be changed.
create function private.my_changeable(p_id uuid)
returns public.appointments
language plpgsql
stable
set search_path = ''
as $$
declare
  appt public.appointments;
  notice integer;
begin
  select * into appt from public.appointments where id = p_id and client_id = private.my_client_id();
  if not found or appt.status <> 'booked' or appt.starts_at <= now() then
    raise exception 'Only your own upcoming appointments can be changed.' using errcode = 'P0001';
  end if;
  select cancel_notice_hours into notice from public.salon_settings;
  if appt.starts_at < now() + make_interval(hours => notice) then
    raise exception 'Changes are possible until % hours before the visit. Please call the salon.', notice
      using errcode = 'P0001';
  end if;
  return appt;
end;
$$;

create function public.get_reschedule_slots(p_id uuid, p_day date)
returns table (starts_at timestamptz, price_cents integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  appt public.appointments := private.my_changeable(p_id);
begin
  return query
    select distinct o.slot, appt.price_cents
    from private.open_slots(
      array(select i.service_id from public.appointment_items i where i.appointment_id = p_id and i.service_id is not null),
      (extract(epoch from appt.ends_at - appt.starts_at) / 60)::integer, appt.buffer_min,
      case when appt.staff_chosen then appt.staff_id end, p_day, p_id
    ) o
    order by o.slot;
end;
$$;

create function public.reschedule_appointment(p_id uuid, p_starts_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appt public.appointments;
  who uuid;
begin
  perform private.lock_bookings();
  appt := private.my_changeable(p_id);
  who := private.pick_staff(
    array(select service_id from public.appointment_items where appointment_id = p_id and service_id is not null),
    (extract(epoch from appt.ends_at - appt.starts_at) / 60)::integer, appt.buffer_min,
    case when appt.staff_chosen then appt.staff_id end, p_starts_at, p_id
  );
  if who is null then
    raise exception 'That time is no longer free. Please pick another.' using errcode = 'P0001';
  end if;
  update public.appointments
  set starts_at = p_starts_at, ends_at = p_starts_at + (ends_at - starts_at), staff_id = who, reminded_at = null
  where id = p_id;
end;
$$;

create or replace function public.cancel_appointment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appt public.appointments := private.my_changeable(p_id);
begin
  update public.appointments set status = 'cancelled' where id = appt.id;
end;
$$;

create function public.join_waitlist(p_service_slugs text[], p_day date, p_note text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_client_id();
  today date;
begin
  if me is null then
    raise exception 'Please log in first.' using errcode = '42501';
  end if;
  select (now() at time zone timezone)::date into today from public.salon_settings;
  if p_day is null or p_day < today or p_day > today + 365 then
    raise exception 'Please pick a day in the coming year.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.waitlist where client_id = me and not done and day >= today) >= 5 then
    raise exception 'You are already on the waitlist for 5 days.' using errcode = 'P0001';
  end if;
  insert into public.waitlist (client_id, day, wants, note)
  select me, p_day, left(coalesce(string_agg(name, ', ' order by name), ''), 300), left(coalesce(p_note, ''), 300)
  from public.services where slug = any (p_service_slugs)
  on conflict (client_id, day) do update set wants = excluded.wants, note = excluded.note, done = false;
end;
$$;

-- ---------------------------------------------------------------------------
-- What the salon can do
-- ---------------------------------------------------------------------------

create function private.require_admin()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Staff only.' using errcode = '42501';
  end if;
end;
$$;

-- Why a visit does not fit, or null when it does. The salon may still go ahead.
create function private.conflict(p_staff uuid, p_start timestamptz, p_end timestamptz, p_buffer integer, p_ignore uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  who text;
  tz text;
  local_start timestamp;
begin
  if p_staff is null then
    return null;
  end if;
  select name into who from public.staff_members where id = p_staff;
  select timezone into tz from public.salon_settings;
  local_start := p_start at time zone tz;
  if private.is_busy(p_staff, p_start, p_end + make_interval(mins => p_buffer), p_ignore) then
    return who || ' already has something at that time.';
  end if;
  if exists (select 1 from public.closures where day = local_start::date) then
    return 'The salon is closed that day.';
  end if;
  if not exists (
    select 1 from public.staff_hours
    where staff_id = p_staff and weekday = extract(dow from local_start)
      and local_start >= local_start::date + starts
      and p_end at time zone tz <= local_start::date + ends
  ) then
    return who || ' is not working at that time.';
  end if;
  return null;
end;
$$;

-- Creates a visit, or changes it when p_id is given. A conflict is reported with
-- code PT409, and the salon can repeat the call with p_force to book anyway.
create function public.admin_save_appointment(
  p_id uuid, p_client uuid, p_staff uuid, p_starts_at timestamptz, p_items jsonb, p_notes text, p_force boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  minutes integer;
  total integer;
  buffer integer;
  problem text;
  result uuid := p_id;
begin
  perform private.require_admin();
  perform private.lock_bookings();
  select sum(i.duration_min), sum(i.price_cents), coalesce(max(s.buffer_min), 0) into minutes, total, buffer
  from jsonb_to_recordset(p_items) i(service_id uuid, name text, price_cents integer, duration_min integer)
  left join public.services s on s.id = i.service_id;
  if minutes is null then
    raise exception 'Add at least one service.' using errcode = 'P0001';
  end if;
  problem := private.conflict(p_staff, p_starts_at, p_starts_at + make_interval(mins => minutes), buffer, p_id);
  if problem is not null and not p_force then
    raise exception '%', problem using errcode = 'PT409';
  end if;

  if p_id is null then
    insert into public.appointments
      (client_id, staff_id, starts_at, ends_at, buffer_min, price_cents, notes, source)
    values (p_client, p_staff, p_starts_at, p_starts_at + make_interval(mins => minutes), buffer, total,
      coalesce(p_notes, ''), 'salon')
    returning id into result;
  else
    update public.appointments
    set client_id = p_client, staff_id = p_staff, buffer_min = buffer, price_cents = total,
      notes = coalesce(p_notes, ''),
      reminded_at = case when starts_at = p_starts_at then reminded_at end,
      starts_at = p_starts_at, ends_at = p_starts_at + make_interval(mins => minutes)
    where id = p_id and status in ('booked', 'arrived');
    if not found then
      raise exception 'Only open appointments can be changed.' using errcode = 'P0001';
    end if;
    delete from public.appointment_items where appointment_id = p_id;
  end if;

  insert into public.appointment_items (appointment_id, service_id, name, price_cents, duration_min, position)
  select result, (i ->> 'service_id')::uuid, i ->> 'name', (i ->> 'price_cents')::integer,
    (i ->> 'duration_min')::integer, n
  from jsonb_array_elements(p_items) with ordinality e(i, n);
  return result;
end;
$$;

create function public.admin_move_appointment(p_id uuid, p_staff uuid, p_starts_at timestamptz, p_force boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appt public.appointments;
  problem text;
begin
  perform private.require_admin();
  perform private.lock_bookings();
  select * into appt from public.appointments where id = p_id and status in ('booked', 'arrived');
  if not found then
    raise exception 'Only open appointments can be moved.' using errcode = 'P0001';
  end if;
  problem := private.conflict(p_staff, p_starts_at, p_starts_at + (appt.ends_at - appt.starts_at), appt.buffer_min, p_id);
  if problem is not null and not p_force then
    raise exception '%', problem using errcode = 'PT409';
  end if;
  update public.appointments
  set staff_id = p_staff, starts_at = p_starts_at, ends_at = p_starts_at + (ends_at - starts_at),
    reminded_at = case when starts_at = p_starts_at then reminded_at end
  where id = p_id;
end;
$$;

create or replace function public.admin_set_appointment_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appt public.appointments;
begin
  perform private.require_admin();
  perform private.lock_bookings();
  select * into appt from public.appointments where id = p_id;
  if not found then
    raise exception 'Appointment not found.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.sales where appointment_id = p_id and voided_at is null) then
    raise exception 'This visit is paid. Undo the payment first.' using errcode = 'P0001';
  end if;
  -- Bringing back a cancelled visit needs the time to be free again.
  if appt.status in ('cancelled', 'no_show') and p_status not in ('cancelled', 'no_show')
    and private.is_busy(appt.staff_id, appt.starts_at, appt.ends_at + make_interval(mins => appt.buffer_min), p_id) then
    raise exception 'That time has been taken since.' using errcode = 'P0001';
  end if;
  update public.appointments set status = p_status where id = p_id;
end;
$$;

create function public.admin_mark_reminded(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.appointments set reminded_at = now() where id = p_id;
end;
$$;

-- Records a payment that the salon took itself, and lowers the stock.
create function public.admin_checkout(
  p_appointment uuid, p_client uuid, p_items jsonb, p_discount_cents integer, p_tip_cents integer, p_method text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  subtotal integer;
  result uuid;
begin
  perform private.require_admin();
  select sum(unit_cents * quantity) into subtotal
  from jsonb_to_recordset(p_items) i(unit_cents integer, quantity integer);
  if subtotal is null then
    raise exception 'Add at least one service or product.' using errcode = 'P0001';
  end if;
  if p_discount_cents > subtotal then
    raise exception 'The discount is larger than the total.' using errcode = 'P0001';
  end if;
  if p_appointment is not null then
    update public.appointments set status = 'completed'
    where id = p_appointment and status in ('booked', 'arrived', 'completed');
    if not found then
      raise exception 'This visit was cancelled.' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.sales where appointment_id = p_appointment and voided_at is null) then
      raise exception 'This visit is already paid.' using errcode = 'P0001';
    end if;
  end if;

  insert into public.sales (appointment_id, client_id, subtotal_cents, discount_cents, tip_cents, method)
  values (p_appointment, p_client, subtotal, p_discount_cents, p_tip_cents, p_method)
  returning id into result;
  insert into public.sale_items (sale_id, kind, service_id, product_id, staff_id, name, unit_cents, quantity)
  select result, i.kind, i.service_id, i.product_id, i.staff_id, i.name, i.unit_cents, i.quantity
  from jsonb_to_recordset(p_items)
    i(kind text, service_id uuid, product_id uuid, staff_id uuid, name text, unit_cents integer, quantity integer);
  update public.products p set stock = p.stock - sold.quantity
  from (select product_id, sum(quantity) as quantity from public.sale_items
        where sale_id = result and product_id is not null group by product_id) sold
  where p.id = sold.product_id;
  return result;
end;
$$;

create function public.admin_void_sale(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  visit uuid;
begin
  perform private.require_admin();
  update public.sales set voided_at = now() where id = p_id and voided_at is null returning appointment_id into visit;
  if not found then
    raise exception 'This payment was already undone.' using errcode = 'P0001';
  end if;
  update public.products p set stock = p.stock + sold.quantity
  from (select product_id, sum(quantity) as quantity from public.sale_items
        where sale_id = p_id and product_id is not null group by product_id) sold
  where p.id = sold.product_id;
  update public.appointments set status = 'arrived' where id = visit;
end;
$$;

create function public.admin_clients(p_search text)
returns table (
  id uuid, full_name text, email text, phone text, has_account boolean, created_at timestamptz,
  alerts text, birthday date, online_blocked boolean,
  visits bigint, no_shows bigint, last_visit timestamptz, next_visit timestamptz, spent_cents bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  term text := '%' || replace(replace(replace(trim(coalesce(p_search, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform private.require_admin();
  return query
    select c.id, c.full_name, c.email, c.phone, c.user_id is not null, c.created_at,
      coalesce(k.alerts, ''), k.birthday, coalesce(k.online_blocked, false),
      a.visits, a.no_shows, a.last_visit, a.next_visit,
      (select coalesce(sum(s.subtotal_cents - s.discount_cents), 0)::bigint from public.sales s
       where s.client_id = c.id and s.voided_at is null)
    from public.clients c
    left join public.client_cards k on k.client_id = c.id
    cross join lateral (
      select count(*) filter (where v.status = 'completed') as visits,
        count(*) filter (where v.status = 'no_show') as no_shows,
        max(v.starts_at) filter (where v.status = 'completed') as last_visit,
        min(v.starts_at) filter (where v.status = 'booked' and v.starts_at > now()) as next_visit
      from public.appointments v where v.client_id = c.id
    ) a
    where c.full_name ilike term or c.email ilike term or c.phone ilike term
    order by coalesce(a.next_visit, a.last_visit, c.created_at) desc
    limit 100;
end;
$$;

-- Moves everything from one client to another, for people entered twice.
create function public.admin_merge_clients(p_keep uuid, p_remove uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  keep public.clients;
  gone public.clients;
begin
  perform private.require_admin();
  select * into keep from public.clients where id = p_keep;
  select * into gone from public.clients where id = p_remove;
  if keep.id is null or gone.id is null or keep.id = gone.id then
    raise exception 'Choose two different clients.' using errcode = 'P0001';
  end if;
  if keep.user_id is not null and gone.user_id is not null then
    raise exception 'Both have an online account, so they cannot be merged.' using errcode = 'P0001';
  end if;
  update public.appointments set client_id = keep.id where client_id = gone.id;
  update public.sales set client_id = keep.id where client_id = gone.id;
  update public.client_notes set client_id = keep.id where client_id = gone.id;
  update public.waitlist w set client_id = keep.id where client_id = gone.id
    and not exists (select 1 from public.waitlist o where o.client_id = keep.id and o.day = w.day);
  insert into public.client_cards (client_id, birthday, alerts, preferences, online_blocked)
  select keep.id, birthday, alerts, preferences, online_blocked from public.client_cards where client_id = gone.id
  on conflict (client_id) do update set
    birthday = coalesce(client_cards.birthday, excluded.birthday),
    alerts = left(concat_ws(E'\n', nullif(client_cards.alerts, ''), nullif(excluded.alerts, '')), 1000),
    preferences = left(concat_ws(E'\n', nullif(client_cards.preferences, ''), nullif(excluded.preferences, '')), 2000),
    online_blocked = client_cards.online_blocked or excluded.online_blocked;
  delete from public.clients where id = gone.id;
  update public.clients set
    user_id = coalesce(keep.user_id, gone.user_id),
    full_name = coalesce(nullif(keep.full_name, ''), gone.full_name),
    email = coalesce(nullif(keep.email, ''), gone.email),
    phone = coalesce(nullif(keep.phone, ''), gone.phone)
  where id = keep.id;
end;
$$;

create function public.admin_delete_client(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  -- Past visits and payments stay in the reports, without the person.
  update public.appointments set status = 'cancelled'
  where client_id = p_id and status = 'booked' and starts_at > now();
  update public.appointments set notes = '' where client_id = p_id;
  delete from public.clients where id = p_id;
end;
$$;

create function public.admin_report(p_from date, p_to date)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz text;
  t0 timestamptz;
  t1 timestamptz;
begin
  perform private.require_admin();
  select timezone into tz from public.salon_settings;
  t0 := p_from::timestamp at time zone tz;
  t1 := (p_to + 1)::timestamp at time zone tz;
  return (
    with s as (
      select * from public.sales where voided_at is null and created_at >= t0 and created_at < t1
    ),
    -- A discount on the whole bill is shared out over its lines.
    lines as (
      select i.*, i.unit_cents * i.quantity
        * (1 - s.discount_cents::numeric / nullif(s.subtotal_cents, 0)) as net
      from s join public.sale_items i on i.sale_id = s.id
    ),
    v as (
      select * from public.appointments where starts_at >= t0 and starts_at < t1
    ),
    seen as (
      select client_id, min(starts_at) as first_visit from public.appointments
      where status = 'completed' and client_id is not null group by client_id
    ),
    open_time as (
      select coalesce(sum(extract(epoch from least(h.closes, sh.ends) - greatest(h.opens, sh.starts)) / 60), 0) as minutes
      from generate_series(p_from, p_to, interval '1 day') d
      join public.business_hours h on h.weekday = extract(dow from d) and not h.closed
      join public.staff_hours sh on sh.weekday = h.weekday and sh.starts < h.closes and sh.ends > h.opens
      join public.staff_members m on m.id = sh.staff_id and m.active
      where not exists (select 1 from public.closures c where c.day = d::date)
    )
    select json_build_object(
      'revenue_cents', (select coalesce(sum(subtotal_cents - discount_cents), 0) from s),
      'discount_cents', (select coalesce(sum(discount_cents), 0) from s),
      'tips_cents', (select coalesce(sum(tip_cents), 0) from s),
      'sales', (select count(*) from s),
      'expenses_cents', (select coalesce(sum(amount_cents), 0) from public.expenses where day between p_from and p_to),
      'booked_minutes', (select coalesce(sum(extract(epoch from ends_at - starts_at) / 60), 0)::integer from v
        where status in ('booked', 'arrived', 'completed')),
      'open_minutes', (select minutes::integer from open_time),
      'visits', (select count(*) from v),
      'completed', (select count(*) from v where status = 'completed'),
      'cancelled', (select count(*) from v where status = 'cancelled'),
      'no_shows', (select count(*) from v where status = 'no_show'),
      'online', (select count(*) from v where source = 'online'),
      'new_clients', (select count(*) from seen where first_visit >= t0 and first_visit < t1),
      'returning_clients', (select count(distinct v.client_id) from v join seen using (client_id)
        where v.status = 'completed' and seen.first_visit < t0),
      'by_day', (select coalesce(json_agg(x order by x.day), '[]') from (
        select d::date as day, coalesce(sum(s.subtotal_cents - s.discount_cents), 0) as cents
        from generate_series(p_from, p_to, interval '1 day') d
        left join s on (s.created_at at time zone tz)::date = d::date group by d) x),
      'by_item', (select coalesce(json_agg(x order by x.cents desc), '[]') from (
        select kind, name, sum(quantity) as quantity, coalesce(round(sum(net)), 0) as cents
        from lines group by kind, name) x),
      'by_staff', (select coalesce(json_agg(x order by x.cents desc), '[]') from (
        select coalesce(m.name, 'Nobody chosen') as name, count(distinct l.sale_id) as sales,
          coalesce(round(sum(l.net)), 0) as cents,
          coalesce(round(sum(l.net) filter (where l.kind = 'service') * max(coalesce(p.commission_percent, 0)) / 100), 0)
            as commission_cents
        from lines l left join public.staff_members m on m.id = l.staff_id
        left join public.staff_pay p on p.staff_id = m.id group by m.id, m.name) x),
      'by_method', (select coalesce(json_agg(x order by x.cents desc), '[]') from (
        select method, count(*) as sales, sum(subtotal_cents - discount_cents + tip_cents) as cents
        from s group by method) x),
      'by_expense', (select coalesce(json_agg(x order by x.cents desc), '[]') from (
        select category, sum(amount_cents) as cents from public.expenses
        where day between p_from and p_to group by category) x)
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Access rules
-- ---------------------------------------------------------------------------

create policy "Own appointments or staff" on public.appointments
  for select to authenticated
  using (client_id = (select private.my_client_id()) or (select private.is_admin()));

do $$
declare
  t text;
begin
  -- Supabase may grant new tables to everyone by default, so start from nothing.
  foreach t in array array['service_categories', 'staff_members', 'staff_hours', 'staff_services', 'staff_pay',
    'time_off', 'clients', 'client_cards', 'client_notes', 'appointment_items', 'waitlist', 'products', 'sales',
    'sale_items', 'expenses', 'portfolio_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "Salon reads" on public.%I for select to authenticated using ((select private.is_admin()))', t);
  end loop;
  -- Visits and sales are only written by the functions above.
  foreach t in array array['service_categories', 'staff_members', 'staff_hours', 'staff_services', 'staff_pay',
    'time_off', 'clients', 'client_cards', 'client_notes', 'waitlist', 'products', 'expenses', 'portfolio_items'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "Salon adds" on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "Salon changes" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "Salon deletes" on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;
  -- Shown on the website.
  foreach t in array array['service_categories', 'staff_members', 'portfolio_items'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('create policy "Everyone sees active" on public.%I for select to anon, authenticated using (active)', t);
  end loop;
end;
$$;

grant select on public.staff_services to anon;
create policy "Everyone sees who does what" on public.staff_services
  for select to anon, authenticated using (true);
create policy "Own client row" on public.clients
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own appointment services" on public.appointment_items
  for select to authenticated
  using (appointment_id in (select id from public.appointments where client_id = (select private.my_client_id())));
create policy "Own waitlist entries" on public.waitlist
  for select to authenticated using (client_id = (select private.my_client_id()));

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(), private.my_client_id() to anon, authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_available_slots(text[], date, uuid) to anon, authenticated;
grant execute on function
  public.book_appointment(text[], timestamptz, uuid, text),
  public.get_reschedule_slots(uuid, date),
  public.reschedule_appointment(uuid, timestamptz),
  public.cancel_appointment(uuid),
  public.join_waitlist(text[], date, text),
  public.admin_save_appointment(uuid, uuid, uuid, timestamptz, jsonb, text, boolean),
  public.admin_move_appointment(uuid, uuid, timestamptz, boolean),
  public.admin_set_appointment_status(uuid, text),
  public.admin_mark_reminded(uuid),
  public.admin_checkout(uuid, uuid, jsonb, integer, integer, text),
  public.admin_void_sale(uuid),
  public.admin_clients(text),
  public.admin_merge_clients(uuid, uuid),
  public.admin_delete_client(uuid),
  public.admin_set_user_role(uuid, text),
  public.admin_report(date, date)
to authenticated;
