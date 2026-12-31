"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
} from "react";

import { cn } from "@opencoven/ui/lib/utils";

type FanHoverItem = {
  id: string;
  title: string;
  href: string;
  detail?: string;
  count?: number;
  /** Front card first. Covers are decoration: the title names the deck. */
  covers: ReadonlyArray<ReactNode>;
};

type FanHoverProps = Omit<ComponentPropsWithoutRef<"ul">, "children"> & {
  items: ReadonlyArray<FanHoverItem>;
  /** Accessible name for the list of decks. */
  label: string;
  /** Degrees between the first and last card of an open deck. */
  spread?: number;
  /** Card edges stacked behind a closed deck, up to 16. */
  layers?: number;
  /** Raise each deck and count up its total when it scrolls into view. */
  animateIn?: boolean;
  /** Called with the open deck's id, or null when every deck is closed. */
  onActiveChange?: (id: string | null) => void;
};

const cardStagger = 25;
const deckStagger = 80;
const countDuration = 900;

function canAnimate(element: HTMLElement) {
  return (
    typeof element.animate === "function" &&
    typeof IntersectionObserver === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/** Counts up to the rendered total and returns a function that settles it. */
function countUp(element: HTMLElement, delay: number) {
  const started = performance.now() + delay;
  let frame = 0;
  const show = (progress: number) => {
    const total = Number(element.dataset.count);
    element.textContent = String(
      progress === 1 ? total : Math.round(total * (1 - (1 - progress) ** 3)),
    );
  };
  const tick = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - started) / countDuration));
    show(progress);
    if (progress < 1) frame = requestAnimationFrame(tick);
  };
  show(0);
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    show(1);
  };
}

