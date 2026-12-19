import Image from 'next/image';

import { ProfileNav } from '@/components/profile-nav';
import { ProjectCard } from '@/components/project-card';
import { WaveFooter } from '@/components/wave-footer/wave-footer';
import { cn } from '@/lib/utils';

/** Placeholder copy until each job has its own description. */
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

/**
 * Newest first. Descriptions are placeholders for now. Logos live in
 * `public/logo` as 256px squares and are shown at 48px.
 */
const JOBS = [
  { company: 'Stripe', description: LOREM, logo: '/logo/stripe.png' },
  { company: 'Wise', description: LOREM, logo: '/logo/wise.png' },
  { company: 'Solidgate', description: LOREM, logo: '/logo/solidgate.png' },
];

/** Shown size of a company logo, in CSS px. */
const LOGO_SIZE = 48;

/**
 * Project gallery: the name, then a few grey words on what it is, then an
 * image. Images are placeholders for now; the fourth entry is one too.
 */
const PROJECTS = [
  { name: 'Patchdock', description: 'Agent infrastructure' },
  { name: 'HackTheBurgh', description: 'Web platform' },
  { name: 'Project Share', description: 'Student society' },
  { name: 'Placeholder', description: 'Project' },
];

/**
 * A dashed rule that fades out to nothing at both ends: short dashes from a
 * repeating gradient, masked by a gradient that is clear at the edges.
 */
const DIVIDER =
  'h-px bg-[repeating-linear-gradient(90deg,#d4d4d4_0_3px,transparent_3px_7px)] dark:bg-[repeating-linear-gradient(90deg,#333333_0_3px,transparent_3px_7px)] [mask-image:linear-gradient(90deg,transparent,black_20%,black_80%,transparent)]';

/** CSS px per pixel of the profile icons: 13 pixels make a 26px icon. */
const PIXEL = 2;
const INK = '#3d3b37';

/**
 * Profile icons as pixel sprites, one character per pixel and `.` for empty.
 * The Octocat's `E` row is the top half of its eyes: hiding it on hover
 * leaves one pixel per eye, which reads as a blink. The clock's minute hand
 * lives in `frames`, so it can be drawn in a different place each tick.
 */
type Profile = {
  label: string;
  /** Where it links. Without one it is a placeholder that does nothing yet. */
  href?: string;
  rows: string[];
  colors: Record<string, string>;
  /** Pixels drawn in turn on hover, one set per frame, like a flipbook. */
  frames?: (readonly [x: number, y: number])[][];
};

/** The clock's minute hand: one frame per eighth of a turn from 12 o'clock. */
const CLOCK_CENTRE = 6;
const MINUTE_HAND = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
].map(([dx, dy]) => {
  // Diagonal pixels sit further apart, so the hand is a pixel shorter there.
  const length = dx && dy ? 3 : 4;
  return Array.from(
    { length },
    (_, i) =>
      [CLOCK_CENTRE + dx * (i + 1), CLOCK_CENTRE + dy * (i + 1)] as const,
  );
});
/** Each minute-hand frame shows this long: 8 frames make the 2s turn. */
const TICK_MS = 250;

const PROFILES: Profile[] = [
  {
    label: 'GitHub',
    href: 'https://github.com/HJyup',
    rows: [
      '..#.......#..',
      '..##.....##..',
      '..#########..',
      '.###########.',
      '.###########.',
      '.##fffffff##.',
      '.#fffffffff#.',
      '.#ffEfffEff#.',
      '.#ffefffeff#.',
      '.#frfffffrf#.',
      '..#fffffff#..',
      '...#######...',
      '..#.#.#.#.#..',
    ],
    colors: { '#': '#7f8ca6', f: '#efe5cc', r: '#e3aca3', E: INK, e: INK },
  },
  {
    label: 'Now',
    rows: [
      '....#####....',
      '..##ffpff##..',
      '.#fffffffff#.',
      '.#fffffffff#.',
      '#fffffffffff#',
      '#fffffffffff#',
      '#pffffcffffp#',
      '#ffffffhffff#',
      '#fffffffhfff#',
      '.#fffffffff#.',
      '.#fffffffff#.',
      '..##ffpff##..',
      '....#####....',
    ],
    colors: { '#': '#d9a49b', f: '#efe5cc', p: '#c9ae8f', c: INK, h: INK },
    frames: MINUTE_HAND,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/danyil-butov/',
    rows: [
      '.###########.',
      '#############',
      '#############',
      '##WW#########',
      '#############',
      '##WW#WWWWW###',
      '##WW#WW##WW##',
      '##WW#WW##WW##',
      '##WW#WW##WW##',
      '##WW#WW##WW##',
      '#############',
      '#############',
      '.###########.',
    ],
    colors: { '#': '#8fb1d6', W: '#f7f4ec' },
  },
];

/**
 * Draws a profile icon one rect per pixel. The Octocat's `E` pixels blink and
 * the clock's hand frames take turns while the parent `group` is hovered.
 */
