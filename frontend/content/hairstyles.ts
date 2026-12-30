import type { Audience } from './site';
import { photos, type StockPhoto } from './photos';

/** The hairstyles shown on the home page. Ideas to ask for, not photos of the salon's own clients. */
export interface Hairstyle {
  name: string;
  note: string;
  audience: Exclude<Audience, 'everyone'>;
  /** Slug of the service to book for it. */
  service: string;
  photo: StockPhoto;
}

export const hairstyles: Hairstyle[] = [
  { name: 'Soft knot', note: 'Half up, one loose curl', audience: 'women', service: 'occasion-hair', photo: photos.knot },
  { name: 'Textured quiff', note: 'Short sides, height on top', audience: 'men', service: 'mens-cut', photo: photos.quiff },
  { name: 'Midnight waves', note: 'Full, glossy, shoulder length', audience: 'women', service: 'blow-dry', photo: photos.waves },
  { name: 'Shaped beard', note: 'Full, with a clean cheek line', audience: 'men', service: 'cut-and-beard', photo: photos.beard },
  { name: 'Crown braid', note: 'Rich copper, woven back', audience: 'women', service: 'full-colour', photo: photos.braid },
  { name: 'Long blonde', note: 'Straight, with a blunt edge', audience: 'women', service: 'highlights', photo: photos.sleek },
  { name: 'Close crop', note: 'Even all over, neat at the neck', audience: 'men', service: 'mens-cut', photo: photos.buzz },
  { name: 'Bridal curls', note: 'Pinned back with pearls', audience: 'women', service: 'bridal', photo: photos.bridal },
  { name: 'Swept back', note: 'Longer, loose and easy', audience: 'men', service: 'mens-cut', photo: photos.flow },
  { name: 'Crimson fringe', note: 'One bold, even shade', audience: 'women', service: 'full-colour', photo: photos.crimson },
];
