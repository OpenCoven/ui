"use client";

import { CheckCheck } from "lucide-react";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";

import {
  NotificationItem,
  type NotificationItemProps,
} from "@opencoven/ui/components/notification-item";
import { Button } from "@opencoven/ui/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@opencoven/ui/components/ui/tabs";
import { cn } from "@opencoven/ui/lib/utils";

type NotificationPanelItem = Omit<NotificationItemProps, "onOpen"> & {
  id: string;
};

type NotificationPanelGroup = {
  id: string;
  /** A heading for the group, such as "Today". */
  label: string;
  items: ReadonlyArray<NotificationPanelItem>;
};

type NotificationPanelFilter = {
  value: string;
  label: string;
  /** Shown beside the label when it is above zero. */
  count?: number;
};

type NotificationPanelProps = Omit<
  ComponentPropsWithoutRef<"section">,
  "title" | "children"
> & {
  /** The headline, such as "2 new notices". */
  title: ReactNode;
  /** One line of totals under the headline. */
  summary?: string;
  /** The notifications to show, already filtered by the host. */
  groups: ReadonlyArray<NotificationPanelGroup>;
  /** Ways to narrow the list. Left out, the list has no tabs. */
  filters?: ReadonlyArray<NotificationPanelFilter>;
  filter?: string;
  onFilterChange?: (value: string) => void;
  onOpenItem?: (id: string) => void;
  /** Shows the button. It is disabled when nothing is unread. */
  onMarkAllRead?: () => void;
  markAllReadLabel?: string;
  /** Shown when no group has an item. */
  empty?: ReactNode;
  headingLevel?: 2 | 3;
  /** Sizes the scrolling list, for example to cap its height. */
  listClassName?: string;
};

function NotificationPanel({
  title,
  summary,
  groups,
  filters,
  filter,
  onFilterChange,
  onOpenItem,
  onMarkAllRead,
  markAllReadLabel = "Mark all read",
  empty = "Nothing is waiting on you.",
  headingLevel = 2,
  listClassName,
  className,
  ...props
}: NotificationPanelProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const Title = headingLevel === 2 ? "h2" : "h3";
  const GroupTitle = headingLevel === 2 ? "h3" : "h4";

  const shown = groups.filter((group) => group.items.length > 0);
  const unread = groups.some((group) =>
    group.items.some((item) => item.unread),
  );
  const active = filter ?? filters?.[0]?.value;

  const list = (
    <div
      data-slot="notification-panel-list"
      className={cn(
        "min-h-0 overflow-y-auto rounded-md border border-border bg-card",
        listClassName,
      )}
    >
      {shown.length > 0 ? (
        shown.map((group) => {
          const groupId = `${id}-${group.id}`;
          return (
            <section key={group.id} aria-labelledby={groupId}>
              <GroupTitle
                id={groupId}
                className="m-0 px-3 pt-3 pb-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase"
              >
                {group.label}
              </GroupTitle>
              <ul className="m-0 list-none p-0">
                {group.items.map(({ id: itemId, ...item }) => (
                  <li
                    key={itemId}
                    className="border-t border-border first:border-t-0"
                  >
                    <NotificationItem
                      {...item}
                      onOpen={onOpenItem ? () => onOpenItem(itemId) : undefined}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      ) : (
        <p
          data-slot="notification-panel-empty"
          className="editorial m-0 px-5 py-12 text-center text-base text-muted-foreground"
        >
          {empty}
        </p>
      )}
    </div>
  );

  return (
    <section
      data-slot="notification-panel"
      aria-labelledby={titleId}
      className={cn(
        "flex w-full max-w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-[var(--elevation-2)]",
        className,
      )}
      {...props}
    >
      <header className="flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-2 rounded-md border border-border bg-card px-3 py-3">
        <div className="min-w-0">
          <Title
            id={titleId}
            className="editorial m-0 text-xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]"
          >
            {title}
          </Title>
          {summary ? (
            <p className="numeric mt-1 mb-0 text-[0.6875rem] leading-4 text-muted-foreground">
              {summary}
            </p>
          ) : null}
        </div>
        {onMarkAllRead ? (
          <Button
            type="button"
            density="compact"
            disabled={!unread}
            onClick={onMarkAllRead}
          >
            <CheckCheck aria-hidden="true" className="size-3.5" />
            {markAllReadLabel}
          </Button>
        ) : null}
      </header>

      {filters && filters.length > 0 && active !== undefined ? (
        <Tabs
          value={active}
          onValueChange={(value) => onFilterChange?.(String(value))}
          className="min-h-0 flex-1"
        >
          <TabsList
            variant="line"
            density="compact"
            className="w-full border-b border-border"
          >
            {filters.map((entry) => (
              <TabsTrigger key={entry.value} value={entry.value}>
                {entry.label}
                {entry.count ? " " : null}
                {entry.count ? (
                  <span className="numeric text-[0.6875rem] text-muted-foreground">
                    {entry.count}
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={active} className="flex min-h-0 flex-col">
            {list}
          </TabsContent>
        </Tabs>
      ) : (
        list
      )}
    </section>
  );
}

export {
  NotificationPanel,
  type NotificationPanelFilter,
  type NotificationPanelGroup,
  type NotificationPanelItem,
  type NotificationPanelProps,
};
