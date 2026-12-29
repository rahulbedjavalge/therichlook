/**
 * Starting content for the salon site.
 *
 * The live site reads services, prices, hours, contact details and the portfolio
 * from the salon's database (see lib/catalog.ts), where the owner edits them. The
 * values here seed that database and are shown when no database is connected.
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

export type Audience = 'everyone' | 'women' | 'men';

export interface Category {
  slug: string;
  name: string;
  intro: string;
  image: string;
}

export const categories: Category[] = [
  { slug: 'hair', name: 'Cuts and styling', intro: 'Every cut starts with a conversation about how you wear your hair on an ordinary day.', image: '/images/studies/bob.webp' },
  { slug: 'grooming', name: 'Beard and shave', intro: 'Clean lines, warm towels and a beard that suits your face.', image: '/images/studies/fade.webp' },
  { slug: 'colour', name: 'Colour', intro: 'Mixed for your skin tone and planned around how often you want to come back.', image: '/images/studies/copper.webp' },
  { slug: 'treatments', name: 'Hair treatments', intro: 'For hair that is dry, frizzy or tired, and for the scalp underneath it.', image: '/images/studies/serum.webp' },
  { slug: 'skin', name: 'Skin and massage', intro: 'Unhurried treatments, chosen for your skin on the day.', image: '/images/studies/cream.webp' },
  { slug: 'brows', name: 'Brows and waxing', intro: 'Quick, tidy and gentle, for any face and any gender.', image: '/images/studies/brow.webp' },
  { slug: 'nails', name: 'Hands and feet', intro: 'Careful preparation, a clean shape and a finish that lasts. Polish is optional.', image: '/images/studies/nails.webp' },
  { slug: 'makeup', name: 'Makeup and bridal', intro: 'Soft or bold, tested beforehand when the day matters.', image: '/images/studies/lipstick.webp' },
  { slug: 'packages', name: 'Packages', intro: 'Several services in one visit, for less than booking them one by one.', image: '/images/studies/ribbon.webp' },
];

export interface Service {
  slug: string;
  name: string;
  category: string;
  audience: Audience;
  /** Whole units of `currency`. 0 is shown as "Free". */
  price: number;
  /** The final price depends on length, thickness or design. */
  priceFrom: boolean;
  durationMinutes: number;
  description: string;
}

type Extra = { audience?: Audience; from?: boolean };

const group = (category: string, rows: [slug: string, name: string, price: number, minutes: number, description: string, extra?: Extra][]): Service[] =>
  rows.map(([slug, name, price, durationMinutes, description, extra]) => ({
    slug,
    name,
    category,
    audience: extra?.audience ?? 'everyone',
    price,
    priceFrom: extra?.from ?? false,
    durationMinutes,
    description,
  }));

const women: Extra = { audience: 'women' };
const men: Extra = { audience: 'men' };
const from: Extra = { from: true };

