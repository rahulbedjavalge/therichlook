import { categoryPhotos } from '@/content/photos';
import * as sample from '@/content/site';
import type { Audience, Category, Look, Service } from '@/content/site';

/**
 * What the public pages show. The owner edits it on the staff page; it is read
 * here on the server and refreshed about once a minute.
 *
 * Reads go to Supabase's REST address with the public key, so they only ever see
 * rows that visitors may see. Without a database, or before a table exists, the
 * sample content is used instead.
 */
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const REFRESH_SECONDS = 60;

type Row = Record<string, any>;

/** Rows of a table, or null when there is no database or no such table yet. */
async function rows(table: string, query: string): Promise<Row[] | null> {
  if (!base || !key) return null;
  try {
    const res = await fetch(`${base}/rest/v1/${table}?${query}`, {
      headers: { apikey: key },
      next: { revalidate: REFRESH_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    // An unknown table (404) or column (400) means the database is older than this page.
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error(`${table}: ${res.status}`);
    return await res.json();
  } catch (error) {
    // A build must not fail because the database is briefly away. Once the site is
    // running, throwing keeps the last good page instead of showing sample prices.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      console.warn(`Using sample content for ${table}:`, error);
      return null;
    }
    throw error;
  }
}

const image = (url: unknown, fallback: string) => {
  const s = typeof url === 'string' ? url.trim() : '';
  return s.startsWith('/') || s.startsWith('https://') ? s : fallback;
};

const BLANK_IMAGE = '/images/studies/ribbon.webp';

/** A stock photo takes the place of a stand-in illustration. A picture the owner chose always wins. */
const withPhoto = (c: Category): Category =>
  c.image.startsWith('/images/studies/') && categoryPhotos[c.slug] ? { ...c, image: categoryPhotos[c.slug].src } : c;

export interface Menu {
  categories: (Category & { services: Service[] })[];
  currency: string;
  /** True while the menu is still the sample one. */
  isSample: boolean;
}

export async function getMenu(): Promise<Menu> {
  const [serviceRows, categoryRows, settings] = await Promise.all([
    rows('services', 'select=*&active=is.true&category_slug=not.is.null&order=sort_order,name'),
    rows('service_categories', 'select=*&active=is.true&order=sort_order,name'),
    rows('salon_settings', 'select=*'),
  ]);

  const group = (categories: Category[], services: Service[]) =>
    categories
      .map((c) => ({ ...withPhoto(c), services: services.filter((s) => s.category === c.slug) }))
      .filter((c) => c.services.length > 0);

  if (!serviceRows || !categoryRows) {
    return { categories: group(sample.categories, sample.services), currency: sample.currency, isSample: sample.isSample };
  }

  const categories = categoryRows.map((c) => ({
    slug: c.slug,
    name: c.name,
    intro: c.intro ?? '',
    image: image(c.image_url, sample.categories.find((x) => x.slug === c.slug)?.image ?? BLANK_IMAGE),
  }));
  const services = serviceRows.map((s) => ({
    slug: s.slug,
    name: s.name,
    category: s.category_slug,
    audience: (['women', 'men'].includes(s.audience) ? s.audience : 'everyone') as Audience,
    price: s.price_cents / 100,
    priceFrom: Boolean(s.price_from),
    durationMinutes: s.duration_min,
    description: s.description ?? '',
  }));
  const unchanged = services.every((s) => sample.services.some((x) => x.slug === s.slug && x.price === s.price));
  return {
    categories: group(categories, services),
    currency: settings?.[0]?.currency ?? sample.currency,
    isSample: sample.isSample && unchanged,
  };
}

export async function getLooks(): Promise<{ looks: Look[]; isSample: boolean }> {
  const data = await rows('portfolio_items', 'select=*&active=is.true&order=sort_order,title');
  if (!data) return { looks: sample.looks, isSample: sample.isSample };
  const looks = data
    .filter((l) => image(l.image_url, ''))
    .map((l) => ({
      slug: String(l.id),
      title: l.title,
      kind: l.kind ?? '',
      note: l.note ?? '',
      service: l.service_slug ?? '',
      image: image(l.image_url, ''),
      alt: l.alt || l.title,
    }));
  return { looks, isSample: looks.some((l) => l.image.startsWith('/images/studies/')) };
}

export interface TeamMember {
  id: string;
  name: string;
  title: string;
  bio: string;
  photo: string;
}

/** Empty until the owner adds people. */
export async function getTeam(): Promise<TeamMember[]> {
  const data = await rows('staff_members', 'select=*&active=is.true&on_site=is.true&order=sort_order,name');
  return (data ?? []).map((m) => ({
    id: String(m.id),
    name: m.name,
    title: m.title ?? '',
    bio: m.bio ?? '',
    photo: image(m.photo_url, ''),
  }));
}

export interface SalonInfo {
  phone: string;
  email: string;
  address: string[];
  hours: { day: string; open: string | null; close: string | null }[];
  /** True while the contact details are still the sample ones. */
  isSample: boolean;
}

export async function getSalonInfo(): Promise<SalonInfo> {
  const [settingsRows, hourRows] = await Promise.all([
    rows('salon_settings', 'select=*'),
    rows('business_hours', 'select=*&order=weekday'),
  ]);
  const s = settingsRows?.[0];
  const filled = Boolean(s?.phone || s?.email || s?.address);
  const contact = filled
    ? {
        phone: s!.phone ?? '',
        email: s!.email ?? '',
        address: String(s!.address ?? '').split('\n').map((l) => l.trim()).filter(Boolean),
      }
    : { phone: sample.salon.phone, email: sample.salon.email, address: sample.salon.address };
  const hours = hourRows?.length
    ? sample.openingHours.map(({ day }, weekday) => {
        const h = hourRows.find((r) => r.weekday === weekday);
        const open = h && !h.closed;
        return { day, open: open ? h.opens.slice(0, 5) : null, close: open ? h.closes.slice(0, 5) : null };
      })
    : sample.openingHours;
  return { ...contact, hours, isSample: sample.isSample && !filled };
}
