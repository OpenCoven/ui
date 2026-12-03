import { Inbox } from "@opencoven/ui/components/icon-provider";
import * as React from "react";

import { cn } from "@opencoven/ui/lib/utils";

type EmptyStateProps = Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
};

function EmptyState({
  title,
  description,
  action,
  icon = <Inbox aria-hidden="true" className="size-5 text-muted-foreground" />,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "grid justify-items-center gap-2 rounded-lg border border-dashed border-border bg-card p-8 text-center",
        className,
      )}
      {...props}
    >
      {icon}
      <div className="font-semibold">{title}</div>
      {description != null && (
        <div className="m-0 max-w-sm text-sm text-muted-foreground">
          {description}
        </div>
      )}
      {action}
    </div>
  );
}

export { EmptyState, type EmptyStateProps };
