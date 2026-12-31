"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import * as React from "react";

import type { SegmentOption } from "@opencoven/ui/components/ui/segmented-control";
import { prefersStillness } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type RubberSegmentProps<Value extends string> = {
  "aria-label": string;
  options: readonly SegmentOption<Value>[];
  value: NoInfer<Value>;
  onValueChange: (value: Value) => void;
  /** Every segment as wide as the widest. */
  equalWidth?: boolean;
  size?: "default" | "compact" | "large";
  disabled?: boolean;
  name?: string;
  className?: string;
};

type Edge = { at: number; speed: number; to: number };
type Slot = { from: number; to: number; enabled: boolean };

const sizes = {
  compact: "h-8 text-xs [&_[data-segment]]:px-3",
  default: "h-10 text-sm [&_[data-segment]]:px-4",
  large: "h-12 text-base [&_[data-segment]]:px-5",
};

const item =
  "inline-flex h-full min-w-10 items-center justify-center gap-1.5 truncate rounded-[calc(var(--radius-3)-4px)] font-medium [&_svg]:size-4 [&_svg]:shrink-0";

const round = (value: number) => Math.round(value * 100) / 100;

/** Pulled past the end, it gives less the further it goes. */
const resist = (over: number, length: number) =>
  (over * length * 0.5) / (length + 0.5 * over);

/**
 * The thumb between two edges. Wider than it rests, it thins in the middle,
 * the way warm wax does when it is pulled.
 */
function wax(left: number, right: number, height: number, rest: number) {
  const width = Math.max(0, right - left);
  const radius = Math.min(9, height / 2, width / 2);
  const stretch = rest > 0 ? Math.max(0, width / rest - 1) : 0;
  const waist = round(Math.min(height * 0.3, stretch * height * 0.34));
  const middle = round((left + right) / 2);
  const bend = round(Math.max(0, width - radius * 2) / 4);
  const [a, b] = [round(left), round(right)];
  const [c, d] = [round(left + radius), round(right - radius)];
  const corner = `A${radius} ${radius} 0 0 1`;
  return [
    `M${c} 0C${c + bend} 0 ${middle - bend} ${waist} ${middle} ${waist}`,
    `S${d - bend} 0 ${d} 0${corner} ${b} ${radius}`,
    `V${height - radius}${corner} ${d} ${height}`,
    `C${d - bend} ${height} ${middle + bend} ${height - waist} ${middle} ${height - waist}`,
    `S${c + bend} ${height} ${c} ${height}${corner} ${a} ${height - radius}`,
    `V${radius}${corner} ${c} 0Z`,
  ].join("");
}

