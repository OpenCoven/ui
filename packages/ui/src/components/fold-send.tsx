"use client";

import * as React from "react";

import { play, prefersStillness, tween } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type FoldSendStage =
  "ready" | "folding" | "waiting" | "flying" | "sent" | "failed";

type FoldSendProps = Omit<
  React.ComponentPropsWithoutRef<"button">,
  "children" | "onClick" | "type" | "aria-label"
> & {
  /** Sends the message. The letter flies once this settles; a rejection offers a retry. */
  onSend?: () => unknown;
  onSent?: () => void;
  onFailed?: (error: unknown) => void;
  label?: string;
  pendingLabel?: string;
  sentLabel?: string;
  failedLabel?: string;
  retryLabel?: string;
  /** `submit` sends on Enter from a field and waits for the form to be valid. */
  type?: "button" | "submit";
  /** `primary` is the surface's one filled action; `neutral` is quieter. */
  variant?: "neutral" | "primary";
  size?: "default" | "compact" | "large";
  /** Milliseconds before it can send again. `null` leaves it sent. */
  resetAfter?: number | null;
};

type Point = readonly [number, number];

const foldFor = 520;
const flyFor = 640;

const round = (value: number) => Math.round(value * 100) / 100;
const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;
const ease = (value: number) => value * value * (3 - 2 * value);
const points = (list: ReadonlyArray<Point>) =>
  list.map(([x, y]) => `${round(x)},${round(y)}`).join(" ");

// Half of the letter at each fold: flat, corners turned in, then a dart.
// The other half is its mirror across the centre crease.
const flat: Point[] = [
  [16, 4],
  [7, 4],
  [7, 28],
  [16, 28],
];
const house: Point[] = [
  [16, 4],
  [7, 13],
  [7, 28],
  [16, 28],
];
const dart: Point[] = [
  [16, 2],
  [10, 15.5],
  [4, 28],
  [13.5, 23],
];
const keel: Point[] = [
  [16, 2],
  [13.5, 23],
  [16, 29],
  [18.5, 23],
];
const crease: Point[] = [
  [16, 4],
  [16, 28],
  [16, 28],
  [16, 28],
];

const between = (from: Point[], to: Point[], amount: number): Point[] =>
  from.map(([x, y], index) => [
    mix(x, to[index]![0], amount),
    mix(y, to[index]![1], amount),
  ]);
const mirrored = (list: Point[]): Point[] => list.map(([x, y]) => [32 - x, y]);

/** The letter, from an open sheet at 0 to a dart pointing up and across at 1. */
function Letter({ fold }: { fold: number }) {
  const corners = ease(Math.min(1, fold / 0.42));
  const wings = ease(Math.max(0, (fold - 0.42) / 0.58));
  const half = between(between(flat, house, corners), dart, wings);
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="block size-full overflow-visible fill-none stroke-current stroke-2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={`rotate(${round(wings * 45)} 16 16)`}>
        {/* Open along the crease, which shows only once it is folded. */}
        <polyline points={points(half)} />
        <polyline points={points(mirrored(half))} />
        <path d="M16 4V28" opacity={corners * (1 - wings)} />
        <polygon
          points={points(between(crease, keel, wings))}
          className="fill-current"
          fillOpacity={0.3 * wings}
          opacity={wings}
        />
        {/* The writing, gone by the time the corners meet. */}
        <path d="M11.5 11h9M11.5 16h9M11.5 21h5" opacity={1 - corners} />
      </g>
    </svg>
  );
}

// The way out: a short dip, then a climb. In multiples of the button's height.
const route: readonly [Point, Point, Point, Point] = [
  [0, 0],
  [1.1, 0.35],
  [2, -0.5],
  [2.7, -2.7],
];
const along = (axis: 0 | 1, t: number) => {
  const [a, b, c, d] = route;
  const rest = 1 - t;
  return (
    rest ** 3 * a[axis] +
    3 * rest ** 2 * t * b[axis] +
    3 * rest * t ** 2 * c[axis] +
    t ** 3 * d[axis]
  );
};

/** Follows the route nose first. The dart already points up and across at rest. */
function flight(height: number): Keyframe[] {
  const steps = 14;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const next = Math.min(1, t + 0.02);
    const last = next - 0.02;
    const heading =
      (Math.atan2(
        along(1, next) - along(1, last),
        along(0, next) - along(0, last),
      ) *
        180) /
      Math.PI;
    const turn = (heading + 45) * Math.min(1, t * 5);
    return {
      offset: t,
      opacity: t < 0.6 ? 1 : round(1 - (t - 0.6) / 0.4),
      transform: `translate(${round(along(0, t) * height)}px, ${round(along(1, t) * height)}px) rotate(${round(turn)}deg) scale(${round(1 - 0.35 * t)})`,
    };
  });
}

