import { IconShip } from '@tabler/icons-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { WaveFooter } from '@/components/wave-footer/wave-footer';

export const metadata: Metadata = {
  title: 'Page not found · Danyil Butov',
};

/**
 * The 404 page, for any URL the site doesn't have. One screen, laid out like
 * the home page: a line in the middle and the sea along the bottom.
 *
 * Next sends this file with every page, so it stays a Server Component; the
 * wave is the only client part, and the home page loads it anyway.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-page text-neutral-900 [--wave-height:clamp(140px,22vh,230px)] dark:text-neutral-100">
      <main className="flex flex-1 flex-col items-center justify-center bg-page px-6 py-16 text-center">
        <h1 className="text-balance text-2xl font-semibold tracking-tight">
          Looks like you drifted off course
        </h1>
        <Link
          href="/"
          className="group mt-3 inline-flex items-center gap-1.5 rounded-sm px-1 text-[14px] leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {/* The ship faces the words; on hover it sails forward a touch. */}
          <IconShip
            aria-hidden
            size={16}
            stroke={1.5}
            className="shrink-0 text-neutral-400 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none dark:text-neutral-500"
          />
          <span className="underline decoration-neutral-300 underline-offset-[3px] transition-colors group-hover:decoration-neutral-500 dark:decoration-neutral-600 dark:group-hover:decoration-neutral-400">
            Sail back home
          </span>
        </Link>
      </main>

      <WaveFooter className="h-[var(--wave-height)]" />
    </div>
  );
}
