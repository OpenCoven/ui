import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@opencoven/ui/lib/utils";

type AnswerLedgerEvidence = {
  /** Where it came from, such as "Docs". */
  source: string;
  /** What was read there, such as "Q1 pricing · rev 14". */
  detail: ReactNode;
};

type AnswerLedgerStatus = {
  label: string;
  /** Whether a person has accepted the answer. */
  settled?: boolean;
};

type AnswerLedgerProps = Omit<
  ComponentPropsWithoutRef<"article">,
  "children"
> & {
  /** The answer, stated as one claim. */
  claim: ReactNode;
  /** The question it answers. */
  question?: string;
  questionLabel?: string;
  /** The claim is still arriving. */
  pending?: boolean;
  /** What supports the claim. An empty list says so in words. */
  evidence?: ReadonlyArray<AnswerLedgerEvidence>;
  evidenceLabel?: string;
  unsupportedLabel?: string;
  /** What was allowed to be read. */
  scope?: ReactNode;
  scopeLabel?: string;
  status?: AnswerLedgerStatus;
  /** Decisions the reader can take, such as Accept and Dismiss. */
  actions?: ReactNode;
};

const term =
  "pt-2 pe-3 text-xs @[11rem]:border-b @[11rem]:border-border @[11rem]:pb-2 leading-5 text-muted-foreground";
const detail =
  "numeric m-0 min-w-0 border-b border-border py-2 text-[0.6875rem] leading-5 text-muted-foreground [overflow-wrap:anywhere]";

function AnswerLedger({
  claim,
  question,
  questionLabel = "Asked",
  pending = false,
  evidence,
  evidenceLabel = "Evidence",
  unsupportedLabel = "None from the allowed sources. Unsupported.",
  scope,
  scopeLabel = "Scope",
  status,
  actions,
  className,
  ...props
}: AnswerLedgerProps) {
  const settled = status?.settled ?? false;
  const hasRows = evidence !== undefined || scope !== undefined;

  return (
    <article
      data-slot="answer-ledger"
      data-status={status ? (settled ? "settled" : "open") : undefined}
      aria-busy={pending || undefined}
      className={cn("min-w-0 text-card-foreground", className)}
      {...props}
    >
      {question ? (
        <p
          data-slot="answer-ledger-question"
          className="numeric mt-0 mb-1.5 text-[0.6875rem] leading-4 text-muted-foreground [overflow-wrap:anywhere]"
        >
          {questionLabel} · {question}
        </p>
      ) : null}

      <p
        data-slot="answer-ledger-claim"
        className="editorial m-0 text-lg leading-7 text-pretty"
      >
        {claim}
        {pending ? (
          <span
            aria-hidden="true"
            data-slot="answer-ledger-caret"
            className="ms-0.5 inline-block h-[1em] w-[0.45em] translate-y-[0.15em] animate-[coven-pulse_1.6s_ease-in-out_infinite] bg-muted-foreground"
          />
        ) : null}
      </p>

      {hasRows ? (
        <div className="@container mt-3 border-t border-border">
          <dl className="m-0 grid grid-cols-[minmax(0,1fr)] @[11rem]:grid-cols-[4.5rem_minmax(0,1fr)]">
            {evidence !== undefined ? (
              <>
                <dt className={term}>{evidenceLabel}</dt>
                <dd className={detail} data-slot="answer-ledger-evidence">
                  {evidence.length > 0 ? (
                    <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-0.5 p-0">
                      {evidence.map((entry, index) => (
                        <li key={`${entry.source}-${index}`}>
                          <span className="text-foreground">
                            {entry.source}
                          </span>{" "}
                          {entry.detail}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="font-medium text-warning">
                      {unsupportedLabel}
                    </span>
                  )}
                </dd>
              </>
            ) : null}
            {scope !== undefined ? (
              <>
                <dt className={term}>{scopeLabel}</dt>
                <dd className={detail} data-slot="answer-ledger-scope">
                  {scope}
                </dd>
              </>
            ) : null}
          </dl>
        </div>
      ) : null}

      {actions || status ? (
        <footer className="mt-3 flex flex-wrap items-center gap-2">
          {actions}
          {status ? (
            <span
              data-slot="answer-ledger-status"
              className={cn(
                "numeric ms-auto inline-flex items-center gap-1.5 text-[0.6875rem] font-medium",
                settled ? "text-success" : "text-warning",
              )}
            >
              {/* Hollow until accepted, filled after: not colour alone. */}
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full border border-current",
                  settled && "bg-current",
                )}
              />
              {status.label}
            </span>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}

export {
  AnswerLedger,
  type AnswerLedgerEvidence,
  type AnswerLedgerProps,
  type AnswerLedgerStatus,
};
