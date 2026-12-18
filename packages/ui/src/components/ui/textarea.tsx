"use client";

import * as React from "react";

import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type TextareaProps = React.ComponentProps<"textarea"> & {
  autoGrow?: boolean;
  density?: "default" | "compact";
};

function Textarea({
  className,
  density = "default",
  autoGrow = false,
  readOnly,
  ...props
}: TextareaProps) {
  const ready = useHydrated();
  return (
    <textarea
      readOnly={readOnly || (props.value != null && !ready)}
      data-slot="textarea"
      data-density={density}
      data-sizing={autoGrow ? "content" : undefined}
      className={cn(
        "min-h-20 w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-[var(--elevation-1)] outline-hidden placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        density === "compact" && "min-h-16 px-2 py-1.5 text-xs",
        autoGrow &&
          "field-sizing-content min-h-10 max-h-32 resize-none rounded-[var(--radius-control,var(--radius-2))] text-base leading-normal pointer-coarse:text-[16px]",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea, type TextareaProps };
