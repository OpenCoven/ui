"use client";

import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Pause,
  Play,
  RotateCw,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";

import { Button } from "@opencoven/ui/components/ui/button";
import { cn } from "@opencoven/ui/lib/utils";

type BrowserWindowProps = Omit<ComponentProps<"div">, "children"> & {
  /** Pages to cycle through. Ignored when `children` is provided. */
  pages?: ReadonlyArray<BrowserWindowPage>;
  /** A single page of live content. */
  children?: ReactNode;
  /** Address shown for `children`, and when a page list is empty. */
  url?: string;
  /** Accessible name for the window. */
  label?: string;
  chrome?: "compact" | "tabs";
  frame?: "inset" | "solid";
  dots?: "mono" | "color";
  /** Viewport width / height. Ignored when `height` is set. */
  aspect?: number;
  height?: number | string;
  fit?: "cover" | "contain";
  transition?: "blur" | "slide" | "fade";
  autoplay?: boolean;
  /** Milliseconds per page; never shorter than one second. */
  interval?: number;
  loop?: boolean;
  pauseOnHover?: boolean;
  controls?: boolean;
  loader?: boolean;
  defaultPage?: number;
  onPageChange?: (index: number) => void;
};

type BrowserWindowPage = {
  /** Display label only; nothing is fetched or navigated. */
  url: string;
  title?: string;
  src?: string;
  alt?: string;
  content?: ReactNode;
};

const noPages: ReadonlyArray<BrowserWindowPage> = [];
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(notify: () => void) {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia(reducedMotionQuery).matches
  );
}

function subscribeDocumentVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

const documentIsVisible = () => document.visibilityState !== "hidden";
// The server cannot know either answer, so it renders the still state.
const serverReducedMotion = () => true;
const serverDocumentVisible = () => true;

const dotTone = {
  mono: [
    "bg-muted-foreground/35",
    "bg-muted-foreground/35",
    "bg-muted-foreground/35",
  ],
  // Close, minimize, zoom carried by the house state inks, not macOS hex.
  color: ["bg-destructive", "bg-warning", "bg-success"],
};

const pageEntrance = {
  fade: "",
  blur: "starting:scale-[1.015] starting:blur-sm",
  slide: "starting:translate-y-3",
};

