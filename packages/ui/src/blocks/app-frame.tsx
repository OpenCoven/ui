"use client";

import { PanelLeft, PanelRight, X } from "lucide-react";
import * as React from "react";

import { ResizeHandle } from "@opencoven/ui/components/pane-split";
import { Button } from "@opencoven/ui/components/ui/button";
import { cn } from "@opencoven/ui/lib/utils";

type FrameContext = {
  landmarks: boolean;
  /** A panel too narrow to sit beside the page opens over it instead. */
  isDrawer: (id: string) => boolean;
  isOpen: (id: string) => boolean;
  toggle: (id: string) => void;
  close: () => void;
  panelId: (id: string) => string;
  register: (id: string, drawerBelow: number) => () => void;
};

const Frame = React.createContext<FrameContext | null>(null);

function useAppFrame() {
  const frame = React.useContext(Frame);
  if (!frame) throw new Error("Frame parts belong inside an AppFrame");
  return frame;
}

type AppFrameProps = React.ComponentPropsWithoutRef<"div"> & {
  /**
   * `flush` divides the window with lines, `inset` raises the page as its own
   * sheet, `floating` raises the panels instead.
   */
  variant?: "flush" | "inset" | "floating";
  /** Panels put away at first, by id. */
  defaultCollapsed?: ReadonlyArray<string>;
  /** Panels put away now, when the host keeps track. */
  collapsed?: ReadonlyArray<string>;
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Turn off when the frame sits inside a page that has its own `main`. */
  landmarks?: boolean;
};

/**
 * The window an application lives in. It measures itself, not the screen, so
 * the same frame works full size, in a split, or inside a dialog.
 */
function AppFrame({
  variant = "flush",
  defaultCollapsed = [],
  collapsed: controlled,
  onCollapsedChange,
  landmarks = true,
  className,
  children,
  ...props
}: AppFrameProps) {
  const base = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [width, setWidth] = React.useState(0);
  const [limits, setLimits] = React.useState<Record<string, number>>({});
  const [kept, setKept] =
    React.useState<ReadonlyArray<string>>(defaultCollapsed);
  const [drawer, setDrawer] = React.useState<string | null>(null);
  const collapsed = controlled ?? kept;

  React.useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const register = React.useCallback((id: string, drawerBelow: number) => {
    setLimits((before) => ({ ...before, [id]: drawerBelow }));
    return () =>
      setLimits((before) => {
        const next = { ...before };
        delete next[id];
        return next;
      });
  }, []);

  const isDrawer = (id: string) => {
    const limit = limits[id] ?? 0;
    return limit === Infinity || (width > 0 && width < limit);
  };
  const panelId = (id: string) => `${base}-${id}`;
  // A window that grows past the limit takes its drawer back into the row.
  const openDrawer = drawer !== null && isDrawer(drawer) ? drawer : null;
  if (drawer !== openDrawer) setDrawer(openDrawer);

  React.useEffect(() => {
    if (!openDrawer) return;
    const frame = root.current;
    const panel = document.getElementById(`${base}-${openDrawer}`);
    if (!frame || !panel) return;
    // Everything beside the drawer waits, at every level up to the frame.
    const waiting: Element[] = [];
    for (
      let level: Element = panel;
      level !== frame && level.parentElement;
      level = level.parentElement
    ) {
      for (const beside of level.parentElement.children) {
        if (
          beside === level ||
          beside.hasAttribute("inert") ||
          beside.getAttribute("data-slot") === "frame-scrim"
        )
          continue;
        beside.setAttribute("inert", "");
        waiting.push(beside);
      }
    }
    panel.focus({ preventScroll: true });
    return () => {
      for (const element of waiting) element.removeAttribute("inert");
      opener.current?.focus({ preventScroll: true });
      opener.current = null;
    };
  }, [base, openDrawer]);

  const context: FrameContext = {
    landmarks,
    isDrawer,
    panelId,
    register,
    isOpen: (id) =>
      isDrawer(id) ? openDrawer === id : !collapsed.includes(id),
    close: () => setDrawer(null),
    toggle: (id) => {
      if (isDrawer(id)) {
        if (openDrawer !== id && document.activeElement instanceof HTMLElement)
          opener.current = document.activeElement;
        setDrawer(openDrawer === id ? null : id);
        return;
      }
      const next = collapsed.includes(id)
        ? collapsed.filter((other) => other !== id)
        : [...collapsed, id];
      setKept(next);
      onCollapsedChange?.(next);
    },
  };

  return (
    <Frame value={context}>
      <div
        {...props}
        ref={root}
        data-slot="app-frame"
        data-variant={variant}
        className={cn(
          "group/frame relative isolate flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden text-sm text-foreground",
          variant === "flush" ? "bg-background" : "bg-card",
          className,
        )}
      >
        {children}
        <div
          data-slot="frame-scrim"
          aria-hidden="true"
          onClick={() => setDrawer(null)}
          className={cn(
            "absolute inset-0 z-10 bg-[var(--oc-backdrop)] transition-opacity duration-200 motion-reduce:transition-none",
            !openDrawer && "pointer-events-none opacity-0",
          )}
        />
      </div>
    </Frame>
  );
}

