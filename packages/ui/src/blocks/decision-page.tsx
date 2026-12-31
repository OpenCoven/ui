"use client";

import * as React from "react";

import {
  AnswerLedger,
  type AnswerLedgerEvidence,
} from "@opencoven/ui/components/answer-ledger";
import { HoldSeal } from "@opencoven/ui/components/hold-seal";
import {
  SessionThread,
  type SessionThreadProps,
} from "@opencoven/ui/components/session-thread";
import { cn } from "@opencoven/ui/lib/utils";

type DecisionPageProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "title"
> & {
  title: string;
  /** Who is asking, and for what. */
  description?: React.ReactNode;
  claim: React.ReactNode;
  evidence: ReadonlyArray<AnswerLedgerEvidence>;
  scope: React.ReactNode;
  /** How the work was done. */
  thread?: SessionThreadProps;
  threadTitle?: string;
  /** Whether a person has approved. The host owns this. */
  approved: boolean;
  onApprove: () => void;
  /** What approving does, in plain words. */
  consequence?: string;
  /** Who approved and when, once approved. */
  record?: string;
  approveLabel?: string;
  approvedLabel?: string;
  waitingLabel?: string;
  /** Other ways out, such as sending it back. */
  actions?: React.ReactNode;
  heading?: "h1" | "h2";
};

function DecisionPage({
  title,
  description,
  claim,
  evidence,
  scope,
  thread,
  threadTitle = "How it was done",
  approved,
  onApprove,
  consequence,
  record,
  approveLabel = "Hold to approve",
  approvedLabel = "Approved",
  waitingLabel = "Awaiting you",
  actions,
  heading: Heading = "h1",
  className,
  ...props
}: DecisionPageProps) {
  const id = React.useId();
  const Subheading = Heading === "h1" ? "h2" : "h3";
  return (
    <section
      data-slot="decision-page"
      data-state={approved ? "approved" : "open"}
      aria-labelledby={`${id}-title`}
      className={cn(
        "mx-auto grid w-full max-w-3xl min-w-0 gap-6 px-[min(1rem,5vw)] py-8 text-foreground",
        className,
      )}
      {...props}
    >
      <header>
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

      <div className="surface @container min-w-0">
        <AnswerLedger
          className="p-[min(1.25rem,5vw)] sm:p-6"
          claim={claim}
          evidence={evidence}
          scope={scope}
          status={{
            label: approved ? approvedLabel : waitingLabel,
            settled: approved,
          }}
        />
        {thread ? (
          <div className="border-t border-border p-[min(1.25rem,5vw)] sm:p-6">
            <Subheading className="mt-0 mb-4 text-sm font-semibold">
              {threadTitle}
            </Subheading>
            <SessionThread {...thread} />
          </div>
        ) : null}
        {/* The decision comes last, below everything it rests on. */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-[min(1rem,5vw)] sm:px-5">
          <HoldSeal
            sealed={approved}
            onSeal={onApprove}
            label={approveLabel}
            sealedLabel={approvedLabel}
            hint={consequence}
            record={record}
          />
          {actions && !approved ? (
            <div className="flex flex-wrap gap-2">{actions}</div>
          ) : null}
        </footer>
      </div>
    </section>
  );
}

export { DecisionPage, type DecisionPageProps };
