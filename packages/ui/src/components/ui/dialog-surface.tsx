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

type DialogBackdropProps = Omit<
  ComponentProps<"button">,
  "children" | "type"
> & {
  "aria-label": string;
};

/** The host controls dismissal, including whether work in progress can be interrupted. */
export function DialogBackdrop({ className, ...props }: DialogBackdropProps) {
  return (
    <button
      {...props}
      type="button"
      data-slot="dialog-backdrop"
      className={cn(
        "absolute inset-0 cursor-default border-0 bg-[var(--oc-backdrop)] p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    />
  );
}
