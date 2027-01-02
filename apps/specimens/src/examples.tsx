import {
  BookOpen,
  CirclePlay,
  Inbox,
  ChartNoAxesColumn,
  ClipboardList,
  LayoutGrid,
  Palette,
  Settings,
  SquarePen,
  UserPlus,
  GitCommitHorizontal,
  MessageCircle,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  ActivityItem,
  AppFrame,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
  PaneSplit,
  Skeleton,
  AnswerLedger,
  AssistantPanel,
  type AssistantPanelSource,
  SourceConfluence,
  AttachmentChip,
  Badge,
  BoundaryMap,
  type BoundaryMapLink,
  type BoundaryMapNode,
  type BoundaryMapZone,
  BrowserWindow,
  BudgetPill,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  Checkbox,
  CommandMenu,
  type CommandMenuItem,
  CommandReceipt,
  CompletionPalette,
  Composer,
  DecisionPage,
  FoldSend,
  FuseButton,
  RubberSegment,
  SwipeToast,
  ActivityRibbon,
  RewriteDiff,
  SourceStack,
  ContextDial,
  FamiliarRelay,
  type FamiliarRelayDelivery,
  type SourceStackSource,
  TrimRange,
  type TrimRangeValue,
  useSwipeToast,
  VoicePill,
  type VoicePillStop,
  HoldSeal,
  LetterPage,
  LostThreadPage,
  MoonProgress,
  SessionThread,
  type SessionThreadProps,
  ConnectionStatus,
  ContextMeter,
  CovenIconProvider,
  type CovenIconRenderer,
  Disclosure,
  Dropzone,
  DialogBackdrop,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DecryptReveal,
  DeveloperSurface,
  DialogSurface,
  DialogTitle,
  ListRow,
  Notice,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  FailureSurface,
  RecoveryCard,
  RecoveryCardActions,
  RecoveryCardDescription,
  RecoveryCardDetails,
  RecoveryCardDetailsTrigger,
  RecoveryCardDismiss,
  RecoveryCardFact,
  RecoveryCardHeader,
  RecoveryCardTitle,
  FamiliarProfileCard,
  Input,
  MetricDisplay,
  ModeSwitch,
  NotificationItem,
  NotificationPanel,
  type NotificationPanelItem,
  ParticleScroll,
  ParticleSelect,
  PlanRow,
  Progress,
  RangeInput,
  ResourceRow,
  RunRail,
  FanHover,
  FilePickerButton,
  SearchField,
  SendControl,
  SimpleGraph,
  SegmentedControl,
  SegmentedRadioGroup,
  Separator,
  SessionHeader,
  StatusIndicator,
  SummoningAltar,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ToolClassBadge,
  ToolMix,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TranscriptTurn,
  UploadPanel,
  type UploadPanelFile,
} from "@opencoven/ui";

import { fanDecks } from "./fan-covers";

export function FanHoverExample() {
  return <FanHover label="Collections" items={fanDecks} />;
}

const weeklyUsers = [12, 18, 15, 26, 22, 34, 31, 42, 38, 51, 47, 58];
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const graphPoints = weeklyUsers.map((value, index) => ({
  label: months[index]!,
  value,
}));
const graphOptions = [
  ["curved", "Curved"],
  ["dots", "Dots"],
  ["gradient", "Gradient"],
  ["percentChange", "% change"],
  ["highlightLatest", "Latest"],
  ["guide", "Guide"],
  ["glow", "Glow"],
] as const;

export function SimpleGraphExample() {
  const [run, setRun] = useState(0);
  const [options, setOptions] = useState({
    curved: true,
    dots: true,
    gradient: true,
    percentChange: true,
    highlightLatest: true,
    guide: false,
    glow: false,
  });
  return (
    <div className="grid w-full max-w-3xl gap-5">
      <div>
        <strong className="mb-2 block text-sm font-semibold">
          Weekly active users
        </strong>
        <SimpleGraph
          key={run}
          label="Weekly active users"
          data={graphPoints}
          {...options}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-lg bg-[var(--surface-well)] px-3 py-2 shadow-[var(--elevation-inset)]">
        {graphOptions.map(([key, name]) => (
          <Switch
            key={key}
            density="compact"
            checked={options[key]}
            onCheckedChange={(checked) =>
              setOptions((current) => ({ ...current, [key]: checked }))
            }
          >
            {name}
          </Switch>
        ))}
        <Button
          density="compact"
          className="ms-auto"
          onClick={() => setRun((count) => count + 1)}
        >
          Replay
        </Button>
      </div>
    </div>
  );
}

const sandboxZones: BoundaryMapZone[] = [
  { id: "host", label: "Host machine" },
  { id: "sandbox", label: "Sandbox microVM", parent: "host", tone: "presence" },
];

const sandboxNodes: BoundaryMapNode[] = [
  {
    id: "agent",
    zone: "sandbox",
    tone: "presence",
    wide: true,
    label: "AI agent",
    description: "Full control in the microVM",
    category: "Inside the microVM",
    details:
      "The agent has sudo access inside the microVM. It can install packages, run code, and modify resources that are inside the sandbox boundary.",
  },
  {
    id: "vm-filesystem",
    zone: "sandbox",
    label: "VM filesystem",
    description: "Private to this sandbox",
    category: "Inside the microVM",
    details:
      "The microVM has its own persistent filesystem. The agent cannot use it to browse files elsewhere on the host.",
  },
  {
    id: "sandbox-engine",
    zone: "sandbox",
    label: "Docker Engine",
    description: "No host connection",
    category: "Inside the microVM",
    details:
      "Containers created by the agent run on the Docker Engine inside the microVM. This engine has no connection to the Docker daemon on the host.",
  },
  {
    id: "workspace",
    zone: "host",
    tone: "warning",
    label: "Workspace",
    description: "Mounted from the host",
    category: "Explicitly shared",
    details:
      "Direct mode mounts the host working tree read-write, so edits are visible on both sides. Clone mode mounts the host repository read-only and gives the agent a private clone.",
  },
  {
    id: "skills",
    zone: "host",
    tone: "warning",
    label: "Shared skills store",
    description: "Optional shared mount",
    category: "Explicitly shared",
    details:
      "Supported agents mount the host-side skills store read-write unless you opt out. Changes can become visible to agents in other participating sandboxes.",
  },
  {
    id: "ssh-agent",
    zone: "host",
    tone: "warning",
    label: "SSH agent socket",
    description: "Forwarded by default",
    category: "Explicitly shared",
    details:
      "When SSH_AUTH_SOCK is set on the host, Docker Sandboxes forwards the agent socket into the microVM. Sandbox processes can request signatures, but the private keys stay on the host.",
  },
  {
    id: "host-resources",
    zone: "host",
    tone: "blocked",
    label: "Other host resources",
    description: "No direct access",
    category: "Outside the microVM",
    details:
      "The agent has no direct path to the rest of the host filesystem, host processes, or the host Docker daemon.",
  },
];

const sandboxLinks: BoundaryMapLink[] = [
  {
    id: "workspace-mount",
    from: "agent",
    to: "workspace",
    label: "Workspace mount",
    category: "Shared relationship",
    details:
      "This explicit mount is the agent's path to project files on the host. Its permissions depend on whether the sandbox uses direct mode or clone mode.",
  },
  {
    id: "skills-mount",
    from: "agent",
    to: "skills",
    label: "Skills mount",
    category: "Shared relationship",
    details:
      "This optional read-write mount connects supported agents to a persistent skills store shared through the host.",
  },
  {
    id: "ssh-agent-mount",
    from: "agent",
    to: "ssh-agent",
    label: "SSH agent socket",
    category: "Shared relationship",
    details:
      "The forwarded socket gives sandbox processes access to signing operations through the host SSH agent without exposing the private keys.",
  },
];

export function BoundaryMapExample() {
  return (
    <BoundaryMap
      label="MicroVM isolation boundary"
      zones={sandboxZones}
      nodes={sandboxNodes}
      links={sandboxLinks}
      overview={{
        category: "Isolation overview",
        label: "The agent is contained inside the microVM",
        details:
          "The agent controls the private VM filesystem and Docker Engine. The workspace, optional skills store, and forwarded SSH agent socket are explicit host connections; other host resources have no direct access path.",
      }}
      legend={{
        presence: "Agent",
        neutral: "Private",
        warning: "Shared with host",
        blocked: "Unreachable",
      }}
    />
  );
}