function PixelIcon({ rows, colors, frames }: Profile) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      width={rows[0].length * PIXEL}
      height={rows.length * PIXEL}
      shapeRendering="crispEdges"
      className="block grayscale transition-[filter] duration-200 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0 dark:brightness-50 dark:group-hover:brightness-100 dark:group-focus-visible:brightness-100 [@media(hover:none)]:grayscale-0 dark:[@media(hover:none)]:brightness-100"
    >
      {rows.flatMap((row, y) =>
        [...row].map((glyph, x) =>
          colors[glyph] ? (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={colors[glyph]}
              className={
                glyph === 'E'
                  ? 'motion-safe:group-hover:animate-pixel-wink motion-safe:[@media(hover:none)]:animate-pixel-wink'
                  : undefined
              }
            />
          ) : null,
        ),
      )}
      {/* At rest only the first frame shows. On hover every frame runs the
          same loop, each offset by one tick so they show one after another. */}
      {frames?.map((pixels, i) => (
        <g
          key={i}
          className={cn(
            i > 0 && 'opacity-0',
            'motion-safe:group-hover:animate-pixel-tick motion-safe:[@media(hover:none)]:animate-pixel-tick',
          )}
          style={{ animationDelay: `${(i - frames.length) * TICK_MS}ms` }}
        >
          {pixels.map(([x, y]) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={INK}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** A profile link or button: just the icon, with a focus ring around it. */
const PROFILE_ITEM =
  'group relative block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-page dark:focus-visible:ring-neutral-500';

/**
 * The header and intro are carried over from the previous home page. Dark
 * mode follows the system setting: the page colour comes from `bg-page`
 * (white, or near-black in dark mode) and each grey has a `dark:` partner.
 */
export function NewStoryPage() {
  return (
    // The page colour lives on <main>, not the wrapper: the footer's wave
    // sits on a layer behind the page, and a filled wrapper would cover it.
    <div className="flex min-h-dvh flex-col text-black dark:text-neutral-100">
      <main className="flex-1 bg-page px-6 py-10 sm:px-10 sm:py-12 lg:py-16">
        <div className="mx-auto w-full max-w-xl">
          <header>
            <h1 className="font-pixel text-xl font-normal uppercase leading-5 text-neutral-900 dark:text-neutral-100">
              Danyil Butov
            </h1>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Software Engineer
            </p>
          </header>

          {/* Spacing: the name, role and intro read as one block (20px
              apart); every section after it is 48px (`mt-12`) from the
              last. */}
          <section className="mt-5" aria-label="About">
            <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              <strong className="font-semibold text-neutral-800 dark:text-neutral-200">
                Passionate about building web applications that people genuinely
                enjoy using.
              </strong>{' '}
              Lately, I've been diving deeper into distributed systems and
              infrastructure while continuing to build and experiment with web
              technologies.
            </p>
          </section>

          <section className="mt-12" aria-label="Work">
            <ul>
              {JOBS.map(job => (
                <li key={job.company}>
                  <div aria-hidden className={DIVIDER} />
                  <div className="flex items-center gap-4 py-6">
                    {/* The company's logo, as tall as the three 16px lines of
                        text beside it. `width` and `height` are the shown
                        size, so Next serves a 48px and a 96px (retina) copy
                        rather than the full file. `alt` is empty because
                        the name is right next to it. The grey shows while it
                        loads. Corners are rounded just 4px; in dark mode a
                        faint edge keeps a black logo from melting into the
                        page. */}
                    <Image
                      src={job.logo}
                      alt=""
                      width={LOGO_SIZE}
                      height={LOGO_SIZE}
                      className="h-12 w-12 shrink-0 rounded bg-neutral-200 dark:bg-neutral-800 dark:outline dark:outline-1 dark:-outline-offset-1 dark:outline-white/10"
                    />
                    <div className="min-w-0">
                      <h2 className="text-sm font-medium leading-4 text-neutral-900 dark:text-neutral-100">
                        {job.company}
                      </h2>
                      <p className="text-xs leading-4 text-neutral-500 dark:text-neutral-400">
                        {job.description}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div aria-hidden className={DIVIDER} />
          </section>
        </div>

        {/* Wider than the text column on purpose, so the images have room:
            two to a row from `md` up, one to a row below that. */}
        <section
          aria-label="Projects"
          className="mx-auto mt-12 grid w-full max-w-5xl grid-cols-1 gap-x-1 gap-y-6 md:grid-cols-2"
        >
          {PROJECTS.map(project => (
            <ProjectCard
              key={project.name}
              name={project.name}
              description={project.description}
            />
          ))}
        </section>
      </main>

      {/* Grey at rest so they stay quiet (dimmer still in dark mode). On
          hover or keyboard focus the colour fades in, the Octocat blinks,
          the clock's hand goes round, and a tooltip names the link; with
          reduced motion only the colour changes. Touch screens can't hover,
          so there they stay in colour and keep moving all the time, without
          tooltips. Now is a placeholder for the moment: it animates but does
          nothing. Pinning, and the bar behind them on phones, is
          `ProfileNav`. */}
      <ProfileNav>
        {PROFILES.map(profile =>
          profile.href ? (
            <a
              key={profile.label}
              href={profile.href}
              target="_blank"
              rel="noopener noreferrer"
              className={PROFILE_ITEM}
            >
              <PixelIcon {...profile} />
              <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded bg-neutral-900 px-1.5 font-pixel text-base uppercase leading-5 text-white opacity-0 transition duration-150 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:bg-neutral-100 dark:text-neutral-900 [@media(hover:none)]:hidden">
                {profile.label}
              </span>
            </a>
          ) : (
            <button
              key={profile.label}
              type="button"
              aria-disabled="true"
              className={cn(PROFILE_ITEM, 'cursor-not-allowed')}
            >
              <PixelIcon {...profile} />
              <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded bg-neutral-900 px-1.5 font-pixel text-base uppercase leading-5 text-white opacity-0 transition duration-150 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:bg-neutral-100 dark:text-neutral-900 [@media(hover:none)]:hidden">
                {profile.label}
              </span>
            </button>
          ),
        )}
      </ProfileNav>

      <WaveFooter />
    </div>
  );
}
