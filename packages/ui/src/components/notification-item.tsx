import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@opencoven/ui/lib/utils";

type NotificationEvidence = {
  /** A short key, such as "src" or "scope". */
  label: string;
  value: ReactNode;
};

type NotificationStatus = {
  label: string;
  /** Settled means nothing more is asked of the reader. */
  settled?: boolean;
};

type NotificationItemProps = Omit<
  ComponentPropsWithoutRef<"article">,
  "title" | "children"
> & {
  /** What happened, in one line. Mark the names in it with <strong>. */
  title: ReactNode;
  /** One or two characters for who or what it came from. */
  initials: string;
  /** Draws the mark square, for a system or service instead of a person. */
  system?: boolean;
  /** Their own words, when the notification carries any. */
  quote?: string;
  /** Where it came from and what it covers. */
  evidence?: ReadonlyArray<NotificationEvidence>;
  /** When it happened, as the host wants it read. */
  time?: string;
  /** The same moment as an ISO 8601 timestamp. */
  dateTime?: string;
  /** Whether it has been acted on. */
  status?: NotificationStatus;
  unread?: boolean;
  unreadLabel?: string;
  /** Decisions the reader can take from here. */
  actions?: ReactNode;
  /** Makes the whole row open the notification. */
  onOpen?: () => void;
};

function NotificationItem({
  title,
  initials,
  system = false,
  quote,
  evidence,
  time,
  dateTime,
  status,
  unread = false,
  unreadLabel = "Unread",
  actions,
  onOpen,
  className,
  ...props
}: NotificationItemProps) {
  const settled = status?.settled ?? false;
  const hasEvidence = (evidence?.length ?? 0) > 0 || time !== undefined;

  return (
    <article
      data-slot="notification-item"
      data-unread={unread ? "" : undefined}
      data-status={status ? (settled ? "settled" : "open") : undefined}
      className={cn(
        "relative grid grid-cols-[2rem_minmax(0,1fr)_0.5rem] gap-x-3 px-3 py-3 transition-colors duration-150",
        onOpen && "hover:bg-muted/50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="notification-item-mark"
        className={cn(
          "grid size-8 place-items-center border border-border bg-muted text-foreground",
          system
            ? "numeric rounded-sm text-[0.6875rem]"
            : "editorial rounded-full text-sm font-medium",
        )}
      >
        {initials}
      </span>

      <div className="grid min-w-0 gap-1.5">
        <p className="m-0 min-w-0 text-sm leading-5 [overflow-wrap:anywhere] text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground">
          {onOpen ? (
            <button
              type="button"
              data-slot="notification-item-open"
              onClick={onOpen}
              className="m-0 cursor-pointer rounded-sm border-0 bg-transparent p-0 text-start text-inherit after:absolute after:inset-0"
            >
              {title}
            </button>
          ) : (
            title
          )}
        </p>

        {quote ? (
          <blockquote className="editorial m-0 border-s border-muted-foreground/50 ps-2.5 text-[0.9375rem] leading-5 [overflow-wrap:anywhere] text-foreground">
            “{quote}”
          </blockquote>
        ) : null}

        {hasEvidence || status ? (
          <div className="numeric flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] leading-4 text-muted-foreground">
            {hasEvidence ? (
              <dl
                data-slot="notification-item-evidence"
                className="m-0 flex min-w-0 flex-wrap gap-x-3 gap-y-1"
              >
                {evidence?.map((entry) => (
                  <div key={entry.label} className="flex min-w-0 gap-1">
                    <dt className="text-muted-foreground/80">{entry.label}</dt>
                    <dd className="m-0 min-w-0 [overflow-wrap:anywhere] text-foreground/85">
                      {entry.value}
                    </dd>
                  </div>
                ))}
                {time !== undefined ? (
                  <div className="flex gap-1">
                    <dt className="text-muted-foreground/80">at</dt>
                    <dd className="m-0 text-foreground/85">
                      <time dateTime={dateTime}>{time}</time>
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
            {status ? (
              <span
                data-slot="notification-item-status"
                className={cn(
                  "inline-flex items-center gap-1.5 font-medium",
                  settled ? "text-muted-foreground" : "text-warning",
                )}
              >
                {/* Hollow while open, filled once settled: not colour alone. */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full border border-current",
                    settled && "bg-current",
                  )}
                />
                {status.label}
              </span>
            ) : null}
          </div>
        ) : null}

        {actions ? (
          <div
            data-slot="notification-item-actions"
            className="relative z-10 flex flex-wrap gap-2 pt-1"
          >
            {actions}
          </div>
        ) : null}
      </div>

      <span
        data-slot="notification-item-unread"
        className={cn(
          "mt-1.5 size-1.5 rounded-full bg-presence transition-[opacity,scale] duration-200 motion-reduce:transition-none",
          !unread && "scale-50 opacity-0",
        )}
      >
        {unread ? <span className="sr-only">{unreadLabel}</span> : null}
      </span>
    </article>
  );
}

export {
  NotificationItem,
  type NotificationEvidence,
  type NotificationItemProps,
  type NotificationStatus,
};
