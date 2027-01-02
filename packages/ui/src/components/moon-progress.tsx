"use client";

import * as React from "react";

import { prefersStillness, tween } from "@opencoven/ui/lib/motion-tools";
import { cn } from "@opencoven/ui/lib/utils";

type MoonProgressProps = Omit<
  React.ComponentPropsWithoutRef<"svg">,
  "children" | "viewBox" | "role" | "aria-label"
> & {
  /** What is under way. */
  label: string;
  /** From 0 (new) to 1 (full). Left out, the moon keeps turning. */
  value?: number;
  /** Words for the value, such as "3 of 8 files". */
  valueText?: string;
};

const radius = 28;
const cycle = 3600;
const round = (value: number) => Math.round(value * 100) / 100;

/** The lit part: the outer limb down one side, back along the terminator. */
function lit(amount: number) {
  const width = round(Math.abs(1 - 2 * amount) * radius);
  return `M32 4A${radius} ${radius} 0 0 1 32 60A${width} ${radius} 0 0 ${amount > 0.5 ? 1 : 0} 32 4Z`;
}

function MoonProgress({
  label,
  value,
  valueText,
  className,
  ...props
}: MoonProgressProps) {
  const clip = React.useId();
  const turning = value === undefined;
  const target = Math.max(0, Math.min(1, Number.isFinite(value) ? value! : 0));
  // 0 new, 1 full, 2 new again.
  const [phase, setPhase] = React.useState(turning ? 0.5 : target);
  const from = React.useRef(phase);

  React.useEffect(() => {
    let stop = () => {};
    const show = (next: number) => {
      from.current = next;
      setPhase(next);
    };
    if (prefersStillness()) {
      stop = tween(1, () => show(turning ? 0.5 : target));
    } else if (turning) {
      const begin = from.current;
      const turn = () => {
        stop = tween(cycle, (progress) => {
          show((begin + progress * 2) % 2);
          if (progress === 1) turn();
        });
      };
      turn();
    } else {
      // Leave a turning moon from the lit amount it shows, not its phase.
      const begin = from.current > 1 ? 2 - from.current : from.current;
      stop = tween(420, (progress) =>
        show(begin + (target - begin) * (1 - (1 - progress) ** 3)),
      );
    }
    return () => stop();
  }, [target, turning]);

  const waning = phase > 1;
  const path = lit(waning ? 2 - phase : phase);

  return (
    <svg
      {...props}
      data-slot="moon-progress"
      data-state={turning ? "turning" : target === 1 ? "full" : "waxing"}
      viewBox="0 0 64 64"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={turning ? undefined : Math.round(target * 100)}
      aria-valuetext={valueText}
      className={cn("block size-16 shrink-0", className)}
    >
      <defs>
        <clipPath id={clip}>
          <path d={path} />
        </clipPath>
      </defs>
      <circle
        cx={32}
        cy={32}
        r={radius}
        className="fill-muted stroke-[var(--oc-border-strong)] stroke-1"
      />
      <g transform={waning ? "matrix(-1 0 0 1 64 0)" : undefined}>
        <path d={path} className="fill-foreground" />
        {/* The seas, seen only where the light falls. */}
        <g clipPath={`url(#${clip})`} className="fill-background opacity-20">
          <circle cx={40} cy={21} r={6.5} />
          <circle cx={47} cy={33} r={3.5} />
          <circle cx={36} cy={42} r={7.5} />
          <circle cx={22} cy={27} r={5} />
          <circle cx={21} cy={43} r={3} />
        </g>
      </g>
    </svg>
  );
}

export { MoonProgress, type MoonProgressProps };
