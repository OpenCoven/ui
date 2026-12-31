import {
  ArrowUp,
  CircleStop,
  ChevronDown,
} from "@opencoven/ui/components/icon-provider";

import { Button } from "@opencoven/ui/components/ui/button";
import { cn } from "@opencoven/ui/lib/utils";

type SendControlProps = {
  running?: boolean;
  disabled?: boolean;
  density?: "default" | "compact";
  onSend?: () => void;
  onStop?: () => void;
  onOpenOptions?: () => void;
  className?: string;
};

function SendControl({
  running = false,
  disabled = false,
  density = "default",
  onSend,
  onStop,
  onOpenOptions,
  className,
}: SendControlProps) {
  if (running) {
    return (
      <Button
        type="button"
        variant="destructive"
        density={density}
        disabled={disabled}
        onClick={onStop}
        className={cn("min-w-24", className)}
      >
        <CircleStop />
        Stop run
      </Button>
    );
  }

  return (
    <div
      data-slot="send-control"
      className={cn(
        "inline-flex rounded-md bg-primary text-primary-foreground",
        className,
      )}
    >
      <Button
        type="button"
        variant="primary"
        density={density}
        disabled={disabled}
        onClick={onSend}
        className={cn(
          "focus-visible:relative focus-visible:z-10",
          onOpenOptions && "rounded-e-none",
        )}
      >
        Send
        <ArrowUp />
      </Button>
      {onOpenOptions ? (
        <Button
          type="button"
          variant="primary"
          density={density}
          size="icon"
          disabled={disabled}
          aria-label="Send options"
          onClick={onOpenOptions}
          className="rounded-s-none border-s border-s-primary-foreground/25 focus-visible:relative focus-visible:z-10"
        >
          <ChevronDown />
        </Button>
      ) : null}
    </div>
  );
}

export { SendControl, type SendControlProps };
