"use client";

import { useId, useState, type ReactNode } from "react";

type FamiliarStatus = "active" | "idle" | "offline";

type FamiliarProfileCardProps = {
  name: string;
  role: string;
  portraitSrc?: string;
  pronouns?: string;
  status?: FamiliarStatus;
  description?: string;
  details?: ReadonlyArray<{ label: string; value: ReactNode }>;
  actions?: ReactNode;
  variant?: "default" | "compact" | "detail";
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  renderName?: (name: string) => ReactNode;
};

const statusColor: Record<FamiliarStatus, string> = {
  active: "bg-[var(--oc-success-text,#a5dfbc)]",
  idle: "bg-[var(--oc-pending-text,#f2cb8a)]",
  offline: "bg-[var(--oc-text-subtle,#aeaeae)]",
};

const portraitLayout = {
  default: "aspect-[4/3]",
  compact: "h-[clamp(7rem,10vw,9rem)] rounded-lg",
  detail: "aspect-[4/3] md:aspect-auto md:min-h-52",
};

const nameSize = {
  default: "text-2xl",
  compact: "text-lg",
  detail: "text-3xl sm:text-4xl",
};

function Portrait({
  src,
  initial,
  eager,
}: {
  src?: string;
  initial: string;
  eager: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <>
      <span
        aria-hidden="true"
        className="text-5xl font-semibold text-[var(--oc-focus,#b4aaeb)]"
      >
        {initial}
      </span>
      {src && !failed ? (
        <img
          alt=""
          src={src}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover object-[50%_35%]"
        />
      ) : null}
    </>
  );
}

function FamiliarProfileCard({
  name,
  role,
  portraitSrc,
  pronouns,
  status,
  description,
  details,
  actions,
  variant = "default",
  headingLevel = variant === "detail" ? 1 : 2,
  renderName,
}: FamiliarProfileCardProps) {
  const nameId = useId();
  const Heading = `h${headingLevel}` as const;
  const initial = Array.from(name.trim())[0]?.toUpperCase() || "?";
  const compact = variant === "compact";
  const state = status ? (
    <span
      data-slot="familiar-status"
      className={
        compact
          ? "absolute right-2 bottom-2 inline-flex items-center gap-1.5 rounded-full bg-black/80 px-2 py-0.5 text-xs leading-5 text-white"
          : "inline-flex items-center gap-1.5 rounded-full border border-[var(--oc-border-strong,#595959)] px-2 py-0.5 text-xs leading-5 text-[var(--oc-text,#f5f5f5)]"
      }
    >
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${statusColor[status]}`}
      />
      {status}
    </span>
  ) : null;

  return (
    <article
      aria-labelledby={nameId}
      data-slot="familiar-profile-card"
      data-variant={variant}
      className={
        compact
          ? "relative isolate min-w-0 rounded-lg text-[var(--oc-text,#f5f5f5)]"
          : `min-w-0 rounded-xl border border-[var(--oc-border,#333333)] bg-[var(--oc-surface-1,#101010)] text-[var(--oc-text,#f5f5f5)] focus-within:border-[var(--oc-focus,#b4aaeb)] ${variant === "detail" ? "grid md:grid-cols-[minmax(10rem,15rem)_minmax(0,1fr)]" : "flex flex-col"}`
      }
    >
      <div
        data-slot="familiar-portrait"
        className={`relative grid min-w-0 place-items-center overflow-hidden rounded-t-[inherit] bg-[var(--oc-surface-2,#181818)] ${portraitLayout[variant]} ${variant === "detail" ? "md:rounded-tr-none md:rounded-bl-[inherit]" : ""}`}
      >
        <Portrait
          key={portraitSrc}
          src={portraitSrc}
          initial={initial}
          eager={variant === "detail"}
        />
        {compact && state}
      </div>

      <div
        className={`min-w-0 [overflow-wrap:anywhere] ${compact ? "space-y-1.5 px-0.5 pt-3" : "space-y-3 p-5"}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <Heading
              id={nameId}
              className={`leading-tight font-semibold tracking-tight ${nameSize[variant]} ${
                compact
                  ? "[&_a]:after:absolute [&_a]:after:inset-0 [&_a]:after:z-10 [&_a]:after:rounded-lg [&_a]:after:content-[''] [&_a]:hover:text-[var(--oc-presence,#9a8ecd)] [&_a]:focus-visible:outline-none [&_a]:focus-visible:after:outline [&_a]:focus-visible:after:outline-2 [&_a]:focus-visible:after:outline-offset-4 [&_a]:focus-visible:after:outline-[var(--oc-focus,#b4aaeb)]"
                  : "[&>a]:rounded-sm [&>a]:underline [&>a]:decoration-[var(--oc-presence,#9a8ecd)] [&>a]:underline-offset-4 [&>a]:hover:text-[var(--oc-focus,#b4aaeb)] [&>a]:focus-visible:outline-2 [&>a]:focus-visible:outline-offset-4 [&>a]:focus-visible:outline-[var(--oc-focus,#b4aaeb)]"
              }`}
            >
              {renderName ? renderName(name) : name}
            </Heading>
            <p className="mt-1 text-sm text-[var(--oc-text-muted,#c8c8c8)]">
              {role}
              {pronouns ? ` · ${pronouns}` : null}
            </p>
          </div>
          {!compact && state}
        </div>
        {description ? (
          <p className="max-w-prose text-sm leading-relaxed text-[var(--oc-text-muted,#c8c8c8)]">
            {description}
          </p>
        ) : null}
        {details?.length ? (
          <dl
            className={
              compact
                ? "flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1 text-xs text-[var(--oc-text-subtle,#aeaeae)] [&_a]:relative [&_a]:z-20 [&_button]:relative [&_button]:z-20"
                : "flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--oc-border,#333333)] pt-3 text-sm"
            }
          >
            {details.map(({ label, value }) => (
              <div
                key={label}
                className={
                  compact
                    ? "flex min-w-0 flex-wrap items-baseline gap-x-1"
                    : "min-w-0"
                }
              >
                <dt
                  className={
                    compact
                      ? "text-[var(--oc-text-subtle,#aeaeae)]"
                      : "text-xs text-[var(--oc-text-muted,#c8c8c8)]"
                  }
                >
                  {label}
                </dt>
                <dd
                  className={
                    compact
                      ? "m-0 text-[var(--oc-text-muted,#c8c8c8)]"
                      : "m-0 text-[var(--oc-text,#f5f5f5)]"
                  }
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {actions ? (
          <div
            className={
              compact
                ? "pointer-events-none relative z-20 flex flex-wrap items-center gap-2 [&>*]:pointer-events-auto"
                : "flex flex-wrap items-center gap-2"
            }
          >
            {actions}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export { FamiliarProfileCard, type FamiliarProfileCardProps };
