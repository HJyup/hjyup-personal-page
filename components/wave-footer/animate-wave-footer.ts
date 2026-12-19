/**
 * The footer wave, breathing. The still version (`render-wave-footer.ts`) is
 * one frame of a scene; this keeps the scene and lets it move a little:
 *
 * - The waterline rises a few pixels and sinks back once per loop. It comes
 *   in quicker than it goes out, so the wave arrives, then slowly dies down.
 * - As it thins out the water goes lighter and greener (the ramp drifts
 *   towards a lagoon palette), and as it comes back in it fills out to the
 *   deep ocean blues again.
 * - Faint bands of colour roll up through the water towards the foam, like
 *   swells seen from above.
 * - The foam lace and the long streaks slowly reshape, and the glints on the
 *   water fade in and out.
 *
 * Every one of those repeats a whole number of times per `WAVE_LOOP_MS`, so
 * the loop joins up with no seam. Noise is expensive and the grid is small,
 * so all the noise is sampled once per size, and a frame is only arithmetic
 * on those fields, which keeps it to a millisecond or two.
 *
 * Motion stays smooth inside a grid of 3px squares because nothing is ever
 * snapped: the waterline and every colour move continuously, and the Bayer
 * dither turns a fraction of a pixel of movement into a few cells flipping.
 */

import {
  BAYER,
  fbm,
  hash,
  hex,
  MIN_SCENE,
  type Rgb,
  smoothstep,
  waterline,
  WAVE_PALETTES,
  type WavePalette,
} from '@/components/wave-footer/render-wave-footer';

/** One full breath of the wave. */
export const WAVE_LOOP_MS = 12_000;

const TAU = Math.PI * 2;

/**
 * Where the ocean ramp drifts while the wave thins out: the same depths, but
 * shallow-water colours, leaning green the way thin water over a light
 * bottom does.
 */
const LAGOON = [
  '#ffffff',
  '#ffffff',
  '#effcfa',
  '#cff5f1',
  '#9fe8e6',
  '#62d2da',
  '#2fb2cf',
  '#1d93bf',
  '#1673a4',
  '#115788',
  '#0d406c',
].map(hex);

/** The teal palette has no lagoon twin, so it breathes in shape only. */
const DRIFT: Record<WavePalette, readonly Rgb[]> = {
  ocean: LAGOON,
  teal: WAVE_PALETTES.teal.ramp.map(([, color]) => color),
};

/** Peak of `sin θ + 0.22 sin 2θ`, at θ ≈ 70°. */
const SURGE_PEAK = 1.0811;

/**
 * How far in the wave is, from 0 (pulled back) to 1 (all the way in), over
 * one loop. A sine with a little of its second harmonic: the rise takes about
 * 40% of the loop and the fall the other 60%, and it is smooth everywhere,
 * including where the loop wraps.
 */
function surge(p: number): number {
  const a = p * TAU;
  return 0.5 + (Math.sin(a) + 0.22 * Math.sin(2 * a)) / (2 * SURGE_PEAK);
}

/** Wavelength of the swell bands rolling up through the water, in CSS px. */
const BAND_LENGTH = 44;
/** How strongly the bands shift the colour, in px of depth. */
const BAND_DEPTH = 12;
/** How much lighter the water reads when the wave is all the way out. */
const THIN_OUT = 0.16;
/** Above this many px over the waterline, every frame is plain white. */
const WHITE_ABOVE = 60;

export type WaveAnimation = {
  columns: number;
  rows: number;
  /** Paints the frame at `p` (0–1 through the loop) into RGBA bytes. */
  paint: (p: number, out: Uint8ClampedArray) => void;
};