export const services: Service[] = [
  ...group('hair', [
    ['mens-cut', 'Men\u2019s haircut', 35, 45, 'Clipper, scissor or skin fade, with a wash and finish.', men],
    ['womens-cut', 'Women\u2019s cut and blow-dry', 60, 60, 'Consultation, wash, cut and finish.', women],
    ['kids-cut', 'Children\u2019s cut', 20, 30, 'For anyone aged 12 and under.'],
    ['blow-dry', 'Wash and blow-dry', 35, 45, 'A smooth, full or waved finish.'],
    ['fringe-trim', 'Fringe or neck tidy', 15, 15, 'Keeps a cut sharp between visits.'],
    ['occasion-hair', 'Occasion hair', 90, 75, 'An updo or set waves for a wedding or an evening out.', from],
  ]),
  ...group('grooming', [
    ['beard-shape', 'Beard trim and shape', 20, 20, 'Trimmed to length, with clean cheek and neck lines.', men],
    ['hot-towel-shave', 'Hot towel shave', 35, 30, 'Warm towels, a close shave and a cooling balm.', men],
    ['cut-and-beard', 'Haircut and beard', 50, 60, 'A cut with the beard shaped to match.', men],
    ['grey-blend', 'Beard or grey blending', 40, 45, 'Softens grey without an obvious line as it grows.', men],
  ]),
  ...group('colour', [
    ['root-touch-up', 'Root touch-up', 65, 90, 'Covers regrowth and matches your current shade.'],
    ['full-colour', 'Full colour', 110, 120, 'One rich shade from root to tip, finished with a blow-dry.', from],
    ['highlights', 'Highlights', 130, 150, 'Fine foils through the top or the whole head.', from],
    ['balayage', 'Balayage', 180, 180, 'Hand-painted light that grows out softly.', from],
    ['gloss', 'Gloss and tone', 60, 45, 'Refreshes faded colour and adds shine.'],
    ['patch-test', 'Colour patch test', 0, 15, 'A small allergy test, needed at least 48 hours before colour.'],
  ]),
  ...group('treatments', [
    ['deep-conditioning', 'Deep conditioning', 40, 30, 'A rich mask for dry or coloured hair.'],
    ['scalp-care', 'Scalp treatment', 45, 45, 'Exfoliation and massage for a dry or oily scalp.'],
    ['bond-repair', 'Bond repair', 50, 45, 'Strengthens hair after bleach or heat.'],
    ['keratin', 'Keratin smoothing', 200, 210, 'Reduces frizz for months. Not suitable during pregnancy.', from],
  ]),
  ...group('skin', [
    ['express-facial', 'Express facial', 45, 30, 'Cleanse, exfoliation and moisture on a lunch break.'],
    ['facial', 'Signature facial', 75, 60, 'Cleanse, exfoliation, mask and massage.'],
    ['head-shoulders-massage', 'Head, neck and shoulders', 40, 30, 'A seated massage for desk-tired muscles.'],
    ['spa-massage', 'Full-body massage', 80, 60, 'At the pressure you like.'],
  ]),
  ...group('brows', [
    ['threading', 'Brow shaping', 15, 15, 'Threaded, waxed or tweezed to suit your face.'],
    ['brow-tint', 'Brow tint', 20, 20, 'Adds depth to fair or greying brows.'],
    ['wax-face', 'Face waxing', 20, 20, 'Lip, chin, cheeks, nose or ears.', from],
    ['wax-body', 'Arm or leg waxing', 35, 45, 'Half or full, with a soothing finish.', from],
    ['wax-back-chest', 'Back or chest waxing', 45, 45, 'Shoulders included.', men],
  ]),
  ...group('nails', [
    ['manicure', 'Manicure', 30, 45, 'Shape, cuticle care and hand massage, with or without polish.'],
    ['gel-manicure', 'Gel manicure', 45, 60, 'A high-shine colour that stays put for longer.'],
    ['nail-art', 'Nail art', 40, 60, 'Your design, or one we draw with you.', from],
    ['pedicure', 'Pedicure', 45, 60, 'Soak, smooth and shape, with or without polish.'],
  ]),
  ...group('makeup', [
    ['event-makeup', 'Event makeup', 70, 60, 'From barely there to full evening.'],
    ['bridal-trial', 'Bridal trial', 120, 90, 'Hair and makeup, tested before the day.'],
    ['bridal', 'Bridal hair and makeup', 280, 180, 'The finished look on your wedding day.', from],
  ]),
  ...group('packages', [
    ['gentlemans-hour', 'Cut, shave and express facial', 99, 105, 'A sharp cut, a hot towel shave and thirty minutes for your skin.', men],
    ['full-refresh', 'Cut, gloss and manicure', 130, 150, 'New shape, fresh shine and tidy hands in one visit.', women],
    ['spa-afternoon', 'Massage, facial and pedicure', 175, 180, 'Three hours with nothing else to do.'],
    ['groom-day', 'Groom\u2019s package', 155, 180, 'Cut, hot towel shave, signature facial and manicure, before the wedding.', men],
  ]),
];

