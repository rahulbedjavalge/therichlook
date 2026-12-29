'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/contexts/auth';

const nav = [
  { href: '/services', label: 'Services' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Journal' },
  { href: '/contact', label: 'Contact' },
];

/** `overlay` sits on top of a dark hero picture; the default is a solid white bar. */
export default function Header({ overlay = false }: { overlay?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const signOut = async () => {
    setOpen(false);
    try {
      await logout();
    } finally {
      router.push('/');
    }
  };

  const account = user
    ? [
        ...(user.role === 'admin' ? [{ href: '/admin', label: 'Salon admin' }] : []),
        { href: '/dashboard', label: 'My bookings' },
      ]
    : [{ href: '/login', label: 'Log in' }];

  const dark = overlay && !open;
  const current = (href: string) => pathname === href || pathname?.startsWith(`${href}/`);
  const item = (href: string) =>
    `inline-flex min-h-[44px] items-center whitespace-nowrap underline-offset-8 hover:underline ${current(href) ? 'underline' : ''}`;

  return (
    <header
      className={`${overlay ? 'absolute inset-x-0 top-0' : 'sticky top-0 border-b border-line bg-white'} z-40 ${
        dark ? 'on-dark text-white' : 'text-plum'
      }`}
    >
      <a href="#main" className="sr-only z-50 bg-white px-4 py-3 text-plum focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <Link href="/" className="whitespace-nowrap font-display text-[1.6rem] leading-none tracking-[-0.01em]">
          The Rich Look
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={item(n.href)} aria-current={current(n.href) ? 'page' : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          {!loading &&
            account.map((n) => (
              <Link key={n.href} href={n.href} className={item(n.href)} aria-current={current(n.href) ? 'page' : undefined}>
                {n.label}
              </Link>
            ))}
          {!loading && user && (
            <button type="button" onClick={signOut} className={item('#')}>
              Log out
            </button>
          )}
          <Link href="/booking" className={dark ? 'btn-light' : 'btn-primary'}>
            Book
          </Link>
        </div>

        <button
          type="button"
          className="-mr-3 inline-flex h-12 w-12 items-center justify-center lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-0 -z-10 h-[100dvh] overflow-y-auto bg-white pb-8 pt-24 lg:hidden">
          <nav aria-label="Mobile" className="wrap flex min-h-full flex-col">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="border-b border-line py-4 font-display text-3xl">
                {n.label}
              </Link>
            ))}
            <div className="mt-6 flex flex-wrap gap-x-8">
              {account.map((n) => (
                <Link key={n.href} href={n.href} className={item(n.href)}>
                  {n.label}
                </Link>
              ))}
              {user && (
                <button type="button" onClick={signOut} className={item('#')}>
                  Log out
                </button>
              )}
            </div>
            <Link href="/booking" className="btn-primary mt-auto w-full">
              Book an appointment
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
