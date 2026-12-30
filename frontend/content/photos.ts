/**
 * Stock photos from Unsplash (free licence, https://unsplash.com/license).
 * They set the mood until the salon has its own photos. See public/images/README.md.
 */
const unsplash = (id: string, width = 1400) => `https://images.unsplash.com/photo-${id}?w=${width}&q=80&fm=jpg&fit=max`;

export interface StockPhoto {
  src: string;
  alt: string;
  by: string;
}
const photo = (id: string, by: string, alt: string, width?: number): StockPhoto => ({ src: unsplash(id, width), by, alt });

export const photos = {
  hero: photo('1793548410991-3a5500ca6f5d', 'Marcin Sajur', 'A woman in dark glasses and large hoops, her long auburn hair flying around her', 2600),
  copper: photo('1758798262064-8690e89d0b59', 'Gabriela', 'A woman with long, loose copper waves over one shoulder', 2200),
  knot: photo('1614020863825-28a0bb7e3c3c', 'jagadshd', 'Glossy auburn hair tied in a single knot with one loose curl'),
  braid: photo('1573516193421-e587039fb189', 'lucas mendes', 'Copper hair in a braid across the crown, with dried flowers'),
  sleek: photo('1630695300380-712176e33bbc', 'farida ganina', 'Long straight blonde hair with a loose plait down the back'),
  waves: photo('1714508814322-00f0c3f35b82', 'Seljan Salim', 'Black shoulder-length hair in soft, full waves'),
  bridal: photo('1549236177-f9b0031756eb', 'Angelo Pantazis', 'Long honey curls pinned back with a sprig of pearls'),
  crimson: photo('1514237246493-0c779b92e2fa', 'Med Badr Chemmaoui', 'Sleek crimson hair with a full fringe', 2000),
  beard: photo('1630827020718-3433092696e7', 'Ahmad Ebadi', 'A man in profile with a full, sharply shaped beard and swept-up hair'),
  quiff: photo('1618049049816-43a00d5b0c3d', 'Damian Barczak', 'A man with short sides and a textured quiff'),
  buzz: photo('1772442088712-df1780cbb709', 'GN Group', 'A close, even crop with a clean neckline, seen from behind'),
  flow: photo('1774294067490-b7e2a5964cf5', 'syahmi syahir', 'A man with mid-length black hair swept back'),
  curling: photo('1560869713-bf165a9cfac1', 'Baylee Gramling', 'A stylist curling long brown and blonde hair'),
  beardTrim: photo('1599011176306-4a96f1516d4d', 'Mr Shave', 'A barber trimming a beard with scissors'),
  rinse: photo('1793998370304-3308275bc99c', 'juan saav', 'Dark hair being rinsed at a basin'),
  massage: photo('1706795033728-9232ef548a16', 'Anna Keibalo', 'A face massage in a dark, quiet room'),
  brow: photo('1709477542170-f11ee7d471a0', 'LOLA AZIZADA', 'A fine brush at the edge of a shaped brow'),
  nails: photo('1748163432725-454f46f68340', 'photo koala', 'Two hands with glossy red nails'),
  makeup: photo('1646335940347-819e906aee46', 'Jonathan Borba', 'Eye makeup being brushed on, eyes closed'),
  spa: photo('1531299204812-e6d44d9a185c', 'Adrian Motroc', 'Resting in a towel beside a bowl of petals'),
};

/** Used for a group of services until the salon chooses its own picture. */
export const categoryPhotos: Record<string, StockPhoto> = {
  hair: photos.curling,
  grooming: photos.beardTrim,
  colour: photos.crimson,
  treatments: photos.rinse,
  skin: photos.massage,
  brows: photos.brow,
  nails: photos.nails,
  makeup: photos.makeup,
  packages: photos.spa,
};
