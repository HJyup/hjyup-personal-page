'use client';

import { useEffect, useRef } from 'react';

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
 * ratio. It repaints when the footer resizes.
 *
 * `palette` picks the colours: `ocean` (bright blues, the default) or `teal`
 * (the first, muted take).
 */
export function WaveFooter({ palette = 'ocean' }: { palette?: WavePalette }) {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!footer || !canvas || !context) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let painted = '';

    const paint = () => {
      const { width, height } = footer.getBoundingClientRect();
      const key = `${Math.round(width)}x${Math.round(height)}`;
      if (key === painted || width === 0 || height === 0) return;
      painted = key;

      const { columns, rows, pixels } = renderWaveFooter(
        width,
        height,
        CELL,
        palette,
      );
      canvas.width = columns;
      canvas.height = rows;
      canvas.style.width = `${columns * CELL}px`;
      canvas.style.height = `${rows * CELL}px`;
      context.putImageData(new ImageData(pixels, columns, rows), 0, 0);
    };

    paint();
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(paint, 100);
    });
    observer.observe(footer);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [palette]);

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
