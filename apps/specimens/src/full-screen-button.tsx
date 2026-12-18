import { Button } from "@opencoven/ui";
import { Maximize2, Minimize2 } from "lucide-react";

function FullScreenButton({
  title,
  active,
  onToggle,
  className,
}: {
  title: string;
  active: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const label = active ? "Exit full screen" : `View ${title} in full screen`;
  return (
    <Button
      variant="ghost"
      className={className}
      data-slot="full-screen-button"
      aria-label={label}
      title={active ? "Exit full screen (Esc)" : "Full screen"}
      onClick={onToggle}
    >
      {active ? <Minimize2 /> : <Maximize2 />}
    </Button>
  );
}

export { FullScreenButton };
