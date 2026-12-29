'use client';

import { createContext, useContext } from 'react';
import type { SalonInfo } from '@/lib/catalog';

const Context = createContext<SalonInfo | null>(null);

/** Gives every page the salon's contact details and hours. Set once in the root layout. */
export function SalonInfoProvider({ value, children }: { value: SalonInfo; children: React.ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSalonInfo() {
  const info = useContext(Context);
  if (!info) throw new Error('useSalonInfo must be used within SalonInfoProvider');
  return info;
}

/** Address, phone and email, leaving out whatever the owner has not filled in. */
export function Contact({ linkClassName = 'link', email: showEmail = true }: { linkClassName?: string; email?: boolean }) {
  const { address, phone, email } = useSalonInfo();
  return (
    <>
      {address.map((l) => (
        <p key={l}>{l}</p>
      ))}
      {phone && (
        <a className={`${linkClassName} mt-3 block w-fit py-1`} href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          {phone}
        </a>
      )}
      {showEmail && email && (
        <a className={`${linkClassName} block w-fit break-all py-1`} href={`mailto:${email}`}>
          {email}
        </a>
      )}
    </>
  );
}
