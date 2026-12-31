"use client";

import { ChevronLeft, ChevronRight, Feather, Undo2 } from "lucide-react";
import * as React from "react";

import { Check } from "@opencoven/ui/components/icon-provider";
import { Button } from "@opencoven/ui/components/ui/button";
import { play } from "@opencoven/ui/lib/motion-tools";
import { cn } from "@opencoven/ui/lib/utils";

type RewriteDiffProps = Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "onChange" | "title" | "aria-label"
> & {
  original: string;
  suggestion: string;
  title?: string;
  /** The text as decided so far. Open edits read as they did originally. */
  onTextChange?: (text: string, remaining: number) => void;
  /** Called with the final text once every edit is decided. */
  onReviewed?: (text: string) => void;
  acceptLabel?: string;
  keepLabel?: string;
  undoLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  sameLabel?: string;
  formatPosition?: (position: number, total: number) => string;
  /** The tally shown at the end. */
  formatResult?: (accepted: number, kept: number) => string;
};

/** A run of text. With an `edit` number, the two versions differ there. */
type Piece = { before: string; after: string; edit?: number };
type Decision = { edit: number; accept: boolean };

/** Past this the comparison is one single edit, rather than a long wait. */
const comparisonLimit = 1_000_000;
/** Past this many words, the text settles at once instead of gliding. */
const glideLimit = 300;

const wordsOf = (text: string) =>
  text.match(/\s+|[\p{L}\p{N}\p{M}'’_-]+|[^\s]/gu) ?? [];

/** Word by word, the longest reading the two texts share, and what differs. */
function compare(original: string, suggestion: string): Piece[] {
  const a = wordsOf(original);
  const b = wordsOf(suggestion);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start])
    start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }

  const runs: (Piece & { same: boolean })[] = [];
  const add = (before: string, after: string, same: boolean) => {
    if (!before && !after) return;
    const last = runs.at(-1);
    if (last?.same === same) {
      last.before += before;
      last.after += after;
      return;
    }
    const earlier = runs.at(-2);
    // Two edits with only a space between them are one edit to a reader.
    if (!same && last && earlier && !last.before.trim()) {
      runs.pop();
      earlier.before += last.before + before;
      earlier.after += last.after + after;
      return;
    }
    runs.push({ before, after, same });
  };

  const shared = a.slice(0, start).join("");
  add(shared, shared, true);
  const columns = endB - start + 1;
  const rows = endA - start + 1;
  if (rows * columns > comparisonLimit) {
    add(a.slice(start, endA).join(""), b.slice(start, endB).join(""), false);
  } else {
    // longest[row, column]: words shared from there to the end.
    const longest = new Uint32Array(rows * columns);
    for (let row = rows - 2; row >= 0; row -= 1)
      for (let column = columns - 2; column >= 0; column -= 1)
        longest[row * columns + column] =
          a[start + row] === b[start + column]
            ? longest[(row + 1) * columns + column + 1]! + 1
            : Math.max(
                longest[(row + 1) * columns + column]!,
                longest[row * columns + column + 1]!,
              );
    let row = 0;
    let column = 0;
    while (row < rows - 1 || column < columns - 1) {
      const from = a[start + row];
      const to = b[start + column];
      if (row < rows - 1 && column < columns - 1 && from === to) {
        add(from!, to!, true);
        row += 1;
        column += 1;
      } else if (
        column === columns - 1 ||
        (row < rows - 1 &&
          longest[(row + 1) * columns + column]! >=
            longest[row * columns + column + 1]!)
      ) {
        add(from!, "", false);
        row += 1;
      } else {
        add("", to!, false);
        column += 1;
      }
    }
  }
  const rest = a.slice(endA).join("");
  add(rest, rest, true);

  let edit = 0;
  return runs.map(({ before, after, same }) =>
    same ? { before, after } : { before, after, edit: edit++ },
  );
}

/** Spaces and line breaks on their own, made visible. */
const visible = (text: string) =>
  text.trim() || text.replace(/\n/g, "¶").replace(/\s/g, "␣");

function describe({ before, after }: Piece) {
  if (!before) return `Add “${visible(after)}”`;
  if (!after) return `Remove “${visible(before)}”`;
  return `Replace “${visible(before)}” with “${visible(after)}”`;
}

/** A pen stroke through the words, on every line they run to. */
const stroke =
  "bg-linear-to-r from-current to-current bg-[position:0_58%] bg-no-repeat";

