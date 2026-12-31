import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@opencoven/ui/lib/utils";

type SummoningAltarTier = 1 | 2 | 3;

type SummoningAltarProps = Omit<
  ComponentPropsWithoutRef<"svg">,
  "children" | "viewBox" | "role" | "aria-label" | "aria-hidden"
> & {
  /** How full the page is, from 0 (blank) to 1 (every line written). */
  words?: number;
  /** Sources on the stack. Up to five are drawn; none leaves an empty outline. */
  sources?: number;
  /** How tall the vessel stands: the capacity of the familiar being asked. */
  tier?: SummoningAltarTier;
  /** Lights the vessel and closes the circle while the request is out. */
  working?: boolean;
  /** Names the drawing for assistive technology. Without it, it is decorative. */
  label?: string;
};

type Point = readonly [number, number];

// One grid step in drawing units, and the two isometric axes.
const unit = 12;
const across = Math.cos(Math.PI / 6) * unit;
const down = unit / 2;

const round = (value: number) => Math.round(value * 100) / 100;

/** Places a point of the scene on the drawing: x runs right, y left, z up. */
const at = (x: number, y: number, z = 0): Point => [
  round((x - y) * across),
  round((x + y) * down - z * unit),
];

const points = (list: ReadonlyArray<Point>) =>
  list.map(([x, y]) => `${x},${y}`).join(" ");

const maxSources = 5;
const tiers: ReadonlyArray<SummoningAltarTier> = [1, 2, 3];

// Flat faces, lit from the upper left. The mix runs the other way in the dark
// scheme, where the foreground is the light colour.
const topFace =
  "fill-[color-mix(in_oklab,var(--foreground)_2%,var(--card))] dark:fill-[color-mix(in_oklab,var(--foreground)_13%,var(--card))]";
const leftFace =
  "fill-[color-mix(in_oklab,var(--foreground)_6%,var(--card))] dark:fill-[color-mix(in_oklab,var(--foreground)_8%,var(--card))]";
const rightFace =
  "fill-[color-mix(in_oklab,var(--foreground)_12%,var(--card))] dark:fill-[color-mix(in_oklab,var(--foreground)_3%,var(--card))]";
const outline = "fill-none stroke-foreground/75 stroke-[1.2]";
const inner = "fill-none stroke-foreground/40 stroke-[0.8]";
const detail = "fill-none stroke-foreground/35 stroke-[0.8]";
const appear =
  "transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none";

type BoxProps = {
  x: readonly [number, number];
  y: readonly [number, number];
  z: readonly [number, number];
};

/** A block seen from the front corner: three faces, then its edges. */
function Box({ x: [x0, x1], y: [y0, y1], z: [z0, z1] }: BoxProps) {
  const front = at(x1, y1, z1);
  return (
    <>
      <polygon
        className={topFace}
        points={points([at(x0, y0, z1), at(x1, y0, z1), front, at(x0, y1, z1)])}
      />
      <polygon
        className={leftFace}
        points={points([at(x0, y1, z1), front, at(x1, y1, z0), at(x0, y1, z0)])}
      />
      <polygon
        className={rightFace}
        points={points([at(x1, y0, z1), front, at(x1, y1, z0), at(x1, y0, z0)])}
      />
      <polyline
        className={inner}
        points={points([at(x1, y0, z1), front, at(x0, y1, z1)])}
      />
      <polyline className={inner} points={points([front, at(x1, y1, z0)])} />
      <polygon
        className={outline}
        points={points([
          at(x0, y0, z1),
          at(x1, y0, z1),
          at(x1, y0, z0),
          at(x1, y1, z0),
          at(x0, y1, z0),
          at(x0, y1, z1),
        ])}
      />
    </>
  );
}

// The circle on the slab: a ring in the ground plane is a flat ellipse here.
const ring = { x: 5, y: 5, radius: 3.2 };
const ringCentre = at(ring.x, ring.y);
const ringAxes = (radius: number) => ({
  rx: round(radius * unit * Math.SQRT2 * Math.cos(Math.PI / 6)),
  ry: round((radius * unit * Math.SQRT2) / 2),
});

// The vessel: one block per tier under a pointed cap.
const vessel = { x: [4.3, 5.7], y: [4.3, 5.7], step: 1.1, cap: 1.4 } as const;
const vesselMid = [
  (vessel.x[0] + vessel.x[1]) / 2,
  (vessel.y[0] + vessel.y[1]) / 2,
] as const;

// The open book: two leaves, four lines each, ragged on the right. The left
// leaf fills first.
const book = { x: [6.1, 9.1], y: [0.9, 3.3], z: 0.3 } as const;
const gutter = (book.x[0] + book.x[1]) / 2;
const lineLengths = [1.05, 0.85, 1, 0.6, 0.95, 1.05, 0.75, 0.9];
const linesPerLeaf = lineLengths.length / 2;

// The sources: slabs stacked by hand, every other one nudged.
const stack = { x: [0.9, 3.3], y: [6.2, 8.6], step: 0.42 } as const;

