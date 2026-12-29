import {
  APPOINTMENT_FIELDS, must, type Appointment, type AppointmentStatus, type WaitlistEntry,
} from './salon';
import { supabase } from './supabase';

export interface Client {
  id: string;
  full_name: string;
  email: string;
  phone: string;
}

export interface ClientSummary extends Client {
  has_account: boolean;
  created_at: string;
  alerts: string;
  birthday: string | null;
  online_blocked: boolean;
  visits: number;
  no_shows: number;
  last_visit: string | null;
  next_visit: string | null;
  spent_cents: number;
}

export interface ClientCard {
  birthday: string | null;
  alerts: string;
  preferences: string;
  online_blocked: boolean;
}

export type NoteKind = 'note' | 'formula' | 'patch_test';

export interface ClientNote {
  id: string;
  kind: NoteKind;
  body: string;
  created_at: string;
}

export interface Visit extends Appointment {
  staff_id: string | null;
  source: 'online' | 'salon';
  staff_chosen: boolean;
  reminded_at: string | null;
  client: (Client & { card: { alerts: string } | null }) | null;
  sales: { id: string; voided_at: string | null }[];
}

export interface VisitItem {
  service_id: string | null;
  name: string;
  price_cents: number;
  duration_min: number;
}

export interface StaffHours {
  staff_id: string;
  weekday: number;
  starts: string;
  ends: string;
}

export interface TimeOff {
  id: string;
  staff_id: string;
  starts_at: string;
  ends_at: string;
  reason: string;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  discount_percent: number;
  category_slug: string | null;
  starts_on: string;
  ends_on: string;
  active: boolean;
}

export interface Product {
  id: string;
  name: string;
  price_cents: number;
  cost_cents: number;
  stock: number;
  low_stock: number;
  active: boolean;
}

export type PayMethod = 'cash' | 'card' | 'transfer' | 'other';

export const PAY_METHODS: Record<PayMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  transfer: 'Bank transfer',
  other: 'Other',
};

export interface SaleLine {
  kind: 'service' | 'product';
  service_id: string | null;
  product_id: string | null;
  staff_id: string | null;
  name: string;
  unit_cents: number;
  quantity: number;
}

export interface Sale {
  id: string;
  created_at: string;
  voided_at: string | null;
  subtotal_cents: number;
  discount_cents: number;
  tip_cents: number;
  method: PayMethod;
  client: { id: string; full_name: string } | null;
  items: { name: string; quantity: number; unit_cents: number; staff: { name: string } | null }[];
}

export interface Expense {
  id: string;
  day: string;
  category: string;
  amount_cents: number;
  note: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  kind: string;
  note: string;
  image_url: string;
  alt: string;
  service_slug: string | null;
  sort_order: number;
  active: boolean;
}

export interface Report {
  revenue_cents: number;
  discount_cents: number;
  tips_cents: number;
  sales: number;
  expenses_cents: number;
  booked_minutes: number;
  open_minutes: number;
  visits: number;
  completed: number;
  cancelled: number;
  no_shows: number;
  online: number;
  new_clients: number;
  returning_clients: number;
  by_day: { day: string; cents: number }[];
  by_item: { kind: 'service' | 'product'; name: string; quantity: number; cents: number }[];
  by_staff: { name: string; sales: number; cents: number; commission_cents: number }[];
  by_method: { method: PayMethod; sales: number; cents: number }[];
  by_expense: { category: string; cents: number }[];
}

/** The code the database uses when a visit clashes with something but may be forced. */
export const CONFLICT = 'PT409';

const VISIT_FIELDS =
  `${APPOINTMENT_FIELDS}, staff_id, source, staff_chosen, reminded_at, ` +
  'client:clients(id, full_name, email, phone, card:client_cards(alerts)), sales(id, voided_at)';

export const getVisits = (from: string, to: string) =>
  must(
    supabase().from('appointments').select(VISIT_FIELDS)
      .lt('starts_at', to).gt('ends_at', from).order('starts_at').returns<Visit[]>()
  );

export const getClientVisits = (clientId: string) =>
  must(
    supabase().from('appointments').select(VISIT_FIELDS)
      .eq('client_id', clientId).order('starts_at', { ascending: false }).limit(200).returns<Visit[]>()
  );

export const isPaid = (visit: Visit) => visit.sales.some((s) => !s.voided_at);

