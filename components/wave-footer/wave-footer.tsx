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
/**
 * The signature's colour once the water is under it: one of the wave's own
 * aquas, so it reads as part of the sea. Before that it sits on a white
 * footer, so it starts black and shifts to this in step with the wave's fade.
 */
const SIGNATURE_COLOR = '#66cbe2';

/**
 * Page footer with the pixel wave as its backdrop. The sky above the water
 * is see-through, with a white fade behind it, so the footer runs straight on
 * from the page above it, and anything that scrolls behind it fades away
 * before it reaches the water.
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
  const signatureRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    const signature = signatureRef.current;
    const context = canvas?.getContext('2d');
    if (!footer || !canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paint: ((now: number) => void) | null = null;
    let painted = '';
    let onScreen = false;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reveal: ReturnType<typeof animate> | undefined;
    let tint: ReturnType<typeof animate> | undefined;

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
    // the rest of the page is still loading. The signature changes colour on
    // the same timing, so it turns blue exactly as the water fills in under it.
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
      if (signature)
        tint = animate(signature, { color: SIGNATURE_COLOR }, REVEAL);
    };

    const setup = () => {
      const { width, height } = footer.getBoundingClientRect();
      const still = !animated || reducedMotion.matches;
      const key = `${Math.round(width)}x${Math.round(height)}:${still}`;
      if (key === painted || width === 0 || height === 0) return;
      painted = key;
      stop();
      paint = null;

      const wave = createWaveAnimation(width, height, CELL, palette);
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

    return () => {
      stop();
      reveal?.stop();
      tint?.stop();
      clearTimeout(timer);
      resize.disconnect();
      visibility.disconnect();
      reducedMotion.removeEventListener('change', setup);
    };
  }, [palette, animated]);

  return (
    <footer
      ref={footerRef}
      className={cn(
        'relative h-[clamp(240px,38vh,380px)] w-full overflow-hidden',
        className,
      )}
    >
      {/* Behind the wave: clear at the top edge, fully white by
          `--wave-peek` (the bottom of the screen while the footer peeks
          in), or by 30% if no peek is set. Anything scrolling behind the
          footer fades out over the visible strip instead of running into
          the foam. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-white to-[length:var(--wave-peek,30%)]"
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 opacity-0"
        style={{ imageRendering: 'pixelated' }}
      />
    </footer>
  );
}
