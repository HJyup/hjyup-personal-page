import { IconBrandGithub, IconBrandLinkedin } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';

import { ProjectCard } from '@/components/project-card';
import { WaveFooter } from '@/components/wave-footer/wave-footer';
import { PHOTOS_LINK_ID } from '@/lib/photos';
import { PROJECTS } from '@/lib/projects';
import { cn } from '@/lib/utils';

/** Profile links, top right, as icons. */
const PROFILES = [
  { label: 'GitHub', href: 'https://github.com/HJyup', Icon: IconBrandGithub },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/danyil-butov/',
    Icon: IconBrandLinkedin,
  },
];

/** The underline for links in running text. */
const UNDERLINE =
  'underline decoration-neutral-300 underline-offset-[3px] transition-colors group-hover:decoration-neutral-500 dark:decoration-neutral-600 dark:group-hover:decoration-neutral-400';

/**
 * An inline logo followed by an underlined name, all one link. The logo is
 * glued to the name's first word, so it never sits alone at a line's end.
 * From `sm` up the whole name stays on one line too; on phones the rest of a
 * long name can wrap, so narrow lines don't end early with big gaps. `border`
 * gives the logo a faint edge in dark mode, for a logo that is itself dark
 * and would otherwise melt into the page (Solidgate's black tile).
 */
function LogoLink({
  href,
  logo,
  border = false,
  children,
}: {
  href: string;
  logo: string;
  border?: boolean;
  children: string;
}) {
  const [first, ...rest] = children.split(' ');
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group text-neutral-900 dark:text-neutral-100"
    >
      <span className="sm:whitespace-nowrap">
        <span className="whitespace-nowrap">
          <Image
            src={logo}
            alt=""
            width={16}
            height={16}
            className={cn(
              'mr-1 inline-block h-4 w-4 shrink-0 rounded object-contain align-[-2px]',
              border &&
                'dark:outline dark:outline-1 dark:-outline-offset-1 dark:outline-white/10',
            )}
          />
          <span className={UNDERLINE}>{first}</span>
        </span>
        {rest.length > 0 && (
          <span className={UNDERLINE}>{` ${rest.join(' ')}`}</span>
        )}
      </span>
    </a>
  );
}

/**
 * A small dot in a round button, top left. It only answers to hover and
 * press for now; it will open something later.
 */
function MenuDot() {
  return (
    <button
      type="button"
      aria-label="Menu, coming soon"
      // Pulled left so the dot, not the button, lines up with the text.
      className="group -ml-[13px] grid size-8 place-items-center rounded-full transition-[background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 active:scale-95 [@media(hover:hover)]:hover:bg-neutral-100 dark:[@media(hover:hover)]:hover:bg-neutral-800"
    >
      <span className="size-1 rounded-full bg-neutral-400 transition-colors duration-150 group-hover:bg-neutral-900 dark:bg-neutral-500 dark:group-hover:bg-neutral-100" />
    </button>
  );
}

export function NewStoryPage() {
  return (
    // One screen: the content above, the sea below. `--wave-height` is the
    // footer's height; on screens too short for everything the page simply
    // scrolls. The wrapper has the page colour too, so the root's sea blue
    // (see WaveFooter) can't show through a hairline seam between the page
    // and the footer, which sits at a fractional pixel on most screens.
    <div className="flex min-h-dvh flex-col bg-page text-neutral-900 [--wave-height:clamp(140px,22vh,230px)] dark:text-neutral-100">
      <main className="flex flex-1 flex-col bg-page px-2 pb-16 pt-4">
        {/* Almost edge to edge: the grid sits 6px in, the text 20px. Only
            screens wider than 1920px get margins, so cards don't grow huge
            and the icons don't drift far from everything. The wave still
            runs edge to edge. */}
        <div className="mx-auto w-full max-w-[1920px]">
          <div className="md:px-1.5">
            {/* A slim top bar: a small round button on the left, profiles on
                the right. The text and the bar sit in from the edges; the
                project grid runs almost edge to edge below them. */}
            <header className="flex h-8 items-center justify-between px-1 md:px-2.5">
              <MenuDot />
              <nav aria-label="Profiles" className="flex items-center gap-3">
                {PROFILES.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="rounded-sm text-neutral-500 transition-colors hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-page dark:text-neutral-400 dark:hover:text-neutral-100"
                  >
                    <Icon size={20} stroke={1.5} aria-hidden />
                  </a>
                ))}
              </nav>
            </header>

            {/* Who, then what before, then the rest. The opening line is
                brighter so it reads first; lines stay short enough to read
                comfortably. */}
            {/* As far below the top bar's icons as the projects are below
                this text: the projects' margin less the 6px of bar under
                the icons. */}
            <section
              aria-label="About"
              className="mt-[24px] max-w-[35rem] space-y-3 px-1 sm:text-pretty md:px-2.5 text-[14px] leading-5 text-neutral-600 sm:mt-[30px] dark:text-neutral-400"
            >
              <div>
                <p className="text-neutral-900 dark:text-neutral-100">
                  I&apos;m Danyil Butov, a CS & AI student at the{' '}
                  <LogoLink
                    href="https://www.ed.ac.uk"
                    logo="/logo/university-of-edinburgh.webp"
                  >
                    University of Edinburgh
                  </LogoLink>{' '}
                  and an incoming software engineer at{' '}
                  <LogoLink href="https://stripe.com" logo="/logo/stripe.png">
                    Stripe
                  </LogoLink>
                  .
                </p>
              </div>
              <p>
                Previously, I interned at{' '}
                <LogoLink href="https://wise.com" logo="/logo/wise.png">
                  Wise
                </LogoLink>
                , making developers&apos; lives easier, and{' '}
                {/* Phones get the shorter sentence. */}
                <span className="hidden sm:inline">
                  worked <span className="whitespace-nowrap">full-time</span>{' '}
                  at{' '}
                </span>
                <LogoLink
                  href="https://solidgate.com"
                  logo="/logo/solidgate.png"
                  border
                >
                  Solidgate
                </LogoLink>{' '}
                on the Finance Engineering team.
              </p>
              <p>
                Outside of work, I play tennis and piano, and love{' '}
                <Link
                  id={PHOTOS_LINK_ID}
                  href="/photos"
                  scroll={false}
                  className="group rounded-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-page dark:text-neutral-100"
                >
                  <span className="underline decoration-neutral-300 underline-offset-[3px] transition-colors group-hover:decoration-neutral-500 dark:decoration-neutral-600 dark:group-hover:decoration-neutral-400">
                    photography
                  </span>
                </Link>
                .
              </p>
            </section>
          </div>

          {/* Full width, past the text column on purpose so the images have
            room: three across from 1024px, two from 640px, one on phones. */}
          <section
            aria-label="Projects"
            className="mt-8 grid w-full grid-cols-1 gap-x-1 gap-y-8 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3"
          >
            {PROJECTS.map(project => (
              <ProjectCard
                key={project.name}
                name={project.name}
                description={project.description}
              />
            ))}
          </section>
        </div>
      </main>

      <WaveFooter className="h-[var(--wave-height)]" />
    </div>
  );
}