function Edit({
  piece,
  active,
  onSelect,
}: {
  piece: Piece;
  active: boolean;
  onSelect: () => void;
}) {
  const { before, after } = piece;
  const outer = after || before;
  const spacing = !before.trim() && !after.trim();
  return (
    <>
      {spacing ? "" : outer.match(/^\s*/)![0]}
      {/* A shortcut for the mouse; the arrows above reach every edit. */}
      <span
        data-slot="rewrite-diff-edit"
        data-word=""
        data-active={active || undefined}
        className={cn(
          "relative cursor-pointer rounded-sm box-decoration-clone px-0.5 py-0.5 transition-colors motion-reduce:transition-none",
          active
            ? "bg-presence/8 outline-1 outline-presence"
            : "hover:bg-foreground/6",
        )}
        onClick={onSelect}
      >
        {before ? (
          <del
            className={cn(
              stroke,
              "bg-[length:100%_1.5px] text-muted-foreground no-underline forced-colors:line-through",
            )}
          >
            {visible(before)}
          </del>
        ) : null}
        {before && after ? " " : null}
        {after ? (
          <ins className="text-presence italic underline decoration-1 underline-offset-4">
            {visible(after)}
          </ins>
        ) : null}
      </span>
      {spacing ? "" : outer.match(/\s*$/)![0]}
    </>
  );
}

