import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Hanken_Grotesk } from 'next/font/google';
import './globals.css';
import './motion.css';
import { AuthProvider } from '@/contexts/auth';
import { SalonInfoProvider } from '@/components/site/SalonInfo';
import { getSalonInfo } from '@/lib/catalog';

const display = Bodoni_Moda({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const sans = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'The Rich Look Saloon | Unisex hair, beard and beauty salon', template: '%s | The Rich Look' },
  description:
    'A unisex salon for hair, beards, colour, skin, nails and bridal. See our services and prices, look through the portfolio and book online.',
};

export const viewport: Viewport = { themeColor: '#24101b' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const info = await getSalonInfo();
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="antialiased">
        <SalonInfoProvider value={info}>
          <AuthProvider>{children}</AuthProvider>
        </SalonInfoProvider>
      </body>
    </html>
  );
}