export function createWaveAnimation(
  width: number,
  height: number,
  cell: number,
  palette: WavePalette = 'ocean',
): WaveAnimation {
  const columns = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const cells = columns * rows;

  const { ramp, sparkle } = WAVE_PALETTES[palette];
  const stops = ramp.length;
  const stopDepth = Float32Array.from(ramp, ([depth]) => depth);
  const from = ramp.map(([, color]) => color);
  const to = DRIFT[palette];
  const red = new Float32Array(stops);
  const green = new Float32Array(stops);
  const blue = new Float32Array(stops);

  const lift = Math.min(11, Math.max(5, height * 0.03));

  // Per column: the resting waterline, where the second line of broken water
  // sits, and a small delay so the rise sweeps across from left to right.
  const scene = Math.max(width, MIN_SCENE);
  const offset = (scene - width) * 0.35;
  const edge = new Float32Array(columns);
  const ridgeAt = new Float32Array(columns);
  const delay = new Float32Array(columns);
  const edgeNow = new Float32Array(columns);
  const thinNow = new Float32Array(columns);
  for (let x = 0; x < columns; x++) {
    const px = x * cell;
    const u = (px + offset) / scene;
    edge[x] = waterline(u) * height + (fbm(px * 0.003, 0.5, 11) - 0.5) * 18;
    ridgeAt[x] = 72 + (fbm(px * 0.004, 4.2, 53) - 0.5) * 50;
    delay[x] = 0.05 * u;
  }

  // Per cell. Each reshaping texture is two independent fields mixed by the
  // cosine and sine of the loop angle: the blend changes all the time but its
  // strength stays even, and it comes back to the start after one loop. At
  // the start of the loop the A fields alone match the still footer.
  const frayA = new Float32Array(cells);
  const frayB = new Float32Array(cells);
  const streakA = new Float32Array(cells);
  const streakB = new Float32Array(cells);
  const ridgeGrain = new Float32Array(cells);
  const bandShift = new Float32Array(cells);
  const threshold = new Float32Array(cells);
  const glint = new Float32Array(cells);
  for (let y = 0; y < rows; y++) {
    const py = y * cell;
    for (let x = 0; x < columns; x++) {
      const px = x * cell;
      const i = y * columns + x;
      frayA[i] = fbm(px * 0.02, py * 0.03, 23) - 0.5;
      frayB[i] = fbm(px * 0.02, py * 0.03, 29) - 0.5;
      streakA[i] = fbm(px * 0.0045, py * 0.06, 37) - 0.47;
      streakB[i] = fbm(px * 0.0045, py * 0.06, 41) - 0.5;
      ridgeGrain[i] = fbm(px * 0.012, py * 0.04, 61);
      bandShift[i] = fbm(px * 0.0025, py * 0.008, 67) * TAU * 1.5;
      threshold[i] =
        BAYER[(y & 3) * 4 + (x & 3)] * 0.75 + hash(x, y, 71) * 0.25;
      const speck = hash(x, y, 89);
      const dash = hash(Math.floor(x / 3), y, 101);
      glint[i] = speck < 0.012 || dash < 0.003 ? hash(x, y, 107) : -1;
    }
  }

  const paint = (p: number, out: Uint8ClampedArray) => {
    const angle = p * TAU;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const inNow = surge(p);

    // Thinner water reads greener; a slower, offset drift keeps the colour
    // from simply tracking the waterline.
    const drift =
      0.3 * (1 - inNow) + 0.15 * (0.5 - 0.5 * Math.cos(angle + Math.PI / 3));
    for (let k = 0; k < stops; k++) {
      red[k] = from[k][0] + (to[k][0] - from[k][0]) * drift;
      green[k] = from[k][1] + (to[k][1] - from[k][1]) * drift;
      blue[k] = from[k][2] + (to[k][2] - from[k][2]) * drift;
    }

    for (let x = 0; x < columns; x++) {
      const inHere = surge(p - delay[x]);
      edgeNow[x] = edge[x] - lift * inHere;
      thinNow[x] = 1 - THIN_OUT * (1 - inHere);
    }

    const bandPhase = 2 * angle;
    const glintPhase = 2 * angle;

    for (let y = 0; y < rows; y++) {
      const py = y * cell;
      for (let x = 0; x < columns; x++) {
        const i = y * columns + x;
        const o = i * 4;
        const raw = py - edgeNow[x];

        if (raw < -WHITE_ABOVE) {
          out[o] = 255;
          out[o + 1] = 255;
          out[o + 2] = 255;
          out[o + 3] = 255;
          continue;
        }

        let depth = raw + (frayA[i] * cos + frayB[i] * sin) * 26;

        if (raw > 0) {
          const reach = smoothstep(0, 110, raw);
          depth -= (streakA[i] * cos + streakB[i] * sin) * 150 * reach;

          const r = (raw - ridgeAt[x]) / 16;
          depth -= Math.exp(-r * r) * 60 * ridgeGrain[i];

          // Phase falls as depth rises, so the bands roll up towards the foam.
          depth -=
            BAND_DEPTH *
            smoothstep(10, 70, raw) *
            Math.sin((raw / BAND_LENGTH) * TAU + bandPhase + bandShift[i]);

          if (depth > 0) depth *= thinNow[x];
        }

        // Ramp lookup with an ordered-dither pick between neighbouring stops.
        let k = stops - 1;
        if (depth <= stopDepth[0]) {
          k = 0;
        } else {
          for (let j = 0; j < stops - 1; j++) {
            if (depth < stopDepth[j + 1]) {
              const f =
                (depth - stopDepth[j]) / (stopDepth[j + 1] - stopDepth[j]);
              k = f > threshold[i] ? j + 1 : j;
              break;
            }
          }
        }

        let r8 = red[k];
        let g8 = green[k];
        let b8 = blue[k];

        if (glint[i] >= 0 && raw > 22) {
          const g = Math.sin(glintPhase + glint[i] * TAU);
          if (g > 0) {
            const w = g * g * g;
            r8 += (sparkle[0] - r8) * w;
            g8 += (sparkle[1] - g8) * w;
            b8 += (sparkle[2] - b8) * w;
          }
        }

        out[o] = r8;
        out[o + 1] = g8;
        out[o + 2] = b8;
        out[o + 3] = 255;
      }
    }
  };

  return { columns, rows, paint };
}
