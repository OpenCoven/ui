import type { ComponentProps } from "react";
import { cn } from "@opencoven/ui/lib/utils";

export function Notice({
  className,
  role = "status",
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="notice"
      role={role}
      className={cn(
        "flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm text-card-foreground",
        className,
      )}
      {...props}
    />
  );
}
