export type Block = { h: string } | { p: string } | { list: string[] };

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  image: string;
  alt: string;
  body: Block[];
}

/** Newest first. */
export const articles: Article[] = [
  {
    slug: 'beard-between-visits',
    title: 'Keep a beard tidy between visits',
    excerpt: 'Where to draw the neck line, how often to wash and what to leave to the barber.',
    category: 'Grooming',
    date: '2026-12-29',
    image: '/images/studies/fade.webp',
    alt: 'Close view of dark hair fading down to bare skin',
    body: [
      { p: 'A beard looks its best for a week or two after a shape-up. A few minutes at home stretches that much further.' },
      { h: 'Find the neck line' },
      { p: 'Look straight ahead and place two fingers above your Adam’s apple. Shave below that point and leave everything above it. Going higher makes the jaw look softer than it is.' },
      { h: 'Leave the cheeks alone' },
      { p: 'Only remove the stray hairs above your natural line. A cheek line cut too low takes weeks to grow back, so let the salon set it and simply follow it.' },
      { h: 'Wash, dry, comb, trim' },
      { list: ['Wash two or three times a week with a mild cleanser.', 'Pat dry, then work in a few drops of oil down to the skin.', 'Comb downward before trimming, and only trim a dry beard.', 'Start with a longer guard than you think you need.'] },
      { h: 'When to come in' },
      { p: 'Every three to four weeks suits most beards. Come sooner if you’re growing it longer, since that is when the shape is easiest to lose.' },
    ],
  },
  {
    slug: 'hair-trends-2026',
    title: 'Four hair trends worth trying',
    excerpt: 'Deeper balayage, the modern shag, peach tones and a proper fringe, with a note on who each one suits.',
    category: 'Trends',
    date: '2026-04-15',
    image: '/images/studies/balayage.webp',
    alt: 'Loose waves fading from dark brown to honey blonde',
    body: [
      { p: 'You don’t need a complete change to feel different. These four looks all scale up or down, so you can try a little before you commit.' },
      { h: 'Dimensional balayage' },
      { p: 'Think rich chocolate at the root with caramel ribbons and a few brighter pieces around the face. Because the root stays dark, it grows out softly and needs fewer visits than all-over lightening.' },
      { h: 'The modern shag' },
      { p: 'The layered cut of the 1970s is back with softer edges. The layers add movement to straight hair and take weight out of thick or curly hair.' },
      { h: 'Peach tones' },
      { p: 'A peach gloss over blonde or light brown hair gives a warm, gentle colour. It fades within weeks, which makes it an easy one to test.' },
      { h: 'A statement fringe' },
      { p: 'Full or swept to the side, a fringe changes the whole face. Expect to style it daily and trim it often. If you’re unsure, start long and go shorter at the next visit.' },
    ],
  },
  {
    slug: 'healthy-hair-basics',
    title: 'How to look after your hair between visits',
    excerpt: 'What hair is made of, why it gets damaged and the handful of habits that make the most difference.',
    category: 'Hair care',
    date: '2026-04-12',
    image: '/images/studies/copper.webp',
    alt: 'Long, glossy copper hair',
    body: [
      { p: 'Good hair care is mostly a few small habits. It helps to know what you’re protecting.' },
      { h: 'What hair is made of' },
      { p: 'Each strand has an outer layer of overlapping scales, the cuticle, around a core of protein called the cortex. Some strands also have a soft centre, the medulla. When the cuticle lies flat, hair feels smooth and reflects light.' },
      { h: 'Where damage comes from' },
      { p: 'Heat, bleach, rough brushing and sun all lift or chip the cuticle. Hair can’t repair itself once it has grown, so protecting it matters more than fixing it.' },
      { h: 'Habits that help' },
      { list: ['Put conditioner on the lengths and ends, not the scalp.', 'Use a heat protectant before any hot tool.', 'Detangle from the ends upward, with a wide comb if hair is wet.', 'Let hair dry partly in the air before you blow-dry.', 'Trim when the ends start to split, before the split travels.'] },
    ],
  },
  {
    slug: 'facial-at-home',
    title: 'A simple facial to do at home',
    excerpt: 'Twenty quiet minutes, four steps and nothing complicated.',
    category: 'Skin',
    date: '2026-04-10',
    image: '/images/studies/cream.webp',
    alt: 'A swirl of pale face cream',
    body: [
      { p: 'You can do this with products you already own. If your skin is sensitive, test anything new on your inner arm first.' },
      { h: 'Cleanse' },
      { p: 'Massage a gentle cleanser over damp skin for a minute, then rinse with lukewarm water. Hot water dries the skin out.' },
      { h: 'Exfoliate lightly' },
      { p: 'Use one mild exfoliant and very little pressure. Once a week is plenty for most people. Skip this step if your skin is irritated.' },
      { h: 'Mask' },
      { p: 'Choose clay for oily skin or a cream mask for dry skin. Take a clay mask off before it dries completely.' },
      { h: 'Moisturise' },
      { p: 'Press moisturiser into slightly damp skin, then leave your face alone for the evening. In the morning, finish with sunscreen.' },
    ],
  },
  {
    slug: 'choosing-nail-colour',
    title: 'How to choose a nail colour you’ll keep',
    excerpt: 'Undertone, length and occasion: three quick questions that narrow down a wall of polish.',
    category: 'Nails',
    date: '2026-04-08',
    image: '/images/studies/nails.webp',
    alt: 'Five nails in red, wine, pink, terracotta and near-black polish',
    body: [
      { p: 'Any colour is allowed. If you’re stuck in front of the shelf, these questions will get you to a shortlist.' },
      { h: 'Is your skin warm or cool?' },
      { p: 'Warm skin tends to suit coral, terracotta and tomato red. Cool skin tends to suit berry, blue-based red and soft pink. If both look right on you, you’re probably neutral.' },
      { h: 'How long are your nails?' },
      { p: 'Dark shades look crisp on short, neat nails. Pale, sheer shades make nails look longer and hide chips better.' },
      { h: 'What are the next two weeks like?' },
      { p: 'Choose a shade that works with what you’ll be wearing. For a wedding or a trip, bring a photo of the outfit and we’ll match it.' },
    ],
  },
];

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
