'use client';

import { motion, useReducedMotion, type Variants } from 'motion/react';

/** A soft ease-out, so the pixel and the title glide to a stop. */
const EASE_OUT = [0.25, 1, 0.5, 1] as const;
// Out is quicker than in, so leaving never feels like it lingers.
const IN = { duration: 0.4, ease: EASE_OUT };
const OUT = { duration: 0.3, ease: EASE_OUT };
const INSTANT = { duration: 0 };

/** Cerulean from the wave's ocean ramp. */
const MARKER = '#33a8d5';
/** The marker is one wave pixel (3px) wide; the title moves over by that plus a gap. */
const PUSH = 9;

/**
 * One project in the gallery: its name and a few grey words, then its image.
 * Hovering anywhere on it brings in a single blue wave pixel before the name
 * and nudges the title over to make room. Motion's hover ignores touch, so it
 * never sticks on a phone; with reduced motion the pixel only fades.
 */
export function ProjectCard({
  name,
  description,
}: {
  name: string;
  description: string;
}) {
  const reduce = useReducedMotion();

  // The pixel fades either way; with reduced motion it just doesn't slide,
  // and the title steps over to make room instead of gliding.
  const marker: Variants = {
    rest: {
      opacity: 0,
      transform: `translateX(${reduce ? 0 : -3}px)`,
      transition: OUT,
    },
    hover: { opacity: 1, transform: 'translateX(0px)', transition: IN },
  };
  const title: Variants = {
    rest: { transform: 'translateX(0px)', transition: reduce ? INSTANT : OUT },
    hover: {
      transform: `translateX(${PUSH}px)`,
      transition: reduce ? INSTANT : IN,
    },
  };

  return (
    <motion.article initial="rest" animate="rest" whileHover="hover">
      <h2 className="relative text-sm text-neutral-900 dark:text-neutral-100">
        {/* Starts where the title starts (its `ml-0.5`), as tall as the
            capitals and level with them: at 14px on a 20px line, PP Mori's
            capitals run from 4px to about 14px. */}
        <motion.span
          aria-hidden
          variants={marker}
          className="absolute left-0.5 top-1 h-2.5 w-[3px]"
          style={{ backgroundColor: MARKER }}
        />
        <motion.span variants={title} className="ml-0.5 inline-block">
          {name}{' '}
          <span className="ml-1 text-neutral-500 dark:text-neutral-400">
            {description}
          </span>
        </motion.span>
      </h2>
      {/* Placeholder until there is a screenshot or video. */}
      <div
        aria-hidden
        className="mt-2 aspect-[3/2] w-full bg-neutral-100 dark:bg-neutral-900"
      />
    </motion.article>
  );
}
