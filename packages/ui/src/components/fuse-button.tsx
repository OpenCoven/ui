"use client";

import * as React from "react";

import { play, prefersStillness, tween } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type FuseButtonStage = "ready" | "burning" | "spent";

type FuseButtonProps = Omit<
  React.ComponentPropsWithoutRef<"button">,
  "children" | "type" | "onClick" | "aria-label"
> & {
  /** Called on the press. Do only what `onUndo` can take back. */
  onAct: () => void;
  onUndo: () => void;
  /** Called once undo is no longer offered. Anything final belongs here. */
  onSpent?: () => void;
  label?: string;
  undoLabel?: string;
  doneLabel?: string;
  /** Said to screen readers along with the done label while undo is offered. */
  undoHint?: string;
  /** Shown before the press. A plain candle by default. */
  icon?: React.ReactNode;
  /** Milliseconds undo is offered for. Waits while a pointer rests on it. */
  undoFor?: number;
  /** Milliseconds before it can act again. `null` leaves it done. */
  resetAfter?: number | null;
  size?: "default" | "compact" | "large";
};

const sizes = {
  compact: "h-7 px-2.5 text-xs [&_svg]:size-4",
  default: "h-9 px-3.5 text-sm [&_svg]:size-5",
  large: "h-11 px-5 text-base [&_svg]:size-6",
};

// A second press this soon is a double-click, not a change of mind.
const considered = 400;

/** Burns from the top: `--burn` runs from 1 to 0 on the button. */
function Candle({ stage }: { stage: FuseButtonStage }) {
  const flame = React.useRef<SVGPathElement>(null);
  const smoke = React.useRef<SVGPathElement>(null);

  React.useEffect(() => {
    if (stage === "spent") {
      const rising = play(
        smoke.current,
        [
          { strokeDashoffset: 1, opacity: 0 },
          { strokeDashoffset: 0.4, opacity: 0.9, offset: 0.35 },
          { strokeDashoffset: -1, opacity: 0 },
        ],
        { duration: 1300, easing: "ease-out" },
      );
      return () => rising?.cancel();
    }
    if (stage !== "burning") return;
    const flicker = play(
      flame.current,
      [
        { transform: "scale(1, 1) rotate(0deg)" },
        { transform: "scale(0.9, 1.1) rotate(3deg)", offset: 0.3 },
        { transform: "scale(1.06, 0.93) rotate(-4deg)", offset: 0.65 },
        { transform: "scale(1, 1) rotate(0deg)" },
      ],
      { duration: 900, iterations: Infinity, easing: "ease-in-out" },
    );
    return () => flicker?.cancel();
  }, [stage]);

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0 overflow-visible fill-none stroke-current stroke-[1.75]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 22h14" />
      <rect
        x={8.5}
        y={10}
        width={7}
        height={12}
        className="origin-bottom [transform:scaleY(calc(0.25+0.75*var(--burn,1)))] fill-current stroke-none [transform-box:fill-box]"
      />
      <g className="[transform:translateY(calc((1-var(--burn,1))*9px))]">
        <path d="M12 10V7.5" />
        {stage === "burning" ? (
          <path
            ref={flame}
            d="M12 0.5c2 2.4 3 3.9 3 5.4a3 3 0 0 1-6 0c0-1.5 1-3 3-5.4Z"
            className="origin-bottom fill-presence stroke-none [transform-box:fill-box]"
          />
        ) : null}
        {stage === "spent" ? (
          <path
            ref={smoke}
            pathLength={1}
            d="M12 6c-3-3 3-5 0-8.5s2-5 0-8"
            opacity={0}
            className="stroke-muted-foreground [stroke-dasharray:1]"
          />
        ) : null}
      </g>
    </svg>
  );
}

