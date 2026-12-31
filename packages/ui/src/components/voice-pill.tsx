"use client";

import { Mic, MicOff } from "lucide-react";
import * as React from "react";

import { prefersStillness } from "@opencoven/ui/lib/motion-tools";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type VoicePillStage = "idle" | "opening" | "listening" | "failed";

type VoicePillStop = {
  /** `interrupted` means the page was hidden or the microphone went away. */
  reason: "finished" | "cancelled" | "interrupted";
  /** Milliseconds listened for. */
  duration: number;
};

type VoicePillProps = Omit<
  React.ComponentPropsWithoutRef<"button">,
  "children" | "type" | "onClick" | "aria-label"
> & {
  /** Called once sound is arriving. Record or transcribe from this stream. */
  onStart?: (stream: MediaStream) => void;
  /** Called before the microphone closes, once for every `onStart`. */
  onStop?: (stop: VoicePillStop) => void;
  onFailed?: (error: unknown) => void;
  /** Opens the sound source. Asks for the microphone by default. */
  openStream?: () => Promise<MediaStream>;
  /** `auto` takes a tap to start and stop, or a hold to talk. */
  mode?: "auto" | "hold" | "tap";
  label?: string;
  openingLabel?: string;
  listeningLabel?: string;
  cancelLabel?: string;
  cancelledLabel?: string;
  failedLabel?: string;
  size?: "default" | "compact" | "large";
};

type Session = {
  stream?: MediaStream;
  context?: AudioContext;
  analyser?: AnalyserNode;
  samples?: Uint8Array<ArrayBuffer>;
  startedAt: number;
  frame: number;
  ended?: () => void;
};

const openMicrophone = () =>
  navigator.mediaDevices?.getUserMedia
    ? navigator.mediaDevices.getUserMedia({ audio: true })
    : Promise.reject(new Error("No microphone is available here"));

const holdAfter = 300;
const cancelAt = 72;
const failedFor = 4500;

// The thread: one crossing every few pixels, newest beside the button.
const threadWidth = 76;
const threadHeight = 24;
const spacing = 5;
const crossings = Math.ceil(threadWidth / spacing) + 2;

const round = (value: number) => Math.round(value * 100) / 100;

/** A thread through each crossing, plucked as far as the voice was loud. */
function thread(plucks: readonly number[], shift: number) {
  const middle = threadHeight / 2;
  const at = (index: number) => ({
    x: threadWidth - (index - 1) * spacing - shift * spacing,
    y: middle + (plucks[index] ?? 0) * (middle - 1.5),
  });
  let path = `M${threadWidth} ${middle}`;
  for (let index = 1; index < crossings; index += 1) {
    const here = at(index);
    const next = at(index + 1);
    path += `Q${round(here.x)} ${round(here.y)} ${round((here.x + next.x) / 2)} ${round((here.y + next.y) / 2)}`;
  }
  return path;
}
const silent = thread([], 0);