export function BrowserWindowExample() {
  return (
    <div className="w-full max-w-xl">
      <BrowserWindow
        chrome="tabs"
        label="Run preview"
        autoplay={false}
        height={220}
        pages={[
          {
            url: "cave.local/runs/412",
            title: "Plan",
            content: (
              <div className="p-3">
                <PlanRow
                  title="Read the failing test"
                  status="complete"
                  duration="0:41"
                />
                <PlanRow title="Run the suite" status="active" />
                <PlanRow title="Write the changelog" status="pending" />
              </div>
            ),
          },
          {
            url: "cave.local/runs/412/context",
            title: "Context",
            content: (
              <div className="grid gap-4 p-4">
                <ContextMeter used={82_000} total={200_000} />
                <ContextMeter used={172_000} total={200_000} />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function FamiliarProfileCardExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  return (
    <div className="w-full max-w-sm">
      <FamiliarProfileCard
        name="Mira Vale"
        headingLevel={4}
        portraitSrc="/specimens/mira-vale.webp"
        role="Archive guide"
        pronouns="they/them"
        status="active"
        description="Indexes field notes for a fictional observatory."
        details={[
          { label: "Sessions", value: 2 },
          { label: "Last seen", value: "Just now" },
        ]}
        variant={density}
      />
    </div>
  );
}

export function SegmentedControlExample() {
  const [view, setView] = useState<"table" | "board" | "timeline">("table");
  const [density, setDensity] = useState<"comfortable" | "compact" | null>(
    null,
  );
  return (
    <div className="grid gap-4">
      <SegmentedControl
        aria-label="Layout"
        options={[
          { value: "table", label: "Table" },
          { value: "board", label: "Board" },
          { value: "timeline", label: "Timeline", disabled: true },
        ]}
        value={view}
        onValueChange={setView}
      />
      <SegmentedRadioGroup
        aria-label="Density"
        options={[
          { value: "comfortable", label: "Comfortable" },
          { value: "compact", label: "Compact" },
        ]}
        value={density}
        onValueChange={setDensity}
      />
    </div>
  );
}

export function RangeInputExample() {
  const id = useId();
  const [intensity, setIntensity] = useState(40);
  return (
    <div className="grid w-full max-w-xs gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          Intensity
        </label>
        <output
          htmlFor={id}
          className="text-sm tabular-nums text-muted-foreground"
        >
          {intensity}%
        </output>
      </div>
      <RangeInput
        id={id}
        min={10}
        max={80}
        value={intensity}
        aria-valuetext={`${intensity} percent`}
        onChange={(event) => setIntensity(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

export function CheckboxExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  const [selected, setSelected] = useState(["Notes"]);
  const options = ["Notes", "Tasks"];
  return (
    <div className="flex flex-col items-start gap-1">
      <Checkbox
        checked={selected.length === options.length}
        indeterminate={selected.length > 0 && selected.length < options.length}
        onCheckedChange={(all) => setSelected(all ? options : [])}
        density={density}
      >
        Select all
      </Checkbox>
      {options.map((option) => (
        <Checkbox
          key={option}
          density={density}
          checked={selected.includes(option)}
          onCheckedChange={(checked) =>
            setSelected((current) =>
              checked
                ? [...current, option]
                : current.filter((item) => item !== option),
            )
          }
        >
          {option}
        </Checkbox>
      ))}
    </div>
  );
}

export function SwitchExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  const [checked, setChecked] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Switch checked={checked} onCheckedChange={setChecked} density={density}>
        Scheduled sync
      </Switch>
      <Switch disabled density={density}>
        Managed by administrator
      </Switch>
    </div>
  );
}

export function ButtonExample() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="presence" onClick={() => setSaved(!saved)}>
        {saved ? "Changes saved" : "Save changes"}
      </Button>
      <Button variant="destructive-ghost" onClick={() => setSaved(false)}>
        Discard
      </Button>
      <Button variant="link" onClick={() => setSaved(false)}>
        Reset
      </Button>
      <Button disabled>Disabled</Button>
    </div>
  );
}

export function BadgeExample() {
  return (
    <div className="flex flex-wrap gap-3">
      <Badge>Default</Badge>
      <Badge variant="presence">In progress</Badge>
      <Badge variant="neutral">Draft</Badge>
    </div>
  );
}

export function CardExample() {
  const [saved, setSaved] = useState(false);
  return (
    <Card className="w-full">
      <CardHeader>
        <strong>A space for your next idea.</strong>
        <p className="text-muted-foreground">
          Composable surfaces. Nothing more than you need.
        </p>
      </CardHeader>
      <CardContent>
        Your next project starts with a small building block.
      </CardContent>
      <CardFooter>
        <Button onClick={() => setSaved(!saved)}>
          {saved ? "Added to this demo" : "Try this component"}
        </Button>
      </CardFooter>
    </Card>
  );
}

export function DropdownMenuExample() {
  const [selected, setSelected] = useState("Choose an action");
  return (
    <div className="flex flex-col items-center gap-4">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button>Open menu</Button>} />
        <DropdownMenuContent>
          <div role="group" aria-label="Actions">
            <DropdownMenuItem onClick={() => setSelected("Duplicate selected")}>
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setSelected("Archive selected")}>
              Archive
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <p role="status">{selected}</p>
    </div>
  );
}

export function InputExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <label htmlFor="example-name">Project name</label>
      <Input
        id="example-name"
        placeholder="Something worth making"
        density={density}
      />
    </div>
  );
}

export function ProgressExample() {
  const [value, setValue] = useState(40);
  return (
    <div className="flex w-full flex-col gap-4">
      <Progress value={value} label="Demo completion" />
      <Button onClick={() => setValue(value === 100 ? 0 : value + 20)}>
        {value === 100 ? "Start again" : `Advance · ${value}%`}
      </Button>
    </div>
  );
}

export function SeparatorExample() {
  return (
    <div className="flex w-full flex-col gap-4">
      <p>Intent</p>
      <Separator />
      <p>Execution</p>
      <Separator />
      <p>Evidence</p>
    </div>
  );
}

export function TabsExample() {
  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        A little structure makes everything easier to find.
      </TabsContent>
      <TabsContent value="activity">
        All caught up. Your next action will appear here.
      </TabsContent>
    </Tabs>
  );
}

export function TextareaExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  const [draft, setDraft] = useState("");
  return (
    <div className="flex w-full flex-col gap-2">
      <label htmlFor="example-notes">Your instructions</label>
      <Textarea
        autoGrow
        value={draft}
        onChange={(event) => setDraft(event.currentTarget.value)}
        id="example-notes"
        density={density}
        placeholder="Make room for a bigger thought…"
      />
    </div>
  );
}

export function TooltipExample() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button>Hover or focus me</Button>} />
      <TooltipContent>A little context, right when you need it.</TooltipContent>
    </Tooltip>
  );
}

export function ModeSwitchExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  const [mode, setMode] = useState<"chat" | "do" | "plan">("do");
  return <ModeSwitch value={mode} onValueChange={setMode} density={density} />;
}

export function SendControlExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  const [running, setRunning] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <SendControl
        density={density}
        running={running}
        onSend={() => setRunning(true)}
        onStop={() => setRunning(false)}
      />
      <span role="status">
        {running ? "Demo running — press stop" : "Ready to try"}
      </span>
    </div>
  );
}

export function CompletionPaletteExample() {
  const [selected, setSelected] = useState("Pick a slash command");
  return (
    <div className="flex flex-col items-center gap-4">
      <CompletionPalette
        trigger={<Button>Open slash commands</Button>}
        commands={[
          { id: "plan", label: "/plan", description: "Think before acting" },
          {
            id: "handoff",
            label: "/handoff",
            description: "Prepare a continuation",
          },
        ]}
        onSelect={(command) => setSelected(command.label)}
      />
      <span role="status">{selected}</span>
    </div>
  );
}

export function AttachmentChipExample() {
  const [attached, setAttached] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {attached ? (
        <AttachmentChip
          name="design-system.md"
          meta="4.2 KB"
          onRemove={() => setAttached(false)}
        />
      ) : (
        <Button onClick={() => setAttached(true)}>Restore attachment</Button>
      )}
      <AttachmentChip name="preview.png" state="uploading" progress={62} />
    </div>
  );
}

export function FilePickerButtonExample({
  density,
}: {
  density?: "compact" | "default";
}) {
  const [filename, setFilename] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <FilePickerButton
        density={density}
        accept="image/*"
        onChange={(event) =>
          setFilename(event.currentTarget.files?.[0]?.name ?? "")
        }
      >
        Choose image
      </FilePickerButton>
      <span
        role="status"
        className="min-w-0 truncate text-sm text-muted-foreground"
      >
        {filename}
      </span>
    </div>
  );
}

export function SearchFieldExample() {
  const [query, setQuery] = useState("");
  return (
    <div className="flex w-full flex-col gap-4">
      <SearchField
        aria-label="Example search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search your workspace…"
      />
      <p role="status">
        {query
          ? `Searching for “${query}” in this demo`
          : "Start typing to try the search field."}
      </p>
    </div>
  );
}

export function ActivityItemExample() {
  return (
    <div className="flex w-full flex-col gap-3">
      <ActivityItem
        tool="read"
        target="src/components/button.tsx"
        duration="0.3s"
      />
      <ActivityItem tool="exec" target="pnpm test" duration="2.1s" />
      <ActivityItem
        tool="write"
        target="src/styles/globals.css"
        duration="0.2s"
      />
    </div>
  );
}

export function BudgetPillExample() {
  return (
    <div className="flex flex-wrap gap-3">
      <BudgetPill used={0.41} limit={5} />
      <BudgetPill used={4.12} limit={5} />
      <BudgetPill used={5.37} limit={5} />
    </div>
  );
}

export function ContextMeterExample() {
  return (
    <div className="flex w-full flex-col gap-6">
      <ContextMeter used={82000} total={200000} />
      <ContextMeter used={172000} total={200000} />
    </div>
  );
}

export function EmptyStateExample() {
  return (
    <EmptyState
      title="A fresh start"
      description="No activity yet. Your next run will appear here."
    />
  );
}

export function ErrorStateExample() {
  const [retry, setRetry] = useState(false);
  return retry ? (
    <p role="status">Demo retry received. No network request was made.</p>
  ) : (
    <ErrorState
      title="Connection interrupted"
      description="Your work is safe. Try connecting again."
      action={<Button onClick={() => setRetry(true)}>Try again</Button>}
    />
  );
}

export function FailureSurfaceExample() {
  const [retried, setRetried] = useState(false);
  return retried ? (
    <p role="status">Demo retry received. No command was executed.</p>
  ) : (
    <FailureSurface
      command="pnpm test"
      exitCode={1}
      output="AssertionError: expected 3 cells, got 4"
      actions={[{ label: "Retry demo", onSelect: () => setRetried(true) }]}
    />
  );
}