function SummoningAltar({
  words = 0,
  sources = 0,
  tier = 2,
  working = false,
  label,
  className,
  ...props
}: SummoningAltarProps) {
  const written = Math.max(0, Math.min(1, Number.isFinite(words) ? words : 0));
  const stacked = Math.max(
    0,
    Math.min(maxSources, Math.floor(Number.isFinite(sources) ? sources : 0)),
  );
  const height = tiers.includes(tier) ? tier : 2;

  const capBase = vessel.step;
  const apex = at(vesselMid[0], vesselMid[1], capBase + vessel.cap);
  const capFront = at(vessel.x[1], vessel.y[1], capBase);
  const capLeft = at(vessel.x[0], vessel.y[1], capBase);
  const capRight = at(vessel.x[1], vessel.y[0], capBase);
  const spark = [apex[0], apex[1] - 9] as const;

  return (
    <svg
      data-slot="summoning-altar"
      data-state={working ? "working" : "rest"}
      data-tier={height}
      data-sources={stacked}
      viewBox="-110 -24 220 156"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("block h-auto w-full", className)}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
      {...props}
    >
      {/* The slab everything stands on. */}
      <Box x={[0, 10]} y={[0, 10]} z={[-0.6, 0]} />

      {/* The circle: broken at rest, closed and doubled while working. */}
      <g data-slot="summoning-altar-circle">
        <ellipse
          cx={ringCentre[0]}
          cy={ringCentre[1]}
          {...ringAxes(ring.radius)}
          strokeDasharray={working ? undefined : "1.5 4"}
          className={cn(
            "fill-none stroke-[1.1] transition-[stroke] duration-300 motion-reduce:transition-none",
            working ? "stroke-presence" : "stroke-foreground/45",
          )}
        />
        <ellipse
          cx={ringCentre[0]}
          cy={ringCentre[1]}
          {...ringAxes(ring.radius - 0.45)}
          className={cn(
            "fill-none stroke-presence stroke-[0.9]",
            appear,
            working ? "opacity-100" : "opacity-0",
          )}
        />
      </g>

      {/* Sources. With none, the place where they would stand stays marked. */}
      <g data-slot="summoning-altar-sources">
        <polygon
          strokeDasharray="1.5 3.5"
          className={cn(detail, appear, stacked > 0 && "opacity-0")}
          points={points([
            at(stack.x[0], stack.y[0]),
            at(stack.x[1], stack.y[0]),
            at(stack.x[1], stack.y[1]),
            at(stack.x[0], stack.y[1]),
          ])}
        />
        {Array.from({ length: maxSources }, (_, index) => {
          const nudge = index % 2 ? 0.12 : 0;
          const x = [stack.x[0] + nudge, stack.x[1] + nudge] as const;
          const y = stack.y;
          const z = [index * stack.step, (index + 1) * stack.step] as const;
          return (
            <g
              key={index}
              className={cn(
                appear,
                index < stacked ? "opacity-100" : "-translate-y-1.5 opacity-0",
              )}
            >
              <Box x={x} y={y} z={z} />
              {/* The spine label. */}
              <polyline
                className={detail}
                points={points([
                  at(x[0] + 0.5, y[1], z[0] + stack.step / 2),
                  at(x[0] + 1.5, y[1], z[0] + stack.step / 2),
                ])}
              />
            </g>
          );
        })}
      </g>

      {/* The vessel. Blocks above the tier are withdrawn, and the cap follows. */}
      <g data-slot="summoning-altar-vessel">
        {tiers.map((level) => (
          <g
            key={level}
            className={cn(
              appear,
              level <= height ? "opacity-100" : "opacity-0",
            )}
          >
            <Box
              x={vessel.x}
              y={vessel.y}
              z={[(level - 1) * vessel.step, level * vessel.step]}
            />
          </g>
        ))}
        <g
          className="transition-[translate] duration-300 ease-out motion-reduce:transition-none"
          style={{
            translate: `0 ${round(-(height - 1) * vessel.step * unit)}px`,
          }}
        >
          <polygon
            className={cn(
              "transition-[fill] duration-300 motion-reduce:transition-none",
              working ? "fill-presence" : leftFace,
            )}
            points={points([capLeft, capFront, apex])}
          />
          <polygon
            className={cn(
              "transition-[fill] duration-300 motion-reduce:transition-none",
              working
                ? "fill-[color-mix(in_oklab,var(--presence)_70%,var(--card))]"
                : rightFace,
            )}
            points={points([capFront, capRight, apex])}
          />
          <polyline className={inner} points={points([capFront, apex])} />
          <polygon
            className={outline}
            points={points([capLeft, capFront, capRight, apex])}
          />
          {/* The spark above the point: an outline at rest, alight at work. */}
          <polygon
            data-slot="summoning-altar-spark"
            className={cn(
              "stroke-[0.9] transition-[fill,stroke] duration-300 motion-reduce:transition-none",
              working
                ? "animate-[coven-pulse_1.6s_ease-in-out_infinite] fill-presence stroke-presence"
                : "fill-none stroke-foreground/45",
            )}
            points={points([
              [spark[0], spark[1] - 4.5],
              [spark[0] + 2.8, spark[1]],
              [spark[0], spark[1] + 4.5],
              [spark[0] - 2.8, spark[1]],
            ])}
          />
        </g>
      </g>

      {/* The open book, with as many lines as there are words for. */}
      <g data-slot="summoning-altar-book">
        <Box x={book.x} y={book.y} z={[0, book.z]} />
        <polyline
          className={inner}
          points={points([
            at(gutter, book.y[0], book.z),
            at(gutter, book.y[1], book.z),
          ])}
        />
        {lineLengths.map((length, index) => {
          const share = Math.max(
            0,
            Math.min(1, written * lineLengths.length - index),
          );
          if (share === 0) return null;
          const leaf = index < linesPerLeaf ? book.x[0] : gutter;
          const x = leaf + 0.22;
          const y = book.y[0] + 0.42 + (index % linesPerLeaf) * 0.5;
          return (
            <polyline
              key={index}
              data-slot="summoning-altar-line"
              className={cn(
                "fill-none stroke-[1]",
                index === 0 ? "stroke-foreground/75" : "stroke-foreground/45",
              )}
              points={points([
                at(x, y, book.z),
                at(x + length * share, y, book.z),
              ])}
            />
          );
        })}
      </g>
    </svg>
  );
}

export { SummoningAltar, type SummoningAltarProps, type SummoningAltarTier };
