"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";

import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type SegmentOption<Value extends string> = {
  value: Value;
  label: ReactNode;
  accessibleLabel?: string;
  title?: string;
  disabled?: boolean;
};

type SegmentedControlProps<Value extends string> = {
  "data-slot"?: string;
  className?: string;
  "aria-label": string;
  options: readonly SegmentOption<Value>[];
  value: NoInfer<Value> | null;
  onValueChange: (value: Value) => void;
  density?: "default" | "compact";
  equalWidth?: boolean;
  disabled?: boolean;
};

const groupClasses =
  "inline-flex w-fit min-w-0 max-w-full flex-wrap items-center gap-0.5 rounded-[var(--radius-control,var(--radius-2))] border border-border bg-[var(--surface-well,var(--card))] p-0.5 shadow-[var(--elevation-inset,0_0_transparent)]";

function segmentClasses(
  density: SegmentedControlProps<string>["density"],
  equalWidth?: boolean,
) {
  return cn(
    "inline-flex items-center justify-center gap-1 whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0 rounded-sm border border-transparent font-medium text-muted-foreground outline-hidden transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-selected:border-border data-selected:bg-[var(--surface-raised,var(--background))] data-selected:font-semibold data-selected:text-foreground data-selected:shadow-[var(--elevation-1)] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none pointer-coarse:min-h-11 pointer-coarse:min-w-11",
    density === "compact" ? "min-h-7 px-2 text-xs" : "min-h-8 px-2.5 text-sm",
    equalWidth && "min-w-12 flex-1",
  );
}

function SegmentedControl<Value extends string>({
  options,
  value,
  onValueChange,
  density = "default",
  equalWidth,
  disabled,
  className,
  ...props
}: SegmentedControlProps<Value>) {
  const ready = useHydrated();
  return (
    <ToggleGroup<Value>
      data-slot="segmented-control"
      {...props}
      data-density={density}
      className={cn(groupClasses, className)}
      value={value === null ? [] : [value]}
      onValueChange={([next]) => {
        if (next !== undefined) onValueChange(next);
      }}
      disabled={disabled || !ready}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          data-selected={value === option.value ? "" : undefined}
          type="button"
          value={option.value}
          disabled={option.disabled}
          aria-label={option.accessibleLabel}
          title={option.title}
          data-slot="segment"
          className={segmentClasses(density, equalWidth)}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

type SegmentedRadioGroupProps<Value extends string> =
  SegmentedControlProps<Value> & {
    name?: string;
    required?: boolean;
  };

function SegmentedRadioGroup<Value extends string>({
  options,
  value,
  onValueChange,
  density = "default",
  equalWidth,
  disabled,
  className,
  ...props
}: SegmentedRadioGroupProps<Value>) {
  const ready = useHydrated();
  return (
    <RadioGroup<Value | null>
      data-slot="segmented-radio-group"
      {...props}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
      disabled={disabled || !ready}
      className={cn(groupClasses, className)}
      data-density={density}
      onKeyDown={(event) => {
        // Base UI handles arrow navigation. Home and End select the enabled extremes.
        if (event.key !== "Home" && event.key !== "End") return;
        const radios = event.currentTarget.querySelectorAll<HTMLButtonElement>(
          'button[role="radio"]:enabled:not([aria-disabled="true"])',
        );
        const target = radios[event.key === "Home" ? 0 : radios.length - 1];
        if (!target) return;
        event.preventDefault();
        target.focus();
        target.click();
      }}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          nativeButton
          render={<button type="button" />}
          title={option.title}
          aria-label={option.accessibleLabel}
          data-slot="radio-segment"
          data-selected={value === option.value ? "" : undefined}
          className={cn(
            segmentClasses(density, equalWidth),
            "max-w-full whitespace-normal wrap-anywhere",
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

export {
  SegmentedControl,
  SegmentedRadioGroup,
  type SegmentedControlProps,
  type SegmentedRadioGroupProps,
  type SegmentOption,
};