export function RecoveryCardExample() {
  const [note, setNote] = useState("");
  return (
    <div className="grid w-full gap-4">
      <RecoveryCard tone="attention">
        <RecoveryCardHeader>
          <RecoveryCardTitle>Codex can’t change files here</RecoveryCardTitle>
          <RecoveryCardDescription>
            Codex is set to read only. Change its sandbox setting and retry, or
            continue without this command.
          </RecoveryCardDescription>
        </RecoveryCardHeader>
        <RecoveryCardDismiss onClick={() => setNote("Demo: dismissed.")} />
        <RecoveryCardActions>
          <Button
            variant="primary"
            density="compact"
            onClick={() => setNote("Demo: setting opened. Nothing changed.")}
          >
            Change setting
          </Button>
          <Button
            variant="ghost"
            density="compact"
            onClick={() => setNote("Demo: no command was run.")}
          >
            Continue without it
          </Button>
          <RecoveryCardDetailsTrigger />
        </RecoveryCardActions>
        <RecoveryCardDetails>
          <RecoveryCardFact label="Setting">sandbox_mode</RecoveryCardFact>
          <RecoveryCardFact label="File">
            <code>~/.codex/config.toml</code>
          </RecoveryCardFact>
        </RecoveryCardDetails>
      </RecoveryCard>
      <RecoveryCard tone="failure" defaultOpen>
        <RecoveryCardHeader>
          <RecoveryCardTitle>
            The reply stopped before it finished
          </RecoveryCardTitle>
          <RecoveryCardDescription>
            Your message is ready to send again.
          </RecoveryCardDescription>
        </RecoveryCardHeader>
        <RecoveryCardActions>
          <Button
            variant="primary"
            density="compact"
            onClick={() => setNote("Demo: nothing was sent.")}
          >
            Try again
          </Button>
          <RecoveryCardDetailsTrigger />
        </RecoveryCardActions>
        <RecoveryCardDetails>
          <RecoveryCardFact label="Runtime">Codex</RecoveryCardFact>
          <RecoveryCardFact label="Exit code">
            <span className="numeric">1</span>
          </RecoveryCardFact>
        </RecoveryCardDetails>
      </RecoveryCard>
      <RecoveryCard tone="attention">
        <RecoveryCardHeader>
          <RecoveryCardTitle>
            Nova needs permission to change files in
            design-system-documentation-and-examples
          </RecoveryCardTitle>
          <RecoveryCardDescription>
            Nova can read this project but can’t change it. Give access to try
            the same message again, or open Projects to choose another folder.
          </RecoveryCardDescription>
        </RecoveryCardHeader>
        <RecoveryCardDismiss onClick={() => setNote("Demo: dismissed.")} />
        <RecoveryCardActions>
          <Button
            variant="primary"
            density="compact"
            onClick={() => setNote("Demo: no access was given.")}
          >
            Give access and try again
          </Button>
          <Button
            variant="ghost"
            density="compact"
            onClick={() => setNote("Demo: no message was sent.")}
          >
            Try again without changes
          </Button>
          <Button
            variant="ghost"
            density="compact"
            onClick={() => setNote("Demo: Projects would open here.")}
          >
            Open Projects
          </Button>
        </RecoveryCardActions>
      </RecoveryCard>
      <RecoveryCard tone="failure">
        <RecoveryCardHeader>
          <RecoveryCardTitle>This chat was deleted</RecoveryCardTitle>
          <RecoveryCardDescription>
            Start a new chat to carry on.
          </RecoveryCardDescription>
        </RecoveryCardHeader>
      </RecoveryCard>
      <p role="status" className="min-h-5 text-xs text-muted-foreground">
        {note}
      </p>
    </div>
  );
}

export function MetricDisplayExample() {
  return (
    <div className="grid w-full grid-cols-3">
      <MetricDisplay value="12.4" unit="k" label="Tokens" />
      <MetricDisplay value={8} label="Files" />
      <MetricDisplay value="2:14" label="Elapsed" />
    </div>
  );
}

export function PlanRowExample() {
  return (
    <div className="w-full">
      <PlanRow
        title="Understand the requirements"
        status="complete"
        duration="0:12"
      />
      <PlanRow title="Build something considered" status="active" />
      <PlanRow title="Check the details" status="pending" />
    </div>
  );
}

export function ResourceRowExample() {
  return (
    <div className="w-full">
      <ResourceRow
        path="src/components/button.tsx"
        operation="M"
        additions={24}
        deletions={6}
      />
      <ResourceRow
        path="src/styles/tokens.css"
        operation="A"
        additions={48}
        deletions={0}
      />
    </div>
  );
}

export function StatusIndicatorExample() {
  return (
    <div className="flex flex-wrap gap-5">
      <StatusIndicator status="pending" />
      <StatusIndicator status="active" />
      <StatusIndicator status="complete" />
      <StatusIndicator status="blocked" />
    </div>
  );
}

export function ToolClassBadgeExample() {
  return (
    <div className="flex flex-wrap gap-3">
      <ToolClassBadge tool="read" />
      <ToolClassBadge tool="exec" />
      <ToolClassBadge tool="write" />
      <ToolClassBadge tool="net" />
    </div>
  );
}

export function ToolMixExample() {
  return (
    <ToolMix
      values={[
        { tool: "read", value: 38 },
        { tool: "exec", value: 27 },
        { tool: "write", value: 24 },
        { tool: "net", value: 11 },
      ]}
    />
  );
}

export function ComposerExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  const [mode, setMode] = useState<"chat" | "do" | "plan">("do");
  const [message, setMessage] = useState("Make something that feels like us.");
  const [sent, setSent] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <Composer
        value={message}
        onValueChange={setMessage}
        mode={mode}
        onModeChange={setMode}
        density={density}
        model="Your model"
        onSend={() => {
          setSent(true);
          setMessage("");
        }}
      />
      <span className="text-muted-foreground" role="status">
        {sent
          ? "Message received locally. This is an interactive UI demo."
          : "Interactive demo · no model connected"}
      </span>
    </div>
  );
}

export function RunRailExample({
  density = "default",
}: {
  density?: "default" | "compact";
}) {
  return (
    <RunRail
      density={density}
      metrics={[
        { value: "12.4", unit: "k", label: "Tokens" },
        { value: 8, label: "Files" },
        { value: "2:14", label: "Elapsed" },
      ]}
      activity={[
        { tool: "read", target: "src/button.tsx", duration: "0.3s" },
        { tool: "exec", target: "pnpm test", duration: "2.1s" },
      ]}
      context={{ used: 82000, total: 200000 }}
      budget={{ used: 0.41, limit: 5 }}
    />
  );
}

export function SessionHeaderExample() {
  return (
    <SessionHeader
      title="Build the next good thing"
      branch="feat/considered-interfaces"
      status="complete"
      budget={{ used: 0.41, limit: 5 }}
    />
  );
}

export function TranscriptTurnExample() {
  return (
    <TranscriptTurn
      familiar="Cody"
      initials="CO"
      role="Code Familiar"
      timestamp="Just now"
    >
      <p>
        The small details are the interface. I kept the structure simple, made
        every state explicit, and left the source in your hands.
      </p>
    </TranscriptTurn>
  );
}

const SpecimenGlyph: CovenIconRenderer = ({ glyph, className }) => (
  <span aria-hidden="true" className={className}>
    {glyph === "Check" ? "✓" : "○"}
  </span>
);

export function IconProviderExample() {
  return (
    <CovenIconProvider renderer={SpecimenGlyph}>
      <StatusIndicator status="complete" />
    </CovenIconProvider>
  );
}

export function DisclosureExample() {
  return (
    <Disclosure
      summary="Connection details"
      summaryProps={{ "aria-label": "Workspace connection details" }}
    >
      The workspace is connected.
    </Disclosure>
  );
}

export function NoticeExample() {
  return <Notice>Changes saved.</Notice>;
}

const requestedAccess = [
  ["Read project files", "Always"],
  ["Run commands", "Asks first"],
  ["Use the network", "Never"],
] as const;

export function DialogSurfaceExample() {
  const dialog = useRef<HTMLDialogElement>(null);
  const safeAction = useRef<HTMLButtonElement>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const id = useId();
  const decide = (next: boolean) => {
    setAllowed(next);
    dialog.current?.close();
  };
  return (
    <>
      <Button
        onClick={() => {
          dialog.current?.showModal();
          safeAction.current?.focus();
        }}
      >
        Review project access
      </Button>
      <p role="status" className="demo-status">
        {allowed === null
          ? "No decision yet."
          : allowed
            ? "Nova can work in this project."
            : "Nova has no access to this project."}
      </p>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-4 open:grid open:place-items-center backdrop:bg-transparent"
      >
        <DialogBackdrop
          aria-label="Dismiss project access"
          tabIndex={-1}
          className="transition-opacity duration-(--motion-standard) starting:opacity-0"
          onClick={() => dialog.current?.close()}
        />
        <DialogSurface
          role="group"
          aria-modal={undefined}
          className="relative w-full max-w-md transition-[opacity,translate] duration-(--motion-standard) ease-(--motion-ease) starting:translate-y-2 starting:opacity-0"
        >
          <DialogHeader>
            <DialogTitle id={`${id}-title`}>
              Let Nova into this project?
            </DialogTitle>
            <DialogDescription id={`${id}-description`}>
              Nova is asking to work in OpenCoven/ui. You can change this at any
              time.
            </DialogDescription>
          </DialogHeader>
          <dl className="mx-6 my-5 grid divide-y divide-border rounded-lg bg-[var(--surface-well)] px-4 text-sm shadow-[var(--elevation-inset)]">
            {requestedAccess.map(([action, rule]) => (
              <div
                key={action}
                className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5"
              >
                <dt>{action}</dt>
                <dd className="m-0 text-muted-foreground">{rule}</dd>
              </div>
            ))}
          </dl>
          <DialogFooter>
            <Button
              ref={safeAction}
              variant="ghost"
              onClick={() => decide(false)}
            >
              Don’t allow
            </Button>
            <Button variant="primary" onClick={() => decide(true)}>
              Allow access
            </Button>
          </DialogFooter>
        </DialogSurface>
      </dialog>
    </>
  );
}

export function ListRowExample() {
  const [selected, setSelected] = useState("Notes");
  return (
    <ul aria-label="Documents">
      {["Notes", "Decisions"].map((name) => (
        <ListRow key={name} selected={name === selected}>
          <Button
            variant="ghost"
            aria-current={selected === name ? "true" : undefined}
            onClick={() => setSelected(name)}
          >
            {name}
          </Button>
        </ListRow>
      ))}
    </ul>
  );
}

