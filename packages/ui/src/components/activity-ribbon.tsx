"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Slider } from "@base-ui/react/slider";
import * as React from "react";

import { play, prefersStillness, tween } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type ActivityRibbonPoint = { label: string; value: number };

type ActivityRibbonProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children" | "onChange" | "role" | "aria-label"
> & {
  /** Oldest first, evenly spaced. Values below zero are drawn as zero. */
  data: ReadonlyArray<ActivityRibbonPoint>;
  /** What is counted, such as "Tokens used". */
  label: string;
  unit?: string;
  /** The point the ring rests on. Left out, it stays with the latest. */
  index?: number;
  onIndexChange?: (index: number) => void;
  /** Height of the widest part, in pixels. */
  height?: number;
  formatValue?: (value: number) => string;
  /** Words for the change since the point before, such as "up 12%". */
  formatChange?: (change: number, before: ActivityRibbonPoint) => string;
  widestLabel?: string;
  emptyLabel?: string;
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));
const place = (value: number) => Number(value.toFixed(2));

const defaultFormat = (value: number) => value.toLocaleString("en-US");

function defaultChange(change: number, before: ActivityRibbonPoint) {
  const size = `${Math.abs(change * 100).toFixed(0)}%`;
  if (size === "0%") return `level with ${before.label}`;
  return `${change > 0 ? "up" : "down"} ${size} from ${before.label}`;
}

/**
 * How far the ribbon reaches from its thread, from 0 to 1, anywhere along it.
 * Between points it curves without ever passing either one.
 */
function shape(values: number[]) {
  const most = Math.max(...values, 0) || 1;
  const reach = values.map((value) => Math.max(0, value) / most);
  const last = reach.length - 1;
  const slopes = reach.map((value, index) => {
    const before = value - (reach[index - 1] ?? value);
    const after = (reach[index + 1] ?? value) - value;
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  });
  return (along: number) => {
    if (last < 1) return reach[0] ?? 0;
    const from = Math.min(last - 1, Math.floor(along * last));
    const t = along * last - from;
    const [a, b] = [reach[from]!, reach[from + 1]!];
    const eased = t * t * (3 - 2 * t);
    return (
      a +
      (b - a) * eased +
      t * (1 - t) * ((1 - t) * slopes[from]! - t * slopes[from + 1]!)
    );
  };
}

