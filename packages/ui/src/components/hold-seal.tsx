"use client";

import * as React from "react";

import { play, tween } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type HoldSealProps = Omit<
  React.ComponentPropsWithoutRef<"button">,
  "children" | "type" | "onClick" | "aria-label"
> & {
  /** Whether the decision is recorded. The host owns this. */
  sealed: boolean;
  /** Called once the press is held long enough, or confirmed by a second press. */
  onSeal: () => void;
  label?: string;
  sealedLabel?: string;
  /** What sealing does, shown under the label. */
  hint?: string;
  /** Shown after a short press, for anyone who cannot hold. */
  confirmHint?: string;
  /** Shown under the label once sealed, such as who sealed it and when. */
  record?: string;
  /** Milliseconds to hold. */
  holdFor?: number;
};

const round = (value: number) => Math.round(value * 100) / 100;

/** Wax spreads unevenly; the same unevenness every time. */
const wax = (() => {
  const count = 40;
  const edge = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    const radius =
      23 +
      1.3 * Math.sin(angle * 3 + 0.6) +
      0.9 * Math.sin(angle * 5 + 2) +
      0.5 * Math.sin(angle * 8);
    return [32 + Math.cos(angle) * radius, 32 + Math.sin(angle) * radius];
  });
  const middle = (index: number) => {
    const [ax, ay] = edge[index % count]!;
    const [bx, by] = edge[(index + 1) % count]!;
    return `${round((ax! + bx!) / 2)} ${round((ay! + by!) / 2)}`;
  };
  return `M${middle(count - 1)}${edge
    .map(([x, y], index) => `Q${round(x!)} ${round(y!)} ${middle(index)}`)
    .join("")}Z`;
})();

// A second press this soon is a double-click, not a decision.
const considered = 500;
const armedFor = 6000;

function HoldSeal({
  sealed,
  onSeal,
  label = "Hold to approve",
  sealedLabel = "Approved",
  hint,
  confirmHint = "Press once more to approve",
  record,
  holdFor = 900,
  disabled = false,
  className,
  ...props
}: HoldSealProps) {
  const ready = useHydrated();
  const [progress, setProgress] = React.useState(0);
  const [armed, setArmed] = React.useState(false);
  const pressing = React.useRef(false);
  const armedAt = React.useRef<number>(undefined);
  const holdTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const armTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopDrawing = React.useRef<() => void>(undefined);
  const seal = React.useRef<SVGSVGElement>(null);
  const wasSealed = React.useRef(sealed);

  const rest = React.useCallback(() => {
    pressing.current = false;
    clearTimeout(holdTimer.current);
    stopDrawing.current?.();
  }, []);

  React.useEffect(
    () => () => {
      rest();
      clearTimeout(armTimer.current);
    },
    [rest],
  );

  React.useEffect(() => {
    if (sealed && !wasSealed.current) {
      play(
        seal.current,
        [
          { transform: "scale(1.14) rotate(-5deg)" },
          { transform: "scale(0.95) rotate(0deg)", offset: 0.45 },
          { transform: "scale(1)" },
        ],
        { duration: 340, easing: "ease-out" },
      );
    }
    wasSealed.current = sealed;
  }, [sealed]);

  const disarm = () => {
    clearTimeout(armTimer.current);
    armedAt.current = undefined;
    setArmed(false);
  };
  const complete = () => {
    rest();
    disarm();
    setProgress(0);
    onSeal();
  };
  const press = () => {
    if (sealed || pressing.current) return;
    pressing.current = true;
    stopDrawing.current = tween(holdFor, setProgress);
    holdTimer.current = setTimeout(complete, holdFor);
  };
  /** Holding is not possible for everyone, so a short press asks once more. */
  const tap = () => {
    if (sealed) return;
    const now = Date.now();
    if (armedAt.current !== undefined) {
      if (now - armedAt.current >= considered) complete();
      return;
    }
    armedAt.current = now;
    setArmed(true);
    clearTimeout(armTimer.current);
    armTimer.current = setTimeout(disarm, armedFor);
  };
  const release = (counts: boolean) => {
    if (!pressing.current) return;
    rest();
    setProgress(0);
    if (counts) tap();
  };

  const note = sealed ? record : armed ? confirmHint : hint;
  const isPress = (key: string) => key === "Enter" || key === " ";

  return (
    <span className="inline-flex max-w-full">
      <button
        {...props}
        type="button"
        data-slot="hold-seal"
        data-state={
          sealed
            ? "sealed"
            : progress > 0
              ? "holding"
              : armed
                ? "armed"
                : "open"
        }
        disabled={disabled || !ready}
        aria-disabled={sealed || undefined}
        onPointerDown={(event) => {
          if (event.button === 0) press();
        }}
        onPointerUp={() => release(true)}
        onPointerLeave={() => release(false)}
        onPointerCancel={() => release(false)}
        onBlur={() => release(false)}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (!isPress(event.key)) return;
          event.preventDefault();
          if (!event.repeat) press();
        }}
        onKeyUp={(event) => {
          if (!isPress(event.key)) return;
          event.preventDefault();
          release(true);
        }}
        onClick={(event) => {
          // Assistive technology clicks without pressing; pointers are handled above.
          if (event.detail === 0) tap();
        }}
        className={cn(
          "inline-flex max-w-full cursor-pointer touch-manipulation items-center gap-3 @max-[11rem]:flex-col @max-[11rem]:items-start rounded-lg border-0 bg-transparent p-1 pe-3 text-start text-foreground outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default",
          className,
        )}
      >
        <svg
          ref={seal}
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="pointer-events-none size-16 shrink-0 overflow-visible fill-none"
        >
          {/* Where the seal goes, then how much of the press is done. */}
          <circle
            cx={32}
            cy={32}
            r={29}
            strokeDasharray="1.5 4"
            strokeLinecap="round"
            className={cn(
              "stroke-muted-foreground",
              sealed ? "opacity-0" : "opacity-100",
            )}
          />
          <circle
            cx={32}
            cy={32}
            r={29}
            pathLength={1}
            strokeDasharray={`${progress} 1`}
            transform="rotate(-90 32 32)"
            className={cn(
              "stroke-presence stroke-2",
              progress === 0 && "opacity-0",
            )}
          />
          <g
            transform={`translate(32 32) scale(${sealed ? 1 : round(0.42 + progress * 0.58)}) translate(-32 -32)`}
          >
            <path
              d={wax}
              className={cn(
                sealed || progress > 0
                  ? "fill-presence"
                  : "fill-accent stroke-[var(--oc-border-strong)] stroke-2",
              )}
            />
            {/* The impression: a moon in a pressed ring. */}
            <g
              className={cn(
                "stroke-presence-foreground transition-opacity motion-reduce:transition-none",
                sealed ? "opacity-100" : "opacity-0",
              )}
            >
              <circle cx={32} cy={32} r={16.5} className="opacity-60" />
              <path
                d="M36.5 22.5a10 10 0 1 0 0 19a12 12 0 0 1 0-19Z"
                className="fill-presence-foreground stroke-none"
              />
            </g>
          </g>
        </svg>
        <span className="grid min-w-0 gap-0.5">
          <span className="text-sm font-semibold">
            {sealed ? sealedLabel : label}
          </span>
          {note ? (
            <span className="text-xs leading-5 text-muted-foreground">
              {note}
            </span>
          ) : null}
        </span>
      </button>
      <span role="status" className="sr-only">
        {sealed ? sealedLabel : armed ? confirmHint : ""}
      </span>
    </span>
  );
}

export { HoldSeal, type HoldSealProps };
