'use client';

import { useEffect, useRef } from 'react';
import { animate } from 'motion/react';

import {
  createWaveAnimation,
  WAVE_LOOP_MS,
  WAVE_STILL_AT,
} from '@/components/wave-footer/animate-wave-footer';
import { type WavePalette } from '@/components/wave-footer/wave-shared';
import { cn } from '@/lib/utils';

/** CSS px per wave pixel. */
const CELL = 3;

/**
 * The fade-in once the first frame is drawn. Until then the canvas stays
 * invisible, so the wave arrives softly instead of popping in. A little
 * longer than the page's other entrances, as it is a large backdrop that
 * shows up once per load rather than a piece of UI.
 */
const REVEAL = { duration: 0.6, ease: [0.23, 1, 0.32, 1] } as const;
/** How far below its place the wave starts its fade, in px. */
const RISE = 12;
/** Which palette each one becomes in dark mode. Teal has no night version. */
const AT_NIGHT: Record<WavePalette, WavePalette> = {
  ocean: 'night',
  teal: 'teal',
  night: 'night',
};

/**
 * Page footer with the pixel wave as its backdrop. The sky above the water
 * is see-through over the page colour, so the footer runs straight on from
 * the page above it.
 * The canvas holds one pixel per cell and is scaled up with
 * `image-rendering: pixelated`, so the squares stay crisp at any device pixel
 * ratio.
 *
 * The wave breathes in a slow loop (see `animate-wave-footer.ts`). It only
 * runs while the footer is on screen, and anyone who asks their system for
 * reduced motion gets one still frame of it instead, as does
 * `animated={false}`. Either way it fades in once its first frame is ready,
 * rising slightly unless reduced motion is on.
 *
 * The wave is drawn on a layer behind the page (the page colour stops at
 * `<main>`), with a band of sky in the page colour above it. It scrolls with the footer
 * like anything else, but once the page is scrolled all the way down it is
 * pinned to the bottom of the screen, where it already is, so nothing moves.
 * The macOS and iOS overscroll bounce then lifts the page off the water
 * instead of dragging the water up with it: the gap opens above the wave,
 * over the sky, and the page keeps its size.
 *
 * In dark mode (the system setting) the wave switches to its night palette,
 * a moonlit sea on the near-black page, and repaints if the setting changes
 * while the page is open.
 *
 * `palette` picks the colours: `ocean` (bright blues, the default) or `teal`
 * (the first, muted take).
 */
export function WaveFooter({
  palette = 'ocean',
  animated = true,
  className,
}: {
  palette?: WavePalette;
  animated?: boolean;
  /** Merged over the defaults, e.g. to make the footer sticky. */
  className?: string;
}) {
  const footerRef = useRef<HTMLElement>(null);
  const seaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const sea = seaRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!footer || !sea || !canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    let paint: ((now: number) => void) | null = null;
    let painted = '';
    let onScreen = false;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reveal: ReturnType<typeof animate> | undefined;

    const fit = (columns: number, rows: number) => {
      canvas.width = columns;
      canvas.height = rows;
      canvas.style.width = `${columns * CELL}px`;
      canvas.style.height = `${rows * CELL}px`;
    };

    const tick = (now: number) => {
      paint?.(now);
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const start = () => {
      if (!frame && paint && onScreen) frame = requestAnimationFrame(tick);
    };

    // Runs once, after the first frame is on the canvas. Transform strings
    // rather than `y` keep it on the compositor, so it stays smooth while
    // the rest of the page is still loading.
    const show = () => {
      if (reveal) return;
      const rise = reducedMotion.matches ? 0 : RISE;
      reveal = animate(
        canvas,
        {
          opacity: [0, 1],
          transform: [`translateY(${rise}px)`, 'translateY(0px)'],
        },
        REVEAL,
      );
    };

    const setup = () => {
      const { width, height } = footer.getBoundingClientRect();
      const still = !animated || reducedMotion.matches;
      const colors = darkScheme.matches ? AT_NIGHT[palette] : palette;
      const key = `${Math.round(width)}x${Math.round(height)}:${still}:${colors}`;
      if (key === painted || width === 0 || height === 0) return;
      painted = key;
      stop();
      paint = null;

      const wave = createWaveAnimation(width, height, CELL, colors);
      const image = new ImageData(wave.columns, wave.rows);
      fit(wave.columns, wave.rows);

      if (still) {
        wave.paint(WAVE_STILL_AT, image.data);
        context.putImageData(image, 0, 0);
        show();
        return;
      }

      paint = now => {
        wave.paint((now % WAVE_LOOP_MS) / WAVE_LOOP_MS, image.data);
        context.putImageData(image, 0, 0);
      };
      paint(performance.now());
      show();
      start();
    };

    setup();

    const resize = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(setup, 100);
    });
    resize.observe(footer);

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
      pin();
    });
    visibility.observe(footer);

    reducedMotion.addEventListener('change', setup);
    darkScheme.addEventListener('change', setup);

    const root = document.documentElement;

    // Pinned only while scrolled to the very end, where the footer's bottom
    // is the screen's bottom, so switching to `fixed` does not move it.
    let pinned = false;
    const pin = () => {
      const end = root.scrollHeight - window.innerHeight;
      const next = onScreen && window.scrollY >= end - 1;
      if (next === pinned) return;
      pinned = next;
      sea.style.position = pinned ? 'fixed' : '';
    };

    // Scroll only matters while the footer is in view, or to unpin it.
    const onScroll = () => {
      if (!onScreen && !pinned) return;
      pin();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      stop();
      reveal?.stop();
      clearTimeout(timer);
      resize.disconnect();
      visibility.disconnect();
      reducedMotion.removeEventListener('change', setup);
      darkScheme.removeEventListener('change', setup);
      window.removeEventListener('scroll', onScroll);
      sea.style.position = '';
    };
  }, [palette, animated]);

  return (
    <footer
      ref={footerRef}
      className={cn('relative h-[clamp(240px,38vh,380px)] w-full', className)}
    >
      {/* The wave's layer: behind the page (`-z-10`), as tall as the footer
          plus 240px of sky in the page colour above it, which hides behind <main> until a
          bounce lifts the page and shows it. Its overflow is clipped so the
          canvas rising in on load never lengthens the page. */}
      <div
        ref={seaRef}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[calc(clamp(240px,38vh,380px)_+_240px)] overflow-hidden bg-page"
      >
        <canvas
          ref={canvasRef}
          className="absolute bottom-0 left-0 opacity-0"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    </footer>
  );
}