export function ConnectionStatusExample() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      <ConnectionStatus
        name="Coven daemon"
        kind="Daemon"
        state="connected"
        authority="local-authority"
        version="coven.daemon.v1"
        meta="~/.coven/coven.sock"
      />
      <ConnectionStatus
        name="OpenCoven SDK"
        kind="SDK"
        state="degraded"
        authority="read-only"
        detail="Reads still work. Writes are paused until the daemon restarts."
      />
    </div>
  );
}

export function CommandReceiptExample() {
  return (
    <div className="w-full rounded-lg border border-border bg-card">
      <CommandReceipt
        channel="cli"
        displayCommand="coven doctor"
        status="succeeded"
        receiptId="rcpt-doctor-01"
        summary="Daemon, store and harnesses are ready."
        duration="0.8s"
        exitCode={0}
      />
      <CommandReceipt
        channel="daemon"
        displayCommand="sessions.kill 7f3a"
        status="blocked"
        summary="The session belongs to another project root."
      />
    </div>
  );
}

export function DeveloperSurfaceExample() {
  return (
    <div className="w-full">
      <DeveloperSurface
        project="OpenCoven/ui"
        branch="lucian/developer-surface"
        title="Local runtime"
        description="What this project is connected to, and what ran."
        connections={[
          {
            id: "daemon",
            name: "Coven daemon",
            kind: "Daemon",
            state: "connected",
            authority: "local-authority",
            version: "coven.daemon.v1",
          },
          {
            id: "sdk",
            name: "OpenCoven SDK",
            kind: "SDK",
            state: "degraded",
            authority: "read-only",
            detail: "Reads still work. Writes are paused.",
          },
        ]}
        activity={[
          {
            id: "doctor",
            channel: "cli",
            displayCommand: "coven doctor",
            status: "succeeded",
            summary: "Daemon, store and harnesses are ready.",
            duration: "0.8s",
            exitCode: 0,
          },
          {
            id: "restart",
            channel: "cli",
            displayCommand: "coven daemon restart",
            status: "running",
          },
        ]}
      />
    </div>
  );
}

const altarTiers = [
  { value: "1", label: "Small" },
  { value: "2", label: "Medium" },
  { value: "3", label: "Large" },
] as const;

export function SummoningAltarExample() {
  const [draft, setDraft] = useState(
    "Compare these two reports and list what changed.",
  );
  const [sources, setSources] = useState(2);
  const [tier, setTier] = useState<"1" | "2" | "3">("2");
  const [working, setWorking] = useState(false);
  const wordCount = draft.trim().split(/\s+/).filter(Boolean).length;
  const tierLabel = altarTiers.find((entry) => entry.value === tier)!.label;

  return (
    <div className="grid w-full gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] sm:items-end">
      <div className="grid min-w-0 gap-3">
        <label htmlFor="altar-draft" className="text-sm font-medium">
          Request
        </label>
        <Textarea
          id="altar-draft"
          autoGrow
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          placeholder="What should I work on?"
        />
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label="Familiar tier"
            options={[...altarTiers]}
            value={tier}
            onValueChange={setTier}
          />
          <Button
            density="compact"
            onClick={() => setSources((count) => Math.min(5, count + 1))}
          >
            Add source
          </Button>
          <Button
            density="compact"
            disabled={sources === 0}
            onClick={() => setSources((count) => Math.max(0, count - 1))}
          >
            Remove source
          </Button>
          <Button
            density="compact"
            variant="primary"
            aria-pressed={working}
            onClick={() => setWorking((current) => !current)}
          >
            {working ? "Stop" : "Send"}
          </Button>
        </div>
      </div>
      <SummoningAltar
        words={wordCount / 24}
        sources={sources}
        tier={Number(tier) as 1 | 2 | 3}
        working={working}
        label={`${wordCount} words, ${sources} ${sources === 1 ? "source" : "sources"}, ${tierLabel} familiar, ${working ? "working" : "not sent"}`}
      />
    </div>
  );
}

export function NotificationItemExample() {
  return (
    <div className="w-full rounded-md border border-border bg-card">
      <NotificationItem
        initials="MC"
        title={
          <>
            <strong>Maya Chen</strong> mentioned you in{" "}
            <strong>Q1 pricing</strong>
          </>
        }
        quote="Can you check the yearly numbers before we send this?"
        evidence={[
          { label: "src", value: "thread · Q1 pricing" },
          { label: "scope", value: "yearly figures" },
        ]}
        time="4 min"
        status={{ label: "Reply pending" }}
        unread
      />
      <NotificationItem
        className="border-t border-border"
        initials="JF"
        system
        title={
          <>
            <strong>Juno Freight</strong> paid invoice <strong>INV-2043</strong>
          </>
        }
        evidence={[
          { label: "src", value: "payment processor" },
          { label: "ref", value: "INV-2043" },
        ]}
        time="1 h"
        status={{ label: "Reconciled", settled: true }}
      />
    </div>
  );
}

type DemoNotification = NotificationPanelItem & {
  day: "Today" | "Yesterday";
  mention?: boolean;
  request?: boolean;
};

const demoNotifications: DemoNotification[] = [
  {
    id: "maya",
    day: "Today",
    mention: true,
    initials: "MC",
    title: (
      <>
        <strong>Maya Chen</strong> mentioned you in <strong>Q1 pricing</strong>
      </>
    ),
    quote: "Can you check the yearly numbers before we send this?",
    evidence: [
      { label: "src", value: "thread · Q1 pricing" },
      { label: "scope", value: "yearly figures" },
    ],
    time: "4 min",
    status: { label: "Reply pending" },
    unread: true,
  },
  {
    id: "kofi",
    day: "Today",
    request: true,
    initials: "KM",
    title: (
      <>
        <strong>Kofi Mensah</strong> asked to join <strong>Payments</strong>
      </>
    ),
    evidence: [
      { label: "src", value: "access request" },
      { label: "scope", value: "Payments workspace" },
    ],
    time: "26 min",
    status: { label: "Awaiting your decision" },
  },
  {
    id: "juno",
    day: "Today",
    initials: "JF",
    system: true,
    title: (
      <>
        <strong>Juno Freight</strong> paid invoice <strong>INV-2043</strong>
      </>
    ),
    evidence: [
      { label: "src", value: "payment processor" },
      { label: "ref", value: "INV-2043" },
    ],
    time: "1 h",
    status: { label: "Reconciled", settled: true },
    unread: true,
  },
  {
    id: "sam",
    day: "Yesterday",
    mention: true,
    initials: "SO",
    title: (
      <>
        <strong>Sam Ortiz</strong> replied to you in{" "}
        <strong>Client portal</strong>
      </>
    ),
    quote: "Works on my phone now, thanks.",
    evidence: [
      { label: "src", value: "thread · Client portal" },
      { label: "scope", value: "mobile fix" },
    ],
    time: "16:40",
    status: { label: "Confirmed by Sam", settled: true },
  },
  {
    id: "sign-in",
    day: "Yesterday",
    initials: "ID",
    system: true,
    title: (
      <>
        <strong>New sign-in</strong> from <strong>Chrome in Lisbon</strong>
      </>
    ),
    evidence: [
      { label: "src", value: "auth log" },
      { label: "device", value: "Chrome" },
      { label: "loc", value: "Lisbon" },
    ],
    time: "09:12",
    status: { label: "Not yet reviewed" },
  },
];

export function NotificationPanelExample() {
  const [items, setItems] = useState(demoNotifications);
  const [filter, setFilter] = useState("all");
  const patch = (id: string, change: Partial<DemoNotification>) =>
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );

  const unread = items.filter((item) => item.unread).length;
  const open = items.filter((item) => !item.status?.settled).length;
  const visible = items.filter((item) =>
    filter === "unread"
      ? item.unread
      : filter === "mentions"
        ? item.mention
        : true,
  );
  const groups = (["Today", "Yesterday"] as const).map((day) => ({
    id: day.toLowerCase(),
    label: day,
    items: visible
      .filter((item) => item.day === day)
      .map((item) => ({
        id: item.id,
        initials: item.initials,
        system: item.system,
        title: item.title,
        quote: item.quote,
        evidence: item.evidence,
        time: item.time,
        status: item.status,
        unread: item.unread,
        actions:
          item.request && !item.status?.settled ? (
            <>
              <Button
                density="compact"
                variant="primary"
                onClick={() =>
                  patch(item.id, {
                    unread: false,
                    status: { label: "Access granted", settled: true },
                  })
                }
              >
                Let in
              </Button>
              <Button
                density="compact"
                onClick={() =>
                  patch(item.id, {
                    unread: false,
                    status: { label: "Declined", settled: true },
                  })
                }
              >
                Decline
              </Button>
            </>
          ) : undefined,
      })),
  }));

  return (
    <NotificationPanel
      className="max-w-md"
      listClassName="max-h-96"
      title={unread > 0 ? `${unread} new notices` : "No new notices"}
      summary={`${items.length} total · ${unread} unread · ${open} awaiting you`}
      groups={groups}
      filters={[
        { value: "all", label: "All" },
        { value: "unread", label: "Unread", count: unread },
        { value: "mentions", label: "Mentions" },
      ]}
      filter={filter}
      onFilterChange={setFilter}
      onOpenItem={(id) => patch(id, { unread: false })}
      onMarkAllRead={() =>
        setItems((current) =>
          current.map((item) => ({ ...item, unread: false })),
        )
      }
      empty="All caught up. Nothing is waiting on you."
    />
  );
}

export function DropzoneExample() {
  const [names, setNames] = useState<string[]>([]);
  return (
    <div className="grid w-full gap-2">
      <Dropzone
        label="Drop files or choose files"
        caption="or click to choose"
        multiple
        onFiles={(files) => setNames(files.map((file) => file.name))}
      />
      <p aria-live="polite" className="m-0 text-xs text-muted-foreground">
        {names.length > 0 ? `Taken: ${names.join(", ")}` : "Nothing taken yet."}
      </p>
    </div>
  );
}

