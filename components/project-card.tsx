'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import Image from 'next/image';

/** A soft ease-out, so the pixel and the title glide to a stop. */
const EASE_OUT = [0.25, 1, 0.5, 1] as const;
// Out is quicker than in, so leaving never feels like it lingers.
const IN = { duration: 0.4, ease: EASE_OUT };
const OUT = { duration: 0.3, ease: EASE_OUT };
const INSTANT = { duration: 0 };

/** Cerulean from the wave's ocean ramp. */
const MARKER = '#33a8d5';
/** The marker is one wave pixel (3px) wide; the title moves over by that plus a gap. */
const PUSH = 12;

/**
 * One project in the gallery: its name and a few grey words, then its image.
 * Hovering anywhere on it brings in a single blue wave pixel before the name
 * and nudges the title over to make room. Motion's hover ignores touch, so it
 * never sticks on a phone; with reduced motion the pixel only fades.
 */
export function ProjectCard({
  name,
  description,
  video,
  image,
}: {
  name: string;
  description: string;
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
      {/* Sized and spaced after willphan.com's captions: 13px, 4px in from
          the image's edge, 12px between name and description and between
          the text and the image. */}
      <h2 className="relative text-[13px] leading-5 text-neutral-900 dark:text-neutral-100">
        {/* 6px in, as tall as the capitals and level with them: at 13px on
            a 20px line, PP Mori's capitals run from about 5px to 14px. On
            hover the title moves over to 16px to make room. */}
        <motion.span
          aria-hidden
          variants={marker}
          className="absolute left-1.5 top-[5px] h-[9px] w-[3px]"
          style={{ backgroundColor: MARKER }}
        />
        <motion.span variants={title} className="ml-1 inline-block">
          {name}{' '}
          <span className="ml-2 text-neutral-500 dark:text-neutral-400">
            {description}
          </span>
        </motion.span>
      </h2>
      {/* 16:9 frame so demo videos and web screenshots fit cleanly without
          letterboxing or awkward crops. */}
      <div className="relative mt-3 aspect-video w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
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
    </motion.article>
  );
}
