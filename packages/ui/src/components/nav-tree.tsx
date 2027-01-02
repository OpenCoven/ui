"use client";

import { ChevronRight } from "lucide-react";
import * as React from "react";

import { Skeleton } from "@opencoven/ui/components/ui/skeleton";
import { cn } from "@opencoven/ui/lib/utils";

type NavTreeItem = {
  id: string;
  label: string;
  /** Needed wherever the panel can narrow to icons. */
  icon?: React.ReactNode;
  /** A second line: a branch, a time, a person. */
  detail?: React.ReactNode;
  /** A count or a state at the end of the row. */
  badge?: React.ReactNode;
  /** Makes the row a link. Without it the row is a button. */
  href?: string;
  disabled?: boolean;
  /** Pages under this one. The row then opens and closes them. */
  children?: ReadonlyArray<NavTreeItem>;
  /** Start closed. */
  folded?: boolean;
};

type NavTreeGroup = {
  id: string;
  label?: string;
  items: ReadonlyArray<NavTreeItem>;
  /** The heading opens and closes the group. */
  foldable?: boolean;
  folded?: boolean;
};

type NavTreeProps = Omit<
  React.ComponentPropsWithoutRef<"nav">,
  "children" | "onSelect"
> & {
  /** Names the navigation, such as "Sessions". */
  label: string;
  groups: ReadonlyArray<NavTreeGroup>;
  /** The open page. A line reaches down to it from its parent. */
  current?: string;
  onSelect?: (id: string) => void;
  /** Hang each group's rows from its heading, like files from a folder. */
  branches?: boolean;
  loading?: boolean;
};

const holds = (item: NavTreeItem, id: string | undefined): boolean =>
  id !== undefined &&
  (item.id === id || Boolean(item.children?.some((child) => holds(child, id))));

const foldedIds = (groups: ReadonlyArray<NavTreeGroup>) => {
  const ids = new Set<string>();
  const visit = (item: NavTreeItem) => {
    if (item.folded) ids.add(item.id);
    item.children?.forEach(visit);
  };
  for (const group of groups) {
    if (group.folded) ids.add(group.id);
    group.items.forEach(visit);
  }
  return ids;
};

const row =
  "relative flex h-(--nav-row) w-full min-w-0 items-center gap-2 rounded-[var(--radius-2)] border-0 bg-transparent px-2 text-start text-[0.8125rem] text-muted-foreground no-underline outline-hidden transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none forced-colors:focus-visible:outline-2 forced-colors:focus-visible:-outline-offset-2 forced-colors:focus-visible:outline-[Highlight] [&_svg]:size-4 [&_svg]:shrink-0";
// In a panel narrowed to icons, words leave the page but not the row's name.
const words = "group-data-[state=icons]/frame-panel:sr-only";
const gone = "group-data-[state=icons]/frame-panel:hidden";

function Chevron({ open }: { open: boolean }) {
  return (
    <ChevronRight
      aria-hidden="true"
      className={cn(
        "size-3.5! opacity-70 transition-transform motion-reduce:transition-none",
        open ? "rotate-90" : "rtl:rotate-180",
        gone,
      )}
    />
  );
}

/** Where a row meets the trunk, and whether the current page is past it. */
function Branch({ last, reach }: { last: boolean; reach: "to" | "by" | null }) {
  const line = "pointer-events-none absolute start-2.5";
  const rest = "border-[var(--oc-border-strong)] opacity-60";
  return (
    <span aria-hidden="true" className={gone}>
      {last ? null : <span className={cn(line, rest, "inset-y-0 border-s")} />}
      <span
        className={cn(
          line,
          rest,
          "top-0 h-[calc(var(--nav-row)/2)] w-2 rounded-es-[5px] border-s border-b",
        )}
      />
      {reach ? (
        <span
          data-reach={reach}
          className={cn(
            line,
            "top-0 border-s-[1.5px] border-presence forced-colors:border-[Highlight]",
            reach === "by"
              ? "bottom-0"
              : "h-[calc(var(--nav-row)/2)] w-2 rounded-es-[5px] border-b-[1.5px]",
          )}
        />
      ) : null}
    </span>
  );
}

