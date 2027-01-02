"use client";

import * as React from "react";

import { play } from "@opencoven/ui/lib/motion-tools";
import { cn } from "@opencoven/ui/lib/utils";

type SessionThreadClient = {
  id: string;
  /** The window, device or person that was connected. */
  label: string;
  /** Start and end of each connection. Leave the end out while still connected. */
  spans: ReadonlyArray<readonly [start: number, end?: number]>;
};

type SessionThreadEvent = {
  at: number;
  label: React.ReactNode;
};

type SessionThreadProps = Omit<
  React.ComponentPropsWithoutRef<"figure">,
  "children"
> & {
  /** Names the figure, such as "Session 41, 38 minutes". */
  label: string;
  /** Where the session has got to, in the same unit as the spans. */
  now: number;
  clients: ReadonlyArray<SessionThreadClient>;
  events?: ReadonlyArray<SessionThreadEvent>;
  threadLabel?: string;
  /** The runtime is still going. */
  running?: boolean;
  /** Writes a time for people. Minutes by default. */
  formatTime?: (time: number) => string;
};

// Names sit beside their lines, or above them when the text is large.
const row =
  "grid grid-cols-[minmax(0,1fr)] items-center gap-x-3 gap-y-1 @[11rem]:grid-cols-[5.5rem_minmax(0,1fr)]";
const name = "truncate text-xs text-muted-foreground";
const end = "absolute top-1/2 size-2 -translate-y-1/2 rounded-full";

function SessionThread({
  label,
  now,
  clients,
  events = [],
  threadLabel = "Runtime",
  running = false,
  formatTime = (time) => `${time}m`,
  className,
  ...props
}: SessionThreadProps) {
  const drawing = React.useRef<HTMLDivElement>(null);
  const place = (time: number) =>
    now > 0 ? Math.max(0, Math.min(100, (time / now) * 100)) : 0;

  // Drawn once, in the order it happened.
  React.useEffect(() => {
    const element = drawing.current;
    if (!element) return;
    const hidden =
      getComputedStyle(element).direction === "rtl"
        ? "inset(-1rem -1rem -1rem 100%)"
        : "inset(-1rem 100% -1rem -1rem)";
    const animation = play(
      element,
      [{ clipPath: hidden }, { clipPath: "inset(-1rem)" }],
      { duration: 900, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
    return () => animation?.cancel();
  }, []);

  return (
    <figure
      data-slot="session-thread"
      data-state={running ? "running" : "ended"}
      aria-label={label}
      className={cn("@container m-0 min-w-0 text-foreground", className)}
      {...props}
    >
      <div ref={drawing} aria-hidden="true" className="grid gap-3">
        {clients.map((client) => (
          <div key={client.id} className={row}>
            <span className={name}>{client.label}</span>
            <span className="relative block h-4">
              {/* Away: the place it would be, dashed. */}
              <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--oc-border-strong)]" />
              {client.spans.map(([start, stop], index) => (
                <span
                  key={index}
                  className="absolute inset-y-0"
                  style={{
                    insetInlineStart: `${place(start)}%`,
                    insetInlineEnd: `${100 - place(stop ?? now)}%`,
                  }}
                >
                  <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-muted-foreground" />
                  <span className={cn(end, "-start-1 bg-muted-foreground")} />
                  {stop === undefined ? null : (
                    <span
                      className={cn(
                        end,
                        "-end-1 border-2 border-muted-foreground bg-card",
                      )}
                    />
                  )}
                </span>
              ))}
            </span>
          </div>
        ))}
        <div className={row}>
          <span className="truncate text-xs font-semibold">{threadLabel}</span>
          <span className="relative block h-4">
            <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-presence" />
            {events.map((event, index) => (
              <span
                key={index}
                className="absolute top-1/2 h-3.5 w-1 -translate-1/2 rounded-full bg-presence ring-2 ring-card rtl:translate-x-1/2"
                style={{ insetInlineStart: `${place(event.at)}%` }}
              />
            ))}
            <span
              className={cn(
                "absolute -end-1.5 top-1/2 size-3 -translate-y-1/2 rounded-full bg-presence ring-3 ring-card",
                running &&
                  "animate-[coven-pulse_1.6s_ease-in-out_infinite] motion-reduce:animate-none",
              )}
            />
          </span>
        </div>
      </div>
      <figcaption className="sr-only">
        <ul>
          <li>
            {threadLabel}: {formatTime(0)} – {formatTime(now)}
          </li>
          {clients.map((client) => (
            <li key={client.id}>
              {client.label}:{" "}
              {client.spans
                .map(
                  ([start, stop]) =>
                    `${formatTime(start)} – ${formatTime(stop ?? now)}`,
                )
                .join(", ")}
            </li>
          ))}
        </ul>
      </figcaption>
      {events.length > 0 ? (
        <ol className="mt-4 mb-0 grid list-none gap-1.5 border-t border-border p-0 pt-3">
          {events.map((event, index) => (
            <li key={index} className={cn(row, "items-baseline")}>
              <span className="numeric text-xs text-muted-foreground">
                {formatTime(event.at)}
              </span>
              <span className="min-w-0 text-sm [overflow-wrap:anywhere]">
                {event.label}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </figure>
  );
}

export {
  SessionThread,
  type SessionThreadClient,
  type SessionThreadEvent,
  type SessionThreadProps,
};
