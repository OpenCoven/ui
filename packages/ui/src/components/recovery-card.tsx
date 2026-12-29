"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import {
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type ReactNode,
} from "react";

import { ChevronDown, X } from "@opencoven/ui/components/icon-provider";
import { Button } from "@opencoven/ui/components/ui/button";
import { Card } from "@opencoven/ui/components/ui/card";
import { cn } from "@opencoven/ui/lib/utils";

/** "attention" needs something from the reader; "failure" means it stopped. */
type RecoveryCardTone = "attention" | "failure";

type RecoveryCardProps = ComponentProps<"div"> &
  Pick<Collapsible.Root.Props, "open" | "defaultOpen" | "onOpenChange"> & {
    tone?: RecoveryCardTone;
  };

const RecoveryCardContext = createContext<{
  titleId?: string;
  tone: RecoveryCardTone;
}>({ tone: "attention" });

/**
 * What stopped, and the ways on. The host chooses the words and the actions.
 * Put the tone in the title's words too: the dot is never the only signal.
 */
function RecoveryCard({
  tone = "attention",
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
  ...props
}: RecoveryCardProps) {
  const titleId = useId();
  return (
    <RecoveryCardContext.Provider value={{ titleId, tone }}>
      <Collapsible.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        render={
          <Card
            role="region"
            aria-labelledby={titleId}
            {...props}
            data-slot="recovery-card"
            data-tone={tone}
            className={cn("@container text-sm shadow-none", className)}
          />
        }
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-3 px-4 py-3">
          {children}
        </div>
      </Collapsible.Root>
    </RecoveryCardContext.Provider>
  );
}

/** The words. Give it `role="alert"` to announce them without the buttons. */
function RecoveryCardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="recovery-card-header"
      className={cn("grid min-w-0 gap-0.5 self-center", className)}
      {...props}
    />
  );
}

function RecoveryCardTitle({
  className,
  children,
  ...props
}: Omit<ComponentProps<"p">, "id">) {
  const { titleId, tone } = useContext(RecoveryCardContext);
  return (
    <div className="flex min-w-0 gap-2">
      <span
        aria-hidden="true"
        data-slot="recovery-card-dot"
        className={cn(
          "mt-[calc((1.25rem-0.375rem)/2)] size-1.5 shrink-0 rounded-full",
          tone === "failure" ? "bg-destructive" : "bg-warning",
        )}
      />
      <p
        {...props}
        id={titleId}
        data-slot="recovery-card-title"
        className={cn(
          "min-w-0 leading-5 font-semibold [overflow-wrap:anywhere]",
          className,
        )}
      >
        {children}
      </p>
    </div>
  );
}

function RecoveryCardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="recovery-card-description"
      className={cn(
        "ps-3.5 leading-5 [overflow-wrap:anywhere] text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function RecoveryCardDismiss({
  className,
  "aria-label": label = "Dismiss",
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      density="compact"
      size="icon"
      aria-label={label}
      className={cn(
        // Centred on the title's first line, at either size.
        "-my-1 ms-2 -me-1.5 self-start text-muted-foreground",
        "pointer-coarse:-my-3 pointer-coarse:-me-3 pointer-coarse:size-11",
        className,
      )}
      {...props}
      data-slot="recovery-card-dismiss"
    >
      <X aria-hidden="true" />
    </Button>
  );
}

/**
 * One row for every way on. Use one primary button at most, and `ghost` for
 * the rest. In a narrow card the primary takes a row to itself.
 */
function RecoveryCardActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="recovery-card-actions"
      className={cn(
        "col-span-2 flex flex-wrap items-center gap-1.5 ps-3.5",
        "@max-md:ps-0 @max-md:*:data-[variant=primary]:w-full",
        // Large text on a small screen wraps inside its button.
        "@max-md:*:h-auto @max-md:*:min-h-7 @max-md:*:max-w-full @max-md:*:py-1 @max-md:*:whitespace-normal",
        "pointer-coarse:*:min-h-11",
        className,
      )}
      {...props}
    />
  );
}

/** Belongs last in the actions row. */
function RecoveryCardDetailsTrigger({
  className,
  children = "Details",
  ...props
}: Omit<ComponentProps<typeof Button>, "render">) {
  return (
    <Collapsible.Trigger
      render={
        <Button
          variant="ghost"
          density="compact"
          {...props}
          className={cn(
            "group/details ms-auto text-muted-foreground aria-expanded:bg-transparent",
            className,
          )}
        />
      }
      data-slot="recovery-card-details-trigger"
    >
      {children}
      <ChevronDown
        aria-hidden="true"
        className="transition-transform group-aria-expanded/details:rotate-180 motion-reduce:transition-none"
      />
    </Collapsible.Trigger>
  );
}

/** A list of facts. `footer` holds anything that is not one, such as Copy. */
function RecoveryCardDetails({
  className,
  children,
  footer,
  ...props
}: Omit<Collapsible.Panel.Props, "className"> & {
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <Collapsible.Panel
      data-slot="recovery-card-details"
      className={cn(
        "col-span-2 grid gap-3 border-t border-border ps-3.5 pt-3 @max-md:ps-0",
        className,
      )}
      {...props}
    >
      <dl className="grid gap-2">{children}</dl>
      {footer ? (
        <div className="flex flex-wrap items-center gap-1.5 pointer-coarse:*:min-h-11">
          {footer}
        </div>
      ) : null}
    </Collapsible.Panel>
  );
}

function RecoveryCardFact({
  label,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { label: ReactNode }) {
  return (
    <div
      data-slot="recovery-card-fact"
      className={cn(
        "grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 text-xs leading-5 @max-md:grid-cols-1",
        className,
      )}
      {...props}
    >
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="m-0 [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export {
  RecoveryCard,
  RecoveryCardActions,
  RecoveryCardDescription,
  RecoveryCardDetails,
  RecoveryCardDetailsTrigger,
  RecoveryCardDismiss,
  RecoveryCardFact,
  RecoveryCardHeader,
  RecoveryCardTitle,
  type RecoveryCardProps,
  type RecoveryCardTone,
};
