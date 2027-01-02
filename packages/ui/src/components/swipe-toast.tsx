"use client";

import { Toast } from "@base-ui/react/toast";
import { Moon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { AlertCircle, Check, X } from "@opencoven/ui/components/icon-provider";
import { Button } from "@opencoven/ui/components/ui/button";
import { cn } from "@opencoven/ui/lib/utils";

/** What the note is about. Passed as `type` when a toast is added. */
type SwipeToastKind = "done" | "waiting" | "failed";

type SwipeToastProps = {
  /** The part of the app that may raise toasts. */
  children?: ReactNode;
  /** Milliseconds before a toast leaves on its own. 0 keeps every toast. */
  timeout?: number;
  /** How many are shown at once. */
  limit?: number;
  /** From `createSwipeToastManager`, to raise toasts outside React. */
  toastManager?: ComponentProps<typeof Toast.Provider>["toastManager"];
  /** Names the region for screen readers. */
  label?: string;
  closeLabel?: string;
  /** Styles the region the toasts are stacked in. */
  className?: string;
};

const marks = {
  done: { Icon: Check, ink: "text-success" },
  waiting: { Icon: Moon, ink: "text-foreground" },
  failed: { Icon: AlertCircle, ink: "text-destructive" },
} as const;

/** Raises and closes toasts from any component inside `SwipeToast`. */
const useSwipeToast = Toast.useToastManager;
const createSwipeToastManager = Toast.createToastManager;

/** The thread that holds a note in place, drawn out as the note is pulled. */
function Thread({ side }: { side: "left" | "right" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-1/2 h-px bg-presence opacity-0 transition-opacity duration-150 in-data-swiping:opacity-100 motion-reduce:hidden",
        side === "left"
          ? "right-full w-[max(0px,var(--toast-swipe-movement-x,0px))]"
          : "left-full w-[max(0px,calc(var(--toast-swipe-movement-x,0px)*-1))]",
      )}
    />
  );
}

function Notes({ closeLabel }: { closeLabel: string }) {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => {
    const mark = marks[toast.type as SwipeToastKind];
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        swipeDirection={["left", "right", "down"]}
        data-slot="swipe-toast"
        className={cn(
          "[--gap:0.625rem] [--peek:0.625rem] [--scale:calc(max(0,1-var(--toast-index)*0.06))]",
          "[--height:var(--toast-frontmost-height,var(--toast-height))]",
          "[--lift:calc(var(--toast-offset-y)*-1-var(--toast-index)*var(--gap)+var(--toast-swipe-movement-y))]",
          "group/toast absolute inset-x-0 bottom-0 z-[calc(100-var(--toast-index))] h-[var(--height)] origin-bottom touch-none rounded-[var(--radius-3)] border border-border bg-popover text-popover-foreground shadow-[var(--elevation-2,var(--oc-shadow-2))] select-none",
          "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-var(--toast-index)*var(--peek)-(1-var(--scale))*var(--height)))_scale(var(--scale))]",
          "data-expanded:h-[var(--toast-height)] data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--lift))]",
          "transition-[transform,opacity,height] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:duration-150",
          "data-starting-style:[transform:translateY(120%)] data-starting-style:opacity-0 data-limited:opacity-0 data-ending-style:opacity-0",
          "data-ending-style:not-data-swipe-direction:[transform:translateY(120%)]",
          "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+120%))]",
          "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-120%))_translateY(var(--lift))_rotate(-4deg)]",
          "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+120%))_translateY(var(--lift))_rotate(4deg)]",
          // Bridges the gap, so moving between notes does not fold the stack.
          "after:absolute after:inset-x-0 after:top-full after:h-[calc(var(--gap)+1px)]",
        )}
      >
        <Thread side="left" />
        <Thread side="right" />
        <Toast.Content className="flex items-start gap-3 overflow-hidden p-3 ps-3.5 transition-opacity duration-200 data-behind:opacity-0 data-expanded:opacity-100 motion-reduce:transition-none">
          {mark ? (
            <mark.Icon
              aria-hidden="true"
              className={cn("mt-0.5 size-4 shrink-0", mark.ink)}
            />
          ) : null}
          <div className="grid min-w-0 flex-1 gap-0.5">
            <Toast.Title className="m-0 text-sm leading-5 font-medium [overflow-wrap:anywhere]" />
            <Toast.Description className="m-0 text-[0.8125rem] leading-5 [overflow-wrap:anywhere] text-muted-foreground" />
            {toast.actionProps ? (
              <Toast.Action
                render={<Button density="compact" className="mt-2 w-fit" />}
              />
            ) : null}
          </div>
          <Toast.Close
            aria-label={closeLabel}
            render={
              <Button
                variant="ghost"
                density="compact"
                size="icon"
                className="-me-1 -mt-0.5 text-muted-foreground"
              />
            }
          >
            <X aria-hidden="true" />
          </Toast.Close>
        </Toast.Content>
      </Toast.Root>
    );
  });
}

function SwipeToast({
  children,
  timeout = 6000,
  limit = 3,
  toastManager,
  label = "Notifications",
  closeLabel = "Dismiss",
  className,
}: SwipeToastProps) {
  return (
    <Toast.Provider timeout={timeout} limit={limit} toastManager={toastManager}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          aria-label={label}
          data-slot="swipe-toast-region"
          className={cn(
            "fixed inset-x-4 bottom-4 z-50 mx-auto w-auto max-w-[22rem] outline-hidden sm:start-auto sm:end-6 sm:bottom-6 sm:w-[22rem]",
            className,
          )}
        >
          <Notes closeLabel={closeLabel} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

export {
  createSwipeToastManager,
  SwipeToast,
  useSwipeToast,
  type SwipeToastKind,
  type SwipeToastProps,
};
