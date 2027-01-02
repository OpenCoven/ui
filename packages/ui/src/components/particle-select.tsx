"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { useEffect, useRef, type ReactNode } from "react";

import { Check, ChevronDown } from "@opencoven/ui/components/icon-provider";
import { particleBurst } from "@opencoven/ui/lib/particle-burst";
import { cn } from "@opencoven/ui/lib/utils";

type ParticleSelectItem = {
  value: string;
  label: string;
  /** A second, quieter line of detail on the same row. */
  detail?: ReactNode;
  disabled?: boolean;
};

type ParticleSelectProps = {
  items: ReadonlyArray<ParticleSelectItem>;
  /** Muted text before the value. It also names the select. */
  label: string;
  /** Hides the label from sight while keeping it as the name. */
  hideLabel?: boolean;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  /** Submits the value with a form. */
  name?: string;
  disabled?: boolean;
  side?: "bottom" | "top";
  /** Turn the particles off. The select works the same without them. */
  particles?: boolean;
  /** Side of one square, in CSS pixels. */
  particleSize?: number;
  /** From 0 to 1: how far the cloud billows on the way. */
  spread?: number;
  className?: string;
};

const overhang = 16;

function ParticleSelect({
  items,
  label,
  hideLabel = false,
  value,
  defaultValue,
  onValueChange,
  onOpenChange,
  placeholder = "Select",
  name,
  disabled = false,
  side = "bottom",
  particles = true,
  particleSize = 3,
  spread = 0.5,
  className,
}: ParticleSelectProps) {
  const menuCanvas = useRef<HTMLCanvasElement>(null);
  const valueCanvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef<() => void>(() => {});

  useEffect(() => () => stop.current(), []);

  const play = (
    canvas: HTMLCanvasElement | null,
    options: Parameters<typeof particleBurst>[1],
  ) => {
    stop.current();
    stop.current =
      particles && canvas
        ? particleBurst(canvas, { size: particleSize, spread, ...options })
        : () => {};
  };

  return (
    <SelectPrimitive.Root
      items={items.map((item) => ({ value: item.value, label: item.label }))}
      value={value}
      defaultValue={defaultValue}
      name={name}
      disabled={disabled}
      onValueChange={(next) => {
        if (typeof next !== "string") return;
        onValueChange?.(next);
        // The new value gathers out of the surrounding squares.
        play(valueCanvas.current, { duration: 420 });
      }}
      onOpenChange={(open) => {
        onOpenChange?.(open);
        if (!open) return;
        // The popup is positioned a frame after it opens.
        requestAnimationFrame(() => {
          const canvas = menuCanvas.current;
          if (!canvas) return;
          const box = canvas.getBoundingClientRect();
          play(canvas, {
            inset: overhang,
            origin: {
              x: box.width / 2,
              y: side === "bottom" ? overhang : box.height - overhang,
            },
          });
        });
      }}
    >
      <SelectPrimitive.Trigger
        data-slot="particle-select"
        aria-label={label}
        className={cn(
          "relative inline-flex h-9 w-56 max-w-full min-w-0 items-center gap-2 rounded-[var(--radius-control,var(--radius-2))] border border-input bg-card px-3 text-sm text-card-foreground shadow-[var(--elevation-1)] transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-disabled:pointer-events-none data-disabled:opacity-50 data-popup-open:bg-muted motion-reduce:transition-none",
          className,
        )}
      >
        {hideLabel ? null : (
          <span aria-hidden="true" className="shrink-0 text-muted-foreground">
            {label}
          </span>
        )}
        <SelectPrimitive.Value
          data-slot="particle-select-value"
          placeholder={placeholder}
          className="min-w-0 flex-1 truncate text-start font-medium data-placeholder:font-normal data-placeholder:text-muted-foreground"
        />
        <SelectPrimitive.Icon className="shrink-0 text-muted-foreground transition-transform data-popup-open:rotate-180 motion-reduce:transition-none">
          <ChevronDown aria-hidden="true" className="size-4" />
        </SelectPrimitive.Icon>
        {particles ? (
          <canvas
            ref={valueCanvas}
            aria-hidden="true"
            data-slot="particle-select-value-canvas"
            className="pointer-events-none absolute inset-0 size-full text-presence"
          />
        ) : null}
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          side={side}
          sideOffset={6}
          align="start"
          alignItemWithTrigger={false}
          className="isolate z-50 outline-hidden"
        >
          <SelectPrimitive.Popup
            data-slot="particle-select-popup"
            className={cn(
              "max-h-[min(20rem,var(--available-height))] min-w-[var(--anchor-width)] overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-[var(--elevation-2)] outline-hidden transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
              // The surface waits a beat so the squares arrive first.
              particles && "delay-150 data-ending-style:delay-0",
            )}
          >
            <SelectPrimitive.List>
              {items.map((item) => (
                <SelectPrimitive.Item
                  key={item.value}
                  value={item.value}
                  disabled={item.disabled}
                  data-slot="particle-select-item"
                  className="grid cursor-default grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted data-highlighted:text-foreground"
                >
                  <SelectPrimitive.ItemText className="truncate">
                    {item.label}
                  </SelectPrimitive.ItemText>
                  <span className="numeric text-[0.6875rem] text-muted-foreground">
                    {item.detail}
                  </span>
                  <SelectPrimitive.ItemIndicator className="col-start-3 text-presence">
                    <Check aria-hidden="true" className="size-4" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
          {particles ? (
            <canvas
              ref={menuCanvas}
              aria-hidden="true"
              data-slot="particle-select-menu-canvas"
              className="pointer-events-none absolute -inset-4 size-[calc(100%+2rem)] text-muted-foreground"
            />
          ) : null}
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export { ParticleSelect, type ParticleSelectItem, type ParticleSelectProps };