type FrameBarProps = React.ComponentPropsWithoutRef<"header"> & {
  /** Which edge the bar keeps. */
  edge?: "top" | "bottom";
};

/** A strip across the top or bottom: a title, a toolbar, a status line. */
function FrameBar({ edge = "top", className, ...props }: FrameBarProps) {
  const Bar = edge === "top" ? "header" : "footer";
  return (
    <Bar
      data-slot="frame-bar"
      data-edge={edge}
      className={cn(
        "flex min-h-11 min-w-0 flex-none items-center gap-2 border-border px-3",
        edge === "top" ? "border-b" : "border-t",
        className,
      )}
      {...props}
    />
  );
}

/** The row that holds panels and the page. It may sit inside another page. */
function FrameBody({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div
      data-slot="frame-body"
      className={cn(
        "relative flex min-h-0 min-w-0 flex-1 overflow-hidden",
        className,
      )}
      {...props}
    />
  );
}

/** The page itself. */
function FrameMain({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"main">) {
  const Main = useAppFrame().landmarks ? "main" : "div";
  return (
    <Main
      data-slot="frame-main"
      className={cn(
        "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
        "group-data-[variant=inset]/frame:my-2 group-data-[variant=inset]/frame:me-2 group-data-[variant=inset]/frame:rounded-[var(--radius-3)] group-data-[variant=inset]/frame:border group-data-[variant=inset]/frame:border-border group-data-[variant=inset]/frame:bg-background",
        className,
      )}
      {...props}
    />
  );
}

type FrameScrollProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Names what scrolls, so it can be reached and read with a keyboard. */
  label: string;
};