function NavTree({
  label,
  groups,
  current,
  onSelect,
  branches = false,
  loading = false,
  className,
  ...props
}: NavTreeProps) {
  const base = React.useId();
  const [folded, setFolded] = React.useState(() => foldedIds(groups));
  const toggle = (id: string) =>
    setFolded((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const list = (
    items: ReadonlyArray<NavTreeItem>,
    options: { id?: string; label?: string; branched: boolean; root: boolean },
  ) => {
    const at = items.findIndex((item) => holds(item, current));
    return (
      <ul
        id={options.id}
        aria-label={options.label}
        className={cn(
          "m-0 grid min-w-0 list-none p-0",
          items.some((item) => item.detail)
            ? "[--nav-row:2.75rem] group-data-[state=icons]/frame-panel:[--nav-row:2rem]"
            : "[--nav-row:2rem]",
          "pointer-coarse:[--nav-row:2.75rem]!",
          !options.root && cn("ms-1.5", gone),
        )}
      >
        {items.map((item, index) => {
          const open = !folded.has(item.id);
          const isCurrent = item.id === current;
          const childrenId = `${base}-${item.id}`;
          const inside = (
            <>
              {item.icon ? (
                <span aria-hidden="true" className="flex shrink-0">
                  {item.icon}
                </span>
              ) : null}
              <span className={cn("grid min-w-0 flex-1", words)}>
                <span className="truncate">{item.label}</span>
                {item.detail ? (
                  <span className="truncate text-[0.6875rem] leading-4 font-normal text-muted-foreground">
                    {item.detail}
                  </span>
                ) : null}
              </span>
              {item.badge ? (
                <span className={cn("shrink-0 text-[0.6875rem]", words)}>
                  {item.badge}
                </span>
              ) : null}
            </>
          );
          const classes = cn(
            row,
            "group-data-[state=icons]/frame-panel:justify-center group-data-[state=icons]/frame-panel:px-0",
            isCurrent && "bg-foreground/8 font-medium text-foreground",
          );
          const shared = {
            title: item.label,
            className: classes,
            "aria-current": isCurrent ? ("page" as const) : undefined,
            // Choosing a page puts away the drawer it was chosen from.
            "data-frame-dismiss": "",
          };
          return (
            <li
              key={item.id}
              className={cn(
                "relative min-w-0",
                options.branched &&
                  "ps-5 group-data-[state=icons]/frame-panel:ps-0",
              )}
            >
              {options.branched ? (
                <Branch
                  last={index === items.length - 1}
                  reach={index === at ? "to" : index < at ? "by" : null}
                />
              ) : null}
              {item.children?.length ? (
                <button
                  type="button"
                  title={item.label}
                  className={cn(
                    classes,
                    index === at && !isCurrent && "text-foreground",
                  )}
                  disabled={item.disabled}
                  aria-expanded={open}
                  aria-controls={childrenId}
                  onClick={() => toggle(item.id)}
                >
                  {inside}
                  <Chevron open={open} />
                </button>
              ) : item.href && !item.disabled ? (
                <a
                  {...shared}
                  href={item.href}
                  onClick={() => onSelect?.(item.id)}
                >
                  {inside}
                </a>
              ) : (
                <button
                  {...shared}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => onSelect?.(item.id)}
                >
                  {inside}
                </button>
              )}
              {item.children?.length && open
                ? list(item.children, {
                    id: childrenId,
                    label: item.label,
                    branched: true,
                    root: false,
                  })
                : null}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <nav
      data-slot="nav-tree"
      aria-label={label}
      aria-busy={loading || undefined}
      className={cn("grid min-w-0 content-start gap-4", className)}
      {...props}
    >
      {loading ? (
        <>
          <span className="sr-only">Loading</span>
          {groups.map((group) => (
            <div key={group.id} aria-hidden="true" className="grid">
              {group.label ? (
                <span className={cn("flex h-7 items-center px-2", gone)}>
                  <Skeleton className="h-1.5 w-1/3" />
                </span>
              ) : null}
              {group.items.map((item, index) => (
                <span
                  key={item.id}
                  className={cn(
                    "flex h-8 items-center gap-2 rounded-[var(--radius-2)] px-2 group-data-[state=icons]/frame-panel:justify-center group-data-[state=icons]/frame-panel:px-0",
                    item.id === current && "bg-foreground/8",
                  )}
                >
                  {item.icon ? (
                    <Skeleton
                      strong={item.id === current}
                      className="size-4 shrink-0"
                    />
                  ) : null}
                  <Skeleton
                    strong={item.id === current}
                    className={gone}
                    style={{ width: `${[62, 48, 70, 55][index % 4]}%` }}
                  />
                </span>
              ))}
            </div>
          ))}
        </>
      ) : (
        groups.map((group) => {
          const open = !group.foldable || !folded.has(group.id);
          const listId = `${base}-${group.id}`;
          const heading =
            "flex h-7 w-full min-w-0 items-center gap-1.5 px-2 text-xs font-medium text-muted-foreground";
          return (
            <div key={group.id} className="min-w-0">
              {group.label ? (
                group.foldable ? (
                  <button
                    type="button"
                    className={cn(
                      heading,
                      "rounded-[var(--radius-2)] border-0 bg-transparent text-start outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:h-11",
                      group.items.some((item) => holds(item, current)) &&
                        "text-foreground",
                      gone,
                    )}
                    aria-expanded={open}
                    aria-controls={listId}
                    onClick={() => toggle(group.id)}
                  >
                    <Chevron open={open} />
                    <span className="min-w-0 flex-1 truncate">
                      {group.label}
                    </span>
                    <span aria-hidden="true" className="numeric font-normal">
                      {group.items.length}
                    </span>
                  </button>
                ) : (
                  <div className={cn(heading, gone)}>
                    <span className="truncate">{group.label}</span>
                  </div>
                )
              ) : null}
              {open
                ? list(group.items, {
                    id: listId,
                    label: group.label,
                    branched: branches,
                    root: true,
                  })
                : null}
            </div>
          );
        })
      )}
    </nav>
  );
}

export { NavTree, type NavTreeGroup, type NavTreeItem, type NavTreeProps };