const uploadLimit = 50e6;
const formatBytes = (bytes: number) =>
  bytes >= 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1e3))} KB`;

type DemoUpload = { id: string; name: string; bytes: number; progress: number };

export function UploadPanelExample() {
  const [uploads, setUploads] = useState<DemoUpload[]>([]);
  const next = useRef(0);

  const add = (taken: ReadonlyArray<{ name: string; size: number }>) =>
    setUploads((current) => [
      ...current,
      ...taken.map((file) => ({
        id: `upload-${(next.current += 1)}`,
        name: file.name,
        bytes: file.size,
        progress: 0,
      })),
    ]);

  const running = uploads.filter(
    (upload) => upload.bytes <= uploadLimit && upload.progress < 100,
  ).length;

  // Stands in for a real upload: nothing leaves the page.
  useEffect(() => {
    if (running === 0) return;
    const timer = window.setInterval(
      () =>
        setUploads((current) =>
          current.map((upload) =>
            upload.bytes <= uploadLimit && upload.progress < 100
              ? { ...upload, progress: Math.min(100, upload.progress + 12) }
              : upload,
          ),
        ),
      220,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  const files: UploadPanelFile[] = uploads.map((upload) => {
    const refused = upload.bytes > uploadLimit;
    const stored = !refused && upload.progress >= 100;
    return {
      id: upload.id,
      name: upload.name,
      evidence: [
        { label: "size", value: formatBytes(upload.bytes) },
        {
          label: "type",
          value: (upload.name.split(".").pop() ?? "file").toLowerCase(),
        },
        { label: "to", value: "/uploads" },
      ],
      state: refused ? "refused" : stored ? "stored" : "running",
      status: refused
        ? "Refused · over 50 MB"
        : stored
          ? "Stored"
          : `${upload.progress}% · uploading`,
      progress: upload.progress,
    };
  });
  const stored = files.filter((file) => file.state === "stored").length;
  const refused = files.filter((file) => file.state === "refused").length;

  return (
    <UploadPanel
      className="max-w-md"
      listClassName="max-h-64"
      title="Upload files"
      constraints="≤ 50 MB each · any type"
      headline={
        files.length === 0
          ? "Drop your files here"
          : running > 0
            ? `Uploading ${running} of ${files.length}`
            : `${stored} stored${refused > 0 ? `, ${refused} refused` : ""}`
      }
      detail={
        files.length === 0
          ? "This demo keeps everything on the page."
          : undefined
      }
      files={files}
      onFiles={add}
      onRemove={(id) =>
        setUploads((current) => current.filter((upload) => upload.id !== id))
      }
      onClearFinished={() =>
        setUploads((current) =>
          current.filter(
            (upload) => upload.bytes <= uploadLimit && upload.progress < 100,
          ),
        )
      }
      summary={`${files.length} ${files.length === 1 ? "file" : "files"} · ${formatBytes(uploads.reduce((sum, upload) => sum + upload.bytes, 0))} total`}
      actions={
        <Button
          density="compact"
          onClick={() =>
            add([
              { name: "October report.pdf", size: 1.8e6 },
              { name: "Grimoire draft.docx", size: 640e3 },
              { name: "site-footage.mov", size: 72e6 },
            ])
          }
        >
          Try it
        </Button>
      }
    />
  );
}

const confluenceStates = [
  { label: "All on", off: [] as string[], working: false },
  { label: "Some off", off: ["tasks", "chat"], working: false },
  { label: "None on", off: ["docs", "tasks", "code", "chat"], working: false },
  { label: "Working", off: ["tasks"], working: true },
];

export function SourceConfluenceExample() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      {confluenceStates.map((state) => (
        <figure
          key={state.label}
          className="m-0 rounded-md border border-border bg-card p-2"
        >
          <SourceConfluence
            className="h-28"
            working={state.working}
            sources={["docs", "tasks", "code", "chat"].map((id) => ({
              id,
              active: !state.off.includes(id),
            }))}
          />
          <figcaption className="numeric pt-1 text-center text-[0.6875rem] text-muted-foreground">
            {state.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function AnswerLedgerExample() {
  const [accepted, setAccepted] = useState(false);
  return (
    <div className="grid w-full max-w-md gap-3">
      <div className="rounded-md border border-border bg-card p-4">
        <AnswerLedger
          question="What is blocking the launch?"
          claim="Two things: the payments review is unapproved, and the mobile portal fix has not shipped."
          evidence={[
            { source: "Tasks", detail: "PAY-88 · awaiting review" },
            { source: "Code", detail: "PR #431 · open" },
          ]}
          scope="tasks, code · 2 of 4 sources"
          status={{
            label: accepted ? "Accepted by you" : "Not yet accepted",
            settled: accepted,
          }}
          actions={
            <Button
              density="compact"
              variant={accepted ? "outline" : "primary"}
              onClick={() => setAccepted((current) => !current)}
            >
              {accepted ? "Undo" : "Accept"}
            </Button>
          }
        />
      </div>
      <div className="rounded-md border border-border bg-card p-4">
        <AnswerLedger
          question="Who approved the budget?"
          claim="Nothing in the sources you allowed says who approved it."
          evidence={[]}
          scope="docs · 1 of 4 sources"
        />
      </div>
    </div>
  );
}

const demoSources = [
  { id: "docs", label: "Docs", icon: <BookOpen aria-hidden="true" /> },
  { id: "tasks", label: "Tasks", icon: <ClipboardList aria-hidden="true" /> },
  {
    id: "code",
    label: "Code",
    icon: <GitCommitHorizontal aria-hidden="true" />,
  },
  { id: "chat", label: "Chat", icon: <MessageCircle aria-hidden="true" /> },
];

// Illustrative only: a host would answer from its own sources.
const demoAnswers: Record<
  string,
  { claim: string; evidence: { source: string; detail: string }[] }
> = {
  "What changed this week?": {
    claim:
      "Pricing moved to annual-first, and the onboarding spec gained a consent step.",
    evidence: [
      { source: "Docs", detail: "Q1 pricing · rev 14" },
      { source: "Chat", detail: "#launch · 3 threads" },
      { source: "Tasks", detail: "ONB-212 closed" },
    ],
  },
  "What is blocking the launch?": {
    claim:
      "Two things: the payments review is unapproved, and the mobile portal fix has not shipped.",
    evidence: [
      { source: "Tasks", detail: "PAY-88 · awaiting review" },
      { source: "Code", detail: "PR #431 · open" },
      { source: "Chat", detail: "#client-portal · Sam, yesterday" },
    ],
  },
  "Draft a reply to the review": {
    claim:
      "A short reply thanking the reviewer and confirming the two requested changes.",
    evidence: [
      { source: "Code", detail: "PR #431 · 2 comments" },
      { source: "Docs", detail: "review notes" },
    ],
  },
};

type DemoAnswer = {
  question: string;
  claim: string;
  evidence: { source: string; detail: string }[];
  scope: string;
};

export function AssistantPanelExample() {
  const [value, setValue] = useState("");
  const [off, setOff] = useState<string[]>([]);
  const [answer, setAnswer] = useState<DemoAnswer | null>(null);
  const [shown, setShown] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const sources: AssistantPanelSource[] = demoSources.map((source) => ({
    ...source,
    active: !off.includes(source.id),
  }));
  const arriving = answer !== null && shown < answer.claim.length;

  // Stands in for a streamed answer: nothing is asked of any model.
  useEffect(() => {
    if (!arriving) return;
    const timer = window.setInterval(
      () => setShown((current) => current + 3),
      24,
    );
    return () => window.clearInterval(timer);
  }, [arriving]);

  const ask = (question: string) => {
    const allowed = sources.filter((source) => source.active);
    const known = demoAnswers[question];
    setAnswer({
      question,
      claim:
        known?.claim ??
        "This demo has no answer for that. A host would answer from the sources you allowed.",
      evidence: (known?.evidence ?? []).filter((entry) =>
        allowed.some((source) => source.label === entry.source),
      ),
      scope: `${allowed.map((source) => source.label.toLowerCase()).join(", ")} · ${allowed.length} of ${sources.length} sources`,
    });
    setShown(0);
    setAccepted(false);
    setValue("");
  };

  return (
    <AssistantPanel
      className="max-w-xl"
      title="What do you want to know?"
      value={value}
      onValueChange={setValue}
      onAsk={ask}
      working={arriving}
      sources={sources}
      onSourceToggle={(id, active) =>
        setOff((current) =>
          active ? current.filter((entry) => entry !== id) : [...current, id],
        )
      }
      suggestions={Object.keys(demoAnswers)}
    >
      {answer ? (
        <AnswerLedger
          question={answer.question}
          claim={answer.claim.slice(0, shown)}
          pending={arriving}
          evidence={answer.evidence}
          scope={answer.scope}
          status={{
            label: accepted ? "Accepted by you" : "Not yet accepted",
            settled: accepted,
          }}
          actions={
            <>
              <Button
                density="compact"
                variant={accepted ? "outline" : "primary"}
                disabled={arriving}
                onClick={() => setAccepted((current) => !current)}
              >
                {accepted ? "Undo" : "Accept"}
              </Button>
              <Button density="compact" onClick={() => setAnswer(null)}>
                Dismiss
              </Button>
            </>
          }
        />
      ) : null}
    </AssistantPanel>
  );
}

const familiarChoices = [
  { value: "nova", label: "Nova", detail: "supreme" },
  { value: "sage", label: "Sage", detail: "weaver" },
  { value: "cody", label: "Cody", detail: "builder" },
  { value: "salem", label: "Salem", detail: "sentinel" },
  { value: "lucian", label: "Lucian", detail: "muse" },
  { value: "thoth", label: "Thoth", detail: "examiner", disabled: true },
];

export function ParticleSelectExample() {
  const [familiar, setFamiliar] = useState<string | null>("nova");
  return (
    <div className="grid w-full max-w-sm gap-3">
      <ParticleSelect
        label="Familiar"
        items={familiarChoices}
        value={familiar}
        onValueChange={setFamiliar}
        className="w-full"
      />
      <ParticleSelect
        label="Familiar"
        items={familiarChoices}
        placeholder="No particles"
        particles={false}
        className="w-full"
      />
      <ParticleSelect
        label="Familiar"
        items={familiarChoices}
        defaultValue="sage"
        disabled
        className="w-full"
      />
    </div>
  );
}

const pause = (time: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, time));

export function FoldSendExample() {
  const [attempts, setAttempts] = useState(0);
  return (
    <div className="flex flex-wrap items-center justify-center gap-6 pt-16">
      <FoldSend size="large" onSend={() => pause(900)} />
      <FoldSend
        size="large"
        variant="primary"
        label="Send"
        onSend={() => pause(900)}
      />
      <FoldSend
        label="Fails once"
        onSend={async () => {
          setAttempts(attempts + 1);
          await pause(600);
          if (attempts % 2 === 0) throw new Error("No connection");
        }}
      />
      <FoldSend size="compact" label="Send" onSend={() => pause(600)} />
      <FoldSend label="Unavailable" disabled />
    </div>
  );
}

export function HoldSealExample() {
  const [sealed, setSealed] = useState(false);
  return (
    <div className="grid justify-items-start gap-4">
      <HoldSeal
        sealed={sealed}
        onSeal={() => setSealed(true)}
        hint="Cody can then merge pull request 214."
        record="Val, just now"
      />
      <HoldSeal
        sealed
        onSeal={() => undefined}
        record="Val, yesterday at 16:20"
      />
      <Button
        variant="ghost"
        disabled={!sealed}
        onClick={() => setSealed(false)}
      >
        Start again
      </Button>
    </div>
  );
}

export function MoonProgressExample() {
  const [files, setFiles] = useState(3);
  return (
    <div className="grid justify-items-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-6">
        {[0, 0.25, 0.5, 0.75, 1].map((value) => (
          <MoonProgress
            key={value}
            label={`Example at ${value * 100} percent`}
            value={value}
            className="size-10"
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <MoonProgress
          label="Files read"
          value={files / 8}
          valueText={`${files} of 8 files`}
          className="size-24"
        />
        <div className="grid justify-items-start gap-2">
          <span className="numeric text-sm">{files} of 8 files</span>
          <Button onClick={() => setFiles((files + 1) % 9)}>
            Read one more
          </Button>
        </div>
        <MoonProgress label="Waiting for a familiar" className="size-24" />
      </div>
    </div>
  );
}

const exampleThread: SessionThreadProps = {
  label: "Session 41, 38 minutes",
  now: 38,
  clients: [
    { id: "laptop", label: "Laptop", spans: [[0, 12], [31]] },
    { id: "phone", label: "Phone", spans: [[15, 22]] },
  ],
  events: [
    { at: 12, label: "Laptop closed. The run carried on." },
    { at: 26, label: "Tests passed: 178 of 178." },
    { at: 31, label: "Laptop returned to the same session." },
  ],
};

export function SessionThreadExample() {
  return (
    <SessionThread {...exampleThread} running className="w-full max-w-xl" />
  );
}

export function LetterPageExample() {
  return (
    <LetterPage
      heading="h2"
      title="Write to Sage"
      description="Ask for research, or hand over a question you have been carrying."
      recipient="Sage"
      recipientDetail="Research familiar"
      defaultLetter={{
        subject: "Session recovery",
        body: "How do other tools show a session that kept going while its window was closed? Three good examples would be plenty.",
      }}
      terms={[
        { label: "What goes", detail: "This letter. No files are attached." },
        { label: "Who can read it", detail: "You and Sage." },
        { label: "What comes back", detail: "A claim, with its sources." },
      ]}
      onSend={() => pause(1100)}
    />
  );
}

export function DecisionPageExample() {
  const [approved, setApproved] = useState(false);
  return (
    <DecisionPage
      heading="h2"
      title="Merge the session recovery fix?"
      description="Cody finished this while you were away and needs a person to approve it."
      claim="A session now keeps its place when the window closes and opens again."
      evidence={[
        { source: "Tests", detail: "178 of 178 passed" },
        { source: "Pull request", detail: "#214 · 6 files" },
      ]}
      scope="Desktop only. Phones were not tested."
      thread={exampleThread}
      approved={approved}
      onApprove={() => setApproved(true)}
      consequence="Cody can then merge pull request 214."
      record="Val, just now"
      actions={<Button>Send back</Button>}
    />
  );
}

export function LostThreadPageExample() {
  return (
    <LostThreadPage
      heading="h2"
      path="/sessions/41/notes"
      actions={
        <Button render={<a href="#library-overview" />} nativeButton={false}>
          Back to the library
        </Button>
      }
    />
  );
}

export function FuseButtonExample() {
  const [archived, setArchived] = useState(false);
  return (
    <div className="grid justify-items-center gap-6 pt-6">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <FuseButton
          size="large"
          onAct={() => setArchived(true)}
          onUndo={() => setArchived(false)}
        />
        <FuseButton
          label="Close session"
          undoLabel="Keep open"
          doneLabel="Closed"
          undoHint="Press again, or press Escape, to keep it open."
          undoFor={8000}
          onAct={() => undefined}
          onUndo={() => undefined}
        />
        <FuseButton
          size="compact"
          label="Mute"
          doneLabel="Muted"
          undoFor={3000}
          onAct={() => undefined}
          onUndo={() => undefined}
        />
        <FuseButton
          label="Unavailable"
          disabled
          onAct={() => undefined}
          onUndo={() => undefined}
        />
      </div>
      <p className="m-0 text-sm text-muted-foreground">
        {archived ? "Session 41 is archived." : "Session 41 is in your list."}
      </p>
    </div>
  );
}

/** A made-up voice, so the page never has to ask for a microphone. */
async function openExampleVoice() {
  const context = new AudioContext();
  await context.resume();
  const voice = context.createOscillator();
  const volume = context.createGain();
  const output = context.createMediaStreamDestination();
  voice.type = "sawtooth";
  voice.frequency.value = 140;
  volume.gain.value = 0;
  let at = context.currentTime + 0.15;
  for (let word = 0; word < 400; word += 1) {
    const length = 0.09 + 0.13 * Math.abs(Math.sin(word * 2.3));
    const loud = 0.12 + 0.5 * Math.abs(Math.sin(word * 1.7 + 0.6));
    volume.gain.setTargetAtTime(loud, at, 0.02);
    volume.gain.setTargetAtTime(0, at + length, 0.03);
    at += length + (word % 5 === 4 ? 0.5 : 0.08);
  }
  voice.connect(volume).connect(output);
  voice.start();
  const track = output.stream.getAudioTracks()[0]!;
  const stop = track.stop.bind(track);
  track.stop = () => {
    stop();
    void context.close();
  };
  return output.stream;
}

const voiceOutcomes: Record<VoicePillStop["reason"], string> = {
  finished: "Kept",
  cancelled: "Thrown away after",
  interrupted: "Interrupted after",
};

export function VoicePillExample() {
  const [microphone, setMicrophone] = useState(false);
  const [last, setLast] = useState<VoicePillStop>();
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-6">
      <div className="flex items-center gap-6 ps-[min(9rem,44vw)]">
        <VoicePill
          size="large"
          openStream={microphone ? undefined : openExampleVoice}
          onStart={() => setLast(undefined)}
          onStop={setLast}
        />
      </div>
      <p className="m-0 text-sm text-muted-foreground">
        {last
          ? `${voiceOutcomes[last.reason]} ${(last.duration / 1000).toFixed(1)} seconds.`
          : "Tap to start and stop. Or hold to talk, and slide away to cancel."}
      </p>
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={microphone} onCheckedChange={setMicrophone} />
        Use my microphone
      </label>
      <div className="flex flex-wrap items-center justify-end gap-x-10 gap-y-4 ps-[min(9rem,44vw)]">
        <VoicePill
          label="Dictate without a microphone"
          openStream={() => Promise.reject(new Error("Blocked"))}
        />
        <VoicePill label="Unavailable" disabled />
      </div>
    </div>
  );
}

export function RubberSegmentExample() {
  const [view, setView] = useState<"day" | "week" | "month" | "year">("week");
  const [reader, setReader] = useState<"me" | "coven" | "everyone">("coven");
  const [mode, setMode] = useState<"chat" | "plan">("chat");
  return (
    <div className="grid justify-items-center gap-6">
      <RubberSegment
        size="large"
        aria-label="Range"
        value={view}
        onValueChange={setView}
        options={[
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
          { value: "year", label: "Year" },
        ]}
      />
      <RubberSegment
        aria-label="Who can read it"
        equalWidth={false}
        value={reader}
        onValueChange={setReader}
        options={[
          { value: "me", label: "Me" },
          { value: "coven", label: "My coven" },
          { value: "everyone", label: "Everyone" },
        ]}
      />
      <RubberSegment
        size="compact"
        aria-label="Mode"
        value={mode}
        onValueChange={setMode}
        options={[
          {
            value: "chat",
            label: (
              <>
                <MessageCircle aria-hidden="true" />
                Chat
              </>
            ),
          },
          {
            value: "plan",
            label: (
              <>
                <ClipboardList aria-hidden="true" />
                Plan
              </>
            ),
          },
        ]}
      />
    </div>
  );
}

const melody = [220, 277.18, 329.63, 440, 369.99, 329.63, 277.18, 246.94];

/** Eighteen seconds of a soft plucked tune, made here rather than fetched. */
function exampleRecording() {
  if (typeof AudioBuffer !== "function") return undefined;
  const sampleRate = 12000;
  const audio = new AudioBuffer({ length: sampleRate * 18, sampleRate });
  const sound = audio.getChannelData(0);
  const beat = 0.45;
  for (let index = 0; index < sound.length; index += 1) {
    const time = index / sampleRate;
    const note = Math.floor(time / beat);
    const since = time - note * beat;
    const swell = 0.35 + 0.65 * Math.abs(Math.sin(note * 0.41 + 0.4));
    const shape =
      Math.min(1, since * 80) *
      Math.min(1, (beat - since) * 40) *
      Math.exp(-since * 5);
    const turn = 2 * Math.PI * melody[note % melody.length]! * time;
    sound[index] =
      0.28 * swell * shape * (Math.sin(turn) + 0.25 * Math.sin(turn * 2));
  }
  return audio;
}

const examplePeaks = Array.from({ length: 240 }, (_, index) =>
  Math.abs(Math.sin(index * 0.21) * Math.cos(index * 0.047 + 1)),
);

export function TrimRangeExample() {
  const [audio] = useState(exampleRecording);
  const [kept, setKept] = useState<TrimRangeValue>([3.6, 12.2]);
  const [quiet, setQuiet] = useState<TrimRangeValue>([0, 42]);
  return (
    <div className="grid w-full justify-items-center gap-6">
      <TrimRange
        label="Trim the voice note"
        audio={audio}
        duration={18}
        value={kept}
        onValueChange={setKept}
        minLength={1}
      />
      <TrimRange
        label="Trim from loudness alone"
        peaks={examplePeaks}
        duration={64}
        step={1}
        minLength={5}
        value={quiet}
        onValueChange={setQuiet}
      />
    </div>
  );
}

function ToastButtons() {
  const toasts = useSwipeToast();
  const [archived, setArchived] = useState(false);
  return (
    <div className="grid justify-items-center gap-4">
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          onClick={() => {
            setArchived(true);
            const id = toasts.add({
              type: "done",
              title: "Session 41 archived",
              description: "Nothing was deleted.",
              actionProps: {
                children: "Undo",
                onClick: () => {
                  setArchived(false);
                  toasts.close(id);
                },
              },
            });
          }}
        >
          Archive a session
        </Button>
        <Button
          onClick={() =>
            toasts.add({
              type: "waiting",
              title: "Sage is still reading",
              description: "Two of eight files are left.",
            })
          }
        >
          Ask after Sage
        </Button>
        <Button
          onClick={() =>
            toasts.add({
              type: "failed",
              priority: "high",
              title: "The preview did not load",
              description: "The draft is safe. Try again from the page.",
            })
          }
        >
          Fail to load
        </Button>
      </div>
      <p className="m-0 text-sm text-muted-foreground">
        {archived ? "Session 41 is archived." : "Session 41 is in your list."}
      </p>
    </div>
  );
}

export function SwipeToastExample() {
  return (
    <SwipeToast>
      <ToastButtons />
    </SwipeToast>
  );
}

const dayOfWork = [
  0, 0, 0, 0, 0, 0, 310, 1240, 2860, 4120, 5480, 4930, 3110, 1480, 2240, 5120,
  7460, 8240, 7610, 5980, 3220, 0, 0, 640, 1900, 3480, 4260, 3910, 2150, 980,
  420,
].map((value, index) => ({
  label: `${String(8 + Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
  value,
}));

