'use client';

import { useEffect, useRef } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  type MotionValue,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import Image from 'next/image';

import { useEntrance } from '@/components/sheet/sheet';
import { type Photo } from '@/lib/photos';
import { cn } from '@/lib/utils';

/** Only slides this close to the current one load their photo. */
const NEAR = 2;

/** How the row glides to a photo: a spring, so it keeps a throw's speed. */
const SNAP = { type: 'spring', duration: 0.55, bounce: 0 } as const;
const INSTANT = { duration: 0 } as const;
/** How small the row gets while held, and how it gets there and back. */
const LIFTED = 0.94;
const LIFT = { type: 'spring', duration: 0.35, bounce: 0 } as const;
/** Pixels a press must travel before it counts as a drag, not a click. */
const DRAG_START = 4;
/** How far past the first or last photo a drag still goes, as a fraction. */
const RESIST = 0.3;
/** Seconds of release speed a throw carries on for before it settles. */
const THROW = 0.2;
/** The most speed, in photos a second, a release carries into the settle. */
const MAX_SPEED = 2.5;
/** The glide into place after a drag: slower and calmer than `SNAP`. */
const SETTLE = { type: 'spring', duration: 0.8, bounce: 0 } as const;

/**
 * A row of photos with the current one centred and its caption under it.
 * The neighbours dim the further they sit from the centre.
 *
 * The arrow keys, a click on a neighbour, or `index` changing from outside
 * glide the row to a photo. The row can also be dragged: it lifts slightly
 * while held, follows the pointer across as many photos as you like,
 * carries on a little when thrown, and settles on the nearest photo,
 * reporting each photo it passes through `onIndexChange`.
 *
 * The stage is a size container, so the slides are sized from the space it
 * has (`className` gives it its size): as wide as fits, 4:3, leaving room
 * under them for the caption.
 */
