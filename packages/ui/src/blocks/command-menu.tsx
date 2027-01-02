"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import { CornerDownLeft, Search } from "@opencoven/ui/components/icon-provider";
import { Button } from "@opencoven/ui/components/ui/button";
import { cn } from "@opencoven/ui/lib/utils";

type CommandMenuItem = {
  id: string;
  /** Items that share a group sit under one heading, in the order given. */
  group: string;
  label: string;
  /** One line on what running it does. Searched along with the label. */
  description?: string;
  icon?: ReactNode;
  /** Two letters in a round mark, for a person or a familiar. */
  initials?: string;
  /** Keys that run it elsewhere, such as ["G", "R"]. */
  shortcut?: ReadonlyArray<string>;
  /** It opens a further choice rather than acting at once. */
  opensMore?: boolean;
  /** Names the action in the preview, such as "Open report". */
  actionLabel?: string;
  /** A small drawing for the preview. */
  preview?: ReactNode;
  /** Figures for the preview. */
  facts?: ReadonlyArray<{ label: string; value: ReactNode }>;
  /** Where the figures come from and when they were checked. */
  evidence?: string;
  disabled?: boolean;
};

type CommandMenuProps = Omit<
  ComponentPropsWithoutRef<"section">,
  "children" | "onSelect"
> & {
  items: ReadonlyArray<CommandMenuItem>;
  /** Called when an item is run by Enter, a click, or the preview button. */
  onRun: (item: CommandMenuItem) => void;
  /** Shows the Esc control and answers the Escape key. */
  onClose?: () => void;
  /** Controls the search text. Left out, the menu keeps its own. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Pass false when the host has already narrowed `items`. */
  filter?: boolean;
  /** A short message for the footer, such as "Ran · open report". */
  status?: string;
  label?: string;
  placeholder?: string;
  listLabel?: string;
  closeLabel?: string;
  /** Said when nothing matches. Receives the search text. */
  empty?: (query: string) => ReactNode;
  autoFocus?: boolean;
};

const key =
  "numeric inline-grid h-5 min-w-5 place-items-center rounded-sm border border-border px-1 text-[0.65rem] leading-none text-muted-foreground";

function marked(label: string, query: string) {
  const at = query ? label.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return label;
  return (
    <>
      {label.slice(0, at)}
      <mark className="bg-transparent text-foreground underline decoration-muted-foreground underline-offset-4">
        {label.slice(at, at + query.length)}
      </mark>
      {label.slice(at + query.length)}
    </>
  );
}