export function ActivityRibbonExample() {
  return (
    <div className="grid w-full justify-items-center gap-6">
      <ActivityRibbon label="Tokens used" unit="tokens" data={dayOfWork} />
      <ActivityRibbon
        label="Files read"
        unit="files"
        height={48}
        data={[3, 9, 4, 12, 7, 2, 5].map((value, index) => ({
          label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]!,
          value,
        }))}
      />
      <ActivityRibbon label="Commands run" data={[]} />
    </div>
  );
}

export function RewriteDiffExample() {
  const [text, setText] = useState<string>();
  const [round, setRound] = useState(0);
  return (
    <div className="grid min-h-96 w-full content-start justify-items-center gap-4">
      <RewriteDiff
        key={round}
        title="Sage suggests three edits"
        original="We can meet on Friday to review the design. Please bring your notes, and we will decide what ships."
        suggestion="We can meet on Thursday to finish the design. Please bring your notes, and we will decide together what ships."
        onTextChange={setText}
      />
      <p className="m-0 max-w-lg text-sm text-muted-foreground">
        {text ?? "Your words stay as they are until you accept an edit."}
      </p>
      <Button
        variant="ghost"
        density="compact"
        onClick={() => {
          setText(undefined);
          setRound(round + 1);
        }}
      >
        Start over
      </Button>
    </div>
  );
}