/** Draws the trail up to the dart's tail, never past it. */
function wake(): Keyframe[] {
  const steps = 14;
  const lengths = [0];
  for (let index = 1; index <= steps; index += 1) {
    const [t, before] = [index / steps, (index - 1) / steps];
    lengths.push(
      lengths[index - 1]! +
        Math.hypot(
          along(0, t) - along(0, before),
          along(1, t) - along(1, before),
        ),
    );
  }
  return lengths.map((length, index) => {
    const t = index / steps;
    return {
      offset: t,
      // The dash is 0.3 of the route long; this puts its front at the tail.
      strokeDashoffset: round(0.36 - length / lengths[steps]!),
      opacity: round(0.6 * Math.sin(Math.PI * t)),
    };
  });
}

const sizes = {
  compact: {
    button: "h-7 px-2 text-xs",
    glyph: "size-3.5",
    gap: "ps-1.5",
    shrunk: "inset-x-[calc(50%-1.125rem)]",
  },
  default: {
    button: "h-8 px-3 text-sm",
    glyph: "size-4",
    gap: "ps-2",
    shrunk: "inset-x-[calc(50%-1.25rem)]",
  },
  large: {
    button: "h-12 px-5 text-base",
    glyph: "size-5.5",
    gap: "ps-2.5",
    shrunk: "inset-x-[calc(50%-1.875rem)]",
  },
};

const settle =
  "duration-(--motion-slow) ease-(--motion-ease) motion-reduce:transition-none";

