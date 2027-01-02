"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { cn } from "@opencoven/ui/lib/utils";

type SimpleGraphPoint = { label: string; value: number };

type SimpleGraphProps = Omit<
  ComponentPropsWithoutRef<"figure">,
  "children" | "aria-label"
> & {
  data: ReadonlyArray<SimpleGraphPoint>;
  /** What the line measures. Names the graph and its data table. */
  label: string;
  /** Plot height in pixels, without the labels underneath. */
  height?: number;
  /** Where the scale starts. "data" zooms in and exaggerates change. */
  baseline?: "zero" | "data";
  curved?: boolean;
  dots?: boolean;
  /** Dot diameter in pixels. Dots shrink when points sit close together. */
  dotSize?: number;
  lineWidth?: number;
  /** Fade the fill out toward the baseline instead of keeping it flat. */
  gradient?: boolean;
  /** Fill strength at the line, from 0 (no fill) to 1. */
  fillOpacity?: number;
  grid?: "horizontal" | "vertical" | "both" | "none";
  gridStyle?: "solid" | "dashed" | "dotted";
  showLabels?: boolean;
  showScale?: boolean;
  /** Show the change from the previous point in the readout. */
  percentChange?: boolean;
  /** Colour a fall as good news, for costs, errors, and latency. */
  lowerIsBetter?: boolean;
  /** Let the line brighten toward its last point, and mark that point. */
  highlightLatest?: boolean;
  /** Drop a line from the selected point to the baseline. */
  guide?: boolean;
  /** Add a soft halo behind the selected point. */
  glow?: boolean;
  interactive?: boolean;
  /** Draw the line when the graph scrolls into view. */
  animateIn?: boolean;
  /** Draw time in milliseconds. */
  duration?: number;
  formatValue?: (value: number) => string;
  /** Called with the selected point's index, or null when none is. */
  onActiveChange?: (index: number | null) => void;
};

type Position = { x: number; y: number };

// Room above the plot for the readout, so it never covers what sits above.
const readoutSpace = 48;
const edgeInset = 16;

const dashes = { solid: undefined, dashed: "6 6", dotted: "1 5" };

const defaultFormat = (value: number) =>
  value.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** Evenly spaced round numbers that cover every value, lowest first. */