function BrowserWindow({
  pages = noPages,
  children,
  url = "localhost:3000",
  label = "Browser preview",
  chrome = "compact",
  frame = "inset",
  dots = "mono",
  aspect = 1.6,
  height,
  fit = "cover",
  transition = "blur",
  autoplay = true,
  interval = 4600,
  loop = true,
  pauseOnHover = true,
  controls = true,
  loader = true,
  defaultPage = 0,
  onPageChange,
  className,
  onMouseEnter,
  onMouseLeave,
  onFocusCapture,
  onBlurCapture,
  ref: forwardedRef,
  ...props
}: BrowserWindowProps) {
  const single = children !== undefined;
  const list = single ? [{ url, content: children }] : pages;
  const count = list.length;

  const [index, setIndex] = useState(() => Math.trunc(defaultPage) || 0);
  const [revision, setRevision] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    serverReducedMotion,
  );
  const documentVisible = useSyncExternalStore(
    subscribeDocumentVisibility,
    documentIsVisible,
    serverDocumentVisible,
  );

  const root = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  // A consumer's ref must not replace ours, or the off-screen pause is lost.
  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const notifyPageChange = useRef(onPageChange);
  useEffect(() => {
    notifyPageChange.current = onPageChange;
  }, [onPageChange]);

  const active = Math.max(0, Math.min(index, count - 1));
  const page = list[active];
  const atStart = !loop && active === 0;
  const atEnd = !loop && active === count - 1;

  function goTo(next: number) {
    if (count < 2) return;
    const target = loop
      ? (next + count) % count
      : Math.max(0, Math.min(next, count - 1));
    if (target === active) return;
    setIndex(target);
    onPageChange?.(target);
  }

  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const canAutoplay = autoplay && count > 1 && !reducedMotion;
  const playing =
    canAutoplay &&
    !paused &&
    !focused &&
    !(pauseOnHover && hovered) &&
    inView &&
    documentVisible &&
    !atEnd;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => {
        const target = (active + 1) % count;
        setIndex(target);
        notifyPageChange.current?.(target);
      },
      Math.max(1000, interval),
    );
    return () => window.clearTimeout(timer);
  }, [playing, active, count, interval, revision]);

  return (
    <div
      {...props}
      ref={setRoot}
      role="group"
      aria-label={label}
      data-slot="browser-window"
      data-chrome={chrome}
      data-frame={frame}
      data-dots={dots}
      className={cn(
        "@container w-full min-w-0 overflow-hidden rounded-xl border bg-muted text-muted-foreground shadow-[var(--elevation-2)]",
        className,
      )}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        setHovered(true);
      }}
      onMouseLeave={(event) => {
        onMouseLeave?.(event);
        setHovered(false);
      }}
      // Focus inside the page pauses it, so content never changes under a
      // keyboard user. Focus on the toolbar does not, or Resume could not work.
      onFocusCapture={(event) => {
        onFocusCapture?.(event);
        setFocused(viewport.current?.contains(event.target) ?? false);
      }}
      onBlurCapture={(event) => {
        onBlurCapture?.(event);
        if (!viewport.current?.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
    >
      {chrome === "tabs" && count > 0 && (
        <div
          role="group"
          aria-label="Pages"
          data-slot="browser-window-tabs"
          className="flex gap-1 overflow-x-auto border-b px-2 pt-2"
        >
          {list.map((item, position) => (
            <button
              key={`${item.url}-${position}`}
              type="button"
              aria-pressed={position === active}
              onClick={() => goTo(position)}
              className="inline-flex max-w-48 shrink-0 items-center gap-2 rounded-t-md border border-b-0 border-transparent px-3 py-1.5 text-xs font-medium transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 focus-visible:ring-inset aria-pressed:border-border aria-pressed:bg-background aria-pressed:text-foreground"
            >
              <Globe aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{item.title ?? item.url}</span>
            </button>
          ))}
        </div>
      )}

      <div
        data-slot="browser-window-toolbar"
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 @md:grid-cols-[minmax(7rem,1fr)_minmax(0,2fr)_minmax(7rem,1fr)] @md:gap-3"
      >
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="hidden shrink-0 gap-1.5 @xs:flex">
            {dotTone[dots].map((tone, position) => (
              <span
                key={position}
                className={cn("size-2.5 rounded-full", tone)}
              />
            ))}
          </div>
          {controls && (
            <div className="flex items-center">
              <Button
                type="button"
                variant="ghost"
                density="compact"
                size="icon"
                aria-label="Previous page"
                disabled={count < 2 || atStart}
                onClick={() => goTo(active - 1)}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                density="compact"
                size="icon"
                aria-label="Next page"
                disabled={count < 2 || atEnd}
                onClick={() => goTo(active + 1)}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        <div
          data-slot="browser-window-address"
          title={page?.url ?? url}
          className="flex h-7 min-w-0 items-center justify-center gap-2 rounded-md border bg-background px-3 text-xs"
        >
          <Globe aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="numeric truncate">{page?.url ?? url}</span>
        </div>

        <div className="flex items-center justify-end">
          {canAutoplay && (
            <Button
              type="button"
              variant="ghost"
              density="compact"
              size="icon"
              aria-label={paused ? "Resume autoplay" : "Pause autoplay"}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? (
                <Play aria-hidden="true" />
              ) : (
                <Pause aria-hidden="true" />
              )}
            </Button>
          )}
          {controls && (
            <Button
              type="button"
              variant="ghost"
              density="compact"
              size="icon"
              aria-label="Reload preview"
              disabled={!page}
              onClick={() => setRevision((value) => value + 1)}
            >
              <RotateCw aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <div
        ref={viewport}
        data-slot="browser-window-viewport"
        className={cn(
          "relative isolate overflow-hidden bg-background text-foreground",
          frame === "inset" ? "mx-1.5 mb-1.5 rounded-lg border" : "border-t",
        )}
        style={
          height === undefined
            ? { aspectRatio: Math.max(0.1, aspect) }
            : { height }
        }
      >
        {loader && page && (
          <span
            key={`loader-${active}-${revision}`}
            aria-hidden="true"
            data-slot="browser-window-loader"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 origin-left bg-primary opacity-0 [transition:scale_520ms_var(--motion-ease),opacity_180ms_linear_480ms] motion-reduce:hidden starting:scale-x-0 starting:opacity-100"
          />
        )}
        <div
          key={`${active}-${revision}`}
          data-slot="browser-window-page"
          className={cn(
            "size-full transition-[opacity,filter,scale,translate] duration-[var(--motion-slow)] ease-[var(--motion-ease)] motion-reduce:transition-none starting:opacity-0",
            pageEntrance[transition],
            page?.content == null ? "overflow-hidden" : "overflow-auto",
          )}
        >
          {page?.content ??
            (page?.src ? (
              <img
                src={page.src}
                alt={page.alt ?? page.title ?? "Page preview"}
                draggable={false}
                className={cn(
                  "block size-full object-top",
                  fit === "contain" ? "object-contain" : "object-cover",
                )}
              />
            ) : (
              <div className="grid size-full place-items-center p-6 text-center text-sm text-muted-foreground">
                Add a screenshot or page content.
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

export { BrowserWindow, type BrowserWindowPage, type BrowserWindowProps };
