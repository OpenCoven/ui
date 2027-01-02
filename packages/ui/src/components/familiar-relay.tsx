"use client";

import { Check, ScrollText } from "lucide-react";
import * as React from "react";

import { play } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type FamiliarRelayFamiliar = {
  id: string;
  name: string;
  /** What they are for, such as "Code" or "Design". */
  role?: string;
  /** A portrait or sigil. Their initial when left out. */
  mark?: React.ReactNode;
  /** Why they cannot take it now. Shown in place of the role. */
  unavailable?: string;
};

/**
 * Where the work is. `chosen`: picked, and nothing sent. `sending`: on its
 * way. `received`: they said they have it. `failed`: it did not arrive.
 */
type FamiliarRelayDelivery = "chosen" | "sending" | "received" | "failed";

type FamiliarRelayProps = Omit<
  React.ComponentPropsWithoutRef<"fieldset">,
  "children" | "defaultValue" | "onChange"
> & {
  familiars: ReadonlyArray<FamiliarRelayFamiliar>;
  /** Names the choice, such as "Hand this to". */
  label?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Say `received` only when they have confirmed it. */
  delivery?: FamiliarRelayDelivery;
  /** Stands for the work being handed over. */
  icon?: React.ReactNode;
  formatStatus?: (
    familiar: FamiliarRelayFamiliar | undefined,
    delivery: FamiliarRelayDelivery,
  ) => string;
};

function defaultStatus(
  familiar: FamiliarRelayFamiliar | undefined,
  delivery: FamiliarRelayDelivery,
) {
  if (!familiar) return "Choose who takes this.";
  return {
    chosen: `${familiar.name} is chosen. Nothing is sent yet.`,
    sending: `Handing this to ${familiar.name}…`,
    received: `${familiar.name} has it.`,
    failed: `This did not reach ${familiar.name}.`,
  }[delivery];
}

/** A thread leaves the work level, and arrives level at its row. */
const threadTo = (y: number) => `M0 50C50 50 50 ${y} 100 ${y}`;

/** The same curve, point by point, so the bead rides the tip of the thread. */
const steps = Array.from({ length: 25 }, (_, index) => {
  const at = index / 24;
  const t = at < 0.5 ? 2 * at * at : 1 - (2 - 2 * at) ** 2 / 2;
  return {
    x: 100 * (1.5 * t * (1 - t) + t ** 3),
    turn: 3 * t * t - 2 * t ** 3,
  };
});

