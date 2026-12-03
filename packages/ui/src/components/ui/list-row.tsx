import type { ComponentProps } from "react";
import { cn } from "@opencoven/ui/lib/utils";

type ListRowProps = ComponentProps<"li"> & { selected?: boolean };

export function ListRow({ selected, className, ...props }: ListRowProps) {
  return (
    <li
      {...props}
      data-slot="list-row"
      data-selected={selected || undefined}
      className={cn(
        "relative flex min-w-0 items-center gap-2 rounded-md text-foreground focus-within:bg-muted hover:bg-muted data-[selected=true]:bg-accent",
        className,
      )}
    />
  );
}
