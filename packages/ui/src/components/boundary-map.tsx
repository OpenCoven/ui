"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import { Button } from "@opencoven/ui/components/ui/button";
import { cn } from "@opencoven/ui/lib/utils";

/**
 * What a part means, not how it looks. "blocked" is also drawn dashed, so the
 * meaning never rests on colour alone.
 */
type BoundaryMapTone =
  "neutral" | "presence" | "success" | "warning" | "blocked";

type BoundaryMapZone = {
  id: string;
  label: string;
  /** The zone this one sits inside. Leave out for an outermost zone. */
  parent?: string;
  tone?: BoundaryMapTone;
};

type BoundaryMapNode = {
  /** Unique across nodes and links. */
  id: string;
  /** The zone that holds this node. */
  zone: string;
  label: string;
  description?: string;
  /** Small heading above the label in the details panel. */
  category?: string;
  details?: ReactNode;
  tone?: BoundaryMapTone;
  /** Take a full row of the zone instead of sharing it. */
  wide?: boolean;
};

type BoundaryMapLink = {
  /** Unique across nodes and links. */
  id: string;
  from: string;
  to: string;
  label: string;
  category?: string;
  details?: ReactNode;
  /** Defaults to the tone of the node it leads to. */
  tone?: BoundaryMapTone;
};

type BoundaryMapOverview = {
  category?: string;
  label: string;
  details?: ReactNode;
};

type BoundaryMapProps = Omit<
  ComponentPropsWithoutRef<"figure">,
  "children" | "aria-label"
