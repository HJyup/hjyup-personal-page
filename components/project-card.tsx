'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';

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
  href,
  id,
  video,
  image,
}: {
  name: string;
  description: string;
  /** Where the card leads: the project's post. */
  href: string;
  /** So focus can come back to the card when the post closes. */
  id: string;
  video?: string;
  image?: string;
}) {
  const reduce = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    el.play().catch(() => {});
  }, [video]);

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
      <Link
        id={id}
        href={href}
        scroll={false}
        className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-4 focus-visible:ring-offset-page"
      >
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
        {/* 16:9 frame so demo videos and web screenshots fit cleanly without
          letterboxing or awkward crops. */}
        <div className="relative mt-2 aspect-video w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
          {video ? (
            <video
              ref={videoRef}
              src={video}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              disableRemotePlayback
              aria-hidden="true"
              tabIndex={-1}
              className="pointer-events-none h-full w-full object-cover"
            />
          ) : image ? (
            <Image
              src={image}
              alt={name}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          ) : null}
        </div>
      </Link>
    </motion.article>
  );
}
