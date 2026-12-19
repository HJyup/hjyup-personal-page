'use client';

import { type ReactNode, useEffect, useState } from 'react';

/**
 * How far the page scrolls, in CSS px, before content starts passing under
 * the icons on a phone: about where the intro text first reaches them.
 */
const SHOW_BAR_AFTER = 24;

/**
 * The profile icons, pinned to the window's top right so they stay while the
 * page scrolls: level with the name on load and lined up with the right edge
 * of the page's padding.
 *
 * On phones a frosted bar in the page colour fades in behind them once the
 * page has scrolled far enough for content to pass underneath, so they don't
 * float loose over it, and fades out again back at the top. Its 12px inset
 * plus 12px of padding keeps the icons on the 24px page edge. From `sm` up
 * there is no bar: the icons sit clear of the content column.
 */
export function ProfileNav({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Only crossing the threshold changes state, so scrolling doesn't
    // re-render on every frame.
    const update = () => setScrolled(window.scrollY > SHOW_BAR_AFTER);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <nav
      aria-label="Profiles"
      data-scrolled={scrolled || undefined}
      className="group/nav fixed right-3 top-[29px] z-10 flex gap-4 px-3 py-2 sm:right-10 sm:top-12 sm:p-0 lg:top-16"
    >
      <span
        aria-hidden
        className="absolute inset-0 -z-10 bg-page/85 opacity-0 shadow-sm ring-1 ring-black/5 backdrop-blur-sm transition-opacity duration-200 ease-out group-data-[scrolled]/nav:opacity-100 sm:hidden dark:ring-white/10"
      />
      {children}
    </nav>
  );
}
