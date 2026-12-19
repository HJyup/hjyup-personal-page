/**
 * What the footer wave is made of, shared by everything that draws it: the
 * colour ramps, the noise, and the shape of the waterline.
 *
 * Colour is a function of `depth` — how far a pixel sits below the
 * waterline, in CSS px — mapped onto a ramp of colour stops. Between two
 * stops a pixel picks one colour or the other against a Bayer threshold,
 * which is what gives the checkered pixel texture instead of a smooth
 * gradient. The drawing itself lives in `animate-wave-footer.ts`.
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
};

/**
 * The ocean by night, for dark mode. The empty sky is the dark page itself
 * (those stops are drawn see-through), so the foam crest is the brightest
 * thing in the scene, like moonlight catching breaking water, and the sea
 * darkens below it to a navy that still sits a shade above the page.
 */
const NIGHT: Palette = {
  ramp: [
    [-40, hex('#0f0f0f')],
    [-26, hex('#0f0f0f')],
    [-12, hex('#142333')],
    [2, hex('#5b91ae')],
    [16, hex('#82b8d1')],
    [34, hex('#4b8db0')],
    [58, hex('#306f98')],
    [88, hex('#225b85')],
    [124, hex('#19476d')],
    [166, hex('#133857')],
    [214, hex('#0e2b46')],
  ],
};

export const WAVE_PALETTES = { ocean: OCEAN, teal: TEAL, night: NIGHT };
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

/** Narrower screens show a crop of a scene at least this wide. */
export const MIN_SCENE = 1000;