function FanHover({
  items,
  label,
  spread = 27,
  layers = 6,
  animateIn = true,
  onActiveChange,
  className,
  ...props
}: FanHoverProps) {
  const list = useRef<HTMLUListElement>(null);
  // Set while a touch is down: whether its deck was already open.
  const touchedOpen = useRef<boolean | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  // A pointer wins while it is over a deck, then focus takes over again.
  const active = pointed ?? focused;
  const edges = Math.max(0, Math.min(16, Math.trunc(layers) || 0));

  function update(nextPointed: string | null, nextFocused: string | null) {
    setPointed(nextPointed);
    setFocused(nextFocused);
    const next = nextPointed ?? nextFocused;
    if (next !== active) onActiveChange?.(next);
  }

  // Touch has no "leave", so a tap anywhere else closes the deck.
  useEffect(() => {
    if (pointed === null) return;
    const close = (event: PointerEvent) => {
      const deck =
        event.target instanceof Element &&
        event.target.closest('[data-slot="fan-hover-deck"]');
      if (!deck || !list.current?.contains(deck)) update(null, focused);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  });

  // Decks are visible in the markup and only hidden once they can be revealed.
  useLayoutEffect(() => {
    const root = list.current;
    if (!animateIn || !root || !canAnimate(root)) return;
    const settle: Array<() => void> = [];
    const entrances = new Map<Element, Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }, order) => {
            const delay = order * deckStagger;
            const entrance = entrances.get(target);
            observer.unobserve(target);
            entrance?.effect?.updateTiming({ delay });
            entrance?.play();
            const count = target.querySelector<HTMLElement>("[data-count]");
            if (count) settle.push(countUp(count, delay));
          });
      },
      { threshold: 0.2 },
    );
    for (const deck of root.children) {
      const entrance = deck.animate(
        [
          { opacity: 0, transform: "translateY(16px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 600,
          easing: "cubic-bezier(0.2, 0, 0, 1)",
          fill: "backwards",
        },
      );
      entrance.pause();
      entrances.set(deck, entrance);
      observer.observe(deck);
    }
    return () => {
      observer.disconnect();
      entrances.forEach((entrance) => entrance.cancel());
      settle.forEach((finish) => finish());
    };
  }, [animateIn]);

  function handleClick(event: MouseEvent, id: string) {
    const opensDeck = touchedOpen.current === false;
    touchedOpen.current = null;
    if (!opensDeck) return;
    // The first tap fans the deck; the next one follows the link.
    event.preventDefault();
    update(id, focused);
  }

  return (
    <ul
      ref={list}
      role="list"
      data-slot="fan-hover"
      aria-label={label}
      className={cn(
        "m-0 flex w-full list-none flex-wrap justify-center gap-8 px-4 pt-10 pb-4",
        className,
      )}
      {...props}
    >
      {items.map((item) => {
        const open = item.id === active;
        const last = item.covers.length - 1;
        return (
          <li
            key={item.id}
            className={cn(
              "relative w-[min(var(--fan-hover-width,13.75rem),100%-2.5rem)]",
              open && "z-10",
            )}
          >
            <a
              href={item.href}
              data-slot="fan-hover-deck"
              data-state={open ? "open" : "closed"}
              className="group block rounded-xl text-foreground no-underline outline-hidden"
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") update(item.id, focused);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "touch" && pointed === item.id) {
                  update(null, focused);
                }
              }}
              onPointerDown={(event) => {
                touchedOpen.current =
                  event.pointerType === "touch" ? open : null;
              }}
              onPointerCancel={() => {
                touchedOpen.current = null;
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  update(pointed, item.id);
                }
              }}
              onBlur={() => {
                if (focused === item.id) update(pointed, null);
              }}
              onKeyDown={(event) => {
                // Only claim Escape while a deck is open, so a host (such as
                // full screen) still gets the next press.
                if (
                  event.key === "Escape" &&
                  active !== null &&
                  !event.defaultPrevented
                ) {
                  event.preventDefault();
                  update(null, null);
                }
              }}
              onClick={(event) => handleClick(event, item.id)}
            >
              <span
                aria-hidden="true"
                data-slot="fan-hover-stack"
                className={cn(
                  "relative isolate block aspect-[8/5] transition-[opacity,filter] duration-300 motion-reduce:transition-none",
                  active !== null && !open && "opacity-40 blur-[3px]",
                )}
              >
                {Array.from({ length: edges }, (_, index) => {
                  const depth = edges - index;
                  return (
                    <span
                      key={depth}
                      className="absolute inset-0 origin-top rounded-xl bg-foreground/9 transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none"
                      style={{
                        opacity: open ? 0 : Math.max(0.1, 1 - depth * 0.14),
                        transform: open
                          ? "scale(0.96)"
                          : `translateY(${depth * -5}px) scale(${1 - depth * 0.04})`,
                      }}
                    />
                  );
                })}
                {item.covers.map((cover, index) => {
                  const turn = last > 0 ? (0.5 - index / last) * spread : 0;
                  return (
                    <span
                      key={index}
                      data-slot="fan-hover-card"
                      className={cn(
                        "absolute inset-0 origin-[50%_120%] overflow-hidden rounded-xl border bg-card transition-transform duration-[420ms] ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:transition-none [&>img]:size-full [&>img]:object-cover [&>svg]:block [&>svg]:size-full",
                        // One shadow per deck: stacked shadows turn to smudge.
                        index === 0 && "shadow-[var(--elevation-2)]",
                      )}
                      style={{
                        zIndex: last - index + 1,
                        transform: open
                          ? `translateY(-10px) rotate(${turn}deg)`
                          : "none",
                        transitionDelay: `${(last - index) * cardStagger}ms`,
                      }}
                    >
                      {cover}
                    </span>
                  );
                })}
              </span>
              <span
                data-slot="fan-hover-caption"
                className="mt-5 flex items-baseline justify-between gap-2 rounded-md px-1.5 py-1 text-sm leading-snug font-medium outline-2 outline-transparent group-focus-visible:outline-ring"
              >
                <span className="min-w-0">
                  {item.title}
                  {item.detail ? (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {item.detail}
                    </span>
                  ) : null}
                </span>
                {item.count === undefined ? null : (
                  <span
                    data-count={item.count}
                    className="numeric text-xs font-normal text-muted-foreground"
                  >
                    {item.count}
                  </span>
                )}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export { FanHover, type FanHoverItem, type FanHoverProps };
