'use client';

import { useState } from 'react';
import { motion } from 'motion/react';

import { PhotoRow } from '@/components/sheet/photo-row';
import {
  type Dismiss,
  Sheet,
  SheetHeader,
  SheetRoute,
  useEntrance,
} from '@/components/sheet/sheet';
import { findProject, type Project, projectLinkId } from '@/lib/projects';

/**
 * A project's post at `/projects/<slug>`, over the home page, in the same
 * sheet as the photo library: the project's name, intro and links at the
 * top left, its photos in a row opening on the middle one, and the post
 * below them. The sheet scrolls; the close button stays put. See
 * `SheetRoute` for `dismiss`.
 */
export function ProjectPost({
  slug,
  dismiss,
}: {
  slug: string;
  dismiss: Dismiss;
}) {
  const project = findProject(slug);
  if (!project) return null;
  return (
    <SheetRoute dismiss={dismiss} returnFocusTo={projectLinkId(slug)}>
      {close => <Post project={project} onClose={close} />}
    </SheetRoute>
  );
}

function Post({ project, onClose }: { project: Project; onClose: () => void }) {
  const { rise } = useEntrance();
  // Opens on the middle photo, so there is one either side of it.
  const [index, setIndex] = useState(Math.floor(project.photos.length / 2));

  return (
    <Sheet
      label={project.name}
      backdrop={project.photos[index].src}
      onClose={onClose}
      scroll
    >
      <SheetHeader title={project.name}>
        <p className="mt-3 text-neutral-300">
          {project.description}. {project.summary}
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          {project.links.map(link => (
            <li key={link.label}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-sm text-white underline decoration-white/40 underline-offset-[3px] transition-colors hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {link.label}
                <span aria-hidden className="ml-0.5 text-neutral-400">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </SheetHeader>

      {/* As tall as the photo needs at this width (4:3, plus the caption),
          up to 60% of the screen. */}
      <PhotoRow
        photos={project.photos}
        index={index}
        onIndexChange={setIndex}
        className="mt-8 h-[min(60svh,calc(86vw*3/4+40px))] md:h-[min(60svh,680px,calc(62vw*3/4+40px))]"
      />

      <motion.article
        {...rise(1)}
        className="mx-auto max-w-[38rem] px-5 pb-24 pt-14 sm:px-6 sm:pt-20"
      >
        {project.sections.map(section => (
          <section key={section.heading} className="mt-12 first:mt-0">
            <h3 className="text-lg font-semibold tracking-tight">
              {section.heading}
            </h3>
            {section.paragraphs.map(paragraph => (
              <p
                key={paragraph}
                className="mt-3 text-[15px] leading-7 text-neutral-300"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </motion.article>
    </Sheet>
  );
}
