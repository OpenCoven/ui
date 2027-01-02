"use client";

import {
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import { cipherVeil } from "@opencoven/ui/lib/cipher-veil";
import { prefersStillness } from "@opencoven/ui/lib/particle-burst";
import { cn } from "@opencoven/ui/lib/utils";

type DecryptRevealProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /**
   * Lifts the veil entirely. The veil is an effect, not a lock: the content
   * is in the page and assistive technology reads it either way.
   */
  revealed?: boolean;
  /** Radius of the opening around the pointer or the focused control. */
  radius?: number;
  /** Height of one character cell, in CSS pixels. */
  cell?: number;
  children: ReactNode;
};

function DecryptReveal({
  revealed = false,
  radius = 120,
  cell = 12,
  className,
  children,
  ...props
}: DecryptRevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const area = root.current;
    const veil = canvas.current;
    if (!area || !veil || revealed) return;

    let opening: { x: number; y: number; radius: number } | undefined;
    let tick = 0;
    let frame = 0;
    let timer = 0;

    const draw = () => {
      frame = 0;
      const style = getComputedStyle(area);
      cipherVeil(veil, {
        surface: style.backgroundColor,
        rim: style.getPropertyValue("--presence").trim() || style.color,
        cell,
        opening,
        tick,
      });
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(draw);
    };
    // The characters stir only while the veil is open, and never for
    // anyone who asked for less motion.
    const stir = (on: boolean) => {
      window.clearInterval(timer);
      timer = 0;
      if (on && !prefersStillness())
        timer = window.setInterval(() => {
          tick += 1;
          schedule();
        }, 140);
    };
    const openAt = (x: number, y: number) => {
      const box = area.getBoundingClientRect();
      opening = { x: x - box.left, y: y - box.top, radius };
      if (timer === 0) stir(true);
      schedule();
    };
    const close = () => {
      opening = undefined;
      stir(false);
      schedule();
    };

    const onPointer = (event: PointerEvent) =>
      openAt(event.clientX, event.clientY);
    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const box = event.target.getBoundingClientRect();
      openAt(box.left + box.width / 2, box.top + box.height / 2);
    };
    const onBlur = (event: FocusEvent) => {
      if (!area.contains(event.relatedTarget as Node | null)) close();
    };

    draw();
    area.addEventListener("pointermove", onPointer);
    area.addEventListener("pointerdown", onPointer);
    area.addEventListener("pointerleave", close);
    area.addEventListener("focusin", onFocus);
    area.addEventListener("focusout", onBlur);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);
    observer?.observe(area);
    return () => {
      area.removeEventListener("pointermove", onPointer);
      area.removeEventListener("pointerdown", onPointer);
      area.removeEventListener("pointerleave", close);
      area.removeEventListener("focusin", onFocus);
      area.removeEventListener("focusout", onBlur);
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [cell, radius, revealed]);

  return (
    <div
      ref={root}
      data-slot="decrypt-reveal"
      data-revealed={revealed ? "" : undefined}
      className={cn(
        "relative isolate overflow-hidden bg-card text-card-foreground",
        className,
      )}
      {...props}
    >
      {children}
      {revealed ? null : (
        <canvas
          ref={canvas}
          aria-hidden="true"
          data-slot="decrypt-reveal-veil"
          className="pointer-events-none absolute inset-0 z-10 size-full text-muted-foreground"
        />
      )}
    </div>
  );
}

export { DecryptReveal, type DecryptRevealProps };
