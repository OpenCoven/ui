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
        "rounded-lg border border-border bg-popover text-popover-foreground shadow-[var(--elevation-3,var(--elevation-2))]",
        className,
      )}
      {...props}
    />
  );
}

function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("grid gap-1.5 px-6 pt-6", className)}
      {...props}
    />
  );
}

/** Give it an id and point the dialog's `aria-labelledby` at it. */
function DialogTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      data-slot="dialog-title"
      className={cn(
        "editorial m-0 text-2xl leading-tight font-medium tracking-tight text-balance [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    />
  );
}

/** Give it an id and point the dialog's `aria-describedby` at it. */
function DialogDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="dialog-description"
      className={cn(
        "m-0 text-sm leading-6 text-pretty text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Actions, with the main one last. They wrap on narrow screens. */
function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4",
        className,
      )}
      {...props}
    />
  );
}

export { DialogHeader, DialogTitle, DialogDescription, DialogFooter };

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
        "absolute inset-0 cursor-default border-0 bg-[var(--oc-backdrop)] p-0 backdrop-blur-[3px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    />
  );
}
