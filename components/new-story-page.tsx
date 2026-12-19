import { ProjectCard } from '@/components/project-card';
import { WaveFooter } from '@/components/wave-footer/wave-footer';
import { cn } from '@/lib/utils';

/** Placeholder copy until each job has its own description. */
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

/** Newest first. Descriptions are placeholders for now. */
const JOBS = [
  { company: 'Stripe', description: LOREM },
  { company: 'Wise', description: LOREM },
  { company: 'Solidgate', description: LOREM },
];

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
  'h-px bg-[repeating-linear-gradient(90deg,#d4d4d4_0_3px,transparent_3px_7px)] [mask-image:linear-gradient(90deg,transparent,black_20%,black_80%,transparent)]';

/** CSS px per pixel of the profile icons: the same as the wave's cells. */
const PIXEL = 3;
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
      className="grayscale transition-[filter] duration-200 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0"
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
                  ? 'motion-safe:group-hover:animate-pixel-wink'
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
            'motion-safe:group-hover:animate-pixel-tick',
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

/** Each item is a fixed 65px wide, so the 39px icon centred in it lands on whole pixels. */
const PROFILE_ITEM =
  'group flex w-[65px] flex-col items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-4';

/**
 * The header and intro are carried over from the previous home page, minus
 * its `dark:` colours: this page stays white whatever the theme, so those
 * would turn the text near-white on white.
 *
 * The wave footer peeks in at the bottom of the screen the whole time: it is
 * sticky with its bottom pushed below the screen, so only the top half shows
 * (`--wave-peek` of `--wave-height`) and the page scrolls up behind it. At the
 * end of the page it reaches its own place and shows in full. The main area is
 * at least a screen tall minus the peek, so even a short page opens on just
 * the peek and scrolls down to the full wave.
 */
export function NewStoryPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-white text-black [--wave-height:clamp(240px,38vh,380px)] [--wave-peek:calc(var(--wave-height)*0.5)]">
      <main className="min-h-[calc(100dvh-var(--wave-peek))] flex-1 px-6 py-10 sm:px-10 sm:py-12 lg:py-16">
        <div className="mx-auto w-full max-w-xl">
          <header>
            <h1 className="font-pixel text-xl font-normal uppercase leading-5 text-neutral-900">
              Danyil Butov
            </h1>
            <p className="mt-1 text-sm text-neutral-500">Software Engineer</p>
          </header>

          <section className="mt-5" aria-label="About">
            <p className="text-sm leading-6 text-neutral-600">
              <strong className="font-semibold text-neutral-800">
                Passionate about building web applications that people genuinely
                enjoy using.
              </strong>{' '}
              Lately, I've been diving deeper into distributed systems and
              infrastructure while continuing to build and experiment with web
              technologies.
            </p>
          </section>

          {/* Grey at rest so they stay quiet. On hover the colour fades
              in, the Octocat blinks and the clock's hand goes round; with
              reduced motion only the colour changes. Now is a placeholder
              for the moment: it animates but does nothing. */}
          <nav aria-label="Profiles" className="mt-8 flex justify-center gap-8">
            {PROFILES.map(profile => {
              const content = (
                <>
                  <PixelIcon {...profile} />
                  <span className="font-pixel text-base uppercase leading-5 text-neutral-400 transition-colors duration-200 group-hover:text-neutral-600">
                    {profile.label}
                  </span>
                </>
              );
              return profile.href ? (
                <a
                  key={profile.label}
                  href={profile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={PROFILE_ITEM}
                >
                  {content}
                </a>
              ) : (
                <button
                  key={profile.label}
                  type="button"
                  aria-disabled="true"
                  className={cn(PROFILE_ITEM, 'cursor-not-allowed')}
                >
                  {content}
                </button>
              );
            })}
          </nav>

          <section className="mt-12 sm:mt-16" aria-label="Work">
            <ul>
              {JOBS.map(job => (
                <li key={job.company}>
                  <div aria-hidden className={DIVIDER} />
                  <div className="flex items-center gap-4 py-6">
                    {/* Placeholder for the company's logo. The text beside
                        it is three 16px lines, so it is exactly as tall. */}
                    <div
                      aria-hidden
                      className="h-12 w-12 shrink-0 bg-neutral-200"
                    />
                    <div className="min-w-0">
                      <h2 className="text-sm font-medium leading-4 text-neutral-900">
                        {job.company}
                      </h2>
                      <p className="text-xs leading-4 text-neutral-500">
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
          className="mx-auto mt-16 grid w-full max-w-5xl grid-cols-1 gap-x-1 gap-y-6 sm:mt-24 md:grid-cols-2"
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
      <WaveFooter className="sticky bottom-[calc(var(--wave-peek)-var(--wave-height))] h-[var(--wave-height)]" />
    </div>
  );
}
