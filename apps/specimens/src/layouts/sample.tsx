import {
  type AppFrameProps,
  Card,
  cn,
  SimpleGraph,
  Skeleton,
  StatusIndicator,
  type Status,
} from "@opencoven/ui";
import { Moon } from "lucide-react";
import type { ReactNode } from "react";

import { runs } from "./sample-data";

/** Every layout takes the frame's own props, and `loading` for its bones. */
export type LayoutProps = Omit<AppFrameProps, "children" | "variant"> & {
  loading?: boolean;
};

/** Text, or the space it will take. */
export function Words({
  loading = false,
  width = "8rem",
  children,
}: {
  loading?: boolean;
  width?: string;
  children: ReactNode;
}) {
  return loading ? (
    <Skeleton style={{ width, maxWidth: "100%" }} />
  ) : (
    <span className="truncate">{children}</span>
  );
}

/** A name for the top of a panel. Narrowed to icons, only its mark stays. */
export function Brand({ name = "Night desk" }: { name?: string }) {
  return (
    <div className="flex h-11 flex-none items-center gap-2 px-3.5 font-medium group-data-[state=drawer]/frame-panel:hidden group-data-[state=icons]/frame-panel:justify-center group-data-[state=icons]/frame-panel:px-0">
      <Moon aria-hidden="true" className="size-4 shrink-0 text-presence" />
      <span className="truncate group-data-[state=icons]/frame-panel:sr-only">
        {name}
      </span>
    </div>
  );
}

