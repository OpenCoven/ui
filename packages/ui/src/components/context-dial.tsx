"use client";

import { ChevronDown } from "lucide-react";
import * as React from "react";

import { play } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type ContextDialPart = {
  id: string;
  /** What is taking the room, such as "Conversation" or "Files". */
  label: string;
  tokens: number;
};

type ContextDialProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "aria-label"
> & {
  /** In the order they are laid around the dial. */
  parts: ReadonlyArray<ContextDialPart>;
  /** How much the window holds. */
  total: number;
  /** All that is used, when the parts do not account for everything. */
  used?: number;
  /** Where the window is compacted, or gets tight, from 0 to 1. */
  threshold?: number;
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof defaultLabels>;
};

const defaultLabels = {
  used: "used",
  tokens: "tokens",
  other: "Not broken down",
  free: "Free",
  over: "Over the limit",
  threshold: (percent: string) => `Gets tight at ${percent}`,
  passed: (percent: string) => `Past the ${percent} mark`,
};

const tickCount = 40;
/**
 * Each part is engraved with its own cut, so parts are told apart by shape
 * and colour is kept for the one being read. Radii, from the centre.
 */
const cuts = [
  [[34, 46]],
  [[41, 46]],
  [
    [34, 36.5],
    [43.5, 46],
  ],
  [[34, 39]],
  [[38, 42]],
] as const;

const amount = (value: number) =>
  Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;

function percent(value: number, total: number) {
  const share = (value / total) * 100;
  if (share > 0 && share < 1) return "<1%";
  // Never call a window full, or within its limit, when it is not.
  if (share > 99 && share < 100) return "99%";
  if (share > 100 && share < 101) return "101%";
  return `${Math.round(share)}%`;
}

function Swatch({ cut }: { cut: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-4 shrink-0 stroke-current stroke-[1.75] [stroke-linecap:round]"
    >
      {[3, 8, 13].flatMap((x) =>
        cuts[cut % cuts.length]!.map(([from, to]) => (
          <line
            key={`${x}-${from}`}
            x1={x}
            x2={x}
            y1={48 - to}
            y2={48 - from}
          />
        )),
      )}
    </svg>
  );
}