const exampleSources: SourceStackSource[] = [
  {
    id: "adr",
    title: "Decision record 14: who may write",
    standing: "cited",
    origin: "docs/decisions/0014.md",
    excerpt: "A familiar may propose a change. Only a person may accept it.",
  },
  {
    id: "wcag",
    title: "Understanding 2.5.7: Dragging Movements",
    standing: "cited",
    href: "https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html",
  },
  {
    id: "notes",
    title: "Review notes, 12 December",
    standing: "read",
    origin: "memory/2026-12-12.md",
  },
  {
    id: "thread",
    title: "An older thread on approvals",
    standing: "unopened",
    origin: "Sign-in needed",
  },
];

export function SourceStackExample() {
  const [open, setOpen] = useState(false);
  const [followed, setFollowed] = useState<string>();
  const cite = (id: string, number: number) => (
    <button
      type="button"
      aria-label={`Show source ${number}`}
      className="numeric mx-0.5 inline-grid size-6 cursor-pointer place-items-center rounded-full border border-border bg-card align-text-bottom text-xs text-foreground hover:border-presence focus-visible:outline-2 focus-visible:outline-ring"
      onClick={() => {
        setOpen(true);
        setFollowed(id);
      }}
    >
      {number}
    </button>
  );
  return (
    <div className="grid min-h-[42rem] w-full content-start justify-items-center gap-5">
      <p className="editorial m-0 max-w-md text-lg leading-8">
        Approval stays with a person {cite("adr", 1)}, and holding a button
        needs a way that asks for no holding {cite("wcag", 2)}.
      </p>
      <SourceStack
        sources={exampleSources}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setFollowed(undefined);
        }}
        highlighted={followed}
      />
      <SourceStack sources={[]} />
    </div>
  );
}

const coven = [
  { id: "cody", name: "Cody", role: "Code" },
  { id: "charm", name: "Charm", role: "Words" },
  { id: "sage", name: "Sage", role: "Research" },
  { id: "echo", name: "Echo", unavailable: "Away until morning" },
];

export function FamiliarRelayExample() {
  const [familiar, setFamiliar] = useState<string>();
  const [delivery, setDelivery] = useState<FamiliarRelayDelivery>("chosen");
  const [refuse, setRefuse] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function hand() {
    setDelivery("sending");
    timer.current = setTimeout(
      () => setDelivery(refuse ? "failed" : "received"),
      1900,
    );
  }

  return (
    <div className="grid w-full max-w-lg gap-5">
      <FamiliarRelay
        familiars={coven}
        value={familiar}
        onValueChange={(id) => {
          setFamiliar(id);
          setDelivery("chosen");
        }}
        delivery={delivery}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {delivery === "received" ? (
          <Button
            variant="outline"
            onClick={() => {
              setFamiliar(undefined);
              setDelivery("chosen");
            }}
          >
            Hand over something else
          </Button>
        ) : (
          <Button disabled={!familiar || delivery === "sending"} onClick={hand}>
            {delivery === "failed" ? "Try again" : "Hand it over"}
          </Button>
        )}
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={refuse} onCheckedChange={setRefuse} />
          Lose it on the way
        </label>
      </div>
    </div>
  );
}

export function ContextDialExample() {
  return (
    <div className="grid min-h-[30rem] w-full content-start justify-items-center gap-4">
      <ContextDial
        defaultOpen
        total={128_000}
        parts={[
          { id: "conversation", label: "Conversation", tokens: 43_200 },
          { id: "files", label: "Files", tokens: 24_800 },
          { id: "tools", label: "Tool results", tokens: 10_800 },
          { id: "instructions", label: "Instructions", tokens: 3_120 },
        ]}
      />
      <ContextDial
        label="Sage's window"
        total={200_000}
        used={171_400}
        parts={[
          { id: "sources", label: "Sources", tokens: 118_000 },
          { id: "notes", label: "Notes", tokens: 31_900 },
        ]}
      />
      <ContextDial
        label="Draft request"
        total={32_000}
        parts={[
          { id: "files", label: "Files", tokens: 29_400 },
          { id: "message", label: "Message", tokens: 5_150 },
        ]}
      />
    </div>
  );
}

const frameGroups: NavTreeGroup[] = [
  {
    id: "places",
    items: [
      { id: "inbox", label: "Inbox", icon: <Inbox />, badge: "4" },
      { id: "runs", label: "Runs", icon: <CirclePlay /> },
      { id: "library", label: "Library", icon: <BookOpen /> },
    ],
  },
];

export function AppFrameExample() {
  const [place, setPlace] = useState("runs");
  return (
    <AppFrame
      variant="inset"
      landmarks={false}
      className="h-80! max-w-[44rem] rounded-[var(--radius-3)] border border-border"
    >
      <FrameBody>
        <FramePanel
          id="places"
          label="Places"
          collapse="icons"
          defaultWidth={200}
          minWidth={160}
          maxWidth={280}
          resizable
          drawerBelow={480}
        >
          <div className="p-2">
            <NavTree
              label="Places"
              groups={frameGroups}
              current={place}
              onSelect={setPlace}
            />
          </div>
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="places" label="Places" />
            <span className="min-w-0 flex-1 truncate font-medium">Runs</span>
            <FrameToggle panel="details" label="Details" side="end" />
          </FrameBar>
          <FrameScroll label="Page" className="p-4 text-muted-foreground">
            Your page goes here. Drag an edge, or put a panel away.
          </FrameScroll>
        </FrameMain>
        <FramePanel
          id="details"
          label="Details"
          side="end"
          defaultWidth={170}
          drawerBelow={620}
        >
          <p className="m-0 p-4 text-muted-foreground">What you chose.</p>
        </FramePanel>
      </FrameBody>
    </AppFrame>
  );
}

