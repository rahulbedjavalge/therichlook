/**
 * Everything the salon will want to change lives in this file.
 *
 * SAMPLE CONTENT: services, prices, hours, address, phone and email below are
 * stand-ins until the real ones arrive. Set `isSample` to false once they are
 * replaced and the "sample" notes disappear from the site.
 */
export const isSample = true;

export const salon = {
  name: 'The Rich Look',
  fullName: 'The Rich Look Saloon',
  phone: '555 0142',
  phoneHref: 'tel:5550142',
  email: 'hello@example.com',
  address: ['Street address', 'City and postcode'],
};

export const currency = 'USD';

/** 24-hour local times. null means closed. Index matches Date.getDay(). */
export const openingHours: { day: string; open: string | null; close: string | null }[] = [
  { day: 'Sunday', open: null, close: null },
  { day: 'Monday', open: '10:00', close: '19:00' },
  { day: 'Tuesday', open: '10:00', close: '19:00' },
  { day: 'Wednesday', open: '10:00', close: '19:00' },
  { day: 'Thursday', open: '10:00', close: '20:00' },
  { day: 'Friday', open: '10:00', close: '20:00' },
  { day: 'Saturday', open: '09:00', close: '18:00' },
];

export type Category = 'hair' | 'colour' | 'nails' | 'skin';

export const categories: { id: Category; name: string; intro: string; image: string; alt: string }[] = [
  {
    id: 'hair',
    name: 'Cut and styling',
    intro: 'Every cut starts with a conversation about how you wear your hair on an ordinary day.',
    image: '/images/studies/bob.webp',
    alt: 'A sleek, dark, bluntly cut bob',
  },
  {
    id: 'colour',
    name: 'Colour',
    intro: 'Mixed for your skin tone and planned around how often you want to come back.',
    image: '/images/studies/copper.webp',
    alt: 'Long, glossy copper hair',
  },
  {
    id: 'nails',
    name: 'Nails',
    intro: 'Careful preparation, a clean shape and a finish that lasts.',
    image: '/images/studies/nails.webp',
    alt: 'Five nails in red, wine, pink, terracotta and near-black polish',
  },
  {
    id: 'skin',
    name: 'Skin and spa',
    intro: 'Unhurried treatments in a quiet room, chosen for your skin on the day.',
    image: '/images/studies/cream.webp',
    alt: 'A swirl of pale face cream',
  },
];

export interface Service {
  slug: string;
  name: string;
  category: Category;
  /** Whole units of `currency`. */
  price: number;
  currency: string;
  durationMinutes: number;
  description: string;
}

const service = (
  slug: string,
  name: string,
  category: Category,
  price: number,
  durationMinutes: number,
  description: string,
): Service => ({ slug, name, category, price, currency, durationMinutes, description });

export const services: Service[] = [
  service('haircut-styling', 'Haircut and styling', 'hair', 50, 60, 'Consultation, wash, cut and blow-dry.'),
  service('blow-dry', 'Blow-dry', 'hair', 35, 45, 'Wash and a smooth, full or waved finish.'),
  service('beard-trim', 'Cut and beard trim', 'hair', 45, 45, 'A tidy cut with the beard shaped to match.'),
  service('occasion-hair', 'Occasion hair', 'hair', 90, 75, 'An updo or set waves for a wedding or an evening out.'),
  service('gloss', 'Gloss and tone', 'colour', 60, 45, 'Refreshes faded colour and adds shine.'),
  service('full-colour', 'Full colour', 'colour', 110, 120, 'One rich shade from root to tip, finished with a blow-dry.'),
  service('balayage', 'Balayage', 'colour', 180, 180, 'Hand-painted light that grows out softly.'),
  service('manicure', 'Manicure', 'nails', 30, 45, 'Shape, cuticle care, hand massage and polish.'),
  service('nail-art', 'Nail art', 'nails', 40, 60, 'Your design, or one we draw with you.'),
  service('pedicure', 'Pedicure', 'nails', 45, 60, 'Soak, smooth, shape and polish.'),
  service('facial', 'Signature facial', 'skin', 75, 60, 'Cleanse, exfoliation, mask and massage.'),
  service('spa-massage', 'Spa and massage', 'skin', 80, 60, 'A full-body massage at the pressure you like.'),
];

export type LookKind = 'Colour' | 'Cut' | 'Styling' | 'Nails';

/**
 * The portfolio. To use a real photo, put it in public/images/portfolio,
 * point `image` at it and describe it in `alt`.
 */
export const looks: {
  slug: string;
  title: string;
  kind: LookKind;
  note: string;
  service: string;
  image: string;
  alt: string;
}[] = [
  { slug: 'honey-balayage', title: 'Honey balayage', kind: 'Colour', note: 'Dark at the root, warm gold through the ends.', service: 'balayage', image: '/images/studies/balayage.webp', alt: 'Loose waves fading from dark brown to honey blonde' },
  { slug: 'raven-waves', title: 'Raven waves', kind: 'Styling', note: 'Brushed out for a soft bend and a cool shine.', service: 'blow-dry', image: '/images/studies/raven.webp', alt: 'Long black waves against deep red' },
  { slug: 'copper-gloss', title: 'Copper gloss', kind: 'Colour', note: 'A single warm shade, sealed for shine.', service: 'full-colour', image: '/images/studies/copper.webp', alt: 'Long, glossy copper hair' },
  { slug: 'blunt-bob', title: 'Blunt bob', kind: 'Cut', note: 'One clean line, made to swing.', service: 'haircut-styling', image: '/images/studies/bob.webp', alt: 'A sleek, dark, bluntly cut bob' },
  { slug: 'rose-melt', title: 'Rose melt', kind: 'Colour', note: 'Berry at the top, blush at the tips.', service: 'balayage', image: '/images/studies/rose.webp', alt: 'Waves fading from berry to pale pink' },
  { slug: 'lacquer-set', title: 'Lacquer set', kind: 'Nails', note: 'Five high-shine shades, one almond shape.', service: 'nail-art', image: '/images/studies/nails.webp', alt: 'Five nails in red, wine, pink, terracotta and near-black polish' },
  { slug: 'chestnut-chignon', title: 'Chestnut chignon', kind: 'Styling', note: 'Coiled low and pinned to last the evening.', service: 'occasion-hair', image: '/images/studies/chignon.webp', alt: 'Chestnut hair coiled into a low bun' },
  { slug: 'pearl-blonde', title: 'Pearl blonde', kind: 'Colour', note: 'Pale and creamy, never brassy.', service: 'gloss', image: '/images/studies/platinum.webp', alt: 'Long pale blonde waves against dark plum' },
];

export const formatPrice = (price: number, code: string = currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(price);

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ');
};

export const bookingHref = (slug?: string) => (slug ? `/booking?service=${slug}` : '/booking');
