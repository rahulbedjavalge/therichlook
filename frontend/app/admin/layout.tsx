'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3, CalendarDays, Home, Image as ImageIcon, Menu, Package, Percent, Receipt, Scissors, Settings, Users, UserSquare2, Wallet, X,
} from 'lucide-react';
import { AdminProvider } from '@/components/admin/context';
import { LoadingRows, Notice } from '@/components/admin/ui';
import { useAuth } from '@/contexts/auth';
import { useAdminGuard } from '@/hooks/useAuthGuard';

const SECTIONS = [
  { title: 'Every day', links: [
    { href: '/admin', label: 'Today', icon: Home },
    { href: '/admin/calendar', label: 'Calendar', icon: CalendarDays },
    { href: '/admin/clients', label: 'Clients', icon: Users },
    { href: '/admin/sales', label: 'Sales', icon: Receipt },
  ] },
  { title: 'Your salon', links: [
    { href: '/admin/services', label: 'Services', icon: Scissors },
    { href: '/admin/team', label: 'Team', icon: UserSquare2 },
    { href: '/admin/products', label: 'Products', icon: Package },
    { href: '/admin/offers', label: 'Offers', icon: Percent },
    { href: '/admin/gallery', label: 'Gallery', icon: ImageIcon },
  ] },
  { title: 'Business', links: [
    { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { href: '/admin/expenses', label: 'Expenses', icon: Wallet },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
  ] },
];

const Wait = ({ error }: { error?: string }) => (
  <div className="flex min-h-screen items-center justify-center p-6">
    {error ? <Notice>{error}</Notice> : <p role="status" className="text-mute">Loading…</p>}
  </div>
);

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = useAdminGuard();
  const { logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  if (!user) return <Wait />;

  return (
    <div className="min-h-screen bg-powder-light lg:flex">
      <a href="#main" className="sr-only z-50 bg-white px-4 py-3 focus:not-sr-only focus:absolute">Skip to content</a>
      <header className="on-dark sticky top-0 z-30 flex items-center justify-between bg-plum px-5 py-2 text-white lg:hidden">
        <Link href="/admin" className="font-display text-xl">The Rich Look</Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
          className="-mr-3 inline-flex h-12 w-12 items-center justify-center"
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </header>

      <div
        id="admin-menu"
        className={`on-dark ${open ? 'flex' : 'hidden'} fixed inset-x-0 bottom-0 top-16 z-20 flex-col overflow-y-auto bg-plum px-3 pb-6 text-white lg:sticky lg:bottom-auto lg:top-0 lg:flex lg:h-screen lg:w-56 lg:shrink-0`}
      >
        <Link href="/admin" className="hidden px-3 py-6 font-display text-2xl lg:block">The Rich Look</Link>
        <nav aria-label="Salon admin" className="space-y-5">
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="px-3 pb-1 text-sm text-white/60">{section.title}</p>
              {section.links.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={pathname === href ? 'page' : undefined}
                  className={`flex min-h-[40px] items-center gap-3 px-3 ${pathname === href ? 'bg-white text-plum' : 'hover:bg-plum-light'}`}
                >
                  <Icon aria-hidden size={18} /> {label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto space-y-1 px-3 pt-8 text-sm">
          <Link href="/" className="block py-1.5 hover:underline">See the website</Link>
          <button type="button" onClick={logout} className="block py-1.5 hover:underline">Log out</button>
        </div>
      </div>

      <main id="main" className="min-w-0 flex-1 space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        <AdminProvider loading={(error) => (error ? <Wait error={error} /> : <LoadingRows />)}>{children}</AdminProvider>
      </main>
    </div>
  );
}
