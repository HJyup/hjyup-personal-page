import { type ReactNode } from 'react';
import { IconBrandGithub, IconBrandLinkedin } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';

import { ProjectCard } from '@/components/project-card';
import { WaveFooter } from '@/components/wave-footer/wave-footer';
import { PHOTOS_LINK_ID } from '@/lib/photos';
import { projectLinkId, PROJECTS } from '@/lib/projects';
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

/** An underlined link in running text. Placeholder links point to `#`. */
function TextLink({
  href = '#',
  children,
}: {
  href?: string;
  children: ReactNode;
}) {
  const external = href.startsWith('http');
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'opener referrer' : undefined}
      className="group text-neutral-900 dark:text-neutral-100"
    >
      <span className="underline decoration-neutral-300 underline-offset-[3px] transition-colors group-hover:decoration-neutral-500 dark:decoration-neutral-600 dark:group-hover:decoration-neutral-400">
        {children}
      </span>
    </a>
  );
}

/**
 * An inline logo followed by an underlined link. `border`
 * gives the logo a faint edge in dark mode, for a logo that is itself dark
 * and would otherwise melt into the page (Solidgate's black tile).
 */
function LogoLink({
  href = '#',
  logo,
  border = false,
  children,
}: {
  href?: string;
  logo: string;
  border?: boolean;
  children: ReactNode;
}) {
  return (
    <>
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
      <TextLink href={href}>{children}</TextLink>
    </>
  );
}

export function NewStoryPage() {
  return (
    // One screen: the content above, the sea below. `--wave-height` is the
    // footer's height; on screens too short for everything the page simply
    // scrolls. The page colour lives on <main>, not the wrapper, because
    // the wave sits on a layer behind the page.
    <div className="flex min-h-dvh flex-col text-neutral-900 [--wave-height:clamp(200px,32vh,340px)] dark:text-neutral-100">
      <main className="flex flex-1 flex-col bg-page px-6 pt-10 sm:px-10 sm:pt-12 lg:pt-14">
        {/* Full width up to a laptop or a 14" MacBook, then capped and
            centred, so wide monitors get margins instead of huge cards and
            icons far from the name. The wave still runs edge to edge. */}
        <div className="mx-auto w-full max-w-[1440px]">
          <div>
            <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                Danyil Butov
              </h1>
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

            <section
              aria-label="About"
              className="mt-7 max-w-2xl space-y-3 text-[14px] leading-6 text-neutral-700 dark:text-neutral-300"
            >
              <div>
                <p>
                  Incoming software engineer at{' '}
                  <LogoLink href="https://stripe.com" logo="/logo/stripe.png">
                    Stripe
                  </LogoLink>
                  .
                </p>
                <p className="pl-2">
                  <span aria-hidden className="mr-2 text-neutral-400">
                    –
                  </span>
                  Placeholder for a highlight, an award or the team
                </p>
              </div>
              <p>
                Studying CS & AI at the{' '}
                <LogoLink
                  href="https://www.ed.ac.uk"
                  logo="/logo/university-of-edinburgh.webp"
                >
                  University of Edinburgh
                </LogoLink>
                . Previously interned at{' '}
                <LogoLink href="https://wise.com" logo="/logo/wise.png">
                  Wise
                </LogoLink>
                , making developers&apos; lives easier, and{' '}
                {/* Phones get the shorter sentence. */}
                <span className="hidden sm:inline">worked full-time at </span>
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
                Outside of work, I enjoy tennis, piano, and{' '}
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
            className="mt-12 grid w-full grid-cols-1 gap-x-1 gap-y-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {PROJECTS.map(project => (
              <ProjectCard
                key={project.slug}
                name={project.name}
                description={project.description}
                href={`/projects/${project.slug}`}
                id={projectLinkId(project.slug)}
              />
            ))}
          </section>
        </div>
      </main>

      <WaveFooter className="h-[var(--wave-height)]" />
    </div>
  );
}