const treeGroups: NavTreeGroup[] = [
  {
    id: "tokenizer",
    label: "Tokenizer",
    foldable: true,
    items: [
      { id: "plan", label: "Plan" },
      {
        id: "sessions",
        label: "Sessions",
        children: [
          { id: "fields", label: "Split field reader", detail: "Yesterday" },
          {
            id: "escapes",
            label: "Keep escaped delimiters",
            detail: "Two minutes ago",
          },
          { id: "suite", label: "Shorten the suite", detail: "Monday" },
        ],
      },
      { id: "archive", label: "Archive", disabled: true },
    ],
  },
  {
    id: "release",
    label: "Release notes",
    foldable: true,
    folded: true,
    items: [{ id: "draft", label: "Draft the changelog" }],
  },
];

export function NavTreeExample() {
  const [current, setCurrent] = useState("escapes");
  return (
    <NavTree
      label="Sessions"
      groups={treeGroups}
      current={current}
      onSelect={setCurrent}
      branches
      className="w-full max-w-72"
    />
  );
}

const menuArt = {
  bars: (
    <svg viewBox="0 0 200 120" fill="none">
      <path d="M16 104h168" className="stroke-border" />
      {[36, 52, 44, 66, 76, 96].map((height, index) => (
        <rect
          key={index}
          x={24 + index * 28}
          y={104 - height}
          width="16"
          height={height}
          className={index === 5 ? "fill-foreground" : "fill-foreground/20"}
        />
      ))}
    </svg>
  ),
  page: (
    <svg viewBox="0 0 200 120" fill="none" stroke="currentColor">
      <rect x="62" y="14" width="76" height="94" rx="2" />
      <path d="M76 34h48M76 46h30M76 58h40M76 70h22" strokeDasharray="2 3" />
    </svg>
  ),
  theme: (
    <svg viewBox="0 0 200 120" fill="none" stroke="currentColor">
      <circle cx="100" cy="60" r="34" />
      <path d="M100 26a34 34 0 0 0 0 68Z" className="fill-foreground/20" />
    </svg>
  ),
  person: (
    <svg viewBox="0 0 200 120" fill="none" stroke="currentColor">
      <circle cx="100" cy="46" r="18" />
      <path d="M64 104c4-20 18-30 36-30s32 10 36 30" />
    </svg>
  ),
};

const menuCommands: CommandMenuItem[] = [
  {
    id: "runs",
    group: "Suggested",
    label: "Open run report",
    description: "What your familiars finished, week by week.",
    icon: <ChartNoAxesColumn />,
    shortcut: ["G", "R"],
    actionLabel: "Open report",
    preview: menuArt.bars,
    facts: [
      { label: "This week", value: "96 runs" },
      { label: "Against last week", value: "+26%" },
    ],
    evidence: "src session ledger · finished runs only · as of today 09:00",
  },
  {
    id: "session",
    group: "Suggested",
    label: "New session",
    description: "Starts a blank session. You pick the familiar next.",
    icon: <SquarePen />,
    shortcut: ["C", "S"],
    actionLabel: "Start session",
    preview: menuArt.page,
    evidence: "nothing runs until you send",
  },
  {
    id: "theme",
    group: "Suggested",
    label: "Change theme",
    description: "Light, dark, or whatever your computer is set to.",
    icon: <Palette />,
    opensMore: true,
    actionLabel: "Choose theme",
    preview: menuArt.theme,
    evidence: "current · dark · applies to this device",
  },
  {
    id: "summon",
    group: "Suggested",
    label: "Summon a familiar",
    description: "Adds a familiar to this Coven with a lane of its own.",
    icon: <UserPlus />,
    shortcut: ["C", "F"],
    actionLabel: "Begin summoning",
    preview: menuArt.page,
    evidence: "you review its identity before it joins",
  },
  {
    id: "board",
    group: "Go to",
    label: "Board",
    description: "Every task, with who holds it.",
    icon: <LayoutGrid />,
    shortcut: ["G", "B"],
    actionLabel: "Go to Board",
    preview: menuArt.page,
  },
  {
    id: "library",
    group: "Go to",
    label: "Library",
    description: "The documents your familiars may read.",
    icon: <BookOpen />,
    shortcut: ["G", "L"],
    actionLabel: "Go to Library",
    preview: menuArt.page,
  },
  {
    id: "settings",
    group: "Go to",
    label: "Settings",
    description: "Your account, your harnesses and your boundaries.",
    icon: <Settings />,
    shortcut: ["G", "S"],
    actionLabel: "Open Settings",
    preview: menuArt.page,
  },
  {
    id: "nova",
    group: "Familiars",
    label: "Nova",
    description: "Supreme",
    initials: "No",
    actionLabel: "View profile",
    preview: menuArt.person,
  },
  {
    id: "sage",
    group: "Familiars",
    label: "Sage",
    description: "Weaver",
    initials: "Sa",
    actionLabel: "View profile",
    preview: menuArt.person,
  },
  {
    id: "cody",
    group: "Familiars",
    label: "Cody",
    description: "Builder",
    initials: "Co",
    actionLabel: "View profile",
    preview: menuArt.person,
  },
];

export function CommandMenuExample() {
  const [open, setOpen] = useState(true);
  const [ran, setRan] = useState<string | undefined>();
  if (!open)
    return (
      <div className="grid w-full max-w-3xl place-items-center gap-3 rounded-lg border border-border bg-popover p-10 text-sm text-muted-foreground">
        Menu closed.
        <Button onClick={() => setOpen(true)}>Open it again</Button>
      </div>
    );
  return (
    <CommandMenu
      className="max-w-3xl"
      items={menuCommands}
      status={ran}
      onQueryChange={() => setRan(undefined)}
      onRun={(item) =>
        setRan(`Ran · ${(item.actionLabel ?? item.label).toLowerCase()}`)
      }
      onClose={() => {
        setOpen(false);
        setRan(undefined);
      }}
    />
  );
}

export function PaneSplitExample() {
  return (
    <div className="h-72 w-full max-w-[40rem] overflow-hidden rounded-[var(--radius-3)] border border-border bg-card text-sm">
      <PaneSplit label="Resize draft and notes" defaultSize={58}>
        <p className="editorial m-0 overflow-auto p-4 text-base/7">
          The parser read a backslash and a comma as two marks. It now reads
          them as one.
        </p>
        <PaneSplit label="Resize notes and tests" direction="column">
          <p className="m-0 overflow-auto p-4 text-muted-foreground">
            Say which files change.
          </p>
          <p className="numeric m-0 overflow-auto p-4 text-xs">3 passed</p>
        </PaneSplit>
      </PaneSplit>
    </div>
  );
}

export function SkeletonExample() {
  return (
    <div
      role="status"
      aria-label="Loading session"
      className="grid w-full max-w-72 gap-3"
    >
      <Skeleton strong className="h-4 w-3/5" />
      <Skeleton />
      <Skeleton className="w-11/12" />
      <Skeleton className="w-2/3" />
    </div>
  );
}

const scrollNotes = [
  ["Nova", "Opened the launch thread and assigned the three open reviews."],
  ["Sage", "Linked the pricing notes to the onboarding spec, revision 14."],
  [
    "Cody",
    "Fixed the mobile portal layout. The pull request is waiting on review.",
  ],
  ["Salem", "Checked the upload boundary. Nothing leaves the project root."],
  ["Thoth", "Read the consumer test output and found one stale snapshot."],
  [
    "Lucian",
    "Redrew the dropzone door as an arch so it stops reading as a garage.",
  ],
  ["Echo", "Filed the week's decisions under the launch record."],
  ["Astra", "Moved the payments review ahead of the portal fix."],
  ["Charm", "Rewrote the empty states to say what can be added."],
  ["Kitty", "Added the missing focus outline to the tab panel."],
];

export function ParticleScrollExample() {
  return (
    <ParticleScroll
      label="This week"
      className="h-72 w-full max-w-md rounded-md border border-border bg-card"
    >
      <ul className="m-0 list-none p-0">
        {scrollNotes.map(([name, note]) => (
          <li
            key={name}
            className="border-b border-border px-4 py-3 text-sm last:border-b-0"
          >
            <span className="font-medium">{name}</span>
            <span className="mt-0.5 block text-muted-foreground">{note}</span>
          </li>
        ))}
      </ul>
    </ParticleScroll>
  );
}

export function DecryptRevealExample() {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="grid w-full max-w-md gap-2">
      <DecryptReveal
        revealed={revealed}
        className="rounded-md border border-border p-4"
      >
        <p className="numeric m-0 text-[0.6875rem] text-muted-foreground">
          Sealed note · Salem, sentinel
        </p>
        <p className="editorial mt-1 mb-0 text-lg leading-7 font-semibold">
          The upload boundary held.
        </p>
        <p className="mt-1 mb-0 text-sm text-muted-foreground">
          Nothing left the project root this week. Two requests were refused for
          reaching outside it, and both are in the session ledger.
        </p>
        <dl className="mt-3 mb-0 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-sm border border-border p-2">
            <dt className="text-xs text-muted-foreground">Requests checked</dt>
            <dd className="numeric m-0 font-medium">1,284</dd>
          </div>
          <div className="rounded-sm border border-border p-2">
            <dt className="text-xs text-muted-foreground">Refused</dt>
            <dd className="numeric m-0 font-medium">2</dd>
          </div>
        </dl>
      </DecryptReveal>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-xs text-muted-foreground">
          {revealed ? "Unsealed." : "Move over the note to read through it."}
        </p>
        <Button
          density="compact"
          aria-pressed={revealed}
          onClick={() => setRevealed((current) => !current)}
        >
          {revealed ? "Seal again" : "Unseal"}
        </Button>
      </div>
    </div>
  );
}
