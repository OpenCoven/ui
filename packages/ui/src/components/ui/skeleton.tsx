import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@opencoven/ui/lib/utils";

type SkeletonProps = ComponentPropsWithoutRef<"span"> & {
  /** A heading or figure reads a step darker than the text around it. */
  strong?: boolean;
  /** Turn the breathing off where many are shown at once. */
  still?: boolean;
};

/**
 * The shape of something still on its way. It says nothing to a screen reader,
 * so name the wait once on the region that holds it.
 */
function Skeleton({
  strong = false,
  still = false,
  className,
  ...props
}: SkeletonProps) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "block h-2 min-w-0 rounded-sm forced-colors:border forced-colors:border-[GrayText]",
        strong ? "bg-foreground/24" : "bg-foreground/12",
        !still &&
          "animate-[coven-pulse_2.4s_ease-in-out_infinite] motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton, type SkeletonProps };
