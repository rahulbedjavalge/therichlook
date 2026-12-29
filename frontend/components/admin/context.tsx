'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useLoad } from '@/hooks/useLoad';
import { dayIn, money } from '@/lib/format';
import { getStaffHours, type StaffHours } from '@/lib/admin';
import {
  getCategories, getClosures, getHours, getServices, getSettings, getStaff, getStaffServices,
  type BusinessHours, type Category, type Closure, type Service, type Settings, type StaffMember, type StaffService,
} from '@/lib/salon';

interface Salon {
  settings: Settings;
  hours: BusinessHours[];
  closures: Closure[];
  services: Service[];
  categories: Category[];
  staff: StaffMember[];
  staffHours: StaffHours[];
  staffServices: StaffService[];
}

interface AdminContextType extends Salon {
  today: string;
  price: (cents: number) => string;
  /** Loads the salon's setup again after a change to it. */
  reload: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export function AdminProvider({ loading, children }: {
  loading: (error: string) => ReactNode;
  children: ReactNode;
}) {
  const { data, error, reload } = useLoad<Salon>(async () => {
    const [settings, hours, closures, services, categories, staff, staffHours, staffServices] = await Promise.all([
      getSettings(), getHours(), getClosures(), getServices(), getCategories(), getStaff(), getStaffHours(),
      getStaffServices(),
    ]);
    return { settings, hours, closures, services, categories, staff, staffHours, staffServices };
  });

  const value = useMemo(
    () =>
      data && {
        ...data,
        today: dayIn(new Date(), data.settings.timezone),
        price: (cents: number) => money(cents, data.settings.currency),
        reload,
      },
    [data, reload]
  );

  if (!value) return <>{loading(error)}</>;
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useSalon() {
  const context = useContext(AdminContext);
  if (!context) throw new Error('useSalon must be used within AdminProvider');
  return context;
}