function loudness(session: Session) {
  if (!session.analyser || !session.samples) return 0;
  session.analyser.getByteTimeDomainData(session.samples);
  let sum = 0;
  for (const sample of session.samples) sum += ((sample - 128) / 128) ** 2;
  // Speech rarely passes a quarter of full scale; the power lifts quiet words.
  return Math.min(1, (Math.sqrt(sum / session.samples.length) * 3) ** 0.8);
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const sizes = {
  compact: "size-7 [&_svg]:size-3.5",
  default: "size-9 [&_svg]:size-4",
  large: "size-11 [&_svg]:size-5",
};

function VoicePill({
  onStart,
  onStop,
  onFailed,
  openStream = openMicrophone,
  mode = "auto",
  label = "Dictate",
  openingLabel = "Opening the microphone",
  listeningLabel = "Listening",
  cancelLabel = "Cancel",
  cancelledLabel = "Cancelled",
  failedLabel = "No microphone",
  size = "default",
  disabled = false,
  className,
  onKeyDown,
  ...props
}: VoicePillProps) {
  const ready = useHydrated();
  const [stage, setStage] = React.useState<VoicePillStage>("idle");
  const [seconds, setSeconds] = React.useState(0);
  const [pull, setPull] = React.useState(0);
  const [note, setNote] = React.useState("");
  const line = React.useRef<SVGPathElement>(null);
  const session = React.useRef<Session>(undefined);
  const press = React.useRef<{
    id: number;
    x: number;
    at: number;
    started: boolean;
  }>(undefined);
  const failTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const draw = (current: Session) => {
    const plucks: number[] = [];
    const still = prefersStillness();
    // Without motion the thread is redrawn twice a second, never slid along.
    const every = still ? 500 : 50;
    let sampledAt = 0;
    let level = 0;
    let side = 1;
    let shown = -1;
    const step = (now: number) => {
      const heard = loudness(current);
      level = heard > level ? heard : level + (heard - level) * 0.22;
      if (now - sampledAt >= every) {
        sampledAt = now;
        side = -side;
        plucks.unshift(level * side);
        plucks.length = Math.min(plucks.length, crossings + 1);
      }
      line.current?.setAttribute(
        "d",
        thread(plucks, still ? 0 : (now - sampledAt) / every),
      );
      const passed = Math.floor((performance.now() - current.startedAt) / 1000);
      if (passed !== shown) {
        shown = passed;
        setSeconds(passed);
      }
      current.frame = requestAnimationFrame(step);
    };
    current.frame = requestAnimationFrame(step);
  };

  const close = (current: Session) => {
    cancelAnimationFrame(current.frame);
    for (const track of current.stream?.getTracks() ?? []) {
      if (current.ended) track.removeEventListener("ended", current.ended);
      track.stop();
    }
    void current.context?.close().catch(() => {});
  };

  const end = (reason: VoicePillStop["reason"]) => {
    const current = session.current;
    if (!current) return;
    session.current = undefined;
    // The host hears first, so a recorder can finish before the sound stops.
    if (current.stream)
      onStop?.({
        reason,
        duration: Math.round(performance.now() - current.startedAt),
      });
    close(current);
    setPull(0);
    setStage("idle");
    setNote(reason === "cancelled" ? cancelledLabel : "");
  };

  const begin = () => {
    if (session.current || disabled) return;
    clearTimeout(failTimer.current);
    const current: Session = { startedAt: 0, frame: 0 };
    session.current = current;
    setSeconds(0);
    setPull(0);
    setNote("");
    setStage("opening");
    // Made in the press itself: browsers keep sound shut until a gesture.
    if (typeof AudioContext === "function")
      current.context = new AudioContext();
    new Promise<MediaStream>((resolve) => resolve(openStream())).then(
      (stream) => {
        current.stream = stream;
        // Let go while permission was being asked: shut it again, unheard.
        if (session.current !== current) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        if (current.context) {
          current.analyser = current.context.createAnalyser();
          current.analyser.fftSize = 512;
          current.samples = new Uint8Array(current.analyser.fftSize);
          current.context
            .createMediaStreamSource(stream)
            .connect(current.analyser);
          void current.context.resume().catch(() => {});
        }
        current.startedAt = performance.now();
        current.ended = () => {
          if (session.current === current) end("interrupted");
        };
        for (const track of stream.getTracks())
          track.addEventListener("ended", current.ended);
        setStage("listening");
        draw(current);
        onStart?.(stream);
      },
      (error: unknown) => {
        void current.context?.close().catch(() => {});
        if (session.current !== current) return;
        session.current = undefined;
        setStage("failed");
        failTimer.current = setTimeout(() => setStage("idle"), failedFor);
        onFailed?.(error);
      },
    );
  };

  const interrupt = React.useEffectEvent(() => end("interrupted"));
  React.useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) interrupt();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  React.useEffect(() => {
    if (disabled) interrupt();
  }, [disabled]);
  const leave = React.useEffectEvent(() => {
    clearTimeout(failTimer.current);
    end("interrupted");
  });
  React.useEffect(() => () => leave(), []);

  const release = (event: React.PointerEvent, completed: boolean) => {
    const current = press.current;
    if (!current || current.id !== event.pointerId) return;
    press.current = undefined;
    setPull(0);
    if (!session.current) return;
    if (!completed) return end("cancelled");
    const held = event.timeStamp - current.at >= holdAfter;
    if (!current.started) end("finished");
    else if (mode === "hold" || (mode === "auto" && held)) end("finished");
  };

  const open = stage !== "idle";
  const live = stage === "opening" || stage === "listening";

  return (
    <span className="relative inline-flex">
      <button
        {...props}
        type="button"
        data-slot="voice-pill"
        data-state={stage}
        disabled={disabled || !ready}
        aria-label={label}
        aria-pressed={live}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary || press.current) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          press.current = {
            id: event.pointerId,
            x: event.clientX,
            // Event times, not the clock: opening sound can stall the page.
            at: event.timeStamp,
            started: !session.current,
          };
          begin();
        }}
        onPointerMove={(event) => {
          const current = press.current;
          if (current?.id !== event.pointerId || !session.current) return;
          if (!current.started) return;
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          const away = (current.x - event.clientX) * (rtl ? -1 : 1);
          if (away >= cancelAt) {
            press.current = undefined;
            end("cancelled");
          } else setPull(Math.max(0, away - 4) / (cancelAt - 4));
        }}
        onPointerUp={(event) => {
          // Safari leaves a clicked button unfocused, and Escape needs focus.
          event.currentTarget.focus({ preventScroll: true });
          release(event, true);
        }}
        onPointerCancel={(event) => release(event, false)}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          // Keys and assistive technology click without a pointer.
          if (event.detail !== 0) return;
          if (session.current) end("finished");
          else begin();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key !== "Escape" || !session.current) return;
          event.preventDefault();
          event.stopPropagation();
          end("cancelled");
        }}
        className={cn(
          "group/voice-pill relative isolate grid shrink-0 cursor-pointer touch-none place-items-center rounded-full border-0 bg-transparent text-accent-foreground outline-hidden select-none after:absolute after:-inset-1 disabled:pointer-events-none disabled:opacity-50",
          open && "z-10",
          sizes[size],
          className,
        )}
      >
        <span
          aria-hidden="true"
          data-slot="voice-pill-capsule"
          className={cn(
            "absolute inset-y-0 end-0 -z-10 max-w-none! rounded-full border border-input bg-accent transition-[width,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/voice-pill:border-[var(--oc-border-strong)] group-focus-visible/voice-pill:outline-2 group-focus-visible/voice-pill:outline-offset-2 group-focus-visible/voice-pill:outline-ring motion-reduce:transition-none",
            open ? "w-[calc(100%+min(8.5rem,42vw))]" : "w-full",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 end-full flex w-[min(8.5rem,42vw)] max-w-none! items-center whitespace-nowrap justify-end gap-2.5 ps-3 pe-2 transition-opacity duration-200 motion-reduce:transition-none",
            open ? "opacity-100 delay-75" : "opacity-0",
          )}
        >
          {stage === "failed" ? (
            <span className="text-xs whitespace-nowrap text-destructive">
              {failedLabel}
            </span>
          ) : (
            <>
              <span
                className="flex min-w-0 items-center justify-end gap-2.5"
                style={{
                  opacity: Math.max(0, 1 - pull * 2.2),
                  translate: `${round(pull * -10)}px`,
                }}
              >
                <span className="numeric text-[0.6875rem] text-foreground">
                  {clock(seconds)}
                </span>
                <svg
                  viewBox={`0 0 ${threadWidth} ${threadHeight}`}
                  preserveAspectRatio="xMaxYMid slice"
                  style={{ width: threadWidth, height: threadHeight }}
                  className="min-w-0 fill-none stroke-presence stroke-[1.5] [mask-image:linear-gradient(to_right,transparent,black_35%)] rtl:-scale-x-100"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path ref={line} d={silent} />
                </svg>
              </span>
              <span
                className="absolute inset-0 grid place-items-center text-xs text-foreground"
                style={{ opacity: Math.max(0, pull * 2 - 0.8) }}
              >
                {cancelLabel}
              </span>
            </>
          )}
        </span>
        <span
          className={cn(
            "grid size-full scale-100 place-items-center rounded-full transition-[scale,background-color,color] duration-200 group-active/voice-pill:scale-90 motion-reduce:transition-none motion-reduce:group-active/voice-pill:scale-100",
            live && "scale-[0.8] bg-presence text-presence-foreground",
          )}
        >
          {live ? (
            <span
              aria-hidden="true"
              className={cn(
                "size-[32%] rounded-[2px] bg-current",
                stage === "opening" && "rounded-full opacity-60",
              )}
            />
          ) : stage === "failed" ? (
            <MicOff aria-hidden="true" className="text-destructive" />
          ) : (
            <Mic aria-hidden="true" />
          )}
        </span>
      </button>
      <span role="status" className="sr-only">
        {stage === "opening"
          ? openingLabel
          : stage === "listening"
            ? listeningLabel
            : stage === "failed"
              ? failedLabel
              : note}
      </span>
    </span>
  );
}

export { VoicePill, type VoicePillProps, type VoicePillStop };
