/**
 * Pixel-art wave for the page footer. A short strip of open water sits at the
 * bottom of the frame, breaks into foam, and the foam dithers straight out
 * into the white page above.
 *
 * Everything is a function of `depth` — how far a pixel sits below the
 * waterline, in CSS px — mapped onto a ramp of colour stops. Between two
 * stops a pixel picks one colour or the other against a Bayer threshold, which
 * is what gives the checkered pixel texture instead of a smooth gradient.
 * Noise nudges the depth before the lookup, so the foam edge goes ragged and
 * the open water picks up the long horizontal streaks of a swell.
 */

export type Rgb = readonly [number, number, number];
export type Stop = readonly [depth: number, color: Rgb];

export const hex = (value: string): Rgb => {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

type Palette = {
  /** Depth in CSS px below the waterline (negative is above it). */
  ramp: Stop[];
  /** Glints scattered over the open water. */
  sparkle: Rgb;
};

/**
 * Water picks up its colour by soaking up the warm end of the light, so the
 * thin water at the edge of the wave stays a bright blue-green, and the
 * deeper it gets the further it slides through cerulean and cobalt towards
 * navy. The hue turns from about 188° in the shallows to 212° in the deep,
 * so the wave goes greener as it thins out rather than just paler.
 */
const OCEAN: Palette = {
  ramp: [
    [-40, hex('#ffffff')],
    [-26, hex('#ffffff')],
    [-12, hex('#eefafc')],
    [2, hex('#d0f1f6')],
    [16, hex('#a2e2ee')],
    [34, hex('#66cbe2')],
    [58, hex('#33a8d5')],
    [88, hex('#1c86c2')],
    [124, hex('#1466a2')],
    [166, hex('#0f4c84')],
    [214, hex('#0c3767')],
  ],
  sparkle: hex('#e6f8fc'),
};

/** The first, muted grey-teal take, after the reference screenshot. */
const TEAL: Palette = {
  ramp: [
    [-40, hex('#ffffff')],
    [-26, hex('#ffffff')],
    [-12, hex('#f3f7f7')],
    [2, hex('#e1ebeb')],
    [16, hex('#c8dadb')],
    [34, hex('#a4bfc4')],
    [58, hex('#81a3ad')],
    [88, hex('#638998')],
    [124, hex('#4f7585')],
    [166, hex('#446979')],
    [214, hex('#3c5f6e')],
  ],
  sparkle: hex('#e9f1f0'),
};

export const WAVE_PALETTES = { ocean: OCEAN, teal: TEAL };
export type WavePalette = keyof typeof WAVE_PALETTES;

/** 4×4 ordered-dither thresholds, centred in (0, 1). */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  n => (n + 0.5) / 16,
);

export function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal noise in [0, 1). */
export function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x, y, seed + i * 1013) * amp;
    norm += amp;
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum / norm;
}

export const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/**
 * Waterline as a fraction of the footer height, for `u` across the scene. A
 * broad swell rises left of centre and the line settles lower to the right.
 * The swell tops out about a third of the way down, which leaves the top of
 * the footer pure white so it meets the page without a seam.
 */
export function waterline(u: number): number {
  const shelf = 0.5 + 0.16 * smoothstep(0.35, 0.85, u);
  const swell = 0.18 * Math.exp(-(((u - 0.38) / 0.23) ** 2));
  const ripple = 0.02 * Math.sin(u * 17 + 1.3) + 0.01 * Math.sin(u * 41);
  return shelf - swell + ripple;
}

function shade(ramp: Stop[], depth: number, threshold: number): Rgb {
  if (depth <= ramp[0][0]) return ramp[0][1];
  for (let i = 0; i < ramp.length - 1; i++) {
    const [d0, c0] = ramp[i];
    const [d1, c1] = ramp[i + 1];
    if (depth < d1) return (depth - d0) / (d1 - d0) > threshold ? c1 : c0;
  }
  return ramp[ramp.length - 1][1];
}

/** Narrower screens show a crop of a scene at least this wide. */
export const MIN_SCENE = 1000;

/**
 * Renders a `columns × rows` grid where each cell stands for `cell` CSS px of
 * a `width × height` frame. Returns RGBA bytes ready for `ImageData`.
 */
export function renderWaveFooter(
  width: number,
  height: number,
  cell: number,
  palette: WavePalette = 'ocean',
): { columns: number; rows: number; pixels: Uint8ClampedArray<ArrayBuffer> } {
  const { ramp, sparkle } = WAVE_PALETTES[palette];
  const columns = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const pixels = new Uint8ClampedArray(columns * rows * 4);

  // On a phone the swell would shrink to a bump, so lay the waterline out
  // across a wider scene and show a crop around the swell instead.
  const scene = Math.max(width, MIN_SCENE);
  const offset = (scene - width) * 0.35;

  const edge = new Float32Array(columns);
  for (let x = 0; x < columns; x++) {
    const px = x * cell;
    const drift = (fbm(px * 0.003, 0.5, 11) - 0.5) * 18;
    edge[x] = waterline((px + offset) / scene) * height + drift;
  }

  for (let y = 0; y < rows; y++) {
    const py = y * cell;
    for (let x = 0; x < columns; x++) {
      const px = x * cell;
      const raw = py - edge[x];
      const i = (y * columns + x) * 4;
      let color: Rgb = ramp[0][1];

      if (raw > -60) {
        let depth = raw;

        // Ragged foam: the line frays rather than running clean.
        depth += (fbm(px * 0.02, py * 0.03, 23) - 0.5) * 26;

        if (raw > 0) {
          // Long horizontal streaks that brighten or darken the open water.
          const reach = smoothstep(0, 110, raw);
          const streak = fbm(px * 0.0045, py * 0.06, 37);
          depth -= (streak - 0.47) * 150 * reach;

          // A second, fainter line of broken water further out.
          const ridgeAt = 72 + (fbm(px * 0.004, 4.2, 53) - 0.5) * 50;
          const ridge = Math.exp(-(((raw - ridgeAt) / 16) ** 2));
          depth -= ridge * 60 * fbm(px * 0.012, py * 0.04, 61);
        }

        const threshold =
          BAYER[(y & 3) * 4 + (x & 3)] * 0.75 + hash(x, y, 71) * 0.25;
        color = shade(ramp, depth, threshold);

        if (raw > 22) {
          // Glints on the water, some stretched into short dashes.
          const speck = hash(x, y, 89);
          const dash = hash(Math.floor(x / 3), y, 101);
          if (speck < 0.009 || dash < 0.002) color = sparkle;
        }
      }

      pixels[i] = color[0];
      pixels[i + 1] = color[1];
      pixels[i + 2] = color[2];
      pixels[i + 3] = 255;
    }
  }

  return { columns, rows, pixels };
}