function ContextDial({
  parts,
  total,
  used,
  threshold = 0.8,
  label = "Context window",
  open,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
  ...props
}: ContextDialProps) {
  const ready = useHydrated();
  const list = React.useId();
  const text = { ...defaultLabels, ...labels };
  const [own, setOwn] = React.useState(defaultOpen);
  const [peeked, setPeeked] = React.useState<string>();
  const [kept, setKept] = React.useState<string>();
  const shown = open ?? own;

  const limit = Math.max(1, amount(total));
  const counted = parts.reduce((sum, part) => sum + amount(part.tokens), 0);
  const spent = Math.max(counted, amount(used ?? 0));
  const rows = [
    ...parts,
    ...(spent > counted
      ? [{ id: "\0other", label: text.other, tokens: spent - counted }]
      : []),
  ].map((part, index, all) => ({
    ...part,
    tokens: amount(part.tokens),
    start: all
      .slice(0, index)
      .reduce((sum, before) => sum + amount(before.tokens), 0),
  }));
  const read = shown
    ? rows.find(({ id }) => id === (peeked ?? kept))
    : undefined;
  const over = spent > limit;
  const mark = percent(threshold, 1);
  const passed = spent >= limit * threshold;
  const count = (value: number) => value.toLocaleString("en-US");
  const summary = `${count(spent)} of ${count(limit)} ${text.tokens}`;

  // The face is wound into place, once per opening.
  const face = React.useRef<SVGGElement>(null);
  const wound = React.useRef(shown);
  React.useEffect(() => {
    if (wound.current === shown) return;
    wound.current = shown;
    const animation = play(
      face.current,
      [
        { transform: `rotate(${shown ? -54 : 27}deg)` },
        { transform: "rotate(0deg)" },
      ],
      { duration: 600, easing: "cubic-bezier(0.22,1,0.36,1)" },
    );
    return () => animation?.cancel();
  }, [shown]);

  return (
    <section
      {...props}
      aria-label={label}
      data-slot="context-dial"
      data-state={over ? "over" : passed ? "warning" : "normal"}
      className={cn(
        "w-full max-w-sm rounded-[var(--radius-3)] border border-border bg-card text-card-foreground",
        className,
      )}
    >
      <button
        type="button"
        disabled={!ready}
        aria-expanded={shown}
        aria-controls={list}
        aria-label={`${label}, ${percent(spent, limit)} ${text.used}, ${summary}`}
        className="flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-3)] p-3 pe-4 text-start transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        onClick={() => {
          setOwn(!shown);
          setPeeked(undefined);
          setKept(undefined);
          onOpenChange?.(!shown);
        }}
      >
        <span
          className={cn(
            "relative grid shrink-0 place-items-center transition-[width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            shown ? "size-28" : "size-12",
          )}
        >
          <svg
            viewBox="0 0 112 112"
            aria-hidden="true"
            className="absolute inset-0 size-full fill-none stroke-foreground [stroke-linecap:round]"
          >
            <g ref={face} className="origin-center">
              {Array.from({ length: tickCount }, (_, tick) => {
                const at = ((tick + 0.5) / tickCount) * limit;
                const owner = rows.findIndex(
                  ({ start, tokens }) => at >= start && at < start + tokens,
                );
                const lines =
                  owner < 0 ? [[45, 46]] : cuts[owner % cuts.length]!;
                return (
                  <g
                    key={tick}
                    data-part={rows[owner]?.id}
                    transform={`rotate(${((tick + 0.5) / tickCount) * 360} 56 56)`}
                    strokeWidth={2.5}
                    className={cn(
                      "transition-opacity duration-200 motion-reduce:transition-none",
                      owner < 0 && "stroke-[var(--oc-border-strong)]",
                      read && rows[owner] !== read && "opacity-30",
                      read && rows[owner] === read && "stroke-presence",
                    )}
                  >
                    {lines.map(([from, to]) => (
                      <line
                        key={from}
                        x1="56"
                        x2="56"
                        y1={56 - to!}
                        y2={56 - from!}
                      />
                    ))}
                  </g>
                );
              })}
            </g>
            {/* Ticks are rounded to the nearest; this arc is exact. */}
            {read && read.tokens > 0 && read.start < limit ? (
              <circle
                data-slot="context-dial-arc"
                cx="56"
                cy="56"
                r="52"
                pathLength="100"
                strokeWidth="2"
                strokeDasharray={`${(Math.min(read.tokens, limit - read.start) / limit) * 100} 200`}
                strokeDashoffset={(-read.start / limit) * 100}
                transform="rotate(-90 56 56)"
                className="stroke-presence"
              />
            ) : null}
            <path
              d="M56 4.5l2.75-3.75h-5.5z"
              transform={`rotate(${threshold * 360} 56 56)`}
              className={cn(
                "stroke-none",
                passed ? "fill-warning" : "fill-muted-foreground",
              )}
            />
          </svg>
          <span
            aria-hidden="true"
            className={cn(
              "numeric text-lg transition-opacity duration-300 motion-reduce:transition-none",
              shown ? "opacity-100" : "opacity-0",
            )}
          >
            {percent(read?.tokens ?? spent, limit)}
          </span>
        </span>
        <span className="flex min-w-0 flex-1 basis-28 items-center gap-2">
          <span aria-hidden="true" className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-sm font-medium [overflow-wrap:anywhere]">
              {read?.label ?? label}
            </span>
            <span className="text-xs text-muted-foreground">
              {read ? (
                <>
                  <span className="numeric">{count(read.tokens)}</span>{" "}
                  {text.tokens}
                </>
              ) : shown ? (
                <>
                  <span className="numeric">{count(spent)}</span> of{" "}
                  <span className="numeric">{count(limit)}</span> {text.tokens}
                </>
              ) : (
                <>
                  <span className="numeric">{percent(spent, limit)}</span>{" "}
                  {text.used}
                </>
              )}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none",
              shown && "rotate-180",
            )}
          />
        </span>
      </button>

      <div
        id={list}
        inert={!shown}
        aria-hidden={!shown}
        className={cn(
          "grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <ul
            className="m-0 grid list-none border-t border-border p-1.5"
            onPointerLeave={() => setPeeked(undefined)}
          >
            {rows.map((row, index) => (
              <li key={row.id}>
                <button
                  type="button"
                  aria-pressed={kept === row.id}
                  className={cn(
                    "flex min-h-9 w-full cursor-pointer flex-wrap items-center gap-x-3 rounded-[var(--radius-2)] px-2.5 py-1.5 text-start text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    read?.id === row.id && "bg-muted",
                  )}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setPeeked(row.id);
                  }}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(":focus-visible"))
                      setPeeked(row.id);
                  }}
                  onBlur={() => setPeeked(undefined)}
                  onClick={() => setKept(kept === row.id ? undefined : row.id)}
                >
                  <span
                    className={cn(
                      "grid",
                      read?.id === row.id && "text-presence",
                    )}
                  >
                    <Swatch cut={index} />
                  </span>
                  <span className="min-w-0 flex-1 basis-16 hyphens-auto [overflow-wrap:anywhere]">
                    {row.label}
                  </span>
                  <span className="numeric ms-auto text-xs text-muted-foreground">
                    {percent(row.tokens, limit)}
                  </span>
                  <span className="numeric min-w-14 text-end text-xs">
                    {count(row.tokens)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="m-0 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className={cn(over && "font-medium text-destructive")}>
              {over ? text.over : text.free}{" "}
              <span className="numeric">{count(Math.abs(limit - spent))}</span>
            </span>
            <span className={cn(passed && !over && "font-medium text-warning")}>
              {passed ? text.passed(mark) : text.threshold(mark)}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

export { ContextDial, type ContextDialPart, type ContextDialProps };