function scaleTicks(values: number[], baseline: "zero" | "data") {
  const anchors = baseline === "zero" ? [...values, 0] : values;
  const min = Math.min(...anchors);
  const max = Math.max(...anchors);
  const rough = (max - min || Math.abs(max) || 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    ([1, 2, 2.5, 5].find((unit) => unit * magnitude >= rough * 0.999) ?? 10) *
    magnitude;
  const first = Math.floor(min / step);
  const last = Math.max(first + 1, Math.ceil(max / step));
  return Array.from({ length: last - first + 1 }, (_, index) =>
    Number(((first + index) * step).toPrecision(12)),
  );
}

const straightPath = (points: Position[]) =>
  points.map(({ x, y }, index) => `${index ? "L" : "M"}${x},${y}`).join(" ");

/** Monotone cubic: it never bulges past the two points it joins. */
function curvedPath(points: Position[]) {
  const runs = points.slice(1).map((point, index) => {
    const dx = point.x - points[index]!.x;
    return { dx, slope: (point.y - points[index]!.y) / dx };
  });
  const tangents = points.map((_, index) => {
    const before = runs[index - 1];
    const after = runs[index];
    if (!before || !after) return (before ?? after)?.slope ?? 0;
    if (before.slope * after.slope <= 0) return 0;
    return (
      (3 * (before.dx + after.dx)) /
      ((2 * after.dx + before.dx) / before.slope +
        (after.dx + 2 * before.dx) / after.slope)
    );
  });
  return runs.reduce((path, { dx }, index) => {
    const from = points[index]!;
    const to = points[index + 1]!;
    const third = dx / 3;
    return `${path} C${from.x + third},${from.y + tangents[index]! * third} ${to.x - third},${to.y - tangents[index + 1]! * third} ${to.x},${to.y}`;
  }, `M${points[0]!.x},${points[0]!.y}`);
}

function changeFrom(previous: number | undefined, value: number) {
  if (!previous) return null;
  const percent = ((value - previous) / Math.abs(previous)) * 100;
  return {
    direction: Math.sign(percent),
    text: `${Math.abs(percent).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`,
  };
}

function SimpleGraph({
  data,
  label,
  height = 240,
  baseline = "zero",
  curved = true,
  dots = true,
  dotSize = 10,
  lineWidth = 3,
  gradient = true,
  fillOpacity = 0.14,
  grid = "horizontal",
  gridStyle = "solid",
  showLabels = true,
  showScale = true,
  percentChange = false,
  lowerIsBetter = false,
  highlightLatest = true,
  guide = false,
  glow = false,
  interactive = true,
  animateIn = true,
  duration = 1400,
  formatValue = defaultFormat,
  onActiveChange,
  className,
  ...props
}: SimpleGraphProps) {
  const fillId = `graph-fill-${useId().replace(/\W/g, "")}`;
  const plot = useRef<HTMLDivElement>(null);
  const series = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  // Keyboard position. Null means the latest point, which is read first.
  const [cursor, setCursor] = useState<number | null>(null);

  const points = data.filter(({ value }) => Number.isFinite(value));
  const last = points.length - 1;
  const current = Math.min(cursor ?? last, last);
  const shown = pointed ?? (focused ? current : null);
  const active = shown === null || last < 0 ? null : Math.min(shown, last);

  const ticks = scaleTicks(
    points.length ? points.map(({ value }) => value) : [0],
    baseline,
  );
  const floor = ticks[0]!;
  const ceiling = ticks[ticks.length - 1]!;
  const yAt = (value: number) =>
    Number(
      (height - ((value - floor) / (ceiling - floor)) * height).toFixed(2),
    );
  const positions = points.map(({ value }, index) => ({
    x: last > 0 ? (index / last) * 100 : 50,
    y: yAt(value),
  }));

  const spacing = width && last > 0 ? width / last : Infinity;
  const dot = Math.min(dotSize, spacing / 1.25);
  const pastDot = highlightLatest ? dot * 0.6 : dot;
  const latest = highlightLatest ? positions[last] : undefined;
  const widestLabel = Math.max(
    0,
    ...points.map((point) => point.label.length * 6.5 + 12),
  );
  const labelStep = Math.max(1, Math.ceil(widestLabel / spacing));

  const path =
    last > 0 ? (curved ? curvedPath(positions) : straightPath(positions)) : "";
  const fillBase = yAt(Math.min(ceiling, Math.max(floor, 0)));
  const hasData = last >= 0;

  function select(
    nextPointed: number | null,
    nextFocused = focused,
    nextCursor = cursor,
  ) {
    setPointed(nextPointed);
    setFocused(nextFocused);
    setCursor(nextCursor);
    const next =
      nextPointed ?? (nextFocused ? Math.min(nextCursor ?? last, last) : null);
    if (next !== active) onActiveChange?.(next);
  }

  // Geometry is in percentages; width only thins out labels and dots.
  useEffect(() => {
    const element = plot.current;
    if (!element || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasData]);

  // Touch has no "leave", so a tap anywhere else clears the readout.
  useEffect(() => {
    if (pointed === null) return;
    const clear = (event: PointerEvent) => {
      if (!plot.current?.closest("figure")?.contains(event.target as Node)) {
        select(null);
      }
    };
    document.addEventListener("pointerdown", clear);
    return () => document.removeEventListener("pointerdown", clear);
  });

  // The line is visible in the markup and only hidden once it can be drawn.
  useLayoutEffect(() => {
    const element = series.current;
    const frame = plot.current;
    if (
      !animateIn ||
      duration <= 0 ||
      !element ||
      !frame ||
      typeof element.animate !== "function" ||
      typeof IntersectionObserver !== "function" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const draw = element.animate(
      [
        { clipPath: "inset(-24px 100% -24px -24px)" },
        { clipPath: "inset(-24px)" },
      ],
      { duration, easing: "cubic-bezier(0.33, 1, 0.68, 1)", fill: "backwards" },
    );
    draw.pause();
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        draw.play();
      },
      { threshold: 0.3 },
    );
    // A fully clipped element never intersects, so watch the plot around it.
    observer.observe(frame);
    return () => {
      observer.disconnect();
      draw.cancel();
    };
  }, [animateIn, duration, hasData]);

  function selectNearest(event: ReactPointerEvent) {
    const bounds = plot.current?.getBoundingClientRect();
    if (!bounds?.width) return;
    const ratio = (event.clientX - bounds.left) / bounds.width;
    select(Math.max(0, Math.min(last, Math.round(ratio * last))));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const from = active ?? current;
    const target = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      Home: 0,
      End: last,
    }[event.key];
    if (event.key === "Escape") {
      // Only claim Escape when there is a selection to clear.
      if (active === null || event.defaultPrevented) return;
      event.preventDefault();
      select(null, false);
      return;
    }
    if (target === undefined) return;
    event.preventDefault();
    select(null, true, Math.max(0, Math.min(last, target)));
  }

  const changeAt = (index: number) =>
    percentChange
      ? changeFrom(points[index - 1]?.value, points[index]!.value)
      : null;

  function describe(index: number) {
    const change = changeAt(index);
    const direction = { "-1": "down ", "0": "unchanged, ", "1": "up " };
    return `${points[index]!.label}: ${formatValue(points[index]!.value)}${
      change
        ? `, ${direction[String(change.direction) as "-1" | "0" | "1"]}${change.text}`
        : ""
    }`;
  }

  const activePoint = active === null ? null : points[active]!;
  const activePosition = active === null ? null : positions[active]!;
  const change = active === null ? null : changeAt(active);
  // Centred on its point, then held inside the graph at either end.
  const fromLeft = ((activePosition?.x ?? 0) / 100) * width;
  const readoutShift = width
    ? `min(max(-50%, ${-fromLeft - edgeInset}px), calc(-100% + ${width - fromLeft + edgeInset}px))`
    : "-50%";

  return (
    <figure
      data-slot="simple-graph"
      aria-label={label}
      className={cn(
        "relative m-0 w-full text-foreground [--graph-color:var(--chart-5)] [--graph-latest:color-mix(in_oklch,var(--graph-color)_62%,var(--foreground))]",
        className,
      )}
      {...props}
    >
      {hasData ? (
        <div
          aria-hidden="true"
          className="flex"
          style={{ paddingTop: interactive ? readoutSpace : 8 }}
        >
          {showScale ? (
            <div
              data-slot="simple-graph-scale"
              className="numeric flex flex-col-reverse justify-between pe-2 text-end text-[0.6875rem] text-muted-foreground"
              style={{ height }}
            >
              {ticks.map((tick) => (
                <span key={tick} className="flex h-0 items-center justify-end">
                  {formatValue(tick)}
                </span>
              ))}
            </div>
          ) : null}
          <div className="relative min-w-0 flex-1">
            {grid === "horizontal" || grid === "both" ? (
              <svg
                data-slot="simple-graph-grid"
                className="absolute inset-x-0 top-0 w-full overflow-visible stroke-foreground/12"
                height={height}
              >
                {ticks.map((tick) => (
                  <line
                    key={tick}
                    x1="0"
                    x2="100%"
                    y1={yAt(tick)}
                    y2={yAt(tick)}
                    strokeDasharray={dashes[gridStyle]}
                    strokeLinecap={gridStyle === "dotted" ? "round" : "butt"}
                  />
                ))}
              </svg>
            ) : null}
            <div
              ref={plot}
              className="relative"
              style={{ height, marginInline: edgeInset }}
            >
              {grid === "vertical" || grid === "both" ? (
                <svg
                  className="absolute inset-0 w-full overflow-visible stroke-foreground/12"
                  height={height}
                >
                  {positions.map(({ x }, index) => (
                    <line
                      key={index}
                      x1={`${x}%`}
                      x2={`${x}%`}
                      y1="0"
                      y2={height}
                      strokeDasharray={dashes[gridStyle]}
                      strokeLinecap={gridStyle === "dotted" ? "round" : "butt"}
                    />
                  ))}
                </svg>
              ) : null}
              <div ref={series} className="absolute inset-0">
                {path ? (
                  <svg
                    className="absolute inset-0 size-full overflow-visible"
                    viewBox={`0 0 100 ${height}`}
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                        <stop
                          stopColor="var(--graph-color)"
                          stopOpacity={fillOpacity}
                        />
                        <stop
                          offset="1"
                          stopColor="var(--graph-color)"
                          stopOpacity={gradient ? 0 : fillOpacity}
                        />
                      </linearGradient>
                      {/* Oldest still clears 3:1; newest leans to the ink. */}
                      <linearGradient
                        id={`${fillId}-line`}
                        gradientUnits="userSpaceOnUse"
                        x1="0"
                        y1="0"
                        x2="100"
                        y2="0"
                      >
                        <stop
                          stopColor="var(--graph-color)"
                          stopOpacity={0.8}
                        />
                        <stop offset="0.6" stopColor="var(--graph-color)" />
                        <stop offset="1" stopColor="var(--graph-latest)" />
                      </linearGradient>
                    </defs>
                    {fillOpacity > 0 ? (
                      <path
                        data-slot="simple-graph-fill"
                        d={`${path} L100,${fillBase} L0,${fillBase} Z`}
                        fill={`url(#${fillId})`}
                      />
                    ) : null}
                    <path
                      data-slot="simple-graph-line"
                      d={path}
                      fill="none"
                      stroke={
                        highlightLatest
                          ? `url(#${fillId}-line)`
                          : "var(--graph-color)"
                      }
                      strokeWidth={lineWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                ) : null}
                {dots || last === 0
                  ? positions
                      .slice(0, latest ? -1 : undefined)
                      .map(({ x, y }, index) => (
                        <span
                          key={index}
                          data-slot="simple-graph-dot"
                          className="absolute -translate-1/2 rounded-full bg-(--graph-color)"
                          style={{
                            left: `${x}%`,
                            top: y,
                            width: pastDot,
                            height: pastDot,
                          }}
                        />
                      ))
                  : null}
                {latest ? (
                  <>
                    <span
                      data-slot="simple-graph-latest"
                      className="absolute -translate-1/2 rounded-full bg-[radial-gradient(circle,var(--graph-color),transparent_68%)] opacity-45 forced-colors:hidden"
                      style={{
                        left: `${latest.x}%`,
                        top: latest.y,
                        width: dotSize * 4,
                        height: dotSize * 4,
                      }}
                    />
                    <span
                      data-slot="simple-graph-dot"
                      className="absolute -translate-1/2 rounded-full bg-(--graph-latest)"
                      style={{
                        left: `${latest.x}%`,
                        top: latest.y,
                        width: dotSize,
                        height: dotSize,
                      }}
                    />
                  </>
                ) : null}
              </div>
              {activePoint && activePosition ? (
                <div
                  data-slot="simple-graph-readout"
                  className="pointer-events-none absolute z-10 size-0 transition-[left,top] duration-150 ease-out motion-reduce:transition-none"
                  style={{
                    left: `${activePosition.x}%`,
                    top: activePosition.y,
                  }}
                >
                  {guide ? (
                    <span
                      className="absolute top-0 left-0 -translate-x-1/2 border-s border-dashed border-foreground/50"
                      style={{ height: height - activePosition.y }}
                    />
                  ) : null}
                  {glow ? (
                    <span
                      className="absolute -translate-1/2 rounded-full bg-(--graph-color) opacity-35 blur-[6px]"
                      style={{ width: dot * 2.6, height: dot * 2.6 }}
                    />
                  ) : null}
                  <span
                    className="absolute -translate-1/2 rounded-full bg-(--graph-color) ring-2 ring-background"
                    style={{ width: dot + 4, height: dot + 4 }}
                  />
                  <span
                    className="absolute rounded-md border bg-popover px-2 py-1 text-xs leading-tight whitespace-nowrap text-popover-foreground shadow-[var(--elevation-1)]"
                    style={{
                      bottom: dot / 2 + 7,
                      transform: `translateX(${readoutShift})`,
                    }}
                  >
                    <span className="numeric flex gap-2 font-semibold">
                      {formatValue(activePoint.value)}
                      {change ? (
                        <span
                          data-slot="simple-graph-change"
                          className={cn(
                            "font-medium",
                            change.direction === 0
                              ? "text-muted-foreground"
                              : change.direction > 0 !== lowerIsBetter
                                ? "text-success"
                                : "text-destructive",
                          )}
                        >
                          {change.direction > 0
                            ? "▲ "
                            : change.direction < 0
                              ? "▼ "
                              : ""}
                          {change.text}
                        </span>
                      ) : null}
                    </span>
                    <span className="block text-muted-foreground">
                      {activePoint.label}
                    </span>
                  </span>
                </div>
              ) : null}
            </div>
            {showLabels ? (
              <div
                data-slot="simple-graph-labels"
                className="relative mt-3 h-4 text-[0.6875rem] leading-4 text-muted-foreground"
                style={{ marginInline: edgeInset }}
              >
                {points.map((point, index) =>
                  // Counting back from the end always keeps the latest label.
                  (last - index) % labelStep === 0 ? (
                    <span
                      key={index}
                      className={cn(
                        "absolute whitespace-nowrap",
                        active === index && "text-foreground",
                      )}
                      style={{
                        left: `${positions[index]!.x}%`,
                        transform: `translateX(${
                          last > 0 && index === 0
                            ? `max(-50%, -${edgeInset}px)`
                            : last > 0 && index === last
                              ? `min(-50%, calc(-100% + ${edgeInset}px))`
                              : "-50%"
                        })`,
                      }}
                    >
                      {point.label}
                    </span>
                  ) : null,
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <p
          className="m-0 grid place-items-center text-sm text-muted-foreground"
          style={{ height } satisfies CSSProperties}
        >
          No data yet
        </p>
      )}
      {interactive && hasData ? (
        <div
          role="slider"
          tabIndex={0}
          data-slot="simple-graph-cursor"
          aria-label={`${label}, point by point`}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={active ?? current}
          aria-valuetext={describe(active ?? current)}
          className="absolute inset-0 touch-pan-y rounded-md outline-offset-2 outline-ring select-none focus-visible:outline-2"
          onPointerDown={selectNearest}
          onPointerMove={selectNearest}
          onPointerLeave={(event) => {
            if (event.pointerType !== "touch") select(null);
          }}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) {
              select(pointed, true);
            }
          }}
          onBlur={() => select(pointed, false)}
          onKeyDown={handleKeyDown}
        />
      ) : null}
      {hasData ? (
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Point</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point, index) => (
                <tr key={index}>
                  <th scope="row">{point.label}</th>
                  <td>{formatValue(point.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </figure>
  );
}

export { SimpleGraph, type SimpleGraphPoint, type SimpleGraphProps };