function RubberSegment<Value extends string>({
  options,
  value,
  onValueChange,
  equalWidth = true,
  size = "default",
  disabled = false,
  name,
  className,
  ...props
}: RubberSegmentProps<Value>) {
  const ready = useHydrated();
  const track = React.useRef<HTMLDivElement>(null);
  const thumb = React.useRef<HTMLSpanElement>(null);
  const edges = React.useRef<{ left: Edge; right: Edge; rest: number }>({
    left: { at: 0, speed: 0, to: 0 },
    right: { at: 0, speed: 0, to: 0 },
    rest: 0,
  });
  const frame = React.useRef(0);
  const placed = React.useRef<Value>(undefined);
  const drag = React.useRef<{
    id: number;
    from: number;
    grab: number;
    width: number;
    live: boolean;
    trail: { time: number; x: number }[];
  }>(undefined);
  /** The click that ends a drag is not a choice of its own. */
  const dragged = React.useRef(false);
  const index = options.findIndex((option) => option.value === value);

  const slots = (): Slot[] =>
    [
      ...(track.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []),
    ].map((radio, position) => ({
      from: radio.offsetLeft,
      to: radio.offsetLeft + radio.offsetWidth,
      enabled: !options[position]?.disabled,
    }));

  const paint = () => {
    if (!thumb.current) return;
    const { left, right, rest } = edges.current;
    thumb.current.style.clipPath = `path("${wax(left.at, right.at, thumb.current.offsetHeight, rest)}")`;
  };

  const jump = (slot: Slot | undefined) => {
    cancelAnimationFrame(frame.current);
    if (!slot) return;
    const { left, right } = edges.current;
    left.at = left.to = slot.from;
    right.at = right.to = slot.to;
    left.speed = right.speed = 0;
    edges.current.rest = slot.to - slot.from;
    paint();
  };

  /** Two springs: the edge in front is quick, the one behind is slow to follow. */
  const travel = (slot: Slot | undefined) => {
    if (!slot) return;
    if (prefersStillness()) return jump(slot);
    cancelAnimationFrame(frame.current);
    const { left, right } = edges.current;
    edges.current.rest = Math.max(slot.to - slot.from, 1);
    left.to = slot.from;
    right.to = slot.to;
    const rightward = left.to + right.to >= left.at + right.at;
    const pull = (edge: Edge, leads: boolean, time: number) => {
      const stiffness = leads ? 620 : 210;
      const damping = 2 * Math.sqrt(stiffness) * (leads ? 0.78 : 0.86);
      edge.speed +=
        ((edge.to - edge.at) * stiffness - edge.speed * damping) * time;
      edge.at += edge.speed * time;
      return Math.abs(edge.to - edge.at) < 0.1 && Math.abs(edge.speed) < 4;
    };
    let last: number | undefined;
    const step = (now: number) => {
      const passed = Math.min(0.04, (now - (last ?? now - 16)) / 1000);
      last = now;
      let settled = true;
      // Small fixed steps keep the springs steady when frames are late.
      const parts = Math.max(1, Math.ceil(passed / 0.004));
      for (let part = 0; part < parts; part += 1) {
        const a = pull(left, !rightward, passed / parts);
        const b = pull(right, rightward, passed / parts);
        settled = a && b;
      }
      if (settled) return jump(slot);
      paint();
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const remeasure = React.useEffectEvent(() => {
    if (!drag.current?.live) jump(slots()[index]);
  });
  const follow = React.useEffectEvent(() => {
    if (placed.current === undefined) jump(slots()[index]);
    else if (placed.current !== value) travel(slots()[index]);
    placed.current = value;
  });

  const layout = options.map((option) => option.value).join("\n");
  React.useLayoutEffect(() => {
    follow();
  }, [value]);
  React.useLayoutEffect(() => {
    if (!track.current || typeof ResizeObserver !== "function") return;
    // Fires once at the start, then for any change of size, type or font.
    const observer = new ResizeObserver(() => remeasure());
    observer.observe(track.current);
    for (const radio of track.current.querySelectorAll('[role="radio"]'))
      observer.observe(radio);
    return () => observer.disconnect();
  }, [layout, equalWidth, size]);
  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const localX = (event: React.PointerEvent) =>
    event.clientX - track.current!.getBoundingClientRect().left;

  const release = (event: React.PointerEvent, completed: boolean) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    drag.current = undefined;
    if (!current.live) return;
    delete track.current?.dataset.held;
    const places = slots();
    const { left, right } = edges.current;
    // Head home first. If the host takes the change, the thumb is sent on.
    let target = index;
    if (completed) {
      const recent = current.trail.filter(
        (point) => event.timeStamp - point.time < 100,
      );
      const [first, final] = [recent[0], recent.at(-1)];
      const speed =
        first && final && final.time - first.time > 8
          ? (final.x - first.x) / (final.time - first.time)
          : 0;
      left.speed = right.speed = Math.max(-2, Math.min(2, speed)) * 1000;
      const reach = (left.at + right.at) / 2 + speed * 110;
      let nearest = Infinity;
      places.forEach((place, position) => {
        const distance = Math.abs((place.from + place.to) / 2 - reach);
        if (place.enabled && distance < nearest) {
          nearest = distance;
          target = position;
        }
      });
    }
    travel(places[index]);
    const next = options[target];
    if (next && target !== index) onValueChange(next.value);
  };

  return (
    <RadioGroup<Value>
      {...props}
      ref={track}
      name={name}
      data-slot="rubber-segment"
      value={value}
      onValueChange={(next) => onValueChange(next)}
      disabled={disabled || !ready}
      onPointerDown={(event) => {
        dragged.current = false;
        if (event.button !== 0 || !event.isPrimary || disabled) return;
        const x = localX(event);
        const { left, right } = edges.current;
        if (x < left.at || x > right.at) return;
        drag.current = {
          id: event.pointerId,
          from: x,
          grab: x - left.at,
          width: right.to - left.to,
          live: false,
          trail: [{ time: event.timeStamp, x }],
        };
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (current?.id !== event.pointerId) return;
        const x = localX(event);
        current.trail.push({ time: event.timeStamp, x });
        if (current.trail.length > 10) current.trail.shift();
        if (!current.live) {
          if (Math.abs(x - current.from) < 4) return;
          current.live = true;
          dragged.current = true;
          cancelAnimationFrame(frame.current);
          track.current!.setPointerCapture(event.pointerId);
          track.current!.dataset.held = "";
        }
        const places = slots();
        const start = places[0]!.from;
        const end = places.at(-1)!.to;
        const { left, right } = edges.current;
        const wanted = x - current.grab;
        left.at = Math.max(start, Math.min(end - current.width, wanted));
        right.at = left.at + current.width;
        // At either end the near edge holds and the far one is pulled in.
        if (!prefersStillness()) {
          if (wanted < start)
            right.at -= resist(start - wanted, current.width) * 0.6;
          const over = wanted + current.width - end;
          if (over > 0) left.at += resist(over, current.width) * 0.6;
        }
        paint();
      }}
      onPointerUp={(event) => release(event, true)}
      onPointerCancel={(event) => release(event, false)}
      onClickCapture={(event) => {
        if (!dragged.current) return;
        dragged.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        // Base UI handles arrow navigation. Home and End select the enabled extremes.
        if (event.key !== "Home" && event.key !== "End") return;
        const radios = event.currentTarget.querySelectorAll<HTMLButtonElement>(
          'button[role="radio"]:enabled:not([aria-disabled="true"])',
        );
        const target = radios[event.key === "Home" ? 0 : radios.length - 1];
        if (!target) return;
        event.preventDefault();
        target.focus();
        target.click();
      }}
      className={cn(
        "relative inline-grid max-w-full touch-pan-y grid-flow-col rounded-[var(--radius-3)] border border-input bg-muted p-1 select-none data-disabled:opacity-50 data-held:cursor-grabbing",
        equalWidth ? "auto-cols-[minmax(0,1fr)]" : "auto-cols-[minmax(0,auto)]",
        sizes[size],
        className,
      )}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          nativeButton
          render={<button type="button" />}
          title={option.title}
          aria-label={option.accessibleLabel}
          data-slot="rubber-segment-option"
          data-segment=""
          className={cn(
            item,
            "cursor-pointer border-0 bg-transparent text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring data-checked:cursor-grab data-disabled:cursor-default data-disabled:opacity-50 motion-reduce:transition-none in-data-held:cursor-grabbing",
            !ready && "data-checked:text-foreground data-checked:underline",
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
      {/* The same labels in the thumb's ink, seen only where the thumb is. */}
      <span
        ref={thumb}
        aria-hidden="true"
        data-slot="rubber-segment-thumb"
        className={cn(
          "pointer-events-none absolute inset-y-1 inset-x-0 grid grid-flow-col bg-foreground px-1 text-background [clip-path:inset(50%)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
          equalWidth
            ? "auto-cols-[minmax(0,1fr)]"
            : "auto-cols-[minmax(0,auto)]",
        )}
      >
        {options.map((option) => (
          <span key={option.value} data-segment="" className={item}>
            {option.label}
          </span>
        ))}
      </span>
    </RadioGroup>
  );
}

export { RubberSegment, type RubberSegmentProps };
