"use client";

import * as React from "react";

import { cn } from "@opencoven/ui/lib/utils";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

type ResizeHandleProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children" | "onChange" | "role"
> & {
  /** What the handle resizes, such as "Resize sessions". */
  label: string;
  /** The line's own direction. A vertical line moves left and right. */
  orientation?: "vertical" | "horizontal";
  value: number;
  min: number;
  max: number;
  onValueChange: (value: number) => void;
  /** One press of an arrow key. Shift moves five times as far. */
  step?: number;
  /** How much one pixel is worth, for values that are not pixels. */
  perPixel?: () => number;
  /** The thing being sized comes after the line. */
  reverse?: boolean;
  onReset?: () => void;
  onActiveChange?: (active: boolean) => void;
  valueText?: string;
};

function ResizeHandle({
  label,
  orientation = "vertical",
  value,
  min,
  max,
  onValueChange,
  step = 16,
  perPixel = () => 1,
  reverse = false,
  onReset,
  onActiveChange,
  valueText,
  className,
  ...props
}: ResizeHandleProps) {
  const drag = React.useRef<{ at: number; from: number; rate: number } | null>(
    null,
  );
  const [active, setActive] = React.useState(false);
  const vertical = orientation === "vertical";

  const activate = (next: boolean) => {
    setActive(next);
    onActiveChange?.(next);
  };
  const set = (next: number) => {
    const bounded = clamp(next, min, max);
    if (bounded !== value) onValueChange(bounded);
  };
  // Which way along the page makes the value grow.
  const direction = (element: Element) => {
    const rtl = vertical && getComputedStyle(element).direction === "rtl";
    return (reverse ? -1 : 1) * (rtl ? -1 : 1);
  };
  const release = () => {
    if (!drag.current) return;
    drag.current = null;
    activate(false);
  };

  return (
    <div
      {...props}
      role="separator"
      tabIndex={0}
      data-slot="resize-handle"
      data-active={active || undefined}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      aria-valuetext={valueText}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        // No text selection while dragging, but the handle still takes focus.
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = {
          at: vertical ? event.clientX : event.clientY,
          from: value,
          rate: perPixel() * direction(event.currentTarget),
        };
        activate(true);
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const moved =
          (vertical ? event.clientX : event.clientY) - drag.current.at;
        set(drag.current.from + moved * drag.current.rate);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onDoubleClick={onReset}
      onKeyDown={(event) => {
        const forward = vertical ? "ArrowRight" : "ArrowDown";
        const back = vertical ? "ArrowLeft" : "ArrowUp";
        const distance =
          step * (event.shiftKey ? 5 : 1) * direction(event.currentTarget);
        if (event.key === forward) set(value + distance);
        else if (event.key === back) set(value - distance);
        else if (event.key === "Home") set(min);
        else if (event.key === "End") set(max);
        else if (event.key === "Enter" && onReset) onReset();
        else return;
        event.preventDefault();
      }}
      className={cn(
        "group/handle relative z-1 flex-none touch-none outline-hidden",
        // A hairline to look at, a wider strip to catch.
        "before:absolute before:content-[''] after:absolute after:bg-transparent after:transition-colors after:content-[''] hover:after:bg-presence focus-visible:after:bg-ring data-active:after:bg-presence forced-colors:focus-visible:after:bg-[Highlight] motion-reduce:after:transition-none",
        vertical
          ? "cursor-col-resize before:inset-y-0 before:-inset-x-1.5 after:inset-y-0 after:start-1/2 after:w-0.5 after:-translate-x-1/2 pointer-coarse:before:-inset-x-3 rtl:after:translate-x-1/2"
          : "cursor-row-resize before:inset-x-0 before:-inset-y-1.5 after:inset-x-0 after:top-1/2 after:h-0.5 after:-translate-y-1/2 pointer-coarse:before:-inset-y-3",
        className,
      )}
    />
  );
}

type PaneSplitProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children"
> & {
  /** Names the divider, such as "Resize editor and results". */
  label: string;
  children: readonly [React.ReactNode, React.ReactNode];
  direction?: "row" | "column";
  /** The first pane's share, as a percentage. */
  defaultSize?: number;
  min?: number;
  max?: number;
  onSizeChange?: (size: number) => void;
  /** A row becomes a column when the split itself is narrower than this. */
  stackBelow?: number;
  /** One line between flat panes, or open space between panes with edges. */
  seam?: "line" | "gap";
};

/** Two panes with a divider you can drag or move with the arrow keys. */
function PaneSplit({
  label,
  children,
  direction = "row",
  defaultSize = 50,
  min = 20,
  max = 80,
  onSizeChange,
  stackBelow = 560,
  seam = "line",
  className,
  ...props
}: PaneSplitProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState(defaultSize);
  const [stacked, setStacked] = React.useState(false);

  React.useLayoutEffect(() => {
    const element = root.current;
    if (!element || direction !== "row") return;
    const measure = () =>
      setStacked(element.clientWidth > 0 && element.clientWidth < stackBelow);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [direction, stackBelow]);

  const row = direction === "row" && !stacked;
  const change = (next: number) => {
    setSize(next);
    onSizeChange?.(next);
  };

  return (
    <div
      ref={root}
      data-slot="pane-split"
      data-direction={row ? "row" : "column"}
      className={cn(
        "flex size-full min-h-0 min-w-0",
        row ? "flex-row" : "flex-col",
        className,
      )}
      {...props}
    >
      <div
        className="flex min-h-0 min-w-0 flex-col overflow-hidden"
        style={{ flex: `${size} 1 0` }}
      >
        {children[0]}
      </div>
      <ResizeHandle
        label={label}
        orientation={row ? "vertical" : "horizontal"}
        value={size}
        min={min}
        max={max}
        step={2}
        perPixel={() => {
          const box = root.current;
          const length = row ? box?.clientWidth : box?.clientHeight;
          return length ? 100 / length : 0;
        }}
        valueText={`${Math.round(size)}%`}
        onValueChange={change}
        onReset={() => change(defaultSize)}
        className={cn(
          seam === "line" ? "bg-border" : "bg-transparent",
          row
            ? seam === "line"
              ? "w-px"
              : "w-2"
            : seam === "line"
              ? "h-px"
              : "h-2",
        )}
      />
      <div
        className="flex min-h-0 min-w-0 flex-col overflow-hidden"
        style={{ flex: `${100 - size} 1 0` }}
      >
        {children[1]}
      </div>
    </div>
  );
}

export { PaneSplit, ResizeHandle, type PaneSplitProps, type ResizeHandleProps };