function CommandMenu({
  items,
  onRun,
  onClose,
  query: controlledQuery,
  onQueryChange,
  filter = true,
  status,
  label = "Command menu",
  placeholder = "Search or run a command",
  listLabel = "Commands",
  closeLabel = "Close",
  empty = (text) => `Nothing matches “${text}”.`,
  autoFocus = false,
  className,
  ...props
}: CommandMenuProps) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [ownQuery, setOwnQuery] = useState("");
  const query = controlledQuery ?? ownQuery;
  const needle = query.trim().toLowerCase();
  const [activeId, setActiveId] = useState<string | null>(null);

  const shown = useMemo(
    () =>
      filter && needle
        ? items.filter((item) =>
            `${item.label} ${item.description ?? ""}`
              .toLowerCase()
              .includes(needle),
          )
        : items,
    [filter, items, needle],
  );
  const enabled = shown.filter((item) => !item.disabled);
  // The first one that can be run is active until another is chosen.
  const active =
    enabled.find((item) => item.id === activeId) ?? enabled[0] ?? null;
  const optionId = (item: CommandMenuItem) => `${id}-option-${item.id}`;

  const move = (to: CommandMenuItem | undefined) => {
    if (!to) return;
    setActiveId(to.id);
    const node = list.current?.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(to.id)}"]`,
    );
    node?.scrollIntoView?.({ block: "nearest" });
  };
  const step = (by: number) => {
    if (enabled.length === 0) return;
    const at = active ? enabled.indexOf(active) : -1;
    move(enabled[(at + by + enabled.length) % enabled.length]);
  };

  return (
    <section
      data-slot="command-menu"
      aria-label={label}
      className={cn(
        "@container flex h-[28rem] w-full max-w-full min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--elevation-2)]",
        className,
      )}
      {...props}
    >
      <div className="flex h-11 shrink-0 items-center gap-2.5 rounded-md border-b border-border px-2.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-ring">
        <Search
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active ? optionId(active) : undefined}
          aria-label={placeholder}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => {
            setOwnQuery(event.target.value);
            onQueryChange?.(event.target.value);
            setActiveId(null);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              step(1);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              step(-1);
            } else if (event.key === "Home" && enabled.length > 0 && !query) {
              event.preventDefault();
              move(enabled[0]);
            } else if (event.key === "End" && enabled.length > 0 && !query) {
              event.preventDefault();
              move(enabled[enabled.length - 1]);
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (active && !event.repeat) onRun(active);
            } else if (event.key === "Escape" && onClose) {
              event.preventDefault();
              onClose();
            }
          }}
          // The bar draws the focus outline, so the input hides its own.
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden"
        />
        {onClose ? (
          <Button
            type="button"
            variant="ghost"
            density="compact"
            aria-label={closeLabel}
            onClick={onClose}
            className="px-1"
          >
            <kbd className={key}>Esc</kbd>
          </Button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 @min-[620px]:flex-row">
        <div
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={listLabel}
          data-slot="command-menu-list"
          className="min-h-0 flex-1 overflow-y-auto rounded-md border border-border bg-card p-1 text-card-foreground"
        >
          {shown.length === 0 ? (
            <p
              data-slot="command-menu-empty"
              className="editorial m-0 px-4 py-10 text-center text-muted-foreground"
            >
              {empty(query.trim())}
            </p>
          ) : null}
          {shown.map((item, index) => {
            const selected = item.id === active?.id;
            const heading =
              index === 0 || shown[index - 1]!.group !== item.group;
            return (
              <div key={item.id} role="presentation">
                {heading ? (
                  <div
                    aria-hidden="true"
                    className="numeric px-2 pt-2.5 pb-1 text-[0.65rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase"
                  >
                    {item.group}
                  </div>
                ) : null}
                <div
                  role="option"
                  id={optionId(item)}
                  data-id={item.id}
                  data-slot="command-menu-option"
                  aria-selected={selected}
                  aria-disabled={item.disabled || undefined}
                  aria-describedby={
                    item.description ? `${optionId(item)}-about` : undefined
                  }
                  onPointerMove={() => {
                    if (!item.disabled && !selected) setActiveId(item.id);
                  }}
                  onClick={() => {
                    if (!item.disabled) onRun(item);
                  }}
                  className="relative flex h-10 cursor-default items-center gap-2.5 rounded-sm px-2 text-sm select-none aria-disabled:opacity-50 aria-selected:bg-muted aria-selected:before:absolute aria-selected:before:inset-y-2.5 aria-selected:before:start-0 aria-selected:before:w-px aria-selected:before:bg-foreground"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-7 shrink-0 place-items-center border border-border text-muted-foreground [&_svg]:size-4",
                      item.initials
                        ? "numeric rounded-full text-[0.6875rem] text-foreground"
                        : "rounded-sm",
                    )}
                  >
                    {item.initials ?? item.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {marked(item.label, query.trim())}
                  </span>
                  {item.shortcut ? (
                    <span aria-hidden="true" className="flex gap-1">
                      {item.shortcut.map((stroke) => (
                        <kbd key={stroke} className={key}>
                          {stroke}
                        </kbd>
                      ))}
                    </span>
                  ) : item.opensMore ? (
                    <span aria-hidden="true" className="text-muted-foreground">
                      ›
                    </span>
                  ) : null}
                  {item.description ? (
                    <span id={`${optionId(item)}-about`} className="sr-only">
                      {item.description}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {active ? (
          <aside
            data-slot="command-menu-preview"
            className="order-first flex h-24 shrink-0 gap-2.5 rounded-md border border-border bg-card p-1.5 text-card-foreground @min-[620px]:order-none @min-[620px]:h-auto @min-[620px]:w-64 @min-[620px]:flex-col @min-[620px]:gap-0"
          >
            {active.preview ? (
              <div
                aria-hidden="true"
                className="relative h-full w-36 shrink-0 overflow-hidden rounded-sm border border-border bg-muted/40 text-muted-foreground @min-[620px]:h-auto @min-[620px]:max-h-36 @min-[620px]:min-h-16 @min-[620px]:w-full @min-[620px]:flex-1 [&_svg]:absolute [&_svg]:inset-0 [&_svg]:m-auto [&_svg]:size-[86%]"
              >
                {active.preview}
              </div>
            ) : null}
            <div className="flex min-w-0 flex-1 flex-col justify-center px-1 @min-[620px]:flex-none @min-[620px]:justify-start @min-[620px]:px-1.5 @min-[620px]:pt-3 @min-[620px]:pb-1">
              <p className="editorial m-0 truncate text-lg leading-6 font-semibold">
                {active.label}
              </p>
              {active.description ? (
                <p className="mt-0.5 mb-0 line-clamp-2 text-sm text-muted-foreground">
                  {active.description}
                </p>
              ) : null}
              {active.facts && active.facts.length > 0 ? (
                <dl className="mt-3 mb-0 hidden border-t border-border @min-[620px]:block">
                  {active.facts.map((fact) => (
                    <div
                      key={fact.label}
                      className="flex justify-between gap-3 border-b border-border py-1.5"
                    >
                      <dt className="text-xs text-muted-foreground">
                        {fact.label}
                      </dt>
                      <dd className="numeric m-0 text-xs">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {active.evidence ? (
                <p
                  data-slot="command-menu-evidence"
                  className="numeric mt-2 mb-0 hidden text-[0.65rem] leading-4 text-muted-foreground @min-[620px]:block"
                >
                  {active.evidence}
                </p>
              ) : null}
              {active.actionLabel ? (
                <Button
                  type="button"
                  variant="primary"
                  className="mt-3 hidden w-full @min-[620px]:inline-flex"
                  onClick={() => onRun(active)}
                >
                  {active.actionLabel}
                </Button>
              ) : null}
            </div>
          </aside>
        ) : null}
      </div>

      <footer className="hidden h-8 shrink-0 items-center gap-4 px-2.5 text-xs text-muted-foreground @min-[420px]:flex">
        <span aria-hidden="true" className="flex items-center gap-1.5">
          <kbd className={key}>↑</kbd>
          <kbd className={key}>↓</kbd>
          Move
        </span>
        <span aria-hidden="true" className="flex items-center gap-1.5">
          <kbd className={key}>
            <CornerDownLeft className="size-3" />
          </kbd>
          Run
        </span>
        <span
          role="status"
          data-slot="command-menu-status"
          className="numeric ms-auto text-[0.6875rem]"
        >
          {status ?? (needle ? `${shown.length} of ${items.length}` : "")}
        </span>
      </footer>
    </section>
  );
}

export { CommandMenu, type CommandMenuItem, type CommandMenuProps };
