'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import Image from 'next/image';

import { PhotoRow } from '@/components/sheet/photo-row';
import {
  type Dismiss,
  Sheet,
  SheetHeader,
  SheetRoute,
  useEntrance,
} from '@/components/sheet/sheet';
import { PHOTOS, PHOTOS_LINK_ID } from '@/lib/photos';
import { cn } from '@/lib/utils';

/** Cerulean from the wave's ocean ramp: the active thumbnail's outline. */
const ACCENT = '#33a8d5';

/**
 * The photo library at `/photos`, over the home page: a short intro, the
 * photos in a row with the current one centred, and a strip of thumbnails
 * along the bottom. See `SheetRoute` for `dismiss`.
 */
export function PhotoGallery({ dismiss }: { dismiss: Dismiss }) {
  return (
    <SheetRoute dismiss={dismiss} returnFocusTo={PHOTOS_LINK_ID}>
      {close => <Library onClose={close} />}
    </SheetRoute>
  );
}

function Library({ onClose }: { onClose: () => void }) {
  const reduce = useReducedMotion();
  const { rise } = useEntrance();
  const [index, setIndex] = useState(0);
  const strip = useRef<HTMLElement>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);

  // Keep the current thumbnail in view. This scrolls the strip only;
  // `scrollIntoView` would also scroll any clipped ancestor, sliding the
  // whole sheet sideways.
  useEffect(() => {
    const thumb = thumbs.current[index];
    const nav = strip.current;
    if (!thumb || !nav) return;
    const left = thumb.offsetLeft - (nav.clientWidth - thumb.offsetWidth) / 2;
    nav.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
  }, [index, reduce]);

  return (
    <Sheet label="Photo library" backdrop={PHOTOS[index].src} onClose={onClose}>
      <SheetHeader title="Photo library">
        <p className="mt-3 text-neutral-300">
          Everyday life, and the trips I take between studies.
        </p>
        <p className="mt-3 text-neutral-400">
          P.S. I&apos;m not a professional photographer, I just love capturing
          architecture and scenery.
        </p>
      </SheetHeader>

      <PhotoRow
        photos={PHOTOS}
        index={index}
        onIndexChange={setIndex}
        className="mt-6 min-h-0 flex-1 sm:mt-8"
      />

      <motion.nav
        {...rise(1)}
        ref={strip}
        aria-label="Photos"
        className="relative mt-5 flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-3 pt-1 [scrollbar-width:none] sm:mt-8 sm:gap-2 sm:pb-4"
      >
        {PHOTOS.map((photo, i) => (
          <button
            key={photo.src}
            ref={el => {
              thumbs.current[i] = el;
            }}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Photo ${i + 1}, ${photo.caption}`}
            aria-current={i === index}
            className={cn(
              'relative h-10 w-14 shrink-0 overflow-hidden outline-2 outline-offset-2 transition-opacity duration-150 ease-out focus-visible:outline focus-visible:outline-white/60 sm:h-12 sm:w-[72px]',
              i === index
                ? 'opacity-100 outline'
                : 'opacity-50 [@media(hover:hover)]:hover:opacity-90',
            )}
            style={i === index ? { outlineColor: ACCENT } : undefined}
          >
            <Image
              src={photo.src}
              alt=""
              fill
              sizes="72px"
              className="object-cover"
              draggable={false}
            />
          </button>
        ))}
      </motion.nav>
    </Sheet>
  );
}
