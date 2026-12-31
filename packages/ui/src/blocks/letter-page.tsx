"use client";

import * as React from "react";

import { FoldSend } from "@opencoven/ui/components/fold-send";
import { Input } from "@opencoven/ui/components/ui/input";
import { cn } from "@opencoven/ui/lib/utils";

type Letter = { subject: string; body: string };

type LetterPageProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "title"
> & {
  title: string;
  description?: React.ReactNode;
  /** Who receives it. */
  recipient: string;
  recipientDetail?: string;
  /** Sends the letter. Resolve once it is received; reject to keep the draft. */
  onSend: (letter: Letter) => unknown;
  /** What goes with the letter and who can read it. */
  terms?: ReadonlyArray<{ label: string; detail: React.ReactNode }>;
  defaultLetter?: Partial<Letter>;
  heading?: "h1" | "h2";
  recipientLabel?: string;
  subjectLabel?: string;
  bodyLabel?: string;
  bodyPlaceholder?: string;
  sendLabel?: string;
  failedMessage?: string;
};

function LetterPage({
  title,
  description,
  recipient,
  recipientDetail,
  onSend,
  terms = [],
  defaultLetter,
  heading: Heading = "h1",
  recipientLabel = "To",
  subjectLabel = "Subject",
  bodyLabel = "Letter",
  bodyPlaceholder = "Write your letter…",
  sendLabel = "Send letter",
  failedMessage = "The letter was not sent. Your words are still here.",
  className,
  ...props
}: LetterPageProps) {
  const id = React.useId();
  const [subject, setSubject] = React.useState(defaultLetter?.subject ?? "");
  const [body, setBody] = React.useState(defaultLetter?.body ?? "");
  const [sending, setSending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const label = "text-xs text-muted-foreground";

  const send = async () => {
    setSending(true);
    setFailed(false);
    try {
      await onSend({ subject: subject.trim(), body: body.trim() });
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      data-slot="letter-page"
      aria-labelledby={`${id}-title`}
      className={cn(
        "@container mx-auto w-full max-w-4xl min-w-0 px-[min(1rem,5vw)] py-8 text-foreground",
        className,
      )}
      {...props}
    >
      <header className="mb-8 max-w-2xl">
        <Heading
          id={`${id}-title`}
          className="editorial m-0 text-[length:var(--oc-type-3)] leading-[var(--oc-leading-heading)] font-medium tracking-[var(--oc-tracking-heading)] text-balance [overflow-wrap:anywhere]"
        >
          {title}
        </Heading>
        {description ? (
          <p className="mt-3 mb-0 leading-7 text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </header>

      <div className="grid gap-8 @3xl:grid-cols-[minmax(0,1fr)_15rem]">
        <form
          onSubmit={(event) => event.preventDefault()}
          className="surface min-w-0 p-[min(1.25rem,5vw)] @lg:p-8"
        >
          <div className="grid grid-cols-[minmax(0,1fr)] items-center @[12rem]:grid-cols-[4rem_minmax(0,1fr)] gap-x-3 gap-y-3">
            <span className={label}>{recipientLabel}</span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
              <strong className="font-semibold">{recipient}</strong>
              {recipientDetail ? (
                <span className={label}>{recipientDetail}</span>
              ) : null}
            </span>
            <label className={label} htmlFor={`${id}-subject`}>
              {subjectLabel}
            </label>
            <Input
              id={`${id}-subject`}
              value={subject}
              readOnly={sending}
              onChange={(event) => setSubject(event.target.value)}
            />
          </div>
          <label className="sr-only" htmlFor={`${id}-body`}>
            {bodyLabel}
          </label>
          {/* Ruled paper: one line drawn per line of writing. */}
          <textarea
            id={`${id}-body`}
            required
            rows={8}
            value={body}
            readOnly={sending}
            placeholder={bodyPlaceholder}
            onChange={(event) => setBody(event.target.value)}
            className="mt-5 block w-full resize-y rounded-sm border-0 bg-[repeating-linear-gradient(transparent_0_calc(2rem-1px),var(--border)_calc(2rem-1px)_2rem)] bg-local p-0 text-base leading-8 text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring"
          />
          <footer className="mt-6 flex flex-wrap items-center justify-end gap-x-4 gap-y-3">
            <p
              role="alert"
              className="m-0 me-auto min-w-0 text-sm text-destructive"
            >
              {failed ? failedMessage : null}
            </p>
            <FoldSend
              type="submit"
              size="large"
              className="h-auto min-h-12 px-[min(1.25rem,4vw)] py-2 whitespace-normal"
              label={sendLabel}
              disabled={body.trim().length === 0 && !sending}
              onSend={send}
              onFailed={() => setFailed(true)}
            />
          </footer>
        </form>

        {terms.length > 0 ? (
          <dl className="m-0 grid content-start gap-5 @3xl:pt-2">
            {terms.map((term) => (
              <div
                key={term.label}
                className="border-t border-[var(--oc-border-strong)] pt-3"
              >
                <dt className="text-sm font-semibold">{term.label}</dt>
                <dd className="mt-1 ms-0 text-sm leading-6 text-muted-foreground">
                  {term.detail}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  );
}

export { LetterPage, type LetterPageProps };
