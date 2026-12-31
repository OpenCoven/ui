import * as React from "react";

import { cn } from "@opencoven/ui/lib/utils";

type LostThreadPageProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "title"
> & {
  title?: string;
  description?: React.ReactNode;
  /** The address that led nowhere. */
  path?: string;
  /** Ways back, such as a link home. */
  actions?: React.ReactNode;
  heading?: "h1" | "h2";
};

function LostThreadPage({
  title = "The thread ends here",
  description = "There is no page at this address.",
  path,
  actions,
  heading: Heading = "h1",
  className,
  ...props
}: LostThreadPageProps) {
  const id = React.useId();
  return (
    <section
      data-slot="lost-thread-page"
      aria-labelledby={id}
      className={cn(
        "grid min-h-[28rem] w-full min-w-0 content-center gap-10 overflow-hidden py-12 text-foreground",
        className,
      )}
      {...props}
    >
      {/* Comes in from the edge, loops, and stops short with a frayed end. */}
      <svg
        viewBox="0 0 800 200"
        aria-hidden="true"
        className="block h-auto w-full min-w-[34rem] overflow-visible fill-none"
        strokeLinecap="round"
      >
        <path
          pathLength={1}
          d="M-400 120H180C300 120 372 164 420 120C462 80 420 28 380 48C334 72 372 148 448 144C510 140 520 92 566 92"
          className="stroke-presence stroke-3 transition-[stroke-dashoffset] duration-1400 ease-(--motion-ease) [stroke-dasharray:1] [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1]"
        />
        <path
          d="M566 92C576 92 580 86 588 80M566 92C577 93 582 95 592 94M566 92C575 95 579 101 584 107"
          className="stroke-presence stroke-[1.5] transition-opacity delay-1000 duration-300 motion-reduce:transition-none starting:opacity-0"
        />
        <path
          d="M616 92H1200"
          strokeDasharray="1 12"
          className="stroke-[var(--oc-border-strong)] stroke-2"
        />
      </svg>
      <div className="mx-auto w-full max-w-xl px-4">
        <Heading
          id={id}
          className="editorial m-0 text-[length:var(--oc-type-3)] leading-[var(--oc-leading-heading)] font-medium tracking-[var(--oc-tracking-heading)] text-balance [overflow-wrap:anywhere]"
        >
          {title}
        </Heading>
        <p className="mt-3 mb-0 leading-7 text-pretty text-muted-foreground">
          {description}
        </p>
        {path ? (
          <p className="numeric mt-2 mb-0 text-sm [overflow-wrap:anywhere] text-muted-foreground">
            {path}
          </p>
        ) : null}
        {actions ? (
          <div className="mt-6 flex flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
    </section>
  );
}

export { LostThreadPage, type LostThreadPageProps };
