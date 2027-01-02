"use client";

import {
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import { prefersStillness } from "@opencoven/ui/lib/particle-burst";
import { particleDissolve } from "@opencoven/ui/lib/particle-dissolve";
import { cn } from "@opencoven/ui/lib/utils";

type ParticleScrollProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** Names the scrolling region for assistive technology. */
  label: string;
  /** Height of the dissolving edge, in CSS pixels. */
  band?: number;
  /** Side of one grain, in CSS pixels. */
  grain?: number;
  /**
   * Sets the grain colour through the text colour. It must match the surface
   * the content sits on.
   */
  surfaceClassName?: string;
  children: ReactNode;
};

function ParticleScroll({
  label,
  band = 96,
  grain = 2,
  surfaceClassName = "text-card",
  className,
  children,
  ...props
}: ParticleScrollProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);

  useEffect(() => {
    const area = scroller.current;
    const surface = canvas.current;
    if (!area || !surface) return;

    const draw = () => {
      frame.current = 0;
      const remaining = area.scrollHeight - area.clientHeight - area.scrollTop;
      particleDissolve(surface, {
        // The edge thins out and is gone when the end is reached.
        strength: remaining / band,
        // Still grains for anyone who asked for less motion.
        offset: prefersStillness() ? 0 : area.scrollTop * 0.5,
        grain,
        ink: getComputedStyle(area).color,
      });
    };
    const schedule = () => {
      if (frame.current === 0) frame.current = requestAnimationFrame(draw);
    };

    draw();
    area.addEventListener("scroll", schedule, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);
    observer?.observe(area);
    if (area.firstElementChild) observer?.observe(area.firstElementChild);
    return () => {
      area.removeEventListener("scroll", schedule);
      observer?.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [band, grain]);

  return (
    <div
      data-slot="particle-scroll"
      className={cn("relative h-64 min-h-0 overflow-hidden", className)}
      {...props}
    >
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        // Focusable so the keyboard can scroll it.
        tabIndex={0}
        data-slot="particle-scroll-area"
        className="h-full overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <div>{children}</div>
      </div>
      <canvas
        ref={canvas}
        aria-hidden="true"
        data-slot="particle-scroll-edge"
        style={{ height: band }}
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 w-full",
          surfaceClassName,
        )}
      />
    </div>
  );
}

export { ParticleScroll, type ParticleScrollProps };
