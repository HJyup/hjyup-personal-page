'use client';

import { useEffect, useMemo, useRef } from 'react';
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
const NEAR = 4;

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
const THROW = 0.3;
/** The most speed, in photos a second, a release carries into the glide. */
const MAX_SPEED = 12;
/** The glide onto a photo after a drag or a scroll: slow and calm. */
const SETTLE = { type: 'spring', duration: 0.8, bounce: 0 } as const;
/** How long scrolling must pause, in ms, before the row settles. */
const SCROLL_END = 140;

/**
 * A slide's width, in CSS: as wide as its photo's shape allows at the row's
 * height (`--h`), but no wider than `--max`. Its height follows from its
 * shape, so every photo shows whole, portrait or landscape.
 */
const slideWidth = (ratio: number) => `min(var(--h) * ${ratio}, var(--max))`;

/**
 * Where each slide's centre sits along the row, and the distance from each
 * centre to the next, as CSS lengths. The row is positioned with these, so
 * it is in place from the first paint, before any script has measured it.
 */
function rowGeometry(photos: Photo[]) {
  const widths = photos.map(photo => slideWidth(photo.ratio));
  const centres: string[] = [];
  const steps: string[] = [];
  let before = '0px';
  widths.forEach((width, i) => {
    centres.push(`(${before} + ${width} / 2)`);
    before = `${before} + ${width} + var(--gap)`;
    if (i < widths.length - 1)
      steps.push(`(${width} / 2 + var(--gap) + ${widths[i + 1]} / 2)`);
  });
  return { centres, steps };
}

/** The point `p` (a fractional photo index) along centres measured in px. */
function pointAt(centres: number[], p: number) {
  if (centres.length < 2) return centres[0] ?? 0;
  const i = Math.max(0, Math.min(centres.length - 2, Math.floor(p)));
  return centres[i] + (p - i) * (centres[i + 1] - centres[i]);
}

/** The fractional photo index at `x` px along the row; `pointAt` reversed. */
function indexAt(centres: number[], x: number) {
  if (centres.length < 2) return 0;
  let i = 0;
  while (i < centres.length - 2 && x > centres[i + 1]) i++;
  return i + (x - centres[i]) / (centres[i + 1] - centres[i]);
}

