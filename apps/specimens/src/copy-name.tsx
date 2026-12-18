import { Button } from "@opencoven/ui";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** A registry item's name with a one-press copy, for the preview toolbar. */
function CopyName({ name }: { name: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timeout = window.setTimeout(() => setState("idle"), 2500);
    return () => window.clearTimeout(timeout);
  }, [state]);

  return (
    <span className="specimen-name">
      <code className="numeric">{name}</code>
      <Button
        variant="ghost"
        size="icon"
        density="compact"
        aria-label={`Copy the name ${name}`}
        title="Copy name"
        onClick={() => {
          navigator.clipboard.writeText(name).then(
            () => setState("copied"),
            () => setState("failed"),
          );
        }}
      >
        {state === "copied" ? <Check /> : <Copy />}
      </Button>
      <span className="sr-only" role="status">
        {state === "copied"
          ? "Copied to clipboard."
          : state === "failed"
            ? "Could not copy. Select the name and copy it manually."
            : ""}
      </span>
    </span>
  );
}

export { CopyName };
