/**
 * The footer wave, breathing. It moves only a little, in a loop:
 *
 * - The waterline rises a few pixels and sinks back once per loop. It comes
 *   in quicker than it goes out, so the wave arrives, then slowly dies down.
 * - As it thins out the water goes lighter and greener (the ramp drifts
 *   towards a lagoon palette), and as it comes back in it fills out to the
 *   deep ocean blues again.
 * - Faint bands of colour roll up through the water towards the foam, like
 *   swells seen from above.
 * - The foam lace and the long streaks ride up and down with the water and
 *   drift slowly sideways, two layers sliding past each other so they travel
 *   and reshape rather than fade in place.
 * - Streaks can lighten the water only so far, so no foam-white blobs float
 *   in the middle of it.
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
} from '@/components/wave-footer/wave-shared';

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
/** The night sea's thin-water colours: the same moonlit ramp, a touch tealer. */
const NIGHT_LAGOON = [
  '#0f0f0f',
  '#0f0f0f',
  '#14262f',
  '#5f9eae',
  '#86c4cf',
  '#4f98ad',
  '#327b97',
  '#246583',
  '#1a4f6a',
  '#143e55',
  '#0f3044',
].map(hex);

const DRIFT: Record<WavePalette, readonly Rgb[]> = {
  ocean: LAGOON,
  teal: WAVE_PALETTES.teal.ramp.map(([, color]) => color),
  night: NIGHT_LAGOON,
};

/** Peak of `sin θ + 0.22 sin 2θ`, at θ ≈ 70°. */
const SURGE_PEAK = 1.0811;
/** Where in the loop (0–1) that peak falls: the wave is all the way in. */
const PEAK_AT = 0.195;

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
/** The first two ramp stops are the empty sky in every palette, drawn see-through. */
const LAST_WHITE = 1;
/** Above this many px over the waterline, every frame is plain white. */
const WHITE_ABOVE = 60;
/**
 * The lightest depth (px) that streaks and broken water can pull open water
 * up to — light aqua on the ramp, short of the foam colours.
 */
const LIGHTEST = 26;
/** Extra rows above and below the texture grid, in px, for vertical drift. */
const DRIFT_PAD = 16;

/** A frame for when nothing should move: the wave all the way in. */
export const WAVE_STILL_AT = PEAK_AT;

/**
 * A noise texture that drifts. `fx`/`fy` scale the noise across and down;
 * each loop its sampling point goes once round an ellipse `dx` px wide and
 * `dy` px tall, starting `phase` radians in. Two layers on opposite-going
 * ellipses slide past each other, so the sum both travels and reshapes,
 * never just fading in place, and still comes back to the start each loop.
 *
 * `anchor` says what the texture is pinned to as the wave breathes. `edge`
 * follows the curve of the waterline, which suits the foam lace. `water`
 * stays level and just rises and sinks with the wave, which keeps the long
 * streaks horizontal like the reference rather than echoing the waterline's
 * curve all the way down like contour lines.
 */
type Texture = {
  seed: number;
  fx: number;
  fy: number;
  dx: number;
  dy: number;
  phase: number;
  anchor: 'edge' | 'water';
};

/**
 * In order: the foam lace (two layers), the long streaks (two layers), the
 * grain of the second line of broken water, and the phase shift that bends
 * the swell bands. Lace drifts less than streaks, so the edge stays calm.
 */
const TEXTURES: Texture[] = [
  { seed: 23, fx: 0.02, fy: 0.03, dx: 24, dy: 4, phase: 0, anchor: 'edge' },
  { seed: 29, fx: 0.02, fy: 0.03, dx: -20, dy: 3, phase: 1.7, anchor: 'edge' },
  {
    seed: 37,
    fx: 0.0045,
    fy: 0.06,
    dx: 50,
    dy: 3,
    phase: 0.4,
    anchor: 'water',
  },
  {
    seed: 41,
    fx: 0.0045,
    fy: 0.06,
    dx: -40,
    dy: 3,
    phase: 2.2,
    anchor: 'water',
  },
  { seed: 61, fx: 0.012, fy: 0.04, dx: 30, dy: 0, phase: 1, anchor: 'water' },
  { seed: 67, fx: 0.0025, fy: 0.008, dx: 0, dy: 0, phase: 0, anchor: 'water' },
];

/**
 * Texture grid. Columns match the screen's, with spare columns either side
 * for the drift. Rows run down in px from `vMin`: below the waterline for an
 * `edge` texture, from the top of the frame for a `water` one.
 */
type Grid = {
  width: number;
  height: number;
  margin: number;
  vMin: number;
  cell: number;
};

/** Where a texture sits this frame, in grid cells. */
type Offset = { ix: number; tx: number; oy: number };

function bake(grid: Grid, texture: Texture): Float32Array {
  const field = new Float32Array(grid.width * grid.height);
  for (let v = 0; v < grid.height; v++) {
    const down = grid.vMin + v * grid.cell;
    for (let g = 0; g < grid.width; g++) {
      const px = (g - grid.margin) * grid.cell;
      field[v * grid.width + g] = fbm(
        px * texture.fx,
        down * texture.fy,
        texture.seed,
      );
    }
  }
  return field;
}