function FuseButton({
  onAct,
  onUndo,
  onSpent,
  label = "Archive",
  undoLabel = "Undo",
  doneLabel = "Archived",
  undoHint = "Press again, or press Escape, to undo.",
  icon,
  undoFor = 5000,
  resetAfter = 2200,
  size = "default",
  disabled = false,
  className,
  onKeyDown,
  onPointerEnter,
  onPointerLeave,
  ...props
}: FuseButtonProps) {
  const ready = useHydrated();
  const [stage, setStage] = React.useState<FuseButtonStage>("ready");
  const [seconds, setSeconds] = React.useState(0);
  const button = React.useRef<HTMLButtonElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopDrawing = React.useRef<() => void>(undefined);
  const burn = React.useRef({
    /** Milliseconds left when it was last lit. */
    left: 0,
    total: 1,
    litAt: 0,
    actedAt: 0,
    lit: false,
    /** The pointer that pressed it has since left, so resting again means wait. */
    pointerLeft: false,
    resting: false,
  });
  const spent = React.useRef(onSpent);
  React.useEffect(() => {
    spent.current = onSpent;
  }, [onSpent]);

  const put = (share: number) =>
    button.current?.style.setProperty("--burn", String(share));

  const pinch = () => {
    clearTimeout(timer.current);
    stopDrawing.current?.();
    if (burn.current.lit)
      burn.current.left -= performance.now() - burn.current.litAt;
    burn.current.lit = false;
  };

  const reset = () => {
    put(1);
    setStage("ready");
  };

  const burnOut = () => {
    pinch();
    put(0);
    setStage("spent");
    spent.current?.();
    if (resetAfter !== null) timer.current = setTimeout(reset, resetAfter);
  };

  /** Lights it, or lights it again from where it was put out. */
  const light = () => {
    const now = burn.current;
    if (now.lit) return;
    now.lit = true;
    now.litAt = performance.now();
    const { left, total } = now;
    const still = prefersStillness();
    // The outcome is on a timer; drawing alone would stall in a hidden tab.
    timer.current = setTimeout(burnOut, Math.max(0, left));
    stopDrawing.current = tween(left, (progress) => {
      const remaining = left * (1 - progress);
      const whole = Math.max(1, Math.ceil(remaining / 1000));
      put(still ? Math.min(1, (whole * 1000) / total) : remaining / total);
      setSeconds(whole);
    });
  };

  const act = () => {
    burn.current = {
      left: undoFor,
      total: Math.max(1, undoFor),
      litAt: 0,
      actedAt: performance.now(),
      lit: false,
      pointerLeft: false,
      resting: false,
    };
    clearTimeout(timer.current);
    setSeconds(Math.max(1, Math.ceil(undoFor / 1000)));
    setStage("burning");
    onAct();
    light();
  };

  const undo = () => {
    pinch();
    reset();
    onUndo();
  };

  const relight = React.useEffectEvent(light);
  const wait = React.useEffectEvent(pinch);
  React.useEffect(() => {
    if (stage !== "burning") return;
    const onVisibility = () => {
      if (document.hidden) wait();
      else if (!burn.current.resting) relight();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stage]);

  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
      stopDrawing.current?.();
    },
    [],
  );

  const face = (shown: boolean) =>
    cn(
      "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,filter] duration-200 motion-reduce:transition-none",
      shown ? "opacity-100" : "invisible opacity-0 blur-[2px]",
    );

  return (
    <span className="inline-flex max-w-full">
      <button
        {...props}
        ref={button}
        type="button"
        data-slot="fuse-button"
        data-state={stage}
        disabled={disabled || !ready}
        aria-disabled={stage === "spent" || undefined}
        aria-keyshortcuts={stage === "burning" ? "Escape" : undefined}
        onClick={(event) => {
          // Safari leaves a clicked button unfocused, and Escape needs focus.
          event.currentTarget.focus({ preventScroll: true });
          if (stage === "ready") act();
          else if (
            stage === "burning" &&
            performance.now() - burn.current.actedAt >= considered
          )
            undo();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key !== "Escape" || stage !== "burning") return;
          // Escape belongs to the undo here, not to a dialog around it.
          event.preventDefault();
          event.stopPropagation();
          undo();
        }}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          if (event.pointerType !== "mouse" || stage !== "burning") return;
          if (!burn.current.pointerLeft) return;
          burn.current.resting = true;
          pinch();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (event.pointerType !== "mouse" || stage !== "burning") return;
          burn.current.pointerLeft = true;
          burn.current.resting = false;
          if (!document.hidden) light();
        }}
        className={cn(
          "relative inline-grid max-w-full cursor-pointer touch-manipulation place-items-center rounded-[var(--radius-control,var(--radius-2))] border border-input bg-accent font-medium whitespace-nowrap text-accent-foreground transition-[border-color,scale] duration-150 outline-none select-none hover:border-[var(--oc-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default aria-disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100",
          sizes[size],
          className,
        )}
      >
        {/* All three faces share a cell, so the button keeps one width. */}
        <span
          aria-hidden={stage !== "ready" || undefined}
          className={face(stage === "ready")}
        >
          {icon ?? <Candle stage="ready" />}
          {label}
        </span>
        <span
          aria-hidden={stage !== "burning" || undefined}
          className={face(stage === "burning")}
        >
          <Candle stage={stage === "burning" ? "burning" : "ready"} />
          {undoLabel}
          <span
            aria-hidden="true"
            className="numeric min-w-[2ch] text-end text-[0.85em] text-muted-foreground"
          >
            {seconds}
          </span>
        </span>
        <span
          aria-hidden={stage !== "spent" || undefined}
          className={face(stage === "spent")}
        >
          <Candle stage={stage === "spent" ? "spent" : "ready"} />
          {doneLabel}
        </span>
        {/* The fuse along the lower edge, with an ember where it burns. */}
        <span
          aria-hidden="true"
          data-slot="fuse-button-fuse"
          className={cn(
            "pointer-events-none absolute inset-x-2 -bottom-px h-0.5 transition-opacity duration-200 motion-reduce:transition-none",
            stage === "burning" ? "opacity-100" : "opacity-0",
          )}
        >
          <span className="absolute inset-y-0 start-0 w-[calc(var(--burn,1)*100%)] rounded-full bg-presence forced-colors:bg-[Highlight]">
            <span className="absolute -end-1 -top-0.5 size-1.5 rounded-full bg-presence ring-2 ring-presence/30" />
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {stage === "burning"
          ? `${doneLabel}. ${undoHint}`
          : stage === "spent"
            ? doneLabel
            : ""}
      </span>
    </span>
  );
}

export { FuseButton, type FuseButtonProps };
