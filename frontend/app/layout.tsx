import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Hanken_Grotesk } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/auth';

const display = Bodoni_Moda({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const sans = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'The Rich Look Saloon | Hair, colour, nails and skin', template: '%s | The Rich Look' },
  description:
    'Hair, colour, nails and skin at The Rich Look Saloon. See our services and prices, look through the portfolio and book online.',
};

export const viewport: Viewport = { themeColor: '#24101b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
