"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@opencoven/ui/lib/utils";

type DisclosureProps = Omit<ComponentProps<"details">, "title"> & {
  summary: ReactNode;
  summaryProps?: Omit<ComponentProps<"summary">, "children" | "className">;
  summaryClassName?: string;
  bodyClassName?: string;
};

export function Disclosure({
  summary,
  children,
  className,
  summaryProps,
  summaryClassName,
  bodyClassName,
  onKeyDown,
  ...props
}: DisclosureProps) {
  return (
    <details
      {...props}
      data-slot="disclosure"
      className={cn("rounded-md border border-border bg-card", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.defaultPrevented ||
          event.key !== "Escape" ||
          !event.currentTarget.open
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.open = false;
        event.currentTarget
          .querySelector<HTMLElement>(":scope > summary")
          ?.focus();
      }}
    >
      <summary
        {...summaryProps}
        data-slot="disclosure-trigger"
        className={cn(
          "cursor-pointer rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring",
          summaryClassName,
        )}
      >
        {summary}
      </summary>
      <div
        data-slot="disclosure-body"
        className={cn("px-3 pb-3 text-sm", bodyClassName)}
      >
        {children}
      </div>
    </details>
  );
}
