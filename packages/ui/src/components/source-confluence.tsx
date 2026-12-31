import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@opencoven/ui/lib/utils";

type SourceConfluenceSource = {
  id: string;
  /** Whether this source may be read. Defaults to true. */
  active?: boolean;
};

type SourceConfluenceProps = Omit<
  ComponentPropsWithoutRef<"svg">,
  "children"
> & {
  /** One column each, left to right. Line them up with their controls. */
  sources: ReadonlyArray<SourceConfluenceSource>;
  /** Sources are being read: the motes turn to presence and travel upward. */
  working?: boolean;
  /** Names the drawing. Left out, it is decorative. */
  label?: string;
};

const column = 100;
const height = 100;
const bend = 45;
const top = 6;
const motes = [1, 2, 3, 4, 5, 6, 7].map((step) => step / 8);
const cycle = 1.6;

/** A dot that stays round however the drawing is stretched. */
const dot = (x: number, y: number) => `M${x.toFixed(2)} ${y.toFixed(2)}h0`;

function SourceConfluence({
  sources,
  working = false,
  label,
  className,
  ...props
}: SourceConfluenceProps) {
  const width = Math.max(1, sources.length) * column;
  const meet = width / 2;
  const reading = sources.some((source) => source.active !== false);

  return (
    <svg
      data-slot="source-confluence"
      data-working={working ? "" : undefined}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      fill="none"
      strokeLinecap="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("block h-36 w-full", className)}
      {...props}
    >
      {sources.map((source, index) => {
        const active = source.active !== false;
        const start = index * column + column / 2;
        return (
          <g
            key={source.id}
            data-slot="source-confluence-path"
            data-active={active ? "" : undefined}
          >
            <path
              d={`M${start} ${height}Q${start} ${bend} ${meet} ${top}`}
              vectorEffect="non-scaling-stroke"
              strokeWidth={1}
              // A source that is off keeps its place, drawn as a dashed line.
              strokeDasharray={active ? undefined : "2 5"}
              className={
                active ? "stroke-foreground/20" : "stroke-foreground/12"
              }
            />
            {active
              ? motes.map((t) => {
                  const u = 1 - t;
                  const x = u * u * start + 2 * u * t * start + t * t * meet;
                  const y = u * u * height + 2 * u * t * bend + t * t * top;
                  return (
                    <path
                      key={t}
                      data-slot="source-confluence-mote"
                      d={dot(x, y)}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={2.5}
                      opacity={working ? undefined : 0.25 + 0.6 * t}
                      // Each mote peaks a little after the one below it.
                      style={
                        working
                          ? {
                              animationDelay: `${((t - 1) * cycle).toFixed(2)}s`,
                            }
                          : undefined
                      }
                      className={
                        working
                          ? "animate-[coven-pulse_1.6s_ease-in-out_infinite] stroke-presence"
                          : "stroke-foreground"
                      }
                    />
                  );
                })
              : null}
          </g>
        );
      })}
      <path
        data-slot="source-confluence-meet"
        d={dot(meet, top)}
        vectorEffect="non-scaling-stroke"
        strokeWidth={6}
        className={
          working && reading
            ? "stroke-presence"
            : reading
              ? "stroke-foreground/60"
              : "stroke-foreground/20"
        }
      />
    </svg>
  );
}

export {
  SourceConfluence,
  type SourceConfluenceProps,
  type SourceConfluenceSource,
};
