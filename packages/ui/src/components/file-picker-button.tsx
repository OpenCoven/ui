"use client";

import type { ComponentPropsWithRef, ReactNode } from "react";
import { buttonVariants } from "@opencoven/ui/components/ui/button";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type FilePickerButtonProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "children" | "value" | "defaultValue" | "hidden"
> &
  Pick<
    NonNullable<Parameters<typeof buttonVariants>[0]>,
    "variant" | "density"
  > & {
    children: ReactNode;
  };

function FilePickerButton({
  children,
  className,
  variant = "outline",
  density = "default",
  disabled,
  onChange,
  ...inputProps
}: FilePickerButtonProps) {
  const ready = useHydrated();
  const unavailable = disabled || (onChange != null && !ready);
  return (
    <label
      data-slot="file-picker-button"
      data-variant={variant}
      data-density={density}
      className={cn(
        buttonVariants({ variant, density }),
        "relative cursor-pointer motion-reduce:transition-none pointer-coarse:min-h-11 pointer-coarse:min-w-11 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:disabled]:pointer-events-none has-[:disabled]:opacity-50",
        className,
      )}
    >
      {children}
      <input
        tabIndex={0}
        {...inputProps}
        type="file"
        className="sr-only"
        disabled={unavailable}
        onChange={onChange}
      />
    </label>
  );
}

export { FilePickerButton, type FilePickerButtonProps };
