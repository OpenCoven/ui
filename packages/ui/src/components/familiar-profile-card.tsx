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
  details?: ReadonlyArray<{
    label: string;
    value: ReactNode;
    icon?: ReactNode;
  }>;
  actions?: ReactNode;
  variant?: "default" | "compact" | "detail" | "row";
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  renderName?: (name: string) => ReactNode;
};

const statusColor: Record<FamiliarStatus, string> = {
  active: "bg-[var(--oc-success-text,#a5dfbc)]",
  idle: "bg-[var(--oc-pending-text,#f2cb8a)]",
  offline: "bg-[var(--oc-text-subtle,#aeaeae)]",
};

const portraitLayout = {
  default: "aspect-[3/2]",
  row: "size-16 self-start rounded-lg sm:size-24",
  compact: "h-[clamp(7rem,10vw,9rem)] rounded-lg",
  detail: "aspect-[4/3] md:aspect-auto md:min-h-52",
};

const nameSize = {
  default: "text-2xl",
  row: "text-xl",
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
          ? "absolute right-2 bottom-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 shadow-[inset_0_1px_0_#ffffff16] supports-[backdrop-filter]:backdrop-blur-md px-2 py-0.5 text-xs leading-5 text-white"
          : "inline-flex items-center gap-1.5 capitalize px-1 py-0.5 text-xs leading-5 text-[var(--oc-text,#f5f5f5)]"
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
          ? "group/profile relative isolate min-w-0 rounded-lg text-[var(--oc-text,#f5f5f5)]"
          : `group/profile min-w-0 rounded-xl shadow-[inset_0_1px_0_#ffffff09,0_4px_14px_#0002] border-[var(--oc-border,#333333)] bg-[var(--oc-surface-1,#101010)] text-[var(--oc-text,#f5f5f5)] focus-within:border-[var(--oc-focus,#b4aaeb)] ${variant === "detail" ? "grid md:grid-cols-[minmax(10rem,15rem)_minmax(0,1fr)]" : variant === "row" ? "grid grid-cols-[auto_minmax(0,1fr)] gap-4 p-4" : "flex flex-col"}`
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
        {renderName && (
          <span
            aria-hidden="true"
            data-slot="portrait-edge"
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[linear-gradient(145deg,rgba(226,217,255,.09),transparent_26%)] opacity-40 shadow-[inset_0_0_0_1px_#eee8ff26] motion-safe:transition-opacity motion-safe:duration-200 motion-safe:ease-out group-has-[a:hover]/profile:opacity-100 group-focus-within/profile:opacity-100"
          />
        )}
        {compact && state}
      </div>

      <div
        className={`min-w-0 [overflow-wrap:anywhere] ${compact ? "space-y-1.5 px-0.5 pt-3" : variant === "row" ? "flex min-w-0 flex-col gap-3" : "flex flex-1 flex-col gap-3.5 p-5"}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <Heading
              id={nameId}
              className={`leading-tight font-semibold tracking-tight ${nameSize[variant]} ${
                compact
                  ? "[&_a]:after:absolute [&_a]:after:inset-0 [&_a]:after:z-10 [&_a]:after:rounded-lg [&_a]:after:content-[''] [&_a]:hover:text-[var(--oc-presence,#9a8ecd)] [&_a]:focus-visible:outline-hidden [&_a]:focus-visible:after:outline [&_a]:focus-visible:after:outline-2 [&_a]:focus-visible:after:outline-offset-4 [&_a]:focus-visible:after:outline-[var(--oc-focus,#b4aaeb)]"
                  : "[&>a]:rounded-sm [&>a]:no-underline [&>a]:hover:underline [&>a]:decoration-[var(--oc-presence,#9a8ecd)] [&>a]:underline-offset-4 [&>a]:hover:text-[var(--oc-focus,#b4aaeb)] [&>a]:focus-visible:outline-2 [&>a]:focus-visible:outline-offset-4 [&>a]:focus-visible:outline-[var(--oc-focus,#b4aaeb)]"
              }`}
            >
              {renderName ? renderName(name) : name}
            </Heading>
            <p className="mt-1 text-sm font-medium text-[var(--oc-focus,#b4aaeb)]">
              {role}
              {pronouns ? ` · ${pronouns}` : null}
            </p>
          </div>
          {!compact && state}
        </div>
        {description ? (
          <p className="max-w-[55ch] text-[0.9375rem] leading-6 text-[var(--oc-text-muted,#c8c8c8)]">
            {description}
          </p>
        ) : null}
        {details?.length ? (
          <dl
            className={
              compact
                ? "flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1 text-xs text-[var(--oc-text-subtle,#aeaeae)] [&_a]:relative [&_a]:z-20 [&_button]:relative [&_button]:z-20"
                : "mt-auto grid grid-cols-[repeat(auto-fit,minmax(min(100%,5rem),1fr))] gap-x-2 gap-y-3 border-t border-[var(--oc-border,#333333)] pt-3 text-sm"
            }
          >
            {details.map(({ label, value, icon }) => (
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
                      : "flex items-center gap-1.5 text-xs text-[var(--oc-text-subtle,#aeaeae)]"
                  }
                >
                  {icon && <span aria-hidden="true">{icon}</span>}
                  {label}
                </dt>
                <dd
                  className={
                    compact
                      ? "m-0 text-[var(--oc-text-muted,#c8c8c8)]"
                      : "mt-1 font-medium tabular-nums text-[var(--oc-text,#f5f5f5)]"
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