function Review({
  original,
  suggestion,
  title = "Suggested edits",
  onTextChange,
  onReviewed,
  acceptLabel = "Accept",
  keepLabel = "Keep original",
  undoLabel = "Undo",
  previousLabel = "Previous edit",
  nextLabel = "Next edit",
  sameLabel = "Nothing to change",
  formatPosition = (position, total) => `${position} of ${total}`,
  formatResult = (accepted, kept) => `${accepted} accepted, ${kept} kept`,
  className,
  onKeyDown,
  ...props
}: RewriteDiffProps) {
  const heading = React.useId();
  const pieces = React.useMemo(
    () => compare(original, suggestion),
    [original, suggestion],
  );
  const edits = pieces.filter((piece) => piece.edit !== undefined);
  const [{ decisions, current }, setReview] = React.useState<{
    decisions: Decision[];
    current: number;
  }>({ decisions: [], current: 0 });
  const decided = new Map(decisions.map(({ edit, accept }) => [edit, accept]));
  const open = edits
    .map((piece) => piece.edit!)
    .filter((edit) => !decided.has(edit));
  const at = open.indexOf(current);
  const done = open.length === 0;
  const accepted = decisions.filter(({ accept }) => accept).length;

  const text = React.useRef<HTMLParagraphElement>(null);
  const accept = React.useRef<HTMLButtonElement>(null);
  const undo = React.useRef<HTMLButtonElement>(null);
  /** Where every word stood before the last decision, and what was decided. */
  const moved = React.useRef<{
    from: Map<Element, DOMRect>;
    decision?: Decision;
  }>(undefined);

  React.useLayoutEffect(() => {
    const last = moved.current;
    moved.current = undefined;
    if (!last) return;
    // The button just pressed may be gone. Focus goes to the next useful one.
    if (done) undo.current?.focus({ preventScroll: true });
    else if (decisions.length === 0)
      accept.current?.focus({ preventScroll: true });

    const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
    for (const [word, was] of last.from) {
      const now = word.getBoundingClientRect();
      const [left, top] = [was.left - now.left, was.top - now.top];
      if (Math.abs(left) < 0.5 && Math.abs(top) < 0.5) continue;
      play(
        word,
        // Along a line, words glide. On another line, they fade in once there
        // is room: crossing the text would run them over their neighbours.
        Math.abs(top) < 4
          ? [{ left: `${left}px` }, { left: "0px" }]
          : [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }],
        { duration: 320, easing },
      );
    }
    if (!last.decision) return;
    const settled = text.current?.querySelector(
      `[data-settled="${last.decision.edit}"]`,
    );
    // Accepted ink dries to the page's own. A kept word has its stroke lifted.
    play(
      settled ?? null,
      last.decision.accept
        ? [{ color: "var(--presence)" }, { color: "var(--foreground)" }]
        : [
            { backgroundSize: "100% 1.5px", color: "var(--muted-foreground)" },
            { backgroundSize: "0% 1.5px", color: "var(--foreground)" },
          ],
      { duration: last.decision.accept ? 900 : 380, easing },
    );
  }, [decisions, done]);

  const commit = (next: Decision[], nextCurrent: number, made?: Decision) => {
    const words = [
      ...(text.current?.querySelectorAll("[data-word]") ?? []),
    ].slice(0, glideLimit + 1);
    moved.current = {
      from: new Map(
        words.length > glideLimit
          ? []
          : words.map((word) => [word, word.getBoundingClientRect()]),
      ),
      decision: made,
    };
    setReview({ decisions: next, current: nextCurrent });
    const taken = new Set(
      next.filter((one) => one.accept).map((one) => one.edit),
    );
    const result = pieces
      .map((piece) =>
        piece.edit !== undefined && taken.has(piece.edit)
          ? piece.after
          : piece.before,
      )
      .join("");
    onTextChange?.(result, edits.length - next.length);
    if (next.length === edits.length) onReviewed?.(result);
  };
  const decide = (accept: boolean) => {
    if (at < 0) return;
    const made = { edit: current, accept };
    const following = open[at + 1] ?? open.find((edit) => edit !== current);
    commit([...decisions, made], following ?? current, made);
  };
  const step = (by: number) => {
    const next = open[(at + by + open.length) % open.length];
    if (next !== undefined) setReview({ decisions, current: next });
  };

  return (
    <section
      {...props}
      aria-labelledby={heading}
      data-slot="rewrite-diff"
      data-state={edits.length === 0 ? "same" : done ? "reviewed" : "open"}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (event.defaultPrevented || !by || open.length < 2) return;
        event.preventDefault();
        step(by);
      }}
      className={cn(
        "w-full max-w-lg overflow-hidden rounded-[var(--radius-3)] border border-border bg-card text-card-foreground",
        className,
      )}
    >
      <header className="flex min-h-12 items-center gap-2 border-b border-border py-1.5 ps-4 pe-2">
        <Feather
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <h3 id={heading} className="m-0 min-w-0 flex-1 text-sm font-medium">
          {title}
        </h3>
        {done ? null : (
          <div className="flex items-center">
            <Button
              variant="ghost"
              density="compact"
              size="icon"
              aria-label={previousLabel}
              disabled={open.length < 2}
              onClick={() => step(-1)}
            >
              <ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />
            </Button>
            <span className="numeric min-w-14 text-center text-xs text-muted-foreground">
              {formatPosition(current + 1, edits.length)}
            </span>
            <Button
              variant="ghost"
              density="compact"
              size="icon"
              aria-label={nextLabel}
              disabled={open.length < 2}
              onClick={() => step(1)}
            >
              <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
            </Button>
          </div>
        )}
      </header>

      <p
        ref={text}
        data-slot="rewrite-diff-text"
        className="editorial m-0 px-5 py-5 text-lg leading-9 [overflow-wrap:anywhere] whitespace-pre-wrap"
      >
        {pieces.map((piece, index) => {
          if (piece.edit === undefined)
            return piece.before.split(/(\s+)/).map((word, position) =>
              word.trim() ? (
                <span
                  key={`${index}-${position}`}
                  data-word=""
                  className="relative"
                >
                  {word}
                </span>
              ) : (
                word
              ),
            );
          const choice = decided.get(piece.edit);
          if (choice === undefined)
            return (
              <Edit
                key={index}
                piece={piece}
                active={piece.edit === current}
                onSelect={() => setReview({ decisions, current: piece.edit! })}
              />
            );
          return (
            <span
              key={index}
              data-settled={piece.edit}
              className={cn(stroke, "bg-[length:0%_1.5px]")}
            >
              {choice ? piece.after : piece.before}
            </span>
          );
        })}
      </p>

      <footer className="flex min-h-14 flex-wrap items-center gap-2 border-t border-border px-3 py-2">
        <Button
          ref={undo}
          variant="ghost"
          disabled={decisions.length === 0}
          onClick={() => {
            const last = decisions.at(-1);
            if (last) commit(decisions.slice(0, -1), last.edit);
          }}
        >
          <Undo2 aria-hidden="true" />
          {undoLabel}
        </Button>
        {/* Read out as edits come up, and shown once at the end. */}
        <p
          role="status"
          className={cn(
            "m-0 ms-auto text-sm text-muted-foreground",
            !done && "sr-only",
          )}
        >
          {edits.length === 0
            ? sameLabel
            : done
              ? formatResult(accepted, decisions.length - accepted)
              : describe(edits[current]!)}
        </p>
        {done ? null : (
          <div className="ms-auto flex flex-wrap gap-2">
            <Button onClick={() => decide(false)}>{keepLabel}</Button>
            <Button ref={accept} variant="primary" onClick={() => decide(true)}>
              <Check aria-hidden="true" />
              {acceptLabel}
            </Button>
          </div>
        )}
      </footer>
    </section>
  );
}

/** Goes through a suggested rewrite one edit at a time. New text starts over. */
function RewriteDiff(props: RewriteDiffProps) {
  return (
    <Review
      key={JSON.stringify([props.original, props.suggestion])}
      {...props}
    />
  );
}

export { RewriteDiff, type RewriteDiffProps };