export const saveVisit = (visit: {
  id: string | null;
  clientId: string | null;
  staffId: string | null;
  startsAt: string;
  items: VisitItem[];
  notes: string;
}, force: boolean) =>
  must<string>(
    supabase().rpc('admin_save_appointment', {
      p_id: visit.id,
      p_client: visit.clientId,
      p_staff: visit.staffId,
      p_starts_at: visit.startsAt,
      p_items: visit.items,
      p_notes: visit.notes,
      p_force: force,
    })
  );

export const moveVisit = (id: string, staffId: string | null, startsAt: string, force: boolean) =>
  must(
    supabase().rpc('admin_move_appointment', {
      p_id: id, p_staff: staffId, p_starts_at: startsAt, p_force: force,
    })
  );

export const setVisitStatus = (id: string, status: AppointmentStatus) =>
  must(supabase().rpc('admin_set_appointment_status', { p_id: id, p_status: status }));

export const markReminded = (id: string) => must(supabase().rpc('admin_mark_reminded', { p_id: id }));

export const checkout = (sale: {
  visitId: string | null;
  clientId: string | null;
  lines: SaleLine[];
  discountCents: number;
  tipCents: number;
  method: PayMethod;
}) =>
  must<string>(
    supabase().rpc('admin_checkout', {
      p_appointment: sale.visitId,
      p_client: sale.clientId,
      p_items: sale.lines,
      p_discount_cents: sale.discountCents,
      p_tip_cents: sale.tipCents,
      p_method: sale.method,
    })
  );

export const voidSale = (id: string) => must(supabase().rpc('admin_void_sale', { p_id: id }));

export const getSales = (from: string, to: string) =>
  must(
    supabase().from('sales')
      .select('*, client:clients(id, full_name), items:sale_items(name, quantity, unit_cents, staff:staff_members(name))')
      .gte('created_at', from).lt('created_at', to)
      .order('created_at', { ascending: false }).returns<Sale[]>()
  );

export const searchClients = (search: string) =>
  must<ClientSummary[]>(supabase().rpc('admin_clients', { p_search: search }));

export const getClient = async (id: string) => {
  const [client, card, notes, visits] = await Promise.all([
    must<Client & { user_id: string | null; created_at: string }>(supabase().from('clients').select('*').eq('id', id).single()),
    must<ClientCard | null>(supabase().from('client_cards').select('*').eq('client_id', id).maybeSingle()),
    must<ClientNote[]>(
      supabase().from('client_notes').select('*').eq('client_id', id).order('created_at', { ascending: false })
    ),
    getClientVisits(id),
  ]);
  return { client, card, notes, visits };
};

export const mergeClients = (keep: string, remove: string) =>
  must(supabase().rpc('admin_merge_clients', { p_keep: keep, p_remove: remove }));

export const deleteClient = (id: string) => must(supabase().rpc('admin_delete_client', { p_id: id }));

export const getStaffHours = () => must<StaffHours[]>(supabase().from('staff_hours').select('*'));

export const getTimeOff = (from: string, to: string) =>
  must<TimeOff[]>(
    supabase().from('time_off').select('*').lt('starts_at', to).gt('ends_at', from).order('starts_at')
  );

export const getWaitlist = (from: string) =>
  must(
    supabase().from('waitlist').select('id, day, wants, note, client:clients(id, full_name, email, phone)')
      .eq('done', false).gte('day', from).order('day').order('created_at')
      .returns<(WaitlistEntry & { client: Client })[]>()
  );

export const getOffers = () =>
  must<Offer[]>(supabase().from('offers').select('*').order('starts_on', { ascending: false }));

export const getProducts = () => must<Product[]>(supabase().from('products').select('*').order('name'));

export const getExpenses = (from: string, to: string) =>
  must<Expense[]>(
    supabase().from('expenses').select('*').gte('day', from).lte('day', to).order('day', { ascending: false })
  );

export const getPortfolio = () =>
  must<PortfolioItem[]>(supabase().from('portfolio_items').select('*').order('sort_order').order('created_at'));

export const getReport = (from: string, to: string) =>
  must<Report>(supabase().rpc('admin_report', { p_from: from, p_to: to }));

/** Uploads a photo and returns its public address. Large photos are made smaller first. */
export async function uploadImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This file could not be read as a picture. Please use a JPG, PNG or WebP file.');
  });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85));
  if (!blob) throw new Error('This picture could not be prepared. Please try another one.');
  const bucket = supabase().storage.from('images');
  // Browsers that cannot write WebP fall back to PNG, so the real type decides.
  const path = `${crypto.randomUUID()}.${blob.type.split('/')[1]}`;
  const { error } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}
