import { supabase } from './supabase';

export interface Category {
  slug: string;
  name: string;
  intro: string;
  image_url: string;
  sort_order: number;
  active: boolean;
}

export interface Service {
  id: string;
  slug: string;
  name: string;
  description: string;
  category_slug: string | null;
  audience: 'everyone' | 'women' | 'men';
  price_cents: number;
  price_from: boolean;
  duration_min: number;
  buffer_min: number;
  image_url: string;
  active: boolean;
  sort_order: number;
}

export interface Settings {
  timezone: string;
  currency: string;
  slot_step_min: number;
  min_notice_min: number;
  max_days_ahead: number;
  cancel_notice_hours: number;
  phone: string;
  email: string;
  address: string;
  policy: string;
  reminder_text: string;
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

export interface StaffMember {
  id: string;
  name: string;
  title: string;
  bio: string;
  photo_url: string;
  color: string;
  online: boolean;
  on_site: boolean;
  active: boolean;
  sort_order: number;
}

export interface StaffService {
  staff_id: string;
  service_id: string;
}

export type AppointmentStatus = 'booked' | 'arrived' | 'completed' | 'cancelled' | 'no_show';

export interface AppointmentItem {
  service_id: string | null;
  name: string;
  price_cents: number;
  duration_min: number;
  position: number;
}

export interface Appointment {
  id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  price_cents: number;
  notes: string;
  items: AppointmentItem[];
  staff: { id: string; name: string } | null;
}

export interface WaitlistEntry {
  id: string;
  day: string;
  wants: string;
  note: string;
}

export interface Slot {
  starts_at: string;
  price_cents: number;
}

/** An error the database reported, with its code. */
export class SalonError extends Error {
  constructor(message: string, readonly code: string) {
    super(message);
  }
}

/** Unwraps a Supabase answer, turning an error into an exception. */
export async function must<T>(
  query: PromiseLike<{ data: T | null; error: { message: string; code?: string } | null }>
): Promise<T> {
  const { data, error } = await query;
  if (error) throw new SalonError(error.message, error.code ?? '');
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

export const getServices = () =>
  must<Service[]>(supabase().from('services').select('*').order('sort_order').order('name'));

export const getCategories = () =>
  must<Category[]>(supabase().from('service_categories').select('*').order('sort_order').order('name'));

export const getStaff = () =>
  must<StaffMember[]>(supabase().from('staff_members').select('*').order('sort_order').order('name'));

export const getStaffServices = () => must<StaffService[]>(supabase().from('staff_services').select('*'));

export const getSlots = (serviceSlugs: string[], day: string, staffId: string | null) =>
  must<Slot[]>(
    supabase().rpc('get_available_slots', { p_service_slugs: serviceSlugs, p_day: day, p_staff: staffId })
  );

export const book = (serviceSlugs: string[], startsAt: string, staffId: string | null, notes: string) =>
  must(
    supabase().rpc('book_appointment', {
      p_service_slugs: serviceSlugs,
      p_starts_at: startsAt,
      p_staff: staffId,
      p_notes: notes,
    })
  );

export const joinWaitlist = (serviceSlugs: string[], day: string, note: string) =>
  must(supabase().rpc('join_waitlist', { p_service_slugs: serviceSlugs, p_day: day, p_note: note }));

export const getRescheduleSlots = (id: string, day: string) =>
  must<Slot[]>(supabase().rpc('get_reschedule_slots', { p_id: id, p_day: day }));

export const reschedule = (id: string, startsAt: string) =>
  must(supabase().rpc('reschedule_appointment', { p_id: id, p_starts_at: startsAt }));

export const cancel = (id: string) => must(supabase().rpc('cancel_appointment', { p_id: id }));

export const APPOINTMENT_FIELDS =
  'id, starts_at, ends_at, status, price_cents, notes, ' +
  'items:appointment_items(service_id, name, price_cents, duration_min, position), staff:staff_members(id, name)';

export const serviceNames = (appointment: { items: AppointmentItem[] }) =>
  [...appointment.items].sort((a, b) => a.position - b.position).map((i) => i.name).join(' + ') || 'Appointment';

// The owner may read everyone's visits, so this filters by the person logged in.
export const getMyAppointments = (userId: string) =>
  must(
    supabase()
      .from('appointments')
      .select(`${APPOINTMENT_FIELDS}, client:clients!inner(user_id)`)
      .eq('client.user_id', userId)
      .order('starts_at', { ascending: false })
      .limit(100)
      .returns<Appointment[]>()
  );

export const getMyWaitlist = (userId: string, today: string) =>
  must(
    supabase()
      .from('waitlist')
      .select('id, day, wants, note, client:clients!inner(user_id)')
      .eq('client.user_id', userId)
      .eq('done', false)
      .gte('day', today)
      .order('day')
      .returns<WaitlistEntry[]>()
  );