function FamiliarRelay({
  familiars,
  label = "Hand this to",
  value,
  defaultValue,
  onValueChange,
  delivery = "chosen",
  icon = <ScrollText />,
  formatStatus = defaultStatus,
  disabled,
  className,
  ...props
}: FamiliarRelayProps) {
  const ready = useHydrated();
  const group = React.useId();
  const [own, setOwn] = React.useState(defaultValue);
  const index = familiars.findIndex(({ id }) => id === (value ?? own));
  const chosen = familiars[index];
  const state = chosen ? delivery : "open";
  const sent = state === "sending" || state === "received";
  const failed = state === "failed";
  const rowY = (row: number) => (100 * (row + 0.5)) / familiars.length;
  const end = rowY(Math.max(index, 0));

  const thread = React.useRef<SVGSVGElement>(null);
  const bead = React.useRef<HTMLSpanElement>(null);
  const journey = sent ? "out" : failed ? "back" : undefined;
  const travelled = React.useRef(journey);

  // The work travels when it is sent, and comes home if it does not arrive.
  React.useEffect(() => {
    if (travelled.current === journey) return;
    travelled.current = journey;
    if (!journey) return;
    const path = journey === "out" ? steps : [...steps].reverse();
    const timing = { duration: journey === "out" ? 700 : 500 };
    const moves = [
      play(
        bead.current,
        path.map(({ x, turn }) => ({
          left: `${x}%`,
          top: `${50 + (end - 50) * turn}%`,
          opacity: 1,
        })),
        timing,
      ),
      play(
        thread.current,
        path.map(({ x }) => ({ clipPath: `inset(-4px ${100 - x}% -4px 0)` })),
        timing,
      ),
    ];
    return () => moves.forEach((move) => move?.cancel());
  }, [journey, end]);

  return (
    <fieldset
      {...props}
      disabled={!ready || disabled || sent}
      data-slot="familiar-relay"
      data-state={state}
      className={cn("m-0 w-full max-w-lg min-w-0 border-0 p-0", className)}
    >
      <legend className="mb-3 p-0 text-sm font-medium text-foreground">
        {label}
      </legend>
      <div className="grid grid-cols-[min(3.25rem,16vw)_minmax(min(1.5rem,7vw),1fr)_minmax(0,3.2fr)] sm:grid-cols-[3.5rem_minmax(3rem,1fr)_minmax(0,1.6fr)]">
        {/* The work itself. Its place is left empty once it has gone. */}
        <span
          aria-hidden="true"
          className={cn(
            "grid aspect-square w-full place-items-center self-center rounded-full border bg-card text-foreground transition-colors duration-300 motion-reduce:transition-none [&_svg]:size-5",
            sent
              ? "border-dashed border-[var(--oc-border-strong)] [&>*]:opacity-30"
              : "border-border",
          )}
        >
          {icon}
        </span>

        <div aria-hidden="true" className="relative rtl:-scale-x-100">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible fill-none stroke-[var(--oc-border-strong)]"
          >
            {familiars.map((familiar, row) =>
              row === index ? null : (
                <path
                  key={familiar.id}
                  d={threadTo(rowY(row))}
                  vectorEffect="non-scaling-stroke"
                  opacity={familiar.unavailable ? 0.35 : 0.6}
                  strokeDasharray={familiar.unavailable ? "1 5" : undefined}
                />
              ),
            )}
            {chosen ? (
              <path
                d={threadTo(end)}
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.75"
                strokeDasharray="5 4"
                className={failed ? "stroke-destructive" : "stroke-presence"}
              />
            ) : null}
          </svg>
          {/* Whole only once the work has been along it. */}
          <svg
            ref={thread}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={cn(
              "absolute inset-0 size-full overflow-visible fill-none stroke-presence",
              !sent && "opacity-0",
            )}
          >
            <path
              d={threadTo(end)}
              vectorEffect="non-scaling-stroke"
              strokeWidth="1.75"
            />
          </svg>
          <span
            ref={bead}
            data-slot="familiar-relay-bead"
            className={cn(
              "absolute size-3 -translate-1/2 rounded-full border-2 border-presence",
              state === "received" ? "bg-presence" : "bg-background",
              state === "sending" && "motion-safe:animate-pulse",
              !sent && "opacity-0",
            )}
            style={{ left: sent ? "100%" : "0%", top: `${sent ? end : 50}%` }}
          />
        </div>

        <div className="grid auto-rows-fr">
          {familiars.map((familiar, row) => {
            const active = row === index;
            return (
              <div key={familiar.id} className="@container grid py-1">
                <label
                  data-slot="familiar-relay-option"
                  data-active={active ? "" : undefined}
                  className={cn(
                    "flex min-h-14 min-w-0 items-center gap-[min(0.75rem,4vw)] rounded-[var(--radius-3)] border border-border bg-card py-2 ps-[min(0.5rem,2vw)] pe-[min(0.875rem,4vw)] text-card-foreground transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring motion-reduce:transition-none",
                    active && "border-presence bg-presence/8",
                    active && failed && "border-destructive bg-card",
                    familiar.unavailable || disabled
                      ? "cursor-not-allowed"
                      : sent
                        ? "cursor-default"
                        : "cursor-pointer hover:bg-muted",
                  )}
                >
                  <input
                    type="radio"
                    name={group}
                    value={familiar.id}
                    checked={active}
                    disabled={Boolean(familiar.unavailable)}
                    onChange={() => {
                      setOwn(familiar.id);
                      onValueChange?.(familiar.id);
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "editorial grid size-10 @max-[8rem]:hidden shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-background text-xl leading-none transition-colors duration-300 motion-reduce:transition-none",
                      familiar.unavailable && "opacity-50",
                      active &&
                        state === "received" &&
                        "border-presence bg-presence text-[var(--oc-on-presence)]",
                    )}
                  >
                    {familiar.mark ?? familiar.name.slice(0, 1)}
                  </span>
                  <span className="grid min-w-0 flex-1 text-sm leading-5">
                    <span
                      className={cn(
                        "font-medium [overflow-wrap:anywhere]",
                        familiar.unavailable && "text-muted-foreground",
                      )}
                    >
                      {familiar.name}
                    </span>{" "}
                    {familiar.unavailable || familiar.role ? (
                      <span className="text-xs text-muted-foreground hyphens-auto [overflow-wrap:anywhere]">
                        {familiar.unavailable ?? familiar.role}
                      </span>
                    ) : null}
                  </span>
                  {familiar.unavailable ? null : (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-[min(1rem,5vw)] shrink-0 place-items-center rounded-full border border-[var(--oc-border-strong)] text-foreground",
                        active &&
                          (state === "received"
                            ? "border-transparent"
                            : "border-[min(5px,0.3125rem)] border-foreground"),
                      )}
                    >
                      {active && state === "received" ? (
                        <Check className="size-full" />
                      ) : null}
                    </span>
                  )}
                </label>
              </div>
            );
          })}
        </div>
      </div>
      <p
        role="status"
        className={cn(
          "m-0 mt-3 min-h-5 text-sm text-muted-foreground",
          failed && "text-destructive",
        )}
      >
        {formatStatus(chosen, delivery)}
      </p>
    </fieldset>
  );
}

export {
  FamiliarRelay,
  type FamiliarRelayDelivery,
  type FamiliarRelayFamiliar,
  type FamiliarRelayProps,
};