export function PhotoRow({
  photos,
  index,
  onIndexChange,
  className,
}: {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const isPresent = useIsPresent();
  const { settle } = useEntrance();
  const track = useRef<HTMLDivElement>(null);
  // The drag in progress, if any; `moved` once it has passed `DRAG_START`.
  const drag = useRef<{
    id: number;
    x: number;
    from: number;
    step: number;
    moved: boolean;
  } | null>(null);
  // Set by a drag so the click that ends it doesn't also pick a photo.
  const dragged = useRef(false);
  // Set when a release has already started the glide to the new photo, so
  // the index change it causes doesn't start a second one.
  const settling = useRef(false);
  // The row's position, as a fractional photo index, so it can glide.
  const position = useMotionValue(index);
  // The row's scale: 1 at rest, `LIFTED` while it is held.
  const lift = useMotionValue(1);
  const lifted = useTransform(lift, scale => `scale(${scale})`);

  const last = photos.length - 1;
  const clamp = (i: number) => Math.max(0, Math.min(last, i));

  useEffect(() => {
    if (!isPresent) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') onIndexChange(Math.min(last, index + 1));
      else if (event.key === 'ArrowLeft') onIndexChange(Math.max(0, index - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPresent, index, last, onIndexChange]);

  // Glide to the new photo. A spring, so quick presses retarget smoothly
  // instead of restarting. While a drag is on, the drag moves the row.
  useEffect(() => {
    if (drag.current?.moved) return;
    if (settling.current) {
      settling.current = false;
      return;
    }
    const controls = animate(position, index, reduce ? INSTANT : SNAP);
    return () => controls.stop();
  }, [index, position, reduce]);

  // The row is centred on the current photo with CSS maths: `--w` and
  // `--gap` are the slide width and gap, `cqw` the stage's width.
  const transform = useTransform(
    position,
    p =>
      `translateX(calc(50cqw - var(--w) / 2 - ${p} * (var(--w) + var(--gap))))`,
  );

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    // One pointer at a time, so a second finger can't make the row jump.
    if (!event.isPrimary || drag.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const [first, second] = [...(track.current?.children ?? [])];
    if (!(first instanceof HTMLElement) || !(second instanceof HTMLElement))
      return;
    dragged.current = false;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      from: position.get(),
      // One photo and its gap, in px: how far a drag goes per photo.
      step: second.offsetLeft - first.offsetLeft,
      moved: false,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    const dx = event.clientX - current.x;
    if (!current.moved) {
      if (Math.abs(dx) < DRAG_START) return;
      // It's a drag: catch the row where it is, even mid-glide, take the
      // pointer so the drag carries on outside the stage, and lift.
      current.moved = true;
      dragged.current = true;
      position.stop();
      current.from = position.get();
      current.x = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!reduce) animate(lift, LIFTED, LIFT);
      return;
    }
    const raw = current.from - dx / current.step;
    // Past either end it gets heavier instead of stopping dead.
    const next =
      raw < 0 ? raw * RESIST : raw > last ? last + (raw - last) * RESIST : raw;
    position.set(next);
    const nearest = clamp(Math.round(next));
    if (nearest !== index) onIndexChange(nearest);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    drag.current = null;
    if (!current.moved) return;
    animate(lift, 1, reduce ? INSTANT : LIFT);
    // A throw carries on for a moment, then settles on the photo nearest to
    // where it would land, at most one past the one under the pointer. The
    // glide starts at the row's speed (capped), so there's no jolt on
    // release, and eases in calmly.
    const here = position.get();
    const speed = Math.max(
      -MAX_SPEED,
      Math.min(MAX_SPEED, position.getVelocity()),
    );
    const nearest = Math.round(here);
    const landing = Math.round(here + speed * THROW);
    const target = clamp(Math.max(nearest - 1, Math.min(nearest + 1, landing)));
    if (target !== index) {
      settling.current = true;
      onIndexChange(target);
    }
    animate(
      position,
      target,
      reduce ? INSTANT : { ...SETTLE, velocity: speed },
    );
  };

  return (
    <motion.div
      {...settle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={cn(
        'relative touch-pan-y select-none overflow-clip [container-type:size] active:cursor-grabbing [@media(hover:hover)]:cursor-grab',
        className,
      )}
    >
      <div className="flex h-full flex-col justify-center [--gap:12px] [--w:min(86cqw,calc((100cqh-40px)*4/3))] md:[--gap:40px] md:[--w:min(62cqw,calc((100cqh-40px)*4/3))]">
        {/* Lifts (scales down a touch) while the row is held. */}
        <motion.div style={{ transform: lifted }} className="shrink-0">
          <motion.div
            ref={track}
            style={{ transform }}
            className="flex gap-[var(--gap)]"
          >
            {photos.map((photo, i) => (
              <Slide
                key={photo.src}
                photo={photo}
                order={i}
                active={i === index}
                near={Math.abs(i - index) <= NEAR}
                position={position}
                onSelect={() => {
                  if (!dragged.current) onIndexChange(i);
                }}
              />
            ))}
          </motion.div>
        </motion.div>

        <div
          aria-live="polite"
          className="relative mt-4 h-6 shrink-0 text-center text-sm text-neutral-400"
        >
          <AnimatePresence initial={false}>
            <motion.p
              key={index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="absolute inset-0"
            >
              {photos[index].caption}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * One photo in the row. It dims the further it sits from the current one,
 * following the row as it glides, and a click on a neighbour moves to it.
 * Only photos near the current one load, so the row stays light.
 */
function Slide({
  photo,
  order,
  active,
  near,
  position,
  onSelect,
}: {
  photo: Photo;
  order: number;
  active: boolean;
  near: boolean;
  position: MotionValue<number>;
  onSelect: () => void;
}) {
  const opacity = useTransform(
    position,
    p => 1 - Math.min(Math.abs(p - order), 1) * 0.7,
  );

  return (
    <motion.div
      aria-hidden={!active}
      onClick={active ? undefined : onSelect}
      style={{ opacity }}
      className={cn(
        'relative aspect-[4/3] w-[var(--w)] shrink-0 overflow-hidden bg-white/5',
        !active && 'cursor-pointer',
      )}
    >
      {near && (
        <Image
          src={photo.src}
          alt={`Placeholder photo, ${photo.caption}`}
          fill
          sizes="(min-width: 768px) 62vw, 86vw"
          className="object-cover"
          draggable={false}
        />
      )}
    </motion.div>
  );
}