/** Shown on the home page, in this order. */
export const featuredServices = ['mens-cut', 'womens-cut', 'cut-and-beard', 'balayage', 'facial', 'gel-manicure', 'spa-afternoon'];

export interface Look {
  slug: string;
  title: string;
  /** Any word: the portfolio's filters are made from these. */
  kind: string;
  note: string;
  /** Slug of the service to book. Empty links to the booking page. */
  service: string;
  image: string;
  alt: string;
}

export const looks: Look[] = [
  { slug: 'honey-balayage', title: 'Honey balayage', kind: 'Colour', note: 'Dark at the root, warm gold through the ends.', service: 'balayage', image: '/images/studies/balayage.webp', alt: 'Loose waves fading from dark brown to honey blonde' },
  { slug: 'skin-fade', title: 'Skin fade', kind: 'Cuts', note: 'Full on top, melting to bare skin at the neck.', service: 'mens-cut', image: '/images/studies/fade.webp', alt: 'Close view of dark hair fading down to bare skin' },
  { slug: 'copper-gloss', title: 'Copper gloss', kind: 'Colour', note: 'A single warm shade, sealed for shine.', service: 'full-colour', image: '/images/studies/copper.webp', alt: 'Long, glossy copper hair' },
  { slug: 'blunt-bob', title: 'Blunt bob', kind: 'Cuts', note: 'One clean line, made to swing.', service: 'womens-cut', image: '/images/studies/bob.webp', alt: 'A sleek, dark, bluntly cut bob' },
  { slug: 'raven-waves', title: 'Raven waves', kind: 'Styling', note: 'Brushed out for a soft bend and a cool shine.', service: 'blow-dry', image: '/images/studies/raven.webp', alt: 'Long black waves against deep red' },
  { slug: 'silver-sweep', title: 'Silver sweep', kind: 'Styling', note: 'Natural grey, kept long and combed back.', service: 'mens-cut', image: '/images/studies/silver.webp', alt: 'Silver grey hair swept back in smooth sections' },
  { slug: 'chestnut-chignon', title: 'Chestnut chignon', kind: 'Styling', note: 'Coiled low and pinned to last the evening.', service: 'occasion-hair', image: '/images/studies/chignon.webp', alt: 'Chestnut hair coiled into a low bun' },
  { slug: 'lacquer-set', title: 'Lacquer set', kind: 'Nails', note: 'Five high-shine shades, one rounded shape.', service: 'nail-art', image: '/images/studies/nails.webp', alt: 'Five nails in red, wine, pink, terracotta and near-black polish' },
  { slug: 'feathered-brow', title: 'Feathered brow', kind: 'Brows', note: 'Shaped along its natural line.', service: 'threading', image: '/images/studies/brow.webp', alt: 'A dark, softly feathered eyebrow' },
  { slug: 'rose-melt', title: 'Rose melt', kind: 'Colour', note: 'Berry at the top, blush at the tips.', service: 'balayage', image: '/images/studies/rose.webp', alt: 'Waves fading from berry to pale pink' },
  { slug: 'pearl-blonde', title: 'Pearl blonde', kind: 'Colour', note: 'Pale and creamy, never brassy.', service: 'highlights', image: '/images/studies/platinum.webp', alt: 'Long pale blonde waves against dark plum' },
];

export const formatPrice = (price: number, code: string = currency) =>
  price === 0
    ? 'Free'
    : new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: code,
        minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
      }).format(price);

/** Price as visitors see it, such as "$35", "from $180" or "Free". */
export const priceLabel = (s: Pick<Service, 'price' | 'priceFrom'>, code: string) =>
  `${s.priceFrom && s.price > 0 ? 'from ' : ''}${formatPrice(s.price, code)}`;

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ');
};

export const bookingHref = (slug?: string) => (slug ? `/booking?service=${slug}` : '/booking');
