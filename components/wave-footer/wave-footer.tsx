'use client';

import { useEffect, useRef } from 'react';
import { animate } from 'motion/react';

import {
  createWaveAnimation,
  WAVE_LOOP_MS,
  WAVE_STILL_AT,
} from '@/components/wave-footer/animate-wave-footer';
import {
  WAVE_PALETTES,
  type WavePalette,
} from '@/components/wave-footer/wave-shared';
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
 * The wave scrolls with the page like anything else. Once the page is
 * scrolled past halfway, the root background turns the wave's deepest blue,
 * so the macOS and iOS overscroll bounce at the bottom shows more sea below
 * the wave instead of a white gap. Back above halfway it returns to the page
 * colour, so a bounce at the top still shows the page.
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
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!footer || !canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    let paint: ((now: number) => void) | null = null;
    let painted = '';
    let onScreen = false;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reveal: ReturnType<typeof animate> | undefined;

    const root = document.documentElement;

    // The wave's deepest colour, the last stop of the ramp in use.
    const deepest = () => {
      const colors = darkScheme.matches ? AT_NIGHT[palette] : palette;
      const [r, g, b] = WAVE_PALETTES[colors].ramp.at(-1)![1];
      return `rgb(${r} ${g} ${b})`;
    };

    // Past halfway down, the root (what a bounce shows) turns sea blue.
    let deep = false;
    const tide = (force = false) => {
      const end = root.scrollHeight - window.innerHeight;
      const next = end > 0 && window.scrollY > end / 2;
      if (next === deep && !force) return;
      deep = next;
      root.style.backgroundColor = deep ? deepest() : '';
    };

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
      tide(true);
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
    });
    visibility.observe(footer);

    reducedMotion.addEventListener('change', setup);
    darkScheme.addEventListener('change', setup);

    const onScroll = () => tide();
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
      root.style.backgroundColor = '';
    };
  }, [palette, animated]);

  return (
    <footer
      ref={footerRef}
      className={cn('relative h-[clamp(240px,38vh,380px)] w-full', className)}
    >
      {/* The wave's layer. The page colour behind the see-through sky keeps
          it white (or near-black) even when the root has turned blue. Its
          overflow is clipped so the canvas rising in on load never lengthens
          the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden bg-page"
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
