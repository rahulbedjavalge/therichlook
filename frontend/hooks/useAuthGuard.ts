'use client';

import { useAuth } from '@/contexts/auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function useAuthGuard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [user, loading, router, pathname]);

  return { user, loading };
}

// The database enforces staff access. This only keeps others off the page.
export function useAdminGuard() {
  const { user, loading } = useAuthGuard();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  return { user: user?.role === 'admin' ? user : null, loading };
}