/** The figure. Only the digits that differ roll, the way the ring moved. */
function Figure({ text, index }: { text: string; index: number }) {
  const digits = React.useRef<HTMLSpanElement>(null);
  const shown = React.useRef({ text, index });
  React.useLayoutEffect(() => {
    const before = shown.current;
    shown.current = { text, index };
    if (before.text === text || !digits.current) return;
    const from = index >= before.index ? "45%" : "-45%";
    const cells = [...digits.current.children];
    cells.forEach((cell, position) => {
      const back = cells.length - position;
      if (before.text.at(-back) === text.at(-back)) return;
      play(
        cell,
        [
          { transform: `translateY(${from})`, opacity: 0.15 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 190, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    });
  }, [text, index]);
  return (
    <span
      ref={digits}
      className="numeric inline-block text-3xl leading-10 font-medium tracking-tight whitespace-pre"
    >
      {[...text].map((digit, position, all) => (
        <span key={all.length - position} className="inline-block">
          {digit}
        </span>
      ))}
    </span>
  );
}

function ActivityRibbon({
  data,
  label,
  unit,
  index,
  onIndexChange,
  height = 96,
  formatValue = defaultFormat,
  formatChange = defaultChange,
  widestLabel = "Widest",
  emptyLabel = "Nothing recorded yet",
  className,
  style,
  ...props
}: ActivityRibbonProps) {
  const ready = useHydrated();
  const last = data.length - 1;
  const [own, setOwn] = React.useState<number>();
  const [peek, setPeek] = React.useState<number>();
  const kept = clamp(index ?? own ?? last, 0, Math.max(0, last));
  const shown = clamp(peek ?? kept, 0, Math.max(0, last));
  const along = last > 0 ? shown / last : 0.5;

  const reachAt = React.useMemo(
    () => shape(data.map(({ value }) => value)),
    [data],
  );
  const { outline, weave } = React.useMemo(() => {
    const parts = Math.max(1, last) * clamp(Math.ceil(400 / data.length), 1, 8);
    const edge = Array.from({ length: parts + 1 }, (_, part) => part / parts);
    const top = edge.map(
      (at) => `${place(at * 100)} ${place(50 - reachAt(at) * 48)}`,
    );
    const bottom = edge.map(
      (at) => `${place(at * 100)} ${place(50 + reachAt(at) * 48)}`,
    );
    return {
      outline: `M${top.join("L")}L${bottom.reverse().join("L")}Z`,
      // One cross thread for each point, while there is room to tell them apart.
      weave:
        data.length > 80
          ? ""
          : data
              .map((_, point) => {
                const at = last > 0 ? point / last : 0.5;
                const half = reachAt(at) * 48;
                return `M${place(at * 100)} ${place(50 - half)}V${place(50 + half)}`;
              })
              .join(""),
    };
  }, [data, last, reachAt]);

  const plot = React.useRef<HTMLDivElement>(null);
  const cloth = React.useRef<HTMLDivElement>(null);
  const position = React.useRef(along);
  // Later positions are painted straight onto the element, between renders.
  const [first] = React.useState(
    () =>
      ({
        "--at": `${place(along * 100)}%`,
        "--open": `${place(reachAt(along) * 96)}%`,
      }) as React.CSSProperties,
  );

  React.useEffect(() => {
    const from = position.current;
    return tween(from === along || prefersStillness() ? 0 : 200, (progress) => {
      const at = from + (along - from) * (1 - (1 - progress) ** 3);
      position.current = at;
      plot.current?.style.setProperty("--at", `${place(at * 100)}%`);
      plot.current?.style.setProperty("--open", `${place(reachAt(at) * 96)}%`);
    });
  }, [along, reachAt]);

  const hasData = last >= 0;
  React.useLayoutEffect(() => {
    const drawing = play(
      cloth.current,
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
      { duration: 900, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
    return () => drawing?.cancel();
  }, [hasData]);

  const root = cn(
    "w-full max-w-md rounded-[var(--radius-3)] border border-border bg-card p-4 text-card-foreground",
    className,
  );
  const point = data[shown];
  if (!point)
    return (
      <div
        {...props}
        style={style}
        data-slot="activity-ribbon"
        className={root}
      >
        <p className="m-0 text-sm font-medium">{label}</p>
        <p className="mt-1 mb-0 text-sm text-muted-foreground">{emptyLabel}</p>
      </div>
    );

  const before = data[shown - 1];
  const change =
    before && before.value > 0
      ? (point.value - before.value) / before.value
      : undefined;
  const widest = data.reduce((most, next) =>
    next.value > most.value ? next : most,
  );
  const describe = ({ label: when, value }: ActivityRibbonPoint) =>
    `${when}, ${formatValue(value)}${unit ? ` ${unit}` : ""}`;

  const keep = (next: number) => {
    setPeek(undefined);
    if (next === kept || next > last) return;
    setOwn(next);
    onIndexChange?.(next);
  };
  const ring =
    "pointer-events-none absolute top-1/2 left-(--at) h-[calc(var(--open)+1rem)] w-3 -translate-1/2 rounded-[50%] border-2 border-foreground";

  return (
    <div
      {...props}
      style={style}
      role="group"
      aria-label={label}
      data-slot="activity-ribbon"
      data-state={peek === undefined ? "kept" : "peeking"}
      className={root}
    >
      <div aria-hidden="true">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="min-w-0 truncate font-medium">{label}</span>
          <span className="numeric shrink-0 text-xs">{point.label}</span>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="flex items-baseline gap-2">
            <Figure text={formatValue(point.value)} index={shown} />
            {unit ? (
              <span className="text-sm text-muted-foreground">{unit}</span>
            ) : null}
          </span>
          {/* More is neither good nor bad here, so the change takes no colour. */}
          <span
            data-slot="activity-ribbon-change"
            className="text-xs text-muted-foreground"
          >
            {change === undefined || !before
              ? ""
              : formatChange(change, before)}
          </span>
        </div>
      </div>
      {/* Time runs left to right in every language. */}
      <DirectionProvider direction="ltr">
        <Slider.Root
          dir="ltr"
          value={kept}
          onValueChange={(next) => keep(next)}
          min={0}
          max={Math.max(1, last)}
          step={1}
          largeStep={Math.max(1, Math.round(data.length / 10))}
          disabled={!ready || last < 1}
          className="mt-4 px-2"
        >
          <Slider.Control
            className="group/ribbon relative block cursor-ew-resize touch-pan-y py-2 select-none data-disabled:cursor-default"
            onPointerMove={(event) => {
              const box = plot.current?.getBoundingClientRect();
              if (event.pointerType !== "mouse" || !box?.width || !ready)
                return;
              // A press is the slider's to handle; only a passing mouse peeks.
              setPeek(
                event.buttons
                  ? undefined
                  : clamp(
                      Math.round(
                        ((event.clientX - box.left) / box.width) * last,
                      ),
                      0,
                      last,
                    ),
              );
            }}
            onPointerDown={() => setPeek(undefined)}
            onPointerLeave={() => setPeek(undefined)}
          >
            <Slider.Track
              ref={plot}
              className="relative"
              style={{ height, ...first }}
            >
              {/* The far side of the ring passes behind the ribbon. */}
              <span
                aria-hidden="true"
                className={cn(ring, "opacity-55 [clip-path:inset(0_50%_0_0)]")}
              />
              <div ref={cloth} aria-hidden="true" className="absolute inset-0">
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible [&_path]:[vector-effect:non-scaling-stroke]"
                >
                  <path
                    d="M0 50H100"
                    className="stroke-[var(--oc-border-strong)]"
                  />
                  <path
                    d={outline}
                    className="fill-foreground/6 stroke-foreground/30"
                  />
                  <path d={weave} className="fill-none stroke-foreground/10" />
                </svg>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible [clip-path:inset(-2px_calc(100%-var(--at))_-2px_-2px)] [&_path]:[vector-effect:non-scaling-stroke]"
                >
                  <path d="M0 50H100" className="stroke-presence stroke-2" />
                  <path
                    data-slot="activity-ribbon-cloth"
                    d={outline}
                    strokeLinejoin="round"
                    className="fill-presence/30 stroke-presence stroke-[1.5] forced-colors:stroke-[Highlight]"
                  />
                  <path d={weave} className="fill-none stroke-presence/45" />
                </svg>
              </div>
              <span
                aria-hidden="true"
                data-slot="activity-ribbon-ring"
                className={cn(ring, "[clip-path:inset(0_0_0_50%)]")}
              />
              <Slider.Thumb
                getAriaLabel={() => label}
                getAriaValueText={() => describe(data[kept]!)}
                className="top-1/2 h-[calc(100%+1.5rem)] w-6 rounded-full outline-none has-focus-visible:outline-2 has-focus-visible:outline-ring"
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
      </DirectionProvider>
      <div
        dir="ltr"
        className="numeric mt-2 flex items-baseline justify-between gap-3 px-2 text-[0.6875rem] text-muted-foreground"
      >
        <span aria-hidden="true">{data[0]!.label}</span>
        <span className="text-center">
          {widestLabel} {formatValue(widest.value)} · {widest.label}
        </span>
        <span aria-hidden="true">{last > 0 ? data[last]!.label : ""}</span>
      </div>
    </div>
  );
}

export { ActivityRibbon, type ActivityRibbonPoint, type ActivityRibbonProps };
