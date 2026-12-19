'use client';

import { useEffect, useRef } from 'react';

import {
  createWaveAnimation,
  WAVE_LOOP_MS,
} from '@/components/wave-footer/animate-wave-footer';
import {
  renderWaveFooter,
  type WavePalette,
} from '@/components/wave-footer/render-wave-footer';

/** CSS px per wave pixel. */
const CELL = 3;

/**
 * Page footer with the pixel wave as its backdrop. The top edge of the wave
 * is pure white, so the footer runs straight on from a white page above it.
 * The canvas holds one pixel per cell and is scaled up with
 * `image-rendering: pixelated`, so the squares stay crisp at any device pixel
 * ratio.
 *
 * The wave breathes in a slow loop (see `animate-wave-footer.ts`). It only
 * runs while the footer is on screen, and anyone who asks their system for
 * reduced motion gets the still wave instead, as does `animated={false}`.
 *
 * `palette` picks the colours: `ocean` (bright blues, the default) or `teal`
 * (the first, muted take).
 */
export function WaveFooter({
  palette = 'ocean',
  animated = true,
}: {
  palette?: WavePalette;
  animated?: boolean;
}) {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!footer || !canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paint: ((now: number) => void) | null = null;
    let painted = '';
    let onScreen = false;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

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

    const setup = () => {
      const { width, height } = footer.getBoundingClientRect();
      const still = !animated || reducedMotion.matches;
      const key = `${Math.round(width)}x${Math.round(height)}:${still}`;
      if (key === painted || width === 0 || height === 0) return;
      painted = key;
      stop();
      paint = null;

      if (still) {
        const { columns, rows, pixels } = renderWaveFooter(
          width,
          height,
          CELL,
          palette,
        );
        fit(columns, rows);
        context.putImageData(new ImageData(pixels, columns, rows), 0, 0);
        return;
      }

      const wave = createWaveAnimation(width, height, CELL, palette);
      const image = new ImageData(wave.columns, wave.rows);
      fit(wave.columns, wave.rows);
      paint = now => {
        wave.paint((now % WAVE_LOOP_MS) / WAVE_LOOP_MS, image.data);
        context.putImageData(image, 0, 0);
      };
      paint(performance.now());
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
      clearTimeout(timer);
      resize.disconnect();
      visibility.disconnect();
      reducedMotion.removeEventListener('change', setup);
    };
  }, [palette, animated]);

  return (
    <footer
      ref={footerRef}
      className="relative h-[clamp(240px,38vh,380px)] w-full overflow-hidden bg-white"
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0"
        style={{ imageRendering: 'pixelated' }}
      />
    </footer>
  );
}
