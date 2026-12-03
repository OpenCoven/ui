import type { ComponentProps } from "react";
import { cn } from "@opencoven/ui/lib/utils";

/** Presentation for a dialog whose host owns its portal, focus trap and dismiss policy. */
export function DialogSurface({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-surface"
      role="dialog"
      aria-modal="true"
      className={cn(
        "rounded-lg border border-border bg-popover text-popover-foreground shadow-[var(--elevation-2)]",
        className,
      )}
      {...props}
    />
  );
}
