"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import type { ReactNode } from "react";

import { Check } from "@opencoven/ui/components/icon-provider";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type CheckboxProps = Omit<
  CheckboxPrimitive.Root.Props,
  "render" | "nativeButton" | "className" | "children"
> & {
  children?: ReactNode;
  className?: string;
  density?: "default" | "compact";
};

function Checkbox({
  children,
  className,
  density = "default",
  disabled,
  ...props
}: CheckboxProps) {
  const ready = useHydrated();
  return (
    <CheckboxPrimitive.Root
      {...props}
      nativeButton
      render={<button type="button" />}
      disabled={disabled || !ready}
      data-slot="checkbox"
      data-density={density}
      className={cn(
        "group/checkbox inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm border-0 bg-transparent p-0 text-start text-sm text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11",
        density === "compact" ? "min-h-6" : "min-h-8",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm border border-input bg-card text-presence-foreground group-data-checked/checkbox:border-presence group-data-checked/checkbox:bg-presence group-data-indeterminate/checkbox:border-presence group-data-indeterminate/checkbox:bg-presence"
      >
        <CheckboxPrimitive.Indicator
          className="inline-flex items-center justify-center"
          render={(indicatorProps, state) => (
            <span {...indicatorProps}>
              {state.indeterminate ? (
                <span className="h-0.5 w-2 rounded-full bg-current" />
              ) : (
                <Check className="size-3" aria-hidden="true" />
              )}
            </span>
          )}
        />
      </span>
      {children}
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox, type CheckboxProps };
