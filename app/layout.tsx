import { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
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

/**
 * `modal` is the `@modal` slot: the travel gallery when `/photos` is opened
 * from the home page (see `app/@modal`), otherwise nothing.
 */
export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: ReactNode;
  modal: ReactNode;
}>) {
  return (
    <html lang="en" className={ppMori.variable}>
      <body>
        {children}
        {modal}
      </body>
    </html>
  );
}
