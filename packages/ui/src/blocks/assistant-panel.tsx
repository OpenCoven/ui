"use client";

import {
  useId,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import { ArrowUp } from "@opencoven/ui/components/icon-provider";
import { SourceConfluence } from "@opencoven/ui/components/source-confluence";
import { Button } from "@opencoven/ui/components/ui/button";
import { Textarea } from "@opencoven/ui/components/ui/textarea";
import { cn } from "@opencoven/ui/lib/utils";

type AssistantPanelSource = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Whether the assistant may read this source. */
  active: boolean;
};

type AssistantPanelProps = Omit<
  ComponentPropsWithoutRef<"section">,
  "title" | "children"
> & {
  title: ReactNode;
  /** One line under the title. Left out, it names the sources in use. */
  lead?: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Called with the trimmed question. The host answers it. */
  onAsk: (question: string) => void;
  sources: ReadonlyArray<AssistantPanelSource>;
  onSourceToggle: (id: string, active: boolean) => void;
  /** Questions offered under the panel. Choosing one fills the field. */
  suggestions?: ReadonlyArray<string>;
  /** An answer is on its way: asking again waits, and the drawing moves. */
  working?: boolean;
  disabled?: boolean;
  placeholder?: string;
  inputLabel?: string;
  askLabel?: string;
  sourcesLabel?: string;
  suggestionsLabel?: string;
  /** The answer, usually an `AnswerLedger`. Announced when it changes. */
  children?: ReactNode;
  headingLevel?: 2 | 3;
};

const list = new Intl.ListFormat("en", { type: "conjunction" });

function AssistantPanel({
  title,
  lead,
  value,
  onValueChange,
  onAsk,
  sources,
  onSourceToggle,
  suggestions = [],
  working = false,
  disabled = false,
  placeholder = "Ask anything about your project",
  inputLabel = "Your question",
  askLabel = "Ask",
  sourcesLabel = "What it can read",
  suggestionsLabel = "Suggested questions",
  children,
  headingLevel = 2,
  className,
  ...props
}: AssistantPanelProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const leadId = `${id}-lead`;
  const form = useRef<HTMLFormElement>(null);
  const Title = headingLevel === 2 ? "h2" : "h3";

  const allowed = sources.filter((source) => source.active);
  const question = value.trim();
  const canAsk =
    !disabled && !working && question.length > 0 && allowed.length > 0;
  const ask = () => {
    if (canAsk) onAsk(question);
  };

  const summary =
    lead ??
    (allowed.length > 0
      ? `It can read your ${list.format(allowed.map((source) => source.label.toLowerCase()))}`
      : "Choose at least one source to read");

  return (
    <section
      data-slot="assistant-panel"
      data-working={working ? "" : undefined}
      aria-labelledby={titleId}
      className={cn(
        "flex w-full max-w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-[var(--elevation-1)]",
        className,
      )}
      {...props}
    >
      <div className="min-w-0 overflow-hidden rounded-md border border-border bg-card text-card-foreground">
        <header className="px-4 pt-7 text-center">
          <Title
            id={titleId}
            className="editorial m-0 text-2xl leading-8 font-semibold tracking-tight text-balance"
          >
            {title}
          </Title>
          <p
            id={leadId}
            aria-live="polite"
            data-slot="assistant-panel-lead"
            className={cn(
              "mt-1.5 mb-0 text-sm",
              allowed.length > 0 ? "text-muted-foreground" : "text-warning",
            )}
          >
            {summary}
          </p>
        </header>

        <form
          ref={form}
          className="relative z-10 mx-auto mt-5 max-w-md px-3"
          onSubmit={(event) => {
            event.preventDefault();
            ask();
          }}
        >
          <div
            data-slot="assistant-panel-field"
            className="rounded-md border border-input bg-popover p-1.5 shadow-[var(--elevation-2)] transition-colors has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-0 has-[textarea:focus-visible]:outline-ring motion-reduce:transition-none"
          >
            <Textarea
              rows={2}
              aria-label={inputLabel}
              aria-describedby={leadId}
              value={value}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(event) => onValueChange(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  if (!event.repeat) ask();
                }
              }}
              // The field draws the focus outline, so the textarea hides its own.
              className="min-h-12 resize-none border-0 bg-transparent px-2 py-1 text-base shadow-none focus-visible:ring-0 focus-visible:outline-hidden"
            />
            <div className="flex items-center justify-between gap-2 ps-2">
              <span
                data-slot="assistant-panel-count"
                className="numeric text-[0.6875rem] text-muted-foreground"
              >
                {allowed.length} of {sources.length} sources
              </span>
              <Button
                type="submit"
                variant="primary"
                size="icon"
                aria-label={askLabel}
                disabled={!canAsk}
              >
                <ArrowUp aria-hidden="true" />
              </Button>
            </div>
          </div>
        </form>

        <SourceConfluence
          sources={sources}
          working={working}
          className="-mt-3 h-36"
        />

        <div
          role="group"
          aria-label={sourcesLabel}
          data-slot="assistant-panel-sources"
          // Equal columns with no gap, so each control sits under its line.
          className="grid px-[3px] pb-1.5"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, sources.length)}, minmax(0, 1fr))`,
          }}
        >
          {sources.map((source) => (
            <div key={source.id} className="min-w-0 px-[3px]">
              <Button
                type="button"
                variant="outline"
                aria-pressed={source.active}
                disabled={disabled}
                onClick={() => onSourceToggle(source.id, !source.active)}
                // Dashed and quiet while off, solid once it may be read.
                className="h-9 w-full min-w-0 border-dashed bg-transparent text-muted-foreground aria-pressed:border-solid aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {source.icon}
                <span className="truncate">{source.label}</span>
              </Button>
            </div>
          ))}
        </div>

        <div aria-live="polite" data-slot="assistant-panel-answer">
          {children ? (
            <div className="border-t border-border px-4 py-3.5">{children}</div>
          ) : null}
        </div>
      </div>

      {suggestions.length > 0 ? (
        <ul
          aria-label={suggestionsLabel}
          data-slot="assistant-panel-suggestions"
          className="m-0 flex list-none flex-wrap justify-center gap-1.5 p-0 py-1"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <Button
                type="button"
                density="compact"
                disabled={disabled}
                className="h-auto min-h-7 py-1 whitespace-normal bg-transparent text-muted-foreground hover:text-foreground"
                onClick={() => {
                  onValueChange(suggestion);
                  form.current?.querySelector("textarea")?.focus();
                }}
              >
                {suggestion}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export { AssistantPanel, type AssistantPanelProps, type AssistantPanelSource };
