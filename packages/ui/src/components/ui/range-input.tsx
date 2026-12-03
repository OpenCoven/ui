import type { ComponentProps } from "react";

import { cn } from "@opencoven/ui/lib/utils";

type RangeInputProps = Omit<
  ComponentProps<"input">,
  "type" | "children" | "multiple"
> & {
  density?: "default" | "compact";
};

function RangeInput({
  className,
  density = "default",
  ...props
}: RangeInputProps) {
  return (
    <input
      {...props}
      type="range"
      data-slot="range-input"
      data-density={density}
      className={cn(
        "w-full min-w-0 cursor-pointer rounded-sm accent-presence focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11",
        density === "compact" ? "h-6" : "h-8",
        className,
      )}
    />
  );
}

export { RangeInput, type RangeInputProps };
