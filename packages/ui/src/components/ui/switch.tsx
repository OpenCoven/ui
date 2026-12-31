"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type { ReactNode } from "react";

import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type SwitchProps = Omit<
  SwitchPrimitive.Root.Props,
  "render" | "nativeButton" | "className" | "children"
> & {
  children?: ReactNode;
  className?: string;
  density?: "default" | "compact";
};

function Switch({
  children,
  className,
  density = "default",
  disabled,
  ...props
}: SwitchProps) {
  const ready = useHydrated();
  return (
    <SwitchPrimitive.Root
      {...props}
      disabled={disabled || !ready}
      nativeButton
      render={<button type="button" />}
      data-slot="switch"
      data-density={density}
      className={cn(
        "group/switch inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border-0 bg-transparent p-0 text-sm text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11",
        density === "compact" ? "min-h-6" : "min-h-8",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center rounded-full border border-input bg-muted transition-colors group-data-checked/switch:border-presence group-data-checked/switch:bg-presence motion-reduce:transition-none",
          density === "compact" ? "h-4 w-7" : "h-5 w-9",
        )}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className={cn(
            "block translate-x-0.5 rtl:-translate-x-0.5 rounded-full bg-muted-foreground transition-transform group-data-checked/switch:bg-presence-foreground motion-reduce:transition-none",
            density === "compact"
              ? "size-2.5 group-data-checked/switch:translate-x-3.5 rtl:group-data-checked/switch:-translate-x-3.5"
              : "size-3.5 group-data-checked/switch:translate-x-[1.125rem] rtl:group-data-checked/switch:-translate-x-[1.125rem]",
          )}
        />
      </span>
      {children}
    </SwitchPrimitive.Root>
  );
}

export { Switch, type SwitchProps };
