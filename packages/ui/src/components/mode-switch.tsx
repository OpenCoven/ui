"use client";

import { SegmentedControl } from "@opencoven/ui/components/ui/segmented-control";

import { cn } from "@opencoven/ui/lib/utils";

const MODES = ["chat", "do", "plan"] as const;
const options = MODES.map((value) => ({ value, label: value }));
type ComposerMode = (typeof MODES)[number];

type ModeSwitchProps = {
  value: ComposerMode;
  onValueChange: (value: ComposerMode) => void;
  density?: "default" | "compact";
  disabled?: boolean;
  className?: string;
};

function ModeSwitch({
  value,
  onValueChange,
  density = "default",
  disabled = false,
  className,
}: ModeSwitchProps) {
  return (
    <SegmentedControl
      data-slot="mode-switch"
      aria-label="Composer mode"
      options={options}
      value={value}
      onValueChange={onValueChange}
      density={density}
      disabled={disabled}
      className={cn("capitalize", className)}
    />
  );
}

export { ModeSwitch, type ComposerMode, type ModeSwitchProps };
