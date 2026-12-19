import { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { VT323 } from 'next/font/google';
import localFont from 'next/font/local';

import './globals.css';

const ppMori = localFont({
  src: [
    {
      path: './fonts/pp-mori-regular.otf',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/pp-mori-semibold.otf',
      weight: '600',
      style: 'normal',
    },
  ],
  display: 'swap',
  fallback: [
    'SF Pro Text',
    'SF Pro Icons',
    'Helvetica Neue',
    'Helvetica',
    'Arial',
    'sans-serif',
  ],
  variable: '--font-pp-mori',
});

/**
 * A pixel face for a few signature pieces of text, to match the pixel-art
 * wave. VT323 recreates a DEC terminal's glowing dots, so its pixels are
 * softly bevelled rather than hard squares. It runs small for its size, so
 * use it at 20px: `font-pixel text-xl leading-5`. It has one weight, 400.
 */
const vt323 = VT323({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-pixel',
});

export const metadata: Metadata = {
  title: 'Danyil Butov',
  description:
    'Software engineer building web applications people genuinely enjoy using, and lately going deeper into distributed systems and infrastructure.',
};

/**
 * The browser's bar matches the page in either theme, and `colorScheme`
 * lets built-in parts like scrollbars follow the system theme too.
 */
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f0f' },
  ],
  colorScheme: 'light dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${ppMori.variable} ${vt323.variable}`}>
      <body>{children}</body>
    </html>
  );
}
