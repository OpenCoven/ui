"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import type { VariantProps } from "class-variance-authority";

import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

import { buttonVariants } from "./button-variants";

function Button({
  className,
  variant = "outline",
  density = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  const ready = useHydrated();
  const needsHandler =
    props.onClick != null &&
    props.render == null &&
    (props.type == null || props.type === "button");
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      data-density={density}
      className={cn(buttonVariants({ variant, density, size }), className)}
      {...props}
      disabled={props.disabled || (needsHandler && !ready)}
    />
  );
}

export { Button, buttonVariants };
