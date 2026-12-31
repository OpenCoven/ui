"use client";

import {
  useRef,
  useState,
  type ComponentPropsWithRef,
  type DragEvent,
  type ReactNode,
} from "react";

import { useHydrated } from "@opencoven/ui/lib/use-hydrated";
import { cn } from "@opencoven/ui/lib/utils";

type DropzoneProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "children" | "value" | "defaultValue" | "hidden" | "onChange"
> & {
  /** Names the file input for assistive technology. */
  label: string;
  /** A line under the drawing, such as "or click to choose". */
  caption?: ReactNode;
  /** Called with the files that were dropped or chosen. */
  onFiles: (files: File[]) => void;
  /** Overall progress from 0 to 1, shown as ten cells. Left out, none show. */
  progress?: number;
  /** Replaces the drawing. */
  children?: ReactNode;
};

const cells = Array.from({ length: 10 }, (_, index) => index);

function Dropzone({
  label,
  caption,
  onFiles,
  progress,
  children,
  className,
  disabled,
  multiple,
  ...inputProps
}: DropzoneProps) {
  const ready = useHydrated();
  const unavailable = disabled || !ready;
  // Entering a child fires another dragenter, so depth is counted.
  const depth = useRef(0);
  const [dragging, setDragging] = useState(false);

  const filled =
    progress === undefined
      ? 0
      : Math.round(
          Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0)) *
            cells.length,
        );

  function settle() {
    depth.current = 0;
    setDragging(false);
  }

  function take(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  }

  const hover = (event: DragEvent<HTMLLabelElement>) => {
    if (unavailable) return;
    // Without this the browser opens the file instead of handing it over.
    event.preventDefault();
  };

  return (
    <label
      data-slot="dropzone"
      data-dragging={dragging ? "" : undefined}
      data-disabled={unavailable ? "" : undefined}
      onDragEnter={(event) => {
        hover(event);
        if (unavailable) return;
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={hover}
      onDragLeave={() => {
        if (unavailable) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        hover(event);
        if (unavailable) return;
        settle();
        take(event.dataTransfer.files);
      }}
      className={cn(
        "relative grid min-h-36 w-full cursor-pointer place-items-center gap-2 rounded-md border border-dashed border-muted-foreground/50 px-4 py-6 text-muted-foreground transition-colors duration-200 hover:border-muted-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring motion-reduce:transition-none data-dragging:border-presence data-dragging:bg-presence/5 data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
    >
      {progress !== undefined ? (
        <span
          aria-hidden="true"
          data-slot="dropzone-cells"
          className="absolute end-3 top-3 flex gap-[3px]"
        >
          {cells.map((cell) => (
            <span
              key={cell}
              data-filled={cell < filled ? "" : undefined}
              className="size-2 rounded-[1px] border border-border transition-colors duration-200 motion-reduce:transition-none data-filled:border-foreground data-filled:bg-foreground"
            />
          ))}
        </span>
      ) : null}

      {children ?? (
        <svg
          aria-hidden="true"
          data-slot="dropzone-drawing"
          viewBox="0 0 120 70"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            "h-auto w-28 transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none",
            dragging ? "-translate-y-1 opacity-100" : "opacity-70",
          )}
        >
          {/* The house, its arched door, and the shelves the files go to. */}
          <path d="M18 62h84" />
          <path d="M34 62V30L60 8l26 22v32" />
          <path d="M47 62V47c0-6 6-10 13-13c7 3 13 7 13 13v15" />
          <path d="M52 47h16M52 52h16M52 57h16" strokeDasharray="2 3" />
          <path d="M60 15v11M56.5 22.5l3.5 3.5 3.5-3.5" />
        </svg>
      )}

      {caption ? (
        <span data-slot="dropzone-caption" className="text-xs">
          {caption}
        </span>
      ) : null}

      <input
        tabIndex={0}
        {...inputProps}
        type="file"
        multiple={multiple}
        aria-label={label}
        className="sr-only"
        disabled={unavailable}
        onChange={(event) => {
          take(event.currentTarget.files);
          // Lets the same file be chosen again after it is removed.
          event.currentTarget.value = "";
        }}
      />
    </label>
  );
}

export { Dropzone, type DropzoneProps };