function FoldSend({
  onSend,
  onSent,
  onFailed,
  label = "Send message",
  pendingLabel = "Sending",
  sentLabel = "Sent",
  failedLabel = "Not sent",
  retryLabel = "Try again",
  type = "button",
  variant = "neutral",
  size = "default",
  resetAfter = 1800,
  disabled = false,
  className,
  ...props
}: FoldSendProps) {
  const ready = useHydrated();
  const [stage, setStage] = React.useState<FoldSendStage>("ready");
  const [fold, setFold] = React.useState(0);
  const busy = React.useRef(false);
  const attempt = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopFolding = React.useRef<() => void>(undefined);
  const button = React.useRef<HTMLButtonElement>(null);
  const plane = React.useRef<HTMLSpanElement>(null);
  const trail = React.useRef<SVGPathElement>(null);

  React.useEffect(
    () => () => {
      attempt.current += 1;
      busy.current = false;
      clearTimeout(timer.current);
      stopFolding.current?.();
    },
    [],
  );

  React.useEffect(() => {
    const running: (Animation | undefined)[] = [];
    if (stage === "waiting") {
      running.push(
        play(
          plane.current,
          [
            { transform: "translateY(0) rotate(0deg)" },
            { transform: "translateY(-10%) rotate(-5deg)" },
            { transform: "translateY(0) rotate(0deg)" },
          ],
          { duration: 1300, easing: "ease-in-out", iterations: Infinity },
        ),
      );
    }
    if (stage === "flying") {
      const timing: KeyframeAnimationOptions = {
        duration: flyFor,
        easing: "cubic-bezier(0.5, 0, 0.8, 0.6)",
        fill: "forwards",
      };
      running.push(
        play(plane.current, flight(button.current?.offsetHeight ?? 32), timing),
        play(trail.current, wake(), timing),
      );
    }
    return () => running.forEach((animation) => animation?.cancel());
  }, [stage]);

  const send = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (busy.current) {
      event.preventDefault();
      return;
    }
    // An invalid form is the browser's to explain, before anything folds.
    const form = event.currentTarget.form;
    if (type === "submit" && form && !form.noValidate && !form.checkValidity())
      return;

    busy.current = true;
    const turn = (attempt.current += 1);
    const current = () => turn === attempt.current;
    const after = (wait: number, next: () => void) => {
      timer.current = setTimeout(() => current() && next(), wait);
    };
    const still = prefersStillness();
    let folded = false;
    let result: { ok: true } | { ok: false; error: unknown } | undefined;

    const finish = () => {
      setStage("sent");
      if (resetAfter != null)
        after(resetAfter, () => {
          busy.current = false;
          setFold(0);
          setStage("ready");
        });
      onSent?.();
    };
    // Both the fold and the answer must be in before the letter goes anywhere.
    const proceed = () => {
      if (!current() || !folded) return;
      if (!result) {
        setStage("waiting");
      } else if (!result.ok) {
        busy.current = false;
        setFold(0);
        setStage("failed");
        onFailed?.(result.error);
      } else if (still) {
        finish();
      } else {
        setStage("flying");
        after(flyFor, finish);
      }
    };

    setStage("folding");
    if (still) {
      setFold(1);
    } else {
      stopFolding.current = tween(foldFor, setFold);
    }
    after(still ? 0 : foldFor, () => {
      stopFolding.current?.();
      setFold(1);
      folded = true;
      proceed();
    });
    // Called in the same tick as the press; a throw becomes a rejection.
    new Promise((resolve) => resolve(onSend?.())).then(
      () => {
        result = { ok: true };
        proceed();
      },
      (error: unknown) => {
        result = { ok: false, error };
        proceed();
      },
    );
  };

  const pending =
    stage === "folding" || stage === "waiting" || stage === "flying";
  const shown =
    stage === "sent" ? sentLabel : stage === "failed" ? retryLabel : label;
  const dimensions = sizes[size];

  return (
    <span className="relative inline-flex max-w-full">
      <button
        {...props}
        ref={button}
        type={type}
        data-slot="fold-send"
        data-state={stage}
        data-variant={variant}
        disabled={disabled || !ready}
        aria-disabled={pending || stage === "sent" || undefined}
        aria-label={pending ? pendingLabel : shown}
        onClick={send}
        className={cn(
          "group/fold-send relative isolate inline-grid max-w-full cursor-pointer place-items-center rounded-[var(--radius-control,var(--radius-2))] border-0 bg-transparent font-medium whitespace-nowrap outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default",
          variant === "primary"
            ? "text-primary-foreground"
            : "text-accent-foreground",
          dimensions.button,
          className,
        )}
      >
        <span
          aria-hidden="true"
          data-slot="fold-send-surface"
          className={cn(
            "absolute inset-y-0 -z-10 rounded-[inherit] transition-[left,right,background-color]",
            settle,
            pending ? dimensions.shrunk : "inset-x-0",
            variant === "primary"
              ? "bg-primary group-hover/fold-send:bg-[var(--oc-action-hover)]"
              : "border border-input bg-accent group-hover/fold-send:border-[var(--oc-border-strong)]",
          )}
        />
        {/* Every label, unseen, so the button keeps one width throughout. */}
        {[label, sentLabel, retryLabel].map((text, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 flex h-0 items-center overflow-hidden"
          >
            <span className={dimensions.glyph} />
            <span className={dimensions.gap}>{text}</span>
          </span>
        ))}
        <span className="col-start-1 row-start-1 flex max-w-full min-w-0 items-center justify-center">
          <span className={cn("relative block shrink-0", dimensions.glyph)}>
            {stage === "sent" || stage === "failed" ? (
              <svg
                key={stage}
                viewBox="0 0 32 32"
                aria-hidden="true"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={cn(
                  "block size-full fill-none stroke-current stroke-[2.6]",
                  variant === "neutral" &&
                    (stage === "sent" ? "text-success" : "text-destructive"),
                )}
              >
                <path
                  pathLength={1}
                  d={
                    stage === "sent"
                      ? "M6 17l7 7L26 9"
                      : "M7 8v7h7M7.6 15A10 10 0 1 1 8 21"
                  }
                  className={cn(
                    "transition-[stroke-dashoffset] [stroke-dasharray:1] [stroke-dashoffset:0] starting:[stroke-dashoffset:1]",
                    settle,
                  )}
                />
              </svg>
            ) : (
              <span className="absolute inset-0 rtl:-scale-x-100">
                {stage === "flying" ? (
                  <svg
                    viewBox="0 0 1 1"
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1/2 left-1/2 overflow-visible fill-none stroke-current",
                      size === "large"
                        ? "size-12"
                        : size === "compact"
                          ? "size-7"
                          : "size-8",
                    )}
                  >
                    <path
                      ref={trail}
                      pathLength={1}
                      d={`M${route[0]}C${route[1]} ${route[2]} ${route[3]}`}
                      strokeWidth={0.035}
                      strokeLinecap="round"
                      opacity={0}
                      className="[stroke-dasharray:0.3_2]"
                    />
                  </svg>
                ) : null}
                <span
                  ref={plane}
                  data-slot="fold-send-letter"
                  className="absolute inset-0 block"
                >
                  <Letter fold={fold} />
                </span>
              </span>
            )}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "grid min-w-0 transition-[grid-template-columns,opacity]",
              settle,
              pending ? "grid-cols-[0fr] opacity-0" : "grid-cols-[1fr]",
            )}
          >
            <span className="min-w-0 overflow-hidden">
              <span className={dimensions.gap}>{shown}</span>
            </span>
          </span>
        </span>
      </button>
      {/* Beside the button: a live region inside one is not reliably read. */}
      <span role="status" className="sr-only">
        {pending
          ? pendingLabel
          : stage === "sent"
            ? sentLabel
            : stage === "failed"
              ? failedLabel
              : ""}
      </span>
    </span>
  );
}

export { FoldSend, type FoldSendProps };