> & {
  /** Names the map for assistive technology. */
  label: string;
  zones: ReadonlyArray<BoundaryMapZone>;
  nodes: ReadonlyArray<BoundaryMapNode>;
  links?: ReadonlyArray<BoundaryMapLink>;
  /** Shown in the details panel while nothing is selected. */
  overview?: BoundaryMapOverview;
  /** Names for the tones in use. Tones left out are not listed. */
  legend?: Partial<Record<BoundaryMapTone, string>>;
  /** Heading for the links when they are listed instead of drawn. */
  linksLabel?: string;
  resetLabel?: string;
  /** The selected node or link id. Pass null for the overview. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string | null) => void;
};

type Line = { x1: number; y1: number; x2: number; y2: number };

const noLinks: ReadonlyArray<BoundaryMapLink> = [];
const tones: BoundaryMapTone[] = [
  "presence",
  "neutral",
  "success",
  "warning",
  "blocked",
];

const nodeTone: Record<BoundaryMapTone, string> = {
  neutral: "border-muted-foreground/45",
  presence: "border-presence",
  success: "border-success",
  warning: "border-warning",
  blocked: "border-dashed border-destructive",
};

const zoneTone: Record<BoundaryMapTone, string> = {
  neutral: "border-dashed border-muted-foreground/45",
  presence: "border-presence/70 bg-presence/5",
  success: "border-success/70 bg-success/5",
  warning: "border-warning/70 bg-warning/5",
  blocked: "border-dashed border-destructive/70",
};

const textTone: Record<BoundaryMapTone, string> = {
  neutral: "text-muted-foreground",
  presence: "text-presence",
  success: "text-success",
  warning: "text-warning",
  blocked: "text-destructive",
};

const lineTone: Record<BoundaryMapTone, string> = {
  neutral: "fill-muted-foreground stroke-muted-foreground",
  presence: "fill-presence stroke-presence",
  success: "fill-success stroke-success",
  warning: "fill-warning stroke-warning",
  blocked: "fill-destructive stroke-destructive",
};

const eyebrow = "text-[0.6875rem] font-semibold tracking-[0.12em] uppercase";
const nodeGrid = "grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))]";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
// Forced colours drop backgrounds, so the selected part gets an outline.
const pressedOutline =
  "forced-colors:aria-pressed:outline-2 forced-colors:aria-pressed:-outline-offset-4 forced-colors:aria-pressed:outline-[Highlight]";
// Clear space kept on both sides of a link's label when it sits on its line.
const labelClearance = 12;

const half = (value: number) => Math.round(value * 2) / 2;

type Box = { left: number; top: number; right: number; bottom: number };

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Whether the segment passes through the box (Liang-Barsky clipping). */
function crosses(line: Line, box: Box) {
  const dx = line.x2 - line.x1;
  const dy = line.y2 - line.y1;
  let enter = 0;
  let leave = 1;
  for (const [step, room] of [
    [-dx, line.x1 - box.left],
    [dx, box.right - line.x1],
    [-dy, line.y1 - box.top],
    [dy, box.bottom - line.y1],
  ] as const) {
    if (step === 0) {
      if (room <= 0) return false;
    } else if (step < 0) {
      enter = Math.max(enter, room / step);
    } else {
      leave = Math.min(leave, room / step);
    }
  }
  return enter < leave;
}

function BoundaryMap({
  label,
  zones,
  nodes,
  links = noLinks,
  overview,
  legend,
  linksLabel = "Connections",
  resetLabel = "Show overview",
  selected,
  defaultSelected = null,
  onSelectedChange,
  className,
  onKeyDown,
  ...props
}: BoundaryMapProps) {
  const stage = useRef<HTMLDivElement>(null);
  const parts = useRef(new Map<string, HTMLElement>());
  const [ownSelected, setOwnSelected] = useState(defaultSelected);
  // Null until every link has room to be drawn between its two nodes.
  const [lines, setLines] = useState<Record<string, Line> | null>(null);

  const zoneIds = new Set(zones.map((zone) => zone.id));
  const roots = zones.filter(
    (zone) => zone.parent === undefined || !zoneIds.has(zone.parent),
  );
  // Zones are placed by walking down from the outermost, so a loop of
  // parents is never entered.
  const placed = new Set<string>();
  for (let queue = [...roots]; queue.length;) {
    const zone = queue.shift()!;
    if (placed.has(zone.id)) continue;
    placed.add(zone.id);
    queue.push(...zones.filter((inner) => inner.parent === zone.id));
  }
  const strays = nodes.filter((node) => !placed.has(node.zone));

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const drawn = links.filter(
    (link) => nodeById.has(link.from) && nodeById.has(link.to),
  );
  const linkById = new Map(drawn.map((link) => [link.id, link]));
  const toneOf = (link: BoundaryMapLink) =>
    link.tone ?? nodeById.get(link.to)?.tone ?? "neutral";

  const requested = selected === undefined ? ownSelected : selected;
  const active =
    requested !== null && (nodeById.has(requested) || linkById.has(requested))
      ? requested
      : null;
  const activeNode = active === null ? undefined : nodeById.get(active);
  const activeLink = active === null ? undefined : linkById.get(active);

  const related = new Set<string>();
  if (activeLink) {
    related.add(activeLink.id).add(activeLink.from).add(activeLink.to);
  } else if (activeNode) {
    related.add(activeNode.id);
    for (const link of drawn) {
      if (link.from === activeNode.id || link.to === activeNode.id) {
        related.add(link.id).add(link.from).add(link.to);
      }
    }
  }
  const dimmed = (id: string) => active !== null && !related.has(id);

  function select(id: string | null) {
    const next = id === active ? null : id;
    setOwnSelected(next);
    if (next !== active) onSelectedChange?.(next);
  }

  const keep = (key: string) => (element: HTMLElement | null) => {
    if (element) parts.current.set(key, element);
    else parts.current.delete(key);
  };

  const linkKey = drawn
    .map((link) => `${link.id}\n${link.from}\n${link.to}\n${link.label}`)
    .join("\n\n");
  const nodeKey = nodes
    .map((node) => `${node.id}\n${node.zone}\n${node.label}`)
    .join("\n\n");

  // Links are drawn only when each one fits between its nodes with its label
  // on the line. Otherwise they stay a plain list under the map, which is
  // also what renders before measuring and without scripting.
  useLayoutEffect(() => {
    const frame = stage.current;
    if (!frame || typeof ResizeObserver !== "function") return;
    const ends = linkKey
      ? linkKey.split("\n\n").map((entry) => entry.split("\n"))
      : [];

    function measure() {
      const bounds = frame!.getBoundingClientRect();
      const left = bounds.left + frame!.clientLeft;
      const top = bounds.top + frame!.clientTop;
      let next: Record<string, Line> | null = ends.length ? {} : null;
      for (const [id, from, to] of ends) {
        const a = parts.current.get(`node:${from}`)?.getBoundingClientRect();
        const b = parts.current.get(`node:${to}`)?.getBoundingClientRect();
        const text = parts.current.get(`link:${id}`)?.getBoundingClientRect();
        const [start, end] = a && b && a.left > b.left ? [b, a] : [a, b];
        if (
          !next ||
          !start ||
          !end ||
          !text ||
          end.left - start.right < text.width + labelClearance * 2
        ) {
          next = null;
          break;
        }
        const flipped = start !== a;
        const startPoint = {
          x: half(start.right - left),
          y: half(start.top + start.height / 2 - top),
        };
        const endPoint = {
          x: half(end.left - left),
          y: half(end.top + end.height / 2 - top),
        };
        const [first, second] = flipped
          ? [endPoint, startPoint]
          : [startPoint, endPoint];
        next[id!] = { x1: first.x, y1: first.y, x2: second.x, y2: second.y };
      }
      // A line or label that would sit on another node, or a label on another
      // label, also sends every link back to the list.
      if (next) {
        const boxes = new Map<string, Box>();
        for (const [key, element] of parts.current) {
          if (!key.startsWith("node:")) continue;
          const box = element.getBoundingClientRect();
          boxes.set(key.slice(5), {
            left: box.left - left,
            top: box.top - top,
            right: box.right - left,
            bottom: box.bottom - top,
          });
        }
        const labels: Box[] = [];
        for (const [id, from, to] of ends) {
          const line: Line = next[id!]!;
          const text = parts.current.get(`link:${id}`)!.getBoundingClientRect();
          const x = (line.x1 + line.x2) / 2;
          const y = (line.y1 + line.y2) / 2;
          const tag: Box = {
            left: x - text.width / 2,
            top: y - text.height / 2,
            right: x + text.width / 2,
            bottom: y + text.height / 2,
          };
          let clear = !labels.some((other) => overlaps(tag, other));
          for (const [node, box] of boxes) {
            if (!clear) break;
            if (node === from || node === to) continue;
            clear = !overlaps(tag, box) && !crosses(line, box);
          }
          if (!clear) {
            next = null;
            break;
          }
          labels.push(tag);
        }
      }
      const serialized = JSON.stringify(next);
      // Committed before the browser paints, so the list never flashes.
      flushSync(() =>
        setLines((current) =>
          JSON.stringify(current) === serialized ? current : next,
        ),
      );
    }

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    for (const element of parts.current.values()) observer.observe(element);
    return () => observer.disconnect();
  }, [linkKey, nodeKey]);

  const overlay = lines !== null && drawn.every((link) => lines[link.id]);

  const renderNode = (node: BoundaryMapNode) => {
    const tone = node.tone ?? "neutral";
    return (
      <button
        key={node.id}
        ref={keep(`node:${node.id}`)}
        type="button"
        data-slot="boundary-map-node"
        data-tone={tone}
        aria-pressed={active === node.id}
        onClick={() => select(node.id)}
        className={cn(
          "grid min-h-16 min-w-0 content-center gap-0.5 rounded-lg border bg-card px-3 py-2.5 text-start text-card-foreground transition-[background-color,box-shadow,opacity] duration-150 hover:bg-accent aria-pressed:bg-accent aria-pressed:shadow-[var(--elevation-1)]",
          focusRing,
          pressedOutline,
          nodeTone[tone],
          node.wide && "col-span-full",
          dimmed(node.id) && "opacity-45",
        )}
      >
        <span className="text-sm leading-snug font-semibold">{node.label}</span>
        {node.description ? (
          <span className="text-xs leading-snug text-muted-foreground">
            {node.description}
          </span>
        ) : null}
      </button>
    );
  };

  const renderZone = (zone: BoundaryMapZone): ReactNode => {
    const tone = zone.tone ?? "neutral";
    const inner = zones.filter((other) => other.parent === zone.id);
    const own = nodes.filter((node) => node.zone === zone.id);
    const split = inner.length > 0 && own.length > 0;
    return (
      <div
        key={zone.id}
        role="group"
        aria-label={zone.label}
        data-slot="boundary-map-zone"
        data-tone={tone}
        className={cn(
          "flex min-w-0 flex-col gap-3 rounded-xl border p-3 @xl/stage:p-4",
          zoneTone[tone],
        )}
      >
        <span aria-hidden="true" className={cn(eyebrow, textTone[tone])}>
          {zone.label}
        </span>
        <div
          className={cn(
            "grid flex-1 gap-3",
            // The wide gutter is where links cross from one side to the other.
            split && "@xl/stage:grid-cols-2 @xl/stage:gap-x-36",
          )}
        >
          {inner.length > 0 ? (
            <div className="grid gap-3">{inner.map(renderZone)}</div>
          ) : null}
          {own.length > 0 ? (
            <div
              className={cn(
                "grid content-between gap-3",
                nodeGrid,
                split && "@xl/stage:grid-cols-1",
              )}
            >
              {own.map(renderNode)}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  const shown = activeNode ?? activeLink;
  const shownTone = activeNode
    ? (activeNode.tone ?? "neutral")
    : activeLink
      ? toneOf(activeLink)
      : "neutral";
  const panel = shown ?? overview;
  const usedTones = new Set<BoundaryMapTone>([
    ...zones.map((zone) => zone.tone ?? "neutral"),
    ...nodes.map((node) => node.tone ?? "neutral"),
  ]);
  const legendTones = legend
    ? tones.filter((tone) => legend[tone] && usedTones.has(tone))
    : [];

  return (
    <figure
      data-slot="boundary-map"
      aria-label={label}
      className={cn(
        "@container/map m-0 w-full min-w-0 text-foreground",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.key === "Escape" &&
          active !== null &&
          !event.defaultPrevented
        ) {
          // Marked handled so a host does not also act on the same press.
          event.preventDefault();
          select(null);
        }
      }}
      {...props}
    >
      <div
        className={cn(
          "grid gap-4",
          panel && "@4xl/map:grid-cols-[minmax(0,1fr)_18rem] @4xl/map:gap-5",
        )}
      >
        <div className="@container/stage min-w-0">
          <div
            ref={stage}
            data-slot="boundary-map-stage"
            data-links={overlay ? "drawn" : "listed"}
            className="relative rounded-xl border bg-card p-3 @xl/stage:p-4"
          >
            {nodes.length > 0 ? (
              <div className="grid gap-3">
                {roots.map(renderZone)}
                {strays.length > 0 ? (
                  <div className={cn("grid gap-3", nodeGrid)}>
                    {strays.map(renderNode)}
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="m-0 grid min-h-40 place-items-center text-sm text-muted-foreground">
                Nothing mapped yet
              </p>
            )}
            {overlay ? (
              <svg
                aria-hidden="true"
                data-slot="boundary-map-lines"
                className="pointer-events-none absolute inset-0 size-full overflow-visible"
              >
                {drawn.map((link) => {
                  const line = lines[link.id]!;
                  return (
                    <g
                      key={link.id}
                      className={cn(
                        "transition-opacity duration-150",
                        lineTone[toneOf(link)],
                        dimmed(link.id) && "opacity-30",
                      )}
                    >
                      <line
                        {...line}
                        fill="none"
                        strokeWidth={active === link.id ? 2.5 : 1.5}
                        strokeLinecap="round"
                      />
                      <circle cx={line.x1} cy={line.y1} r="3" stroke="none" />
                      <circle cx={line.x2} cy={line.y2} r="3" stroke="none" />
                    </g>
                  );
                })}
              </svg>
            ) : null}
            {drawn.length > 0 ? (
              <div
                role="group"
                aria-label={linksLabel}
                data-slot="boundary-map-links"
                className={
                  overlay
                    ? "pointer-events-none absolute inset-0"
                    : "mt-4 flex flex-wrap items-center gap-2 border-t pt-3"
                }
              >
                {overlay ? null : (
                  <span
                    aria-hidden="true"
                    className={cn(eyebrow, "w-full text-muted-foreground")}
                  >
                    {linksLabel}
                  </span>
                )}
                {drawn.map((link) => {
                  const line = overlay ? lines[link.id]! : null;
                  return (
                    <button
                      key={link.id}
                      ref={keep(`link:${link.id}`)}
                      type="button"
                      data-slot="boundary-map-link"
                      data-tone={toneOf(link)}
                      aria-label={`${link.label}: ${nodeById.get(link.from)!.label} to ${nodeById.get(link.to)!.label}`}
                      aria-pressed={active === link.id}
                      onClick={() => select(link.id)}
                      style={
                        line
                          ? {
                              left: (line.x1 + line.x2) / 2,
                              top: (line.y1 + line.y2) / 2,
                            }
                          : undefined
                      }
                      className={cn(
                        "inline-flex h-6 items-center rounded-full border border-current/40 bg-card px-2.5 text-xs font-medium whitespace-nowrap transition-[background-color,opacity] duration-150 hover:bg-accent aria-pressed:border-current aria-pressed:bg-accent",
                        focusRing,
                        pressedOutline,
                        // Stays opaque so its line never shows through it.
                        dimmed(link.id)
                          ? "text-muted-foreground/70"
                          : textTone[toneOf(link)],
                        line && "pointer-events-auto absolute -translate-1/2",
                      )}
                    >
                      {link.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          {legendTones.length > 0 ? (
            <ul
              data-slot="boundary-map-legend"
              className="m-0 mt-3 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-xs text-muted-foreground"
            >
              {legendTones.map((tone) => (
                <li key={tone} className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-3 rounded-[3px] border-[1.5px]",
                      nodeTone[tone],
                    )}
                  />
                  {legend![tone]}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {panel ? (
          <div
            data-slot="boundary-map-panel"
            className="grid content-start gap-3 self-start rounded-xl border bg-card p-4 shadow-[var(--elevation-1)] @4xl/map:sticky @4xl/map:top-5 @4xl/map:p-5"
          >
            <div aria-live="polite" className="grid gap-1.5">
              {panel.category ? (
                <p className={cn("m-0", eyebrow, textTone[shownTone])}>
                  {panel.category}
                </p>
              ) : null}
              <p className="editorial m-0 text-lg leading-snug font-semibold tracking-tight">
                {panel.label}
              </p>
              {panel.details != null ? (
                <div className="text-sm leading-relaxed text-muted-foreground">
                  {panel.details}
                </div>
              ) : null}
            </div>
            {overview ? (
              <Button
                type="button"
                density="compact"
                className="justify-self-start"
                disabled={active === null}
                onClick={() => select(null)}
              >
                {resetLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </figure>
  );
}

export {
  BoundaryMap,
  type BoundaryMapLink,
  type BoundaryMapNode,
  type BoundaryMapOverview,
  type BoundaryMapProps,
  type BoundaryMapTone,
  type BoundaryMapZone,
};
