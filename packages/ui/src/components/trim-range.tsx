"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Slider } from "@base-ui/react/slider";
import { Pause, Play, Scissors } from "lucide-react";
import * as React from "react";

import { Button } from "@opencoven/ui/components/ui/button";
import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

/** Where the kept part starts and ends, in seconds. */
type TrimRangeValue = readonly [start: number, end: number];

type TrimRangeProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange" | "role" | "aria-label"
> & {
  /** What is being trimmed. */
  label: string;
  value: TrimRangeValue;
  onValueChange: (value: TrimRangeValue) => void;
  /** Called when a handle is let go, or after each key press. */
  onValueCommitted?: (value: TrimRangeValue) => void;
  /** Decoded sound. Draws the waveform and lets the kept part be played. */
  audio?: AudioBuffer;
  /** Loudness from 0 to 1 along the recording, when there is no `audio`. */
  peaks?: readonly number[];
  /** Seconds in the recording, when there is no `audio`. */
  duration?: number;
  /** The shortest part that can be kept, in seconds. */
  minLength?: number;
  step?: number;
  disabled?: boolean;
  startLabel?: string;
  endLabel?: string;
  playLabel?: string;
  pauseLabel?: string;
  /** Words for the length kept, such as "Keeps 4.2 s". */
  formatLength?: (seconds: number) => string;
};

const barCount = 96;
const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));
const percent = (share: number) => `${Math.round(share * 1e5) / 1e3}%`;

function clock(seconds: number, digits: number) {
  const whole = Number(seconds.toFixed(digits));
  const rest = (whole % 60).toFixed(digits);
  return `${Math.floor(whole / 60)}:${rest.padStart(digits ? digits + 3 : 2, "0")}`;
}

/** The loudest moment in each bar, against the loudest of all. */
function levels(samples: ArrayLike<number>) {
  const bars = Array.from({ length: barCount }, (_, bar) => {
    const from = Math.floor((bar * samples.length) / barCount);
    const to = Math.max(
      from + 1,
      Math.floor(((bar + 1) * samples.length) / barCount),
    );
    let loudest = 0;
    for (let index = from; index < to; index += 1)
      loudest = Math.max(loudest, Math.abs(samples[index] ?? 0));
    return loudest;
  });
  const most = Math.max(0.001, ...bars);
  return bars.map((bar) => bar / most);
}

/** One end of the kept part: half a moon, facing out. */
function Grip({ end = false }: { end?: boolean }) {
  return (
    <span
      className={cn(
        "absolute inset-y-0 grid w-6 cursor-ew-resize",
        end ? "left-1/2" : "right-1/2 justify-items-end",
      )}
    >
      <span
        className={cn(
          "grid h-full w-4 place-items-center bg-presence transition-[width] duration-150 group-hover/grip:w-5 group-focus-within/grip:w-5 group-data-dragging/grip:w-5 motion-reduce:transition-none forced-colors:bg-[Highlight]",
          end ? "rounded-e-full" : "rounded-s-full",
        )}
      >
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className={cn(
            "size-3 fill-presence-foreground",
            !end && "-scale-x-100",
          )}
        >
          <path d="M3 0.5a5.5 5.5 0 0 1 0 11a7.5 7.5 0 0 0 0-11Z" />
        </svg>
      </span>
    </span>
  );
}

