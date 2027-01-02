"use client";

import { ChevronDown } from "lucide-react";
import * as React from "react";

import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

/**
 * What became of a source. `cited`: the answer rests on it. `read`: opened,
 * and not used. `unopened`: found, but never read.
 */
type SourceStackStanding = "cited" | "read" | "unopened";

type SourceStackSource = {
  id: string;
  title: string;
  standing: SourceStackStanding;
  /** Where it lives. Taken from `href` when left out. */
  origin?: string;
  /** Only web addresses become links. */
  href?: string;
  /** The words the answer rests on, exactly as they were read. */
  excerpt?: string;
};

type SourceStackProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "aria-label"
> & {
  /** In the order they are numbered in the answer. */
  sources: ReadonlyArray<SourceStackSource>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The source to point out, such as the one just followed from the answer. */
  highlighted?: string;
  standingLabels?: Record<SourceStackStanding, string>;
  formatCount?: (count: number) => string;
  emptyLabel?: string;
};

const standings = ["cited", "read", "unopened"] as const;
const defaultLabels = {
  cited: "Cited",
  read: "Read, not used",
  unopened: "Never opened",
};
const defaultCount = (count: number) =>
  `${count} ${count === 1 ? "source" : "sources"}`;

/** Addresses can come from a model, so anything but the web stays plain text. */
function webAddress(href: string | undefined) {
  try {
    const url = new URL(href ?? "");
    return /^https?:$/.test(url.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Filled, hollow or dashed: told apart by shape before colour. */
function Mark({
  standing,
  className,
}: {
  standing: SourceStackStanding;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={cn(
        "block size-2.5 shrink-0 fill-card stroke-muted-foreground stroke-[1.5]",
        standing === "cited" && "fill-presence stroke-presence",
        className,
      )}
    >
      <circle
        cx="5"
        cy="5"
        r="4.25"
        pathLength="12"
        strokeDasharray={standing === "unopened" ? "1.2 0.8" : undefined}
      />
    </svg>
  );
}

function SourceStack({
  sources,
  open,
  defaultOpen = false,
  onOpenChange,
  highlighted,
  standingLabels = defaultLabels,
  formatCount = defaultCount,
  emptyLabel = "No sources. Nothing was read for this.",
  className,
  ...props
}: SourceStackProps) {
  const ready = useHydrated();
  const list = React.useId();
  const [own, setOwn] = React.useState(defaultOpen);
  const dealt = open ?? own;

  if (sources.length === 0)
    return (
      <section
        {...props}
        aria-label={formatCount(0)}
        data-slot="source-stack"
        data-state="empty"
        className={cn(
          "w-full max-w-md rounded-[var(--radius-3)] border border-dashed border-[var(--oc-border-strong)] px-4 py-3 text-sm text-muted-foreground",
          className,
        )}
      >
        {emptyLabel}
      </section>
    );

  return (
    <section
      {...props}
      aria-label={formatCount(sources.length)}
      data-slot="source-stack"
      data-state={dealt ? "open" : "closed"}
      className={cn(
        "group/stack w-full max-w-md text-card-foreground",
        className,
      )}
    >
      <button
        type="button"
        disabled={!ready}
        aria-expanded={dealt}
        aria-controls={list}
        className="relative z-10 flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius-3)] border border-border bg-card px-4 py-3 text-start transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        onClick={() => {
          setOwn(!dealt);
          onOpenChange?.(!dealt);
        }}
      >
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="text-sm font-medium">
            {formatCount(sources.length)}
          </span>
          <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {standings.map((standing) => {
              const count = sources.filter(
                (source) => source.standing === standing,
              ).length;
              return count ? (
                <span
                  key={standing}
                  className="inline-flex items-center gap-1.5"
                >
                  <Mark standing={standing} className="size-2" />
                  <span>
                    <span className="numeric">{count}</span>{" "}
                    {standingLabels[standing].toLowerCase()}
                  </span>
                </span>
              ) : null;
            })}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none",
            dealt && "rotate-180",
          )}
        />
      </button>

      <ol id={list} className="m-0 list-none p-0">
        {sources.map((source, index) => {
          const url = webAddress(source.href);
          const origin = source.origin ?? url?.hostname.replace(/^www\./, "");
          const edge = !dealt && index < 2;
          return (
            // Closed, each row shrinks to the bottom edge of its leaf, so the
            // pile is the real leaves and they slide out from under the cover.
            <li
              key={source.id}
              data-slot="source-stack-leaf"
              data-standing={source.standing}
              data-highlighted={source.id === highlighted ? "" : undefined}
              inert={!dealt}
              aria-hidden={!dealt}
              className="grid transition-[grid-template-rows,scale] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                gridTemplateRows: dealt ? "1fr" : "0fr",
                scale: dealt ? "1" : `${1 - Math.min(index + 1, 3) * 0.035} 1`,
                transitionDelay: dealt
                  ? `${Math.min(index, 8) * 35}ms`
                  : undefined,
              }}
            >
              <div
                className={cn(
                  "flex flex-col justify-end overflow-hidden",
                  edge ? "min-h-1.5" : "min-h-0",
                )}
              >
                <div className="relative shrink-0 pt-2">
                  {/* The thread: whole where the answer rests on the leaf. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute start-[calc(1.375rem-1px)] top-0 z-10 h-6 w-[1.5px] transition-opacity duration-300 motion-reduce:transition-none",
                      source.standing === "cited"
                        ? "bg-presence"
                        : "bg-[repeating-linear-gradient(var(--oc-border-strong)_0_3px,transparent_3px_6px)]",
                      !dealt && "opacity-0",
                    )}
                  />
                  <div
                    className={cn(
                      "relative rounded-[var(--radius-3)] border border-border bg-card py-3 ps-10 pe-4 transition-colors motion-reduce:transition-none",
                      source.id === highlighted &&
                        "border-presence bg-presence/10",
                    )}
                  >
                    <Mark
                      standing={source.standing}
                      className="absolute start-4 top-4 z-20"
                    />
                    <div className="flex items-baseline gap-2">
                      <span className="numeric shrink-0 text-xs text-muted-foreground">
                        {index + 1}
                      </span>
                      {url ? (
                        <a
                          href={url.href}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-0 text-sm font-medium [overflow-wrap:anywhere] text-foreground underline decoration-[var(--oc-border-strong)] underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          {source.title}
                        </a>
                      ) : (
                        <span className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">
                          {source.title}
                        </span>
                      )}
                    </div>
                    {source.excerpt ? (
                      <blockquote className="editorial m-0 mt-1.5 text-base leading-6 text-pretty">
                        “{source.excerpt}”
                      </blockquote>
                    ) : null}
                    <p className="m-0 mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      <span>{standingLabels[source.standing]}</span>
                      {origin ? (
                        <span className="numeric [overflow-wrap:anywhere]">
                          {origin}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export {
  SourceStack,
  type SourceStackProps,
  type SourceStackSource,
  type SourceStackStanding,
};
