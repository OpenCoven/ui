import {
  AppFrame,
  Button,
  cn,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
  PaneSplit,
  SegmentedControl,
} from "@opencoven/ui";
import { Plus, Terminal } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Code, type LayoutProps } from "./sample";
import { settings } from "./sample-data";

const sessions: NavTreeGroup[] = [
  {
    id: "tokenizer",
    label: "tokenizer",
    foldable: true,
    items: [
      {
        id: "escapes",
        label: "Keep escaped delimiters",
        detail: <span className="numeric">fix/escapes · running</span>,
      },
      {
        id: "fields",
        label: "Split field reader",
        detail: <span className="numeric">field-reader · idle</span>,
      },
    ],
  },
  {
    id: "release",
    label: "release-notes",
    foldable: true,
    items: [
      {
        id: "changelog",
        label: "Draft the changelog",
        detail: <span className="numeric">main · done</span>,
      },
    ],
  },
];

const files: NavTreeGroup[] = [
  {
    id: "changed",
    label: "Changed files",
    items: [
      { id: "a", label: "src/parser/escapes.ts", badge: "+34" },
      { id: "b", label: "tests/escapes.test.ts", badge: "+61" },
    ],
  },
];

const panes = {
  agent: {
    title: "cody",
    place: "~/tokenizer",
    foot: ["fix/escapes", "4 tools"],
    lines: [
      "› Keep a comma that follows a backslash",
      "",
      "  Read  src/parser/escapes.ts",
      "  Edit  src/parser/escapes.ts  +34 -9",
      "  Run   pnpm test escapes",
      "",
      "  The field now keeps its comma.",
    ],
  },
  tests: {
    title: "tests",
    place: "watching",
    foot: ["3 passed", "0.4s"],
    lines: [
      "✓ keeps an escaped comma",
      "✓ ends at a bare comma",
      "✓ last field",
    ],
  },
  shell: {
    title: "zsh",
    place: "~/tokenizer",
    foot: ["80 × 14"],
    lines: ["$ git status --short", " M src/parser/escapes.ts", "$ "],
  },
} as const;

type PaneId = keyof typeof panes;

/** Lavender on a pane's header means one thing: typing goes here. */
function Pane({
  id,
  focused,
  onFocus,
  loading,
}: {
  id: PaneId;
  focused: boolean;
  onFocus: (id: PaneId) => void;
  loading?: boolean;
}) {
  const pane = panes[id];
  return (
    <section
      aria-label={`${pane.title} pane`}
      onFocus={() => onFocus(id)}
      onPointerDown={() => onFocus(id)}
      className="flex size-full min-h-0 flex-col overflow-hidden rounded-[var(--radius-2)] border border-border bg-background"
    >
      <div
        className={cn(
          "flex h-8 flex-none items-center gap-2 border-b border-border px-2.5 text-xs",
          focused && "bg-presence/8",
        )}
      >
        <Terminal
          aria-hidden="true"
          className={cn(
            "size-3.5 flex-none",
            focused ? "text-presence" : "text-muted-foreground",
          )}
        />
        <span className="font-medium">{pane.title}</span>
        <span className="numeric truncate text-muted-foreground">
          {pane.place}
        </span>
        {focused ? <span className="sr-only">, input goes here</span> : null}
      </div>
      <FrameScroll label={`${pane.title} output`}>
        <Code lines={pane.lines} numbered={false} loading={loading} />
      </FrameScroll>
      <div className="numeric flex h-7 flex-none items-center gap-3 overflow-hidden border-t border-border px-2.5 text-[0.6875rem] whitespace-nowrap text-muted-foreground">
        {pane.foot.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </section>
  );
}

export function PsycheBuildLayout({ loading, ...frame }: LayoutProps) {
  const [view, setView] = useState<"sessions" | "files">("sessions");
  const [session, setSession] = useState("escapes");
  const [file, setFile] = useState("a");
  const [focused, setFocused] = useState<PaneId>("agent");
  const pane = (id: PaneId): ReactNode => (
    <Pane
      id={id}
      focused={focused === id}
      onFocus={setFocused}
      loading={loading}
    />
  );
  return (
    <AppFrame {...frame}>
      <FrameBar className="@container">
        <FrameToggle panel="sessions" label="Sessions" />
        <SegmentedControl
          aria-label="Sidebar"
          density="compact"
          className="hidden flex-none @lg:inline-flex"
          options={[
            { value: "sessions", label: "Sessions" },
            { value: "files", label: "Files" },
          ]}
          value={view}
          onValueChange={setView}
        />
        <span className="ms-2 truncate font-medium">
          Keep escaped delimiters
        </span>
        <span className="numeric ms-auto hidden flex-none text-xs text-muted-foreground @2xl:block">
          fix/escapes
        </span>
      </FrameBar>
      <FrameBody>
        <FramePanel
          id="sessions"
          label="Sessions"
          defaultWidth={276}
          minWidth={220}
          maxWidth={420}
          resizable
        >
          <div className="flex-none p-2 pb-0">
            <Button
              variant="outline"
              className="w-full pointer-coarse:min-h-11"
            >
              <Plus aria-hidden="true" />
              New session
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {view === "sessions" ? (
              <NavTree
                label="Sessions"
                groups={sessions}
                current={session}
                onSelect={setSession}
                loading={loading}
                branches
              />
            ) : (
              <NavTree
                label="Changed files"
                groups={files}
                current={file}
                onSelect={setFile}
                loading={loading}
                branches
              />
            )}
          </div>
          <div className="flex-none p-2">
            <NavTree label="Account" groups={settings} loading={loading} />
          </div>
        </FramePanel>
        <FrameMain className="gap-2 bg-card p-2">
          <div className="min-h-0 flex-1">
            <PaneSplit label="Resize cody" defaultSize={58} seam="gap">
              {pane("agent")}
              <PaneSplit
                label="Resize tests and shell"
                direction="column"
                seam="gap"
              >
                {pane("tests")}
                {pane("shell")}
              </PaneSplit>
            </PaneSplit>
          </div>
          <form
            className="flex h-10 flex-none items-center gap-2 rounded-[var(--radius-2)] border border-input bg-background px-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30"
            onSubmit={(event) => {
              event.preventDefault();
              event.currentTarget.reset();
            }}
          >
            <span aria-hidden="true" className="numeric text-presence">
              ›
            </span>
            <input
              name="command"
              autoComplete="off"
              aria-label={`Send to ${panes[focused].title}`}
              placeholder="/ command, ! shell, % pane"
              className="numeric h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-xs text-foreground outline-hidden placeholder:text-muted-foreground"
            />
            <span className="numeric flex-none text-[0.6875rem] text-muted-foreground">
              to {panes[focused].title}
            </span>
          </form>
        </FrameMain>
      </FrameBody>
      <FrameBar
        edge="bottom"
        className="numeric min-h-7 gap-4 overflow-hidden text-[0.6875rem] whitespace-nowrap text-muted-foreground"
      >
        <span>Connected</span>
        <span>3 panes</span>
        <span className="ms-auto">Focused: {panes[focused].title}</span>
      </FrameBar>
    </AppFrame>
  );
}