function TrimRange({
  label,
  value,
  onValueChange,
  onValueCommitted,
  audio,
  peaks,
  duration = 0,
  minLength = 0.5,
  step = 0.1,
  disabled = false,
  startLabel = "Start",
  endLabel = "End",
  playLabel = "Play the kept part",
  pauseLabel = "Pause",
  formatLength,
  className,
  ...props
}: TrimRangeProps) {
  const ready = useHydrated();
  const inert = disabled || !ready;
  const total = Math.max(audio?.duration ?? duration, step);
  const shortest = clamp(minLength, step, total);
  const digits = Math.min(3, String(step).split(".")[1]?.length ?? 0);
  const start = clamp(value[0], 0, total - shortest);
  const end = clamp(value[1], start + shortest, total);

  const samples = React.useMemo(
    () =>
      audio ? levels(audio.getChannelData(0)) : peaks ? levels(peaks) : [],
    [audio, peaks],
  );
  const wave = samples
    .map((level, bar) => {
      const reach = 2 + level * 44;
      return `M${bar + 0.5} ${(50 - reach).toFixed(1)}V${(50 + reach).toFixed(1)}`;
    })
    .join("");

  const [playing, setPlaying] = React.useState(false);
  const [holding, setHolding] = React.useState(false);
  const playhead = React.useRef<HTMLSpanElement>(null);
  const context = React.useRef<AudioContext>(undefined);
  const stopSound = React.useRef<() => void>(undefined);
  const hold = React.useRef<{
    id: number;
    x: number;
    from: TrimRangeValue;
    now: TrimRangeValue;
    width: number;
    moved: boolean;
  }>(undefined);

  const stop = React.useCallback(() => {
    stopSound.current?.();
    stopSound.current = undefined;
    setPlaying(false);
  }, []);
  React.useEffect(
    () => () => {
      stopSound.current?.();
      void context.current?.close().catch(() => {});
      context.current = undefined;
    },
    [audio],
  );

  const preview = () => {
    if (!audio) return;
    if (playing) return stop();
    const sound = (context.current ??= new AudioContext());
    void sound.resume().catch(() => {});
    const source = sound.createBufferSource();
    const volume = sound.createGain();
    source.buffer = audio;
    source.connect(volume).connect(sound.destination);
    const began = sound.currentTime;
    const length = end - start;
    // A cut in the middle of a wave clicks; a few milliseconds of fade do not.
    const fade = Math.min(length / 2, 0.008);
    volume.gain.setValueAtTime(0, began);
    volume.gain.linearRampToValueAtTime(1, began + fade);
    volume.gain.setValueAtTime(1, began + length - fade);
    volume.gain.linearRampToValueAtTime(0, began + length);
    source.start(began, start, length);
    let frame = 0;
    const follow = () => {
      const at = clamp(start + sound.currentTime - began, start, end);
      if (playhead.current) playhead.current.style.left = percent(at / total);
      frame = requestAnimationFrame(follow);
    };
    follow();
    source.onended = stop;
    stopSound.current = () => {
      cancelAnimationFrame(frame);
      source.onended = null;
      source.stop();
      source.disconnect();
      volume.disconnect();
    };
    setPlaying(true);
  };

  const change = (next: TrimRangeValue) => {
    stop();
    onValueChange(next);
  };
  const snap = (seconds: number) =>
    Number((Math.round(seconds / step) * step).toFixed(6));

  const letGo = (event: React.PointerEvent, completed: boolean) => {
    const current = hold.current;
    if (current?.id !== event.pointerId) return;
    hold.current = undefined;
    setHolding(false);
    if (current.moved) return onValueCommitted?.(current.now);
    if (!completed) return;
    // A press without a drag brings the nearer end here, as it does outside.
    const bed = event.currentTarget.parentElement!.getBoundingClientRect();
    const at = snap(((event.clientX - bed.left) / bed.width) * total);
    const next: TrimRangeValue =
      at - start < end - at
        ? [Math.min(at, snap(end - shortest)), end]
        : [start, Math.max(at, snap(start + shortest))];
    if (next[0] === start && next[1] === end) return;
    change(next);
    onValueCommitted?.(next);
  };

  const kept = end - start;
  const strand = "h-px flex-1 bg-[var(--oc-border-strong)]";

  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      data-slot="trim-range"
      data-state={playing ? "playing" : "still"}
      className={cn(
        "grid w-full max-w-md gap-3 rounded-[var(--radius-3)] border border-border bg-card p-3 text-card-foreground",
        disabled && "opacity-50",
        className,
      )}
    >
      <div className="flex min-h-8 items-center gap-3">
        {audio ? (
          <Button
            variant="secondary"
            size="icon"
            className="rounded-full"
            disabled={inert}
            aria-label={playing ? pauseLabel : playLabel}
            onClick={preview}
          >
            {playing ? (
              <Pause aria-hidden="true" className="fill-current" />
            ) : (
              <Play
                aria-hidden="true"
                className="translate-x-px fill-current"
              />
            )}
          </Button>
        ) : null}
        <span className="numeric flex min-w-0 flex-1 items-center gap-2 text-xs">
          <span>{clock(start, digits)}</span>
          <span aria-hidden="true" className={cn(strand, "max-w-8")} />
          <span>{clock(end, digits)}</span>
        </span>
        <span className="numeric inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Scissors aria-hidden="true" className="size-3.5" />
          {formatLength?.(kept) ?? `${kept.toFixed(digits)} s`}
        </span>
      </div>
      {/* Sound runs left to right in every language. */}
      <DirectionProvider direction="ltr">
        <Slider.Root
          dir="ltr"
          value={[start, end]}
          onValueChange={(next) => change([next[0]!, next[1]!])}
          onValueCommitted={(next) => onValueCommitted?.([next[0]!, next[1]!])}
          min={0}
          max={total}
          step={step}
          largeStep={step * 10}
          minStepsBetweenValues={Math.round(shortest / step)}
          thumbCollisionBehavior="none"
          disabled={inert}
          className="rounded-[calc(var(--radius-3)-4px)] bg-muted px-6 py-2"
        >
          <div className="relative h-16">
            <svg
              viewBox={`0 0 ${barCount} 100`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 size-full fill-none stroke-2 [&_path]:[vector-effect:non-scaling-stroke]"
              strokeLinecap="round"
            >
              {/* Cut away, the thread still runs on. */}
              <path
                d={`M0 50H${barCount}`}
                className="stroke-[var(--oc-border-strong)] stroke-1"
              />
              <path d={wave} className="stroke-muted-foreground/45" />
            </svg>
            <span
              aria-hidden="true"
              data-slot="trim-range-kept"
              className={cn(
                "pointer-events-none absolute inset-y-0 border-y-2 border-presence bg-presence/12 transition-colors motion-reduce:transition-none",
                holding && "bg-presence/22",
              )}
              style={{
                left: percent(start / total),
                width: percent(kept / total),
              }}
            />
            <svg
              viewBox={`0 0 ${barCount} 100`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 size-full fill-none stroke-presence stroke-2 [&_path]:[vector-effect:non-scaling-stroke]"
              strokeLinecap="round"
              style={{
                clipPath: `inset(0 ${percent(1 - end / total)} 0 ${percent(start / total)})`,
              }}
            >
              <path d={wave} />
            </svg>
            <Slider.Control className="absolute inset-0 cursor-pointer touch-pan-y data-disabled:cursor-default">
              <Slider.Track className="h-full">
                {[startLabel, endLabel].map((name, index) => (
                  <Slider.Thumb
                    key={index}
                    index={index}
                    getAriaLabel={() => name}
                    getAriaValueText={(_, seconds) => clock(seconds, digits)}
                    className="group/grip h-full w-0 outline-none has-focus-visible:[&>span>span]:outline-2 has-focus-visible:[&>span>span]:outline-offset-2 has-focus-visible:[&>span>span]:outline-ring"
                  >
                    <Grip end={index === 1} />
                  </Slider.Thumb>
                ))}
              </Slider.Track>
            </Slider.Control>
            {/* Between the grips: slides the kept part along. */}
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-y-0 touch-pan-y",
                inert
                  ? "pointer-events-none"
                  : holding
                    ? "cursor-grabbing"
                    : "cursor-grab",
              )}
              style={{
                left: percent(start / total),
                width: percent(kept / total),
              }}
              onPointerDown={(event) => {
                if (event.button !== 0 || !event.isPrimary) return;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                hold.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  from: [start, end],
                  now: [start, end],
                  width:
                    event.currentTarget.parentElement!.getBoundingClientRect()
                      .width,
                  moved: false,
                };
                setHolding(true);
              }}
              onPointerMove={(event) => {
                const current = hold.current;
                if (current?.id !== event.pointerId) return;
                const across = event.clientX - current.x;
                if (!current.moved && Math.abs(across) < 3) return;
                current.moved = true;
                const by = clamp(
                  snap((across / current.width) * total),
                  -current.from[0],
                  total - current.from[1],
                );
                const next: TrimRangeValue = [
                  Number((current.from[0] + by).toFixed(6)),
                  Number((current.from[1] + by).toFixed(6)),
                ];
                if (next[0] === current.now[0]) return;
                current.now = next;
                change(next);
              }}
              onPointerUp={(event) => letGo(event, true)}
              onPointerCancel={(event) => letGo(event, false)}
            />
            <span
              ref={playhead}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground",
                !playing && "hidden",
              )}
            />
          </div>
        </Slider.Root>
      </DirectionProvider>
    </div>
  );
}

export { TrimRange, type TrimRangeProps, type TrimRangeValue };