/** The runs as a table, or as a list of rows that can be chosen. */
export function RunTable({
  loading = false,
  selected,
  onSelect,
}: {
  loading?: boolean;
  selected?: string;
  onSelect?: (id: string) => void;
}) {
  const cell = "h-10 px-3 text-start font-normal whitespace-nowrap";
  const wide = "hidden @xl:table-cell";
  return (
    <table
      aria-hidden={loading || undefined}
      className="w-full border-collapse text-[0.8125rem]"
    >
      <caption className="sr-only">Runs today</caption>
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th scope="col" className={cell}>
            Task
          </th>
          <th scope="col" className={cn(cell, wide)}>
            Familiar
          </th>
          <th scope="col" className={cell}>
            State
          </th>
          <th scope="col" className={cn(cell, wide, "text-end")}>
            Cost
          </th>
        </tr>
      </thead>
      <tbody>
        {runs.map((run, index) => (
          <tr
            key={run.id}
            className={cn(
              "border-t border-border",
              selected === run.id && "bg-foreground/6",
            )}
          >
            <th scope="row" className={cn(cell, "w-full max-w-0 font-medium")}>
              {loading ? (
                <Skeleton
                  style={{ width: `${[72, 54, 66, 48, 58][index]}%` }}
                />
              ) : onSelect ? (
                <button
                  type="button"
                  aria-pressed={selected === run.id}
                  className="block h-10 pointer-coarse:h-11 w-full truncate rounded-sm border-0 bg-transparent p-0 text-start outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => onSelect(run.id)}
                >
                  {run.task}
                </button>
              ) : (
                <span className="block truncate">{run.task}</span>
              )}
            </th>
            <td className={cn(cell, wide, "text-muted-foreground")}>
              <Words loading={loading} width="3rem">
                {run.familiar}
              </Words>
            </td>
            <td className={cell}>
              {loading ? (
                <Skeleton className="w-14" />
              ) : (
                <StatusIndicator status={run.status} className="flex" />
              )}
            </td>
            <td className={cn(cell, wide, "numeric text-end")}>
              {loading ? <Skeleton className="ms-auto w-9" /> : run.cost}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const week = [
  { label: "Mon", value: 12 },
  { label: "Tue", value: 19 },
  { label: "Wed", value: 15 },
  { label: "Thu", value: 27 },
  { label: "Fri", value: 23 },
  { label: "Sat", value: 8 },
  { label: "Sun", value: 14 },
];

/** Figures, a graph and a table: put your own page here. */
export function Report({ loading = false }: { loading?: boolean }) {
  return (
    <div className="@container p-4">
      <div className="grid gap-4">
        <dl className="m-0 grid grid-cols-2 gap-3 @2xl:grid-cols-4">
          {[
            ["Runs", "118"],
            ["Finished", "104"],
            ["Waiting on you", "3"],
            ["Spent", "$14.20"],
          ].map(([term, value]) => (
            <Card key={term} className="grid min-w-0 content-start gap-1.5 p-3">
              <dt className="truncate text-xs text-muted-foreground">
                {loading ? <Skeleton className="my-1 w-2/3" /> : term}
              </dt>
              <dd className="numeric m-0 text-xl leading-7">
                {loading ? (
                  <Skeleton strong className="my-1.5 h-4 w-1/2" />
                ) : (
                  value
                )}
              </dd>
            </Card>
          ))}
        </dl>
        <Card className="min-w-0 p-3">
          {loading ? (
            <div className="grid h-44 content-between py-2">
              {[0, 1, 2, 3].map((line) => (
                <Skeleton key={line} className="h-px w-full" />
              ))}
              <Skeleton className="h-2 w-1/3" />
            </div>
          ) : (
            <SimpleGraph
              data={week}
              label="Runs this week"
              height={140}
              animateIn={false}
            />
          )}
        </Card>
        <Card className="min-w-0 overflow-hidden">
          <RunTable loading={loading} />
        </Card>
      </div>
    </div>
  );
}

const paragraphs = [
  "The parser read a backslash and a comma as two marks. It now reads them as one, so a field keeps the comma its author escaped.",
  "Three tests describe the old behaviour. They were written against the bug, and each has been rewritten to say what the file format promises.",
  "Nothing else changed. Files without an escape are read exactly as before, and the suite takes the same time to run.",
];

/** A page of prose: put your own page here. */
export function Reading({
  loading = false,
  title = "Keep escaped delimiters",
}: {
  loading?: boolean;
  title?: string;
}) {
  return (
    <div className="mx-auto grid max-w-[38rem] gap-5 px-5 py-8">
      <div className="grid gap-2">
        {loading ? (
          <Skeleton strong className="my-2 h-5 w-3/4" />
        ) : (
          <h2 className="m-0 text-2xl leading-9 font-semibold text-balance">
            {title}
          </h2>
        )}
        <div className="text-xs text-muted-foreground">
          <Words loading={loading} width="9rem">
            Cody, two minutes ago
          </Words>
        </div>
      </div>
      {paragraphs.map((paragraph, index) =>
        loading ? (
          <div key={paragraph} className="grid gap-3 py-1">
            <Skeleton />
            <Skeleton className="w-11/12" />
            <Skeleton style={{ width: `${[70, 45, 60][index]}%` }} />
          </div>
        ) : (
          <p key={paragraph} className="editorial m-0 text-[1.0625rem]/7">
            {paragraph}
          </p>
        ),
      )}
    </div>
  );
}

/** Three columns of work: put your own page here. */
export function Board({ loading = false }: { loading?: boolean }) {
  const columns: [string, Status[]][] = [
    ["Next", ["pending"]],
    ["Now", ["active", "blocked"]],
    ["Done", ["complete"]],
  ];
  return (
    <div className="@container p-4">
      <div className="grid gap-4 @xl:grid-cols-3">
        {columns.map(([title, states]) => (
          <section key={title} aria-label={title} className="min-w-0">
            <h3 className="m-0 flex h-8 items-center text-xs font-medium text-muted-foreground">
              {title}
            </h3>
            <ul className="m-0 grid list-none gap-2 p-0">
              {runs
                .filter((run) => states.includes(run.status))
                .map((run) => (
                  <li key={run.id}>
                    <Card className="grid gap-2 p-3">
                      <span className="font-medium">
                        {loading ? (
                          <Skeleton strong className="my-1.5 w-4/5" />
                        ) : (
                          run.task
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        <Words loading={loading} width="3.5rem">
                          {run.familiar}
                        </Words>
                      </span>
                    </Card>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Lines of code or output, or their bones. */
export function Code({
  lines,
  numbered = true,
  loading = false,
}: {
  lines: ReadonlyArray<string>;
  /** A file has line numbers. A terminal does not. */
  numbered?: boolean;
  loading?: boolean;
}) {
  return (
    <pre dir="ltr" className="numeric m-0 px-3 py-2.5 text-xs leading-5">
      <code className="grid">
        {lines.map((line, index) => (
          <span key={index} className="flex min-h-5 items-center gap-4">
            {numbered ? (
              <span
                aria-hidden="true"
                className="w-5 flex-none text-end text-muted-foreground select-none"
              >
                {index + 1}
              </span>
            ) : null}
            {loading ? (
              line.trim() ? (
                <Skeleton
                  style={{
                    width: `${line.trim().length * 0.45}em`,
                    marginInlineStart: `${line.search(/\S/) * 0.6}em`,
                  }}
                />
              ) : null
            ) : (
              <span className="whitespace-pre">{line}</span>
            )}
          </span>
        ))}
      </code>
    </pre>
  );
}
