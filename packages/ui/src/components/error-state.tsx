import { AlertTriangle } from "@opencoven/ui/components/icon-provider";
import * as React from "react";

import { cn } from "@opencoven/ui/lib/utils";

type ErrorStateProps = Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
};

function ErrorState({
  title,
  description,
  action,
  icon = (
    <AlertTriangle aria-hidden="true" className="size-5 text-destructive" />
  ),
  className,
  ...props
}: ErrorStateProps) {
  return (
    <div
      data-slot="error-state"
      role="alert"
      className={cn(
        "grid justify-items-start gap-2 rounded-lg border border-destructive/45 border-s-4 border-s-destructive bg-card p-5",
        className,
      )}
      {...props}
    >
      {icon}
      <div className="font-semibold">{title}</div>
      {description != null && (
        <div className="m-0 text-sm text-muted-foreground">{description}</div>
      )}
      {action}
    </div>
  );
}

export { ErrorState, type ErrorStateProps };