/**
 * A row of photos with the current one centred and its caption under it.
 * The neighbours dim the further they sit from the centre.
 *
 * The arrow keys, a click on a neighbour, or `index` changing from outside
 * glide the row to a photo. The row can also be dragged: it lifts slightly
 * while held, follows the pointer across as many photos as you like,
 * carries on as far as a throw's speed takes it, and settles on the
 * nearest photo. Two-finger trackpad scrolling and the mouse wheel move it
 * freely too, settling once they stop. While it moves freely it reports
 * each photo it passes through `onIndexChange`.
 *
 * The stage is a size container, so the slides are sized from the space it
 * has (`className` gives it its size): as tall as fits, leaving room under
 * them for the caption, each as wide as its photo's shape.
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
    centres: number[];
    moved: boolean;
  } | null>(null);
  // Set by a drag so the click that ends it doesn't also pick a photo.
  const dragged = useRef(false);
  // True while a drag, a scroll or the glide after one moves the row
  // freely. Meanwhile the row reports the photo nearest the centre as it
  // goes, rather than gliding to `index`.
  const free = useRef(false);
  // The last photo the row reported, to tell its own index changes from
  // ones made outside (thumbnails, arrow keys).
  const reported = useRef(index);
  const glideId = useRef(0);
  const report = useRef(onIndexChange);
  const stage = useRef<HTMLDivElement>(null);
  // The row's position, as a fractional photo index, so it can glide.
  const position = useMotionValue(index);
  // The row's scale: 1 at rest, `LIFTED` while it is held.
  const lift = useMotionValue(1);
  const lifted = useTransform(lift, scale => `scale(${scale})`);

  const last = photos.length - 1;
  const clamp = (i: number) => Math.max(0, Math.min(last, i));

  useEffect(() => {
    report.current = onIndexChange;
  });

  // Each slide's centre in px, so drags and scrolls can turn pixels into
  // photos. Measured when needed: layout ignores the row's transform.
  const measure = () =>
    [...(track.current?.children ?? [])].map(slide =>
      slide instanceof HTMLElement
        ? slide.offsetLeft + slide.offsetWidth / 2
        : 0,
    );

  // Report the photo nearest the centre while the row moves freely.
  useEffect(
    () =>
      position.on('change', p => {
        if (!free.current) return;
        const nearest = Math.max(0, Math.min(last, Math.round(p)));
        if (nearest === reported.current) return;
        reported.current = nearest;
        report.current(nearest);
      }),
    [position, last],
  );

  // Glide onto a photo at the end of a drag or a scroll, starting at the
  // row's own speed so there is no jolt.
  const glideTo = (target: number, velocity: number) => {
    const id = ++glideId.current;
    free.current = true;
    if (target !== reported.current) {
      reported.current = target;
      report.current(target);
    }
    animate(position, target, reduce ? INSTANT : { ...SETTLE, velocity }).then(
      () => {
        if (glideId.current === id) free.current = false;
      },
    );
  };

  // Two-finger scrolling on a trackpad (and a mouse wheel) moves the row
  // freely, with the system's own momentum; once it stops, the row settles
  // on the nearest photo. React's wheel events can't cancel the page's own
  // scrolling, so this listens directly.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (event: WheelEvent) => {
      const delta =
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (!delta || drag.current?.moved) return;
      event.preventDefault();
      const centres = measure();
      if (centres.length < 2) return;
      // Lines (some mouse wheels) to px.
      const px = event.deltaMode === 1 ? delta * 40 : delta;
      ++glideId.current;
      free.current = true;
      position.stop();
      const next = indexAt(centres, pointAt(centres, position.get()) + px);
      position.set(Math.max(0, Math.min(last, next)));
      clearTimeout(timer);
      timer = setTimeout(
        () => glideTo(clamp(Math.round(position.get())), 0),
        SCROLL_END,
      );
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      clearTimeout(timer);
    };
  });

  useEffect(() => {
    if (!isPresent) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') onIndexChange(Math.min(last, index + 1));
      else if (event.key === 'ArrowLeft') onIndexChange(Math.max(0, index - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPresent, index, last, onIndexChange]);

  // Glide to a photo picked from outside (arrow keys, thumbnails). A
  // spring, so quick presses retarget smoothly instead of restarting.
  // Index changes the row reported itself, while moving freely, are skipped.
  useEffect(() => {
    if (free.current && index === reported.current) return;
    ++glideId.current;
    free.current = false;
    reported.current = index;
    const controls = animate(position, index, reduce ? INSTANT : SNAP);
    return () => controls.stop();
  }, [index, position, reduce]);

  // The row is centred on the current photo with CSS maths, `cqw` being
  // the stage's width. Between photos it moves along the step between them.
  const geometry = useMemo(() => rowGeometry(photos), [photos]);
  const transform = useTransform(position, p => {
    const { centres, steps } = geometry;
    if (!steps.length) return `translateX(calc(50cqw - ${centres[0]}))`;
    const i = Math.max(0, Math.min(steps.length - 1, Math.floor(p)));
    return `translateX(calc(50cqw - ${centres[i]} - ${p - i} * ${steps[i]}))`;
  });

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    // One pointer at a time, so a second finger can't make the row jump.
    if (!event.isPrimary || drag.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const centres = measure();
    if (centres.length < 2) return;
    dragged.current = false;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      from: position.get(),
      centres,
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
      ++glideId.current;
      free.current = true;
      position.stop();
      current.from = position.get();
      current.x = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!reduce) animate(lift, LIFTED, LIFT);
      return;
    }
    const { centres } = current;
    const raw = indexAt(centres, pointAt(centres, current.from) - dx);
    // Past either end it gets heavier instead of stopping dead.
    const next =
      raw < 0 ? raw * RESIST : raw > last ? last + (raw - last) * RESIST : raw;
    position.set(next);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    drag.current = null;
    if (!current.moved) return;
    animate(lift, 1, reduce ? INSTANT : LIFT);
    // A throw carries on as far as its speed takes it, then settles on the
    // photo nearest to where it would land.
    const speed = Math.max(
      -MAX_SPEED,
      Math.min(MAX_SPEED, position.getVelocity()),
    );
    glideTo(clamp(Math.round(position.get() + speed * THROW)), speed);
  };

  return (
    <motion.div
      ref={stage}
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
      <div className="flex h-full flex-col justify-center [--gap:12px] [--h:calc(100cqh-40px)] [--max:86cqw] md:[--gap:40px] md:[--max:62cqw]">
        {/* Lifts (scales down a touch) while the row is held. */}
        <motion.div style={{ transform: lifted }} className="shrink-0">
          <motion.div
            ref={track}
            style={{ transform }}
            className="flex items-center gap-[var(--gap)]"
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
      style={{
        opacity,
        width: slideWidth(photo.ratio),
        aspectRatio: photo.ratio,
      }}
      className={cn(
        'relative shrink-0 overflow-hidden bg-white/5',
        !active && 'cursor-pointer',
      )}
    >
      {near && (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={
            photo.ratio < 1
              ? '(min-width: 768px) 35vw, 86vw'
              : '(min-width: 768px) 62vw, 86vw'
          }
          className="object-cover"
          draggable={false}
        />
      )}
    </motion.div>
  );
}
