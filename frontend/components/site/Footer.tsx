import Link from 'next/link';
import Hours from './Hours';
import { isSample, salon } from '@/content/site';

const links = [
  ['/services', 'Services'],
  ['/portfolio', 'Portfolio'],
  ['/about', 'About'],
  ['/blog', 'Journal'],
  ['/contact', 'Contact'],
  ['/dashboard', 'My bookings'],
];

export default function Footer() {
  return (
    <footer className="on-dark bg-plum text-powder">
      <div className="wrap grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.5fr_1fr]">
        <div>
          <p className="font-display text-4xl leading-none text-white">The Rich Look</p>
          <Link href="/booking" className="btn-light mt-8">
            Book an appointment
          </Link>
        </div>
        <address className="not-italic">
          <h2 className="mb-3 font-sans font-medium text-white">Visit</h2>
          {salon.address.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <a className="mt-3 block w-fit py-1 hover:underline" href={salon.phoneHref}>
            {salon.phone}
          </a>
          <a className="block w-fit py-1 hover:underline" href={`mailto:${salon.email}`}>
            {salon.email}
          </a>
        </address>
        <div>
          <h2 className="mb-3 font-sans font-medium text-white">Hours</h2>
          <Hours />
        </div>
        <nav aria-label="Footer">
          <h2 className="mb-3 font-sans font-medium text-white">Explore</h2>
          <ul>
            {links.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="block w-fit py-1 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="wrap flex flex-col gap-2 border-t border-white/15 py-6 text-sm sm:flex-row sm:justify-between">
        <p>&copy; {new Date().getFullYear()} {salon.fullName}</p>
        {isSample && <p>Preview site: prices, hours and contact details are samples.</p>}
      </div>
    </footer>
  );
}