function FrameScroll({ label, className, ...props }: FrameScrollProps) {
  return (
    <div
      data-slot="frame-scroll"
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain outline-hidden [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
      {...props}
    />
  );
}

/** A narrow strip of icons that never opens. Put a `NavTree` in it. */
function FrameRail({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div
      data-slot="frame-rail"
      data-state="icons"
      className={cn(
        "group/frame-panel flex w-13 flex-none flex-col items-stretch gap-3 border-e border-border p-2",
        className,
      )}
      {...props}
    />
  );
}

type FramePanelProps = Omit<React.ComponentPropsWithoutRef<"section">, "id"> & {
  /** What `FrameToggle` and the frame's `collapsed` list call it. */
  id: string;
  label: string;
  side?: "start" | "end";
  /** Put away entirely, or down to its icons. */
  collapse?: "hide" | "icons";
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  resizable?: boolean;
  onWidthChange?: (width: number) => void;
  /**
   * Open over the page once the frame is narrower than this. `Infinity` keeps
   * it a drawer at every size.
   */
  drawerBelow?: number;
};

const iconWidth = 52;

function FramePanel({
  id,
  label,
  side = "start",
  collapse = "hide",
  defaultWidth = 248,
  minWidth = 200,
  maxWidth = 420,
  resizable = false,
  onWidthChange,
  drawerBelow = side === "start" ? 640 : 880,
  className,
  children,
  onKeyDown,
  onClick,
  ...props
}: FramePanelProps) {
  const frame = useAppFrame();
  const { register, landmarks } = frame;
  const [width, setWidth] = React.useState(defaultWidth);
  const [resizing, setResizing] = React.useState(false);

  React.useLayoutEffect(
    () => register(id, drawerBelow),
    [register, id, drawerBelow],
  );

  const drawer = frame.isDrawer(id) || drawerBelow === Infinity;
  const open =
    frame.isOpen(id) && !(drawerBelow === Infinity && !frame.isDrawer(id));
  const state = open
    ? drawer
      ? "drawer"
      : "open"
    : drawer
      ? "closed"
      : collapse === "icons"
        ? "icons"
        : "closed";
  const Panel = landmarks ? "aside" : "section";
  const start = side === "start";
  const size = (next: number) => {
    setWidth(next);
    onWidthChange?.(next);
  };

  return (
    <Panel
      {...props}
      id={frame.panelId(id)}
      data-slot="frame-panel"
      data-side={side}
      data-state={state}
      role={state === "drawer" ? "dialog" : undefined}
      aria-modal={state === "drawer" || undefined}
      aria-label={label}
      tabIndex={-1}
      inert={state === "closed"}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.key === "Escape" &&
          state === "drawer" &&
          !event.defaultPrevented
        ) {
          event.preventDefault();
          event.stopPropagation();
          frame.close();
        }
      }}
      onClick={(event) => {
        onClick?.(event);
        if (
          state === "drawer" &&
          event.target instanceof Element &&
          event.target.closest("[data-frame-dismiss]")
        )
          frame.close();
      }}
      style={{
        width: drawer
          ? `min(${width}px, calc(100% - 3rem))`
          : state === "icons"
            ? iconWidth
            : state === "closed"
              ? 0
              : width,
        ...props.style,
      }}
      className={cn(
        "group/frame-panel outline-hidden",
        drawer
          ? cn(
              "absolute inset-y-0 z-20 bg-card shadow-[var(--elevation-2)] duration-200 ease-[var(--motion-ease)] motion-reduce:transition-none",
              start
                ? "start-0 border-e border-border"
                : "end-0 border-s border-border",
              // Visible at once on opening, or it could not take the focus.
              state === "drawer" && "transition-[translate]",
              state === "closed" &&
                cn(
                  "invisible shadow-none transition-[translate,visibility]",
                  start
                    ? "-translate-x-full rtl:translate-x-full"
                    : "translate-x-full rtl:-translate-x-full",
                ),
            )
          : cn(
              "relative flex-none",
              !resizing &&
                "transition-[width,visibility] duration-200 ease-[var(--motion-ease)] motion-reduce:transition-none",
              state === "closed" && "invisible",
              "group-data-[variant=floating]/frame:p-2",
              start
                ? "group-data-[variant=floating]/frame:pe-0"
                : "group-data-[variant=floating]/frame:ps-0",
            ),
        className,
      )}
    >
      <div
        className={cn(
          "flex size-full min-h-0 flex-col overflow-hidden",
          // The words stay put while the panel closes over them.
          start ? "items-end" : "items-start",
          !drawer &&
            state !== "closed" &&
            cn(
              "border-border group-data-[variant=flush]/frame:bg-card group-data-[variant=floating]/frame:rounded-[var(--radius-3)] group-data-[variant=floating]/frame:border group-data-[variant=floating]/frame:bg-background",
              start
                ? "group-data-[variant=flush]/frame:border-e"
                : "group-data-[variant=flush]/frame:border-s in-data-[slot=frame-main]:border-s",
            ),
        )}
      >
        <div
          className="flex min-h-0 w-full flex-1 flex-col"
          style={!drawer && state === "closed" ? { width } : undefined}
        >
          {state === "drawer" ? (
            <div className="flex min-h-11 flex-none items-center justify-between gap-2 ps-4 pe-2">
              <span aria-hidden="true" className="truncate font-medium">
                {label}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Close ${label.toLowerCase()}`}
                className="pointer-coarse:size-11"
                onClick={frame.close}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
          ) : null}
          {children}
        </div>
      </div>
      {resizable && state === "open" ? (
        <ResizeHandle
          label={`Resize ${label.toLowerCase()}`}
          value={width}
          min={minWidth}
          max={maxWidth}
          reverse={!start}
          valueText={`${Math.round(width)} pixels`}
          onValueChange={size}
          onReset={() => size(defaultWidth)}
          onActiveChange={setResizing}
          className={cn(
            "absolute! inset-y-0 w-px",
            start ? "end-0" : "start-0",
          )}
        />
      ) : null}
    </Panel>
  );
}

type FrameToggleProps = Omit<
  React.ComponentPropsWithoutRef<typeof Button>,
  "aria-label" | "children"
> & {
  /** The panel's id. */
  panel: string;
  /** What it opens and closes, such as "Sessions". */
  label: string;
  side?: "start" | "end";
};

function FrameToggle({
  panel,
  label,
  side = "start",
  className,
  onClick,
  ...props
}: FrameToggleProps) {
  const frame = useAppFrame();
  const open = frame.isOpen(panel);
  const Icon = side === "start" ? PanelLeft : PanelRight;
  return (
    <Button
      variant="ghost"
      size="icon"
      data-slot="frame-toggle"
      aria-label={label}
      title={`${open ? "Close" : "Open"} ${label.toLowerCase()}`}
      aria-expanded={open}
      aria-controls={frame.panelId(panel)}
      className={cn(
        "flex-none text-muted-foreground aria-expanded:bg-transparent aria-expanded:hover:bg-muted pointer-coarse:size-11",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) frame.toggle(panel);
      }}
      {...props}
    >
      <Icon aria-hidden="true" className="rtl:-scale-x-100" />
    </Button>
  );
}

export {
  AppFrame,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameRail,
  FrameScroll,
  FrameToggle,
  useAppFrame,
  type AppFrameProps,
  type FrameBarProps,
  type FramePanelProps,
  type FrameScrollProps,
  type FrameToggleProps,
};
