'use client';

import {
  createContext,
  Fragment,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { IconX } from '@tabler/icons-react';
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from 'motion/react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { cn } from '@/lib/utils';

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * How a sheet leaves, which depends on how it was reached:
 *
 * - `back`: opened from a link on the home page, so the home page is still
 *   there underneath. It fades in, and on close fades out, steps back to
 *   `/` in the history and puts focus back on the link.
 * - `home`: reached straight from its URL or a refresh. It is there from the
 *   first paint, with no fade in, and on close fades out to the home page
 *   rendered underneath it, then moves to `/`.
 */
export type Dismiss = 'back' | 'home';

/** The id of the link that opened the sheet, for focus to go back to. */
const ReturnFocus = createContext<string | null>(null);

/**
 * A sheet that lives at its own URL, over the home page. `children` gets
 * the function that closes it, and should render a `Sheet`.
 */
export function SheetRoute({
  dismiss,
  returnFocusTo,
  children,
}: {
  dismiss: Dismiss;
  /** The id of the link that opens it on the home page. */
  returnFocusTo: string;
  children: (close: () => void) => ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  const leave = () => {
    if (dismiss === 'home') {
      router.push('/', { scroll: false });
      return;
    }
    router.back();
  };

  return (
    <ReturnFocus.Provider value={returnFocusTo}>
      <AnimatePresence initial={dismiss === 'back'} onExitComplete={leave}>
        {open && (
          <Fragment key="sheet">{children(() => setOpen(false))}</Fragment>
        )}
      </AnimatePresence>
    </ReturnFocus.Provider>
  );
}

/**
 * The entrances for what's on a sheet: `settle` for the photos, which come
 * up in the centre from just below full size, and `rise` for the rest,
 * which follows them in order, top to bottom. With reduced motion both only
 * fade.
 */
export function useEntrance() {
  const reduce = useReducedMotion();
  return {
    settle: {
      initial: { opacity: 0, transform: `scale(${reduce ? 1 : 0.96})` },
      animate: {
        opacity: 1,
        transform: 'scale(1)',
        transition: { duration: 0.5, ease: EASE_OUT, delay: 0.05 },
      },
    },
    rise: (order: number) => ({
      initial: { opacity: 0, transform: `translateY(${reduce ? 0 : 8}px)` },
      animate: {
        opacity: 1,
        transform: 'translateY(0px)',
        transition: {
          duration: 0.4,
          ease: EASE_OUT,
          delay: reduce ? 0 : 0.15 + order * 0.05,
        },
      },
    }),
  };
}

/**
 * A dark full-screen sheet over the page. Behind its content is `backdrop`,
 * a photo heavily blurred and darkened, so the room takes on its colours;
 * it crossfades when the photo changes. The close button sits in the top
 * right corner and stays there however far the content scrolls.
 *
 * The sheet fades in, and out quicker than it came. While it is up, the
 * page behind can't scroll and is inert, so focus stays in here, and Escape
 * closes it. With `scroll` the content scrolls inside the sheet and takes
 * focus, so the keyboard scrolls it; otherwise the close button takes it.
 * When it goes, focus returns to the link that opened it.
 */
export function Sheet({
  label,
  backdrop,
  onClose,
  scroll = false,
  children,
}: {
  label: string;
  backdrop: string;
  onClose: () => void;
  scroll?: boolean;
  children: ReactNode;
}) {
  const isPresent = useIsPresent();
  const returnFocusTo = useContext(ReturnFocus);
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    const page = [...document.body.children].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement && !el.contains(root) && !el.inert,
    );
    page.forEach(el => (el.inert = true));
    (scroll ? contentRef : closeRef).current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = '';
      page.forEach(el => (el.inert = false));
      // Back to the link that opened it, now that the page can take focus
      // again. Runs however the sheet goes, the browser's Back button too.
      if (returnFocusTo)
        document.getElementById(returnFocusTo)?.focus({ preventScroll: true });
    };
  }, [scroll, returnFocusTo]);

  useEffect(() => {
    if (!isPresent) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPresent, onClose]);

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.3, ease: EASE_OUT } }}
      exit={{ opacity: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
      className={cn(
        'fixed inset-0 isolate z-[100] overflow-clip bg-black text-white',
        !isPresent && 'pointer-events-none',
      )}
    >
      <Backdrop src={backdrop} />

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-3 top-3 z-10 rounded-full bg-black/30 p-2 text-neutral-300 backdrop-blur-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:right-4 sm:top-4"
      >
        <IconX size={20} stroke={1.5} aria-hidden />
      </button>

      <div
        ref={contentRef}
        tabIndex={scroll ? -1 : undefined}
        className={cn(
          'absolute inset-0',
          scroll
            ? 'overflow-y-auto overscroll-contain outline-none'
            : 'flex flex-col',
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}

/** A sheet's title and intro, top left, clear of the close button. */
export function SheetHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const { rise } = useEntrance();
  return (
    <motion.header
      {...rise(0)}
      className="shrink-0 px-5 pr-16 pt-5 sm:px-6 sm:pt-6"
    >
      <div className="max-w-[26rem] text-[15px] leading-6">
        <h2 className="font-semibold">{title}</h2>
        {children}
      </div>
    </motion.header>
  );
}

/** How long, in ms, the photo must stay put before the room changes. */
const BACKDROP_DELAY = 250;
/** How long, in seconds, a new photo takes to fade into the room. */
const BACKDROP_FADE = 0.6;

/**
 * The room: the current photo, blurred and mostly darkened. A new photo
 * fades in over the last one, and the room only follows once the photo
 * stays put for a moment. There are never more than two layers: a fast
 * scroll past many photos would otherwise stack a full-screen blurred
 * layer for each, more than the graphics card can draw in time, and parts
 * of the screen would blink out.
 */
function Backdrop({ src }: { src: string }) {
  const [front, setFront] = useState(src);
  const [back, setBack] = useState<string | null>(null);

  useEffect(() => {
    if (src === front) return;
    const timer = setTimeout(() => {
      setBack(front);
      setFront(src);
    }, BACKDROP_DELAY);
    return () => clearTimeout(timer);
  }, [src, front]);

  // Drop the old layer once the new one has faded in over it.
  useEffect(() => {
    if (!back) return;
    const timer = setTimeout(() => setBack(null), BACKDROP_FADE * 1000);
    return () => clearTimeout(timer);
  }, [back, front]);

  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-clip">
      {back && <BackdropLayer src={back} />}
      <motion.div
        key={front}
        className="absolute inset-[-10%]"
        initial={back ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: BACKDROP_FADE, ease: 'easeInOut' }}
      >
        <BackdropImage src={front} />
      </motion.div>
      <div className="absolute inset-0 bg-black/80" />
    </div>
  );
}

function BackdropLayer({ src }: { src: string }) {
  return (
    <div className="absolute inset-[-10%]">
      <BackdropImage src={src} />
    </div>
  );
}

function BackdropImage({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes="128px"
      className="object-cover blur-2xl"
    />
  );
}
