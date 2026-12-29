import { supabase } from './supabase';

export interface Service {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_cents: number;
  duration_min: number;
  active: boolean;
  sort_order: number;
}

export interface Settings {
  timezone: string;
  currency: string;
  capacity: number;
  slot_step_min: number;
  min_notice_min: number;
  max_days_ahead: number;
}

export interface BusinessHours {
  weekday: number;
  closed: boolean;
  opens: string;
  closes: string;
}

export interface Closure {
  day: string;
  reason: string;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  discount_percent: number;
  starts_on: string;
  ends_on: string;
  active: boolean;
}

export type AppointmentStatus = 'booked' | 'completed' | 'cancelled' | 'no_show';

export interface Appointment {
  id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  price_cents: number;
  notes: string;
  service: { slug: string; name: string };
}

export interface StaffAppointment extends Appointment {
  customer: { full_name: string; email: string; phone: string };
}

export interface Customer {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface Slot {
  starts_at: string;
  price_cents: number;
}

export interface Stats {
  today: number;
  upcoming: number;
  customers: number;
  month_revenue_cents: number;
}

/** Unwraps a Supabase answer, turning an error into an exception. */
export async function must<T>(
  query: PromiseLike<{ data: T | null; error: { message: string } | null }>
): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as T;
}

export function errorText(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (!message || /fetch/i.test(message)) {
    return 'We could not reach the salon system. Please check your connection and try again.';
  }
  return message;
}

export const getSettings = () =>
  must<Settings>(supabase().from('salon_settings').select('*').single());

export const getHours = () =>
  must<BusinessHours[]>(supabase().from('business_hours').select('*').order('weekday'));

export const getClosures = () =>
  must<Closure[]>(supabase().from('closures').select('*').order('day'));

export const getOffers = () =>
  must<Offer[]>(supabase().from('offers').select('*').order('starts_on', { ascending: false }));

export const getServices = () =>
  must<Service[]>(supabase().from('services').select('*').order('sort_order').order('name'));

export const getSlots = (serviceSlug: string, day: string) =>
  must<Slot[]>(
    supabase().rpc('get_available_slots', { p_service_slug: serviceSlug, p_day: day })
  );

export const book = (serviceSlug: string, startsAt: string, notes: string) =>
  must(
    supabase().rpc('book_appointment', {
      p_service_slug: serviceSlug,
      p_starts_at: startsAt,
      p_notes: notes,
    })
  );

export const reschedule = (id: string, startsAt: string) =>
  must(supabase().rpc('reschedule_appointment', { p_id: id, p_starts_at: startsAt }));

export const cancel = (id: string) => must(supabase().rpc('cancel_appointment', { p_id: id }));

const APPOINTMENT = 'id, starts_at, ends_at, status, price_cents, notes, service:services(slug, name)';

// Staff may read everyone's appointments, so their own dashboard filters by customer.
export const getMyAppointments = (userId: string) =>
  must(
    supabase()
      .from('appointments')
      .select(APPOINTMENT)
      .eq('customer_id', userId)
      .order('starts_at', { ascending: false })
      .limit(100)
      .returns<Appointment[]>()
  );

export const getStaffAppointments = (from: string, to: string) =>
  must(
    supabase()
      .from('appointments')
      .select(`${APPOINTMENT}, customer:profiles(full_name, email, phone)`)
      .gte('starts_at', from)
      .lt('starts_at', to)
      .order('starts_at')
      .returns<StaffAppointment[]>()
  );

export const setAppointmentStatus = (id: string, status: AppointmentStatus) =>
  must(supabase().rpc('admin_set_appointment_status', { p_id: id, p_status: status }));

export const getStats = () => must<Stats>(supabase().rpc('admin_stats'));

export const searchCustomers = (search: string) => {
  // These characters have a meaning in the filter syntax.
  const term = search.replace(/[%_,()"\\*]/g, ' ').trim();
  let query = supabase()
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (term) {
    query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  }
  return must<Customer[]>(query);
};

export const setUserRole = (id: string, role: Customer['role']) =>
  must(supabase().rpc('admin_set_user_role', { p_user: id, p_role: role }));
