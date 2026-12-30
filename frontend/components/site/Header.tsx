'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import OriginMenu from '@/components/motion/OriginMenu';
import { useAuth } from '@/contexts/auth';

const nav = [
  { href: '/services', label: 'Services' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Journal' },
  { href: '/contact', label: 'Contact' },
];

/** `overlay` sits on top of a dark hero picture and turns white on scrolling; the default is a solid white bar. */
export default function Header({ overlay = false }: { overlay?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!overlay) return;
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [overlay]);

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

  const dark = overlay && !open && !scrolled;
  const current = (href: string) => pathname === href || pathname?.startsWith(`${href}/`);
  const item = (href: string) =>
    `inline-flex min-h-[44px] items-center whitespace-nowrap underline-offset-8 hover:underline ${current(href) ? 'underline' : ''}`;

  return (
    <header
      className={`${overlay ? 'fixed inset-x-0' : 'sticky'} top-0 z-40 border-b transition-[background-color,border-color,color] duration-500 ${
        dark ? 'on-dark border-transparent bg-transparent text-white' : 'border-line bg-white text-plum'
      }`}
    >
      <a href="#main" className="sr-only z-50 bg-white px-4 py-3 text-plum focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      <div className="wrap relative z-10 flex h-20 items-center justify-between gap-6">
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
          {!loading && !user && (
            <Link href="/login" className={item('/login')} aria-current={current('/login') ? 'page' : undefined}>
              Log in
            </Link>
          )}
          {!loading && user && (
            <OriginMenu
              buttonClassName="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap"
              button={
                <>
                  <span className="max-w-[9rem] truncate">{user.name || 'Your account'}</span>
                  <ChevronDown aria-hidden size={16} />
                </>
              }
            >
              {account.map((n) => (
                <Link key={n.href} href={n.href} className="flex min-h-[44px] items-center px-5 hover:bg-powder">
                  {n.label}
                </Link>
              ))}
              <button type="button" onClick={signOut} className="flex min-h-[44px] w-full items-center px-5 text-left hover:bg-powder">
                Log out
              </button>
            </OriginMenu>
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
        <div id="mobile-menu" className="menu-sheet absolute inset-x-0 top-0 h-[100dvh] overflow-y-auto bg-white pb-8 pt-24 lg:hidden">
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