/** Bilinear read of a baked texture for screen column `x` at grid row `gv`. */
function sample(
  field: Float32Array,
  grid: Grid,
  x: number,
  gv: number,
  at: Offset,
): number {
  const w = grid.width;
  let v = gv - at.oy;
  if (v < 0) v = 0;
  else if (v > grid.height - 1.001) v = grid.height - 1.001;
  const iv = Math.floor(v);
  const tv = v - iv;
  const i = iv * w + x + at.ix;
  const top = field[i] + (field[i + 1] - field[i]) * at.tx;
  const bottom = field[i + w] + (field[i + w + 1] - field[i + w]) * at.tx;
  return top + (bottom - top) * tv;
}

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

  const { ramp } = WAVE_PALETTES[palette];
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

  // Textures are baked once onto grids that move with the water, so they rise
  // and fall with it instead of the water sliding under them. Both grids
  // share columns, with slack on every side for the drift.
  let lowestEdge = Infinity;
  for (let x = 0; x < columns; x++) lowestEdge = Math.min(lowestEdge, edge[x]);
  const reach = Math.max(...TEXTURES.map(t => Math.abs(t.dx)));
  const margin = Math.ceil(reach / cell) + 2;
  const gridFor = (vMin: number, vMax: number): Grid => ({
    width: columns + 2 * margin,
    height: Math.ceil((vMax - vMin) / cell) + 2,
    margin,
    vMin,
    cell,
  });
  const grids = {
    edge: gridFor(
      -WHITE_ABOVE - DRIFT_PAD,
      (rows - 1) * cell - lowestEdge + lift + DRIFT_PAD,
    ),
    water: gridFor(-DRIFT_PAD, (rows - 1) * cell + lift + DRIFT_PAD),
  };
  const [frayA, frayB, streakA, streakB, ridgeGrain, bandShift] = TEXTURES.map(
    texture => bake(grids[texture.anchor], texture),
  );
  const { edge: edgeGrid, water: waterGrid } = grids;

  // Per screen cell: the dither threshold.
  const threshold = new Float32Array(cells);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      threshold[y * columns + x] =
        BAYER[(y & 3) * 4 + (x & 3)] * 0.75 + hash(x, y, 71) * 0.25;
    }
  }

  const frameOffsets = TEXTURES.map(() => ({ ix: 0, tx: 0, oy: 0 }));

  const paint = (p: number, out: Uint8ClampedArray) => {
    const angle = p * TAU;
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

    // Each texture sits a little way round its ellipse this frame. The column
    // shift is the same for every cell, so split it into whole and fraction
    // once here.
    for (let t = 0; t < TEXTURES.length; t++) {
      const { dx, dy, phase } = TEXTURES[t];
      const sx = margin - (dx * Math.cos(angle + phase)) / cell;
      const ix = Math.floor(sx);
      frameOffsets[t].ix = ix;
      frameOffsets[t].tx = sx - ix;
      frameOffsets[t].oy = (dy * Math.sin(angle + phase)) / cell;
    }
    const [fa, fb, sa, sb, rg, bs] = frameOffsets;

    const bandPhase = 2 * angle;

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
          out[o + 3] = 0;
          continue;
        }

        // Rows on the two texture grids, before each texture's own drift:
        // depth below the waterline, and height in the water as it rises.
        const gvEdge = (raw - edgeGrid.vMin) / cell;
        const gvWater = (py + edge[x] - edgeNow[x] - waterGrid.vMin) / cell;

        // Two layers drifting past each other: the pattern moves and
        // reshapes, and averaging two fields needs √2 to keep its strength.
        const fray =
          (sample(frayA, edgeGrid, x, gvEdge, fa) +
            sample(frayB, edgeGrid, x, gvEdge, fb) -
            1) *
          Math.SQRT1_2;
        let depth = raw + fray * 26;

        if (raw > 0) {
          const base = depth;
          const reachHere = smoothstep(0, 110, raw);
          const streak =
            (sample(streakA, waterGrid, x, gvWater, sa) +
              sample(streakB, waterGrid, x, gvWater, sb) -
              0.94) *
            Math.SQRT1_2;
          depth -= streak * 150 * reachHere;

          const r = (raw - ridgeAt[x]) / 16;
          depth -=
            Math.exp(-r * r) *
            60 *
            sample(ridgeGrain, waterGrid, x, gvWater, rg);

          // Phase falls as depth rises, so the bands roll up towards the foam.
          const shift =
            sample(bandShift, waterGrid, x, gvWater, bs) * TAU * 1.5;
          depth -=
            BAND_DEPTH *
            smoothstep(10, 70, raw) *
            Math.sin((raw / BAND_LENGTH) * TAU + bandPhase + shift);

          // Streaks may lighten open water to light aqua but never into foam,
          // so nothing white floats in the middle of the water. Past the
          // floor the lightening is squeezed, then stopped, so there is no
          // flat plateau where it gives out.
          const floor = Math.min(base, LIGHTEST);
          if (depth < floor) {
            depth = Math.max(floor - (floor - depth) * 0.25, floor - 8);
          }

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

        out[o] = red[k];
        out[o + 1] = green[k];
        out[o + 2] = blue[k];
        // White is left clear, so whatever is behind the sky shows through.
        out[o + 3] = k <= LAST_WHITE ? 0 : 255;
      }
    }
  };

  return { columns, rows, paint };
}
