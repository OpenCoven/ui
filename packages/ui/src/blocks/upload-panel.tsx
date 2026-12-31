"use client";

import { CloudUpload, X } from "lucide-react";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";

import { Dropzone } from "@opencoven/ui/components/dropzone";
import { FilePickerButton } from "@opencoven/ui/components/file-picker-button";
import { Button } from "@opencoven/ui/components/ui/button";
import { Progress } from "@opencoven/ui/components/ui/progress";
import { cn } from "@opencoven/ui/lib/utils";

type UploadPanelFileState = "running" | "stored" | "refused";

type UploadPanelFile = {
  id: string;
  name: string;
  /** Facts about the file: size, type, fingerprint, destination. */
  evidence?: ReadonlyArray<{ label: string; value: ReactNode }>;
  state: UploadPanelFileState;
  /** What the state means here, such as "Stored · verified". */
  status: string;
  /** From 0 to 100. Shown as a bar while the file is running. */
  progress?: number;
};

type UploadPanelProps = Omit<
  ComponentPropsWithoutRef<"section">,
  "title" | "children"
> & {
  title: ReactNode;
  /** The limits, such as "≤ 50 MB each · any type". */
  constraints?: string;
  /** What is happening now. Announced when it changes. */
  headline: string;
  /** One line under the headline. */
  detail?: string;
  files: ReadonlyArray<UploadPanelFile>;
  /** Called with files that were dropped or chosen. The host uploads them. */
  onFiles: (files: File[]) => void;
  onRemove?: (id: string) => void;
  /** Shows the button. It is disabled while nothing has finished. */
  onClearFinished?: () => void;
  /** Totals for the footer, such as "3 files · 74 MB total". */
  summary?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  chooseLabel?: string;
  dropLabel?: string;
  dropCaption?: ReactNode;
  clearFinishedLabel?: string;
  /** Extra controls beside the choose button. */
  actions?: ReactNode;
  headingLevel?: 2 | 3;
  /** Sizes the scrolling file list, for example to cap its height. */
  listClassName?: string;
};

const stateTone: Record<UploadPanelFileState, string> = {
  running: "text-muted-foreground",
  stored: "text-success",
  refused: "text-destructive",
};

function UploadPanel({
  title,
  constraints,
  headline,
  detail,
  files,
  onFiles,
  onRemove,
  onClearFinished,
  summary,
  accept,
  multiple = true,
  disabled = false,
  chooseLabel = "Choose files",
  dropLabel = "Drop files or choose files",
  dropCaption = "or click to choose",
  clearFinishedLabel = "Clear finished",
  actions,
  headingLevel = 2,
  listClassName,
  className,
  ...props
}: UploadPanelProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const Title = headingLevel === 2 ? "h2" : "h3";

  const counted = files.filter((file) => file.state !== "refused");
  const overall =
    counted.length === 0
      ? 0
      : counted.reduce(
          (sum, file) =>
            sum + (file.state === "stored" ? 100 : (file.progress ?? 0)),
          0,
        ) /
        (counted.length * 100);
  const finished = files.some((file) => file.state !== "running");

  return (
    <section
      data-slot="upload-panel"
      aria-labelledby={titleId}
      className={cn(
        "flex w-full max-w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-[var(--elevation-1)]",
        className,
      )}
      {...props}
    >
      <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-1 py-1">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-sm border border-border text-muted-foreground"
        >
          <CloudUpload className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <Title
            id={titleId}
            className="editorial m-0 text-base leading-5 font-semibold [overflow-wrap:anywhere]"
          >
            {title}
          </Title>
          {constraints ? (
            <p className="numeric m-0 text-[0.6875rem] leading-4 text-muted-foreground">
              {constraints}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <FilePickerButton
            variant="primary"
            density="compact"
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            onChange={(event) => {
              const chosen = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (chosen.length > 0) onFiles(chosen);
            }}
          >
            {chooseLabel}
          </FilePickerButton>
        </div>
      </header>

      <div className="min-w-0 overflow-hidden rounded-md border border-border bg-card">
        <div className="px-4 pt-3.5">
          <p
            aria-live="polite"
            data-slot="upload-panel-headline"
            className="editorial m-0 text-xl leading-7 font-semibold tracking-tight text-pretty"
          >
            {headline}
          </p>
          {detail ? (
            <p className="mt-0.5 mb-0 text-sm text-muted-foreground">
              {detail}
            </p>
          ) : null}
        </div>

        <div className="p-3">
          <Dropzone
            label={dropLabel}
            caption={dropCaption}
            onFiles={onFiles}
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            progress={files.length > 0 ? overall : 0}
          />
        </div>

        {files.length > 0 ? (
          <ul
            aria-label="Files"
            data-slot="upload-panel-files"
            className={cn("m-0 list-none overflow-y-auto p-0", listClassName)}
          >
            {files.map((file) => (
              <li
                key={file.id}
                data-slot="upload-panel-file"
                data-state={file.state}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-t border-border px-4 py-2.5"
              >
                <span
                  className="truncate text-sm font-medium"
                  title={file.name}
                >
                  {file.name}
                </span>
                {onRemove ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    density="compact"
                    className="row-span-2"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => onRemove(file.id)}
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </Button>
                ) : null}
                <div className="numeric col-start-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] leading-4 text-muted-foreground">
                  {file.evidence && file.evidence.length > 0 ? (
                    <dl className="m-0 flex min-w-0 flex-wrap gap-x-3 gap-y-1">
                      {file.evidence.map((entry) => (
                        <div key={entry.label} className="flex min-w-0 gap-1">
                          <dt className="text-muted-foreground/80">
                            {entry.label}
                          </dt>
                          <dd className="m-0 min-w-0 [overflow-wrap:anywhere] text-foreground/85">
                            {entry.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  <span
                    data-slot="upload-panel-status"
                    className={cn(
                      "inline-flex items-center gap-1.5 font-medium",
                      stateTone[file.state],
                    )}
                  >
                    {/* Hollow while running or refused, filled once stored. */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full border border-current",
                        file.state === "stored" && "bg-current",
                        file.state === "running" &&
                          "animate-[coven-pulse_1.6s_ease-in-out_infinite]",
                      )}
                    />
                    {file.status}
                  </span>
                </div>
                {file.state === "running" && file.progress !== undefined ? (
                  <Progress
                    value={file.progress}
                    label={`Uploading ${file.name}`}
                    className="col-span-full mt-1 h-0.5"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {files.length > 0 && (summary || onClearFinished) ? (
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5">
            <span className="numeric text-[0.6875rem] text-muted-foreground">
              {summary}
            </span>
            {onClearFinished ? (
              <Button
                type="button"
                density="compact"
                disabled={!finished}
                onClick={onClearFinished}
              >
                {clearFinishedLabel}
              </Button>
            ) : null}
          </footer>
        ) : null}
      </div>
    </section>
  );
}

export {
  UploadPanel,
  type UploadPanelFile,
  type UploadPanelFileState,
  type UploadPanelProps,
};
