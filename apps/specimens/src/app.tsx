/// <reference types="vite/client" />

import {
  ActivityItem,
  AttachmentChip,
  BudgetPill,
  Button,
  buttonVariants,
  Card,
  cn,
  ContextMeter,
  MetricDisplay,
  ModeSwitch,
  PlanRow,
  ResourceRow,
  Separator,
  SessionHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToolMix,
  TooltipProvider,
  TranscriptTurn,
  type ComposerMode,
} from "@opencoven/ui";
import { ArrowLeft, ArrowRight, ArrowUpRight, Moon, Sun } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { AppSidebar, type Surface } from "./app-sidebar";
import { ComposerDemo, RunRailDemo } from "./block-demos";
import { repository } from "./catalog";
import { CodeSnippet } from "./code-snippet";
import { ComponentPreview } from "./component-preview";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./components/ui/breadcrumb";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "./components/ui/sidebar";
import { CopyName } from "./copy-name";
import { Lab } from "./lab";
import { labScenes, labSets } from "./lab-scenes";
import { LayoutMiniature, LayoutPage } from "./layout-page";
import { type LayoutGroup, layouts } from "./layouts";
import {
  AppFrameExample,
  NavTreeExample,
  PaneSplitExample,
  SkeletonExample,
  BoundaryMapExample,
  BrowserWindowExample,
  ButtonExample,
  CommandReceiptExample,
  ConnectionStatusExample,
  NotificationItemExample,
  NotificationPanelExample,
  DeveloperSurfaceExample,
  DialogSurfaceExample,
  DropzoneExample,
  DecryptRevealExample,
  ParticleScrollExample,
  CommandMenuExample,
  ParticleSelectExample,
  FoldSendExample,
  FuseButtonExample,
  VoicePillExample,
  RubberSegmentExample,
  TrimRangeExample,
  SwipeToastExample,
  ActivityRibbonExample,
  RewriteDiffExample,
  SourceStackExample,
  FamiliarRelayExample,
  ContextDialExample,
  HoldSealExample,
  MoonProgressExample,
  SessionThreadExample,
  LetterPageExample,
  DecisionPageExample,
  LostThreadPageExample,
  AnswerLedgerExample,
  AssistantPanelExample,
  SourceConfluenceExample,
  DisclosureExample,
  FanHoverExample,
  SimpleGraphExample,
  SummoningAltarExample,
  UploadPanelExample,
  FilePickerButtonExample,
  CheckboxExample,
  RangeInputExample,
  SwitchExample,
  TextareaExample,
  SegmentedControlExample,
  CompletionPaletteExample,
  FailureSurfaceExample,
  RecoveryCardExample,
  FamiliarProfileCardExample,
  SendControlExample,
} from "./examples";

const density = "compact";

// lucide-react 1.x no longer ships brand marks, so the GitHub mark is inlined.
function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57v-2.02c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .3" />
    </svg>
  );
}

type Scheme = "light" | "dark";
type SpecimenGroup =
  | "Composer"
  | "Run rail"
  | "Foundations"
  | "Frame"
  | "Blocks"
  | "Pages"
  | "Showcase"
  | LayoutGroup;

type Specimen = {
  id: string;
  title: string;
  group: SpecimenGroup;
  description: string;
  states: string;
  preview: ReactNode;
};

function preference(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

const groupOrder: SpecimenGroup[] = [
  "Composer",
  "Run rail",
  "Foundations",
  "Frame",
  "Blocks",
  "Pages",
  "Showcase",
  "Sidebars",
  "Side panels",
  "Workbenches",
];
const componentSources = import.meta.glob<string>(
  "../../../packages/ui/src/{components,components/ui,blocks}/*.tsx",
  { query: "?raw", import: "default", eager: true },
);

const groupDetails: Record<SpecimenGroup, { id: string; description: string }> =
  {
    Composer: {
      id: "group-composer",
      description: "Intent, authority, attachments, and send readiness.",
    },
    "Run rail": {
      id: "group-run-rail",
      description: "Execution evidence, limits, resources, and failure states.",
    },
    Foundations: {
      id: "group-foundations",
      description: "Shared actions and settings controls.",
    },
    Frame: {
      id: "group-frame",
      description:
        "The window, its panels, and the way around. Layouts are made of these.",
    },
    Blocks: {
      id: "group-blocks",
      description: "Public components assembled into reusable agent workflows.",
    },
    Pages: {
      id: "group-pages",
      description: "Whole pages to start from. The words and data are yours.",
    },
    Showcase: {
      id: "group-showcase",
      description:
        "Expressive galleries for profiles and launch pages, not working views.",
    },
    Sidebars: {
      id: "group-sidebars",
      description: "One way around, and one page.",
    },
    "Side panels": {
      id: "group-side-panels",
      description:
        "Something more beside the page: a list, a file, the details.",
    },
    Workbenches: {
      id: "group-workbenches",
      description: "The windows our own tools live in.",
    },
  };

/** Where a page sits: its surface, its group, then itself. */
function Trail({
  home,
  group,
  title,
}: {
  home: { href: string; title: string };
  group: SpecimenGroup;
  title: string;
}) {
  return (
    <Breadcrumb className="specimen-breadcrumb">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href={home.href}>{home.title}</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href={`#${groupDetails[group].id}`}>
            {group}
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function SpecimenPage({
  specimen,
  previous,
  next,
}: {
  specimen: Specimen;
  previous: Specimen | undefined;
  next: Specimen | undefined;
}) {
  // The file says where it lives; its group in the rail does not.
  const [sourcePath, source] =
    Object.entries(componentSources).find(([path]) =>
      path.endsWith(`/${specimen.id}.tsx`),
    ) ?? [];
  const sourceKind = sourcePath?.includes("/blocks/") ? "blocks" : "components";
  const headingId = `${specimen.id}-title`;
  const exportName = specimen.id
    .split("-")
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join("");
  const registryUrl = `https://ui.opencoven.ai/r/${specimen.id}.json`;
  const packagePath = sourcePath
    ?.replace(/^.*\/packages\/ui\/src/, "@opencoven/ui")
    .replace(/\.tsx$/, "");
  const importCode = `import { ${exportName} } from "${packagePath}";`;
  const labScene = labScenes.find((scene) => scene.source === specimen.id);

  return (
    <article
      className="specimen-card"
      id={specimen.id}
      aria-labelledby={headingId}
      data-kind={sourceKind}
      tabIndex={-1}
    >
      <header className="specimen-card__header">
        <Trail
          home={{ href: "#library-overview", title: "Library" }}
          group={specimen.group}
          title={specimen.title}
        />
        <div className="specimen-card__meta">
          <h1 className="specimen-card__title" id={headingId}>
            {specimen.title}
          </h1>
          <span className="specimen-card__kind numeric">
            {specimen.group === "Pages"
              ? "Page"
              : sourceKind === "blocks"
                ? "Block"
                : "Component"}
          </span>
        </div>
        <p className="specimen-card__description">{specimen.description}</p>
      </header>
      <ComponentPreview
        source={source}
        title={specimen.title}
        filename={`${specimen.id}.tsx`}
        meta={
          <>
            <CopyName name={specimen.id} />
            {labScene ? (
              <a className="specimen-lab-link" href={`/lab#${labScene.id}`}>
                Open in Lab <ArrowUpRight aria-hidden="true" />
              </a>
            ) : null}
          </>
        }
      >
        {specimen.preview}
      </ComponentPreview>
      <Tabs defaultValue="cli">
        <TabsList
          variant="line"
          className="specimen-code-tabs"
          aria-label={`${specimen.title} code`}
        >
          <TabsTrigger value="cli">Install</TabsTrigger>
          <TabsTrigger value="react-api">Import</TabsTrigger>
        </TabsList>
        <TabsContent value="cli" className="specimen-documentation">
          <CodeSnippet
            code={`pnpm dlx shadcn@latest add "${registryUrl}"`}
            language="bash"
            label={`Install ${specimen.title}`}
          />
        </TabsContent>
        <TabsContent value="react-api" className="specimen-documentation">
          <CodeSnippet
            code={importCode}
            language="typescript"
            label={`Import ${specimen.title}`}
          />
        </TabsContent>
      </Tabs>
      <footer className="specimen-states">
        <span>Supported states</span>
        <ul aria-label={`${specimen.title} supported states`}>
          {specimen.states.split(", ").map((state) => (
            <li key={state}>{state}</li>
          ))}
        </ul>
      </footer>
      <nav className="specimen-pager" aria-label="More components">
        {previous ? (
          <a href={`#${previous.id}`} rel="prev">
            <ArrowLeft aria-hidden="true" />
            <span>
              <small>Previous</small>
              {previous.title}
            </span>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a href={`#${next.id}`} rel="next">
            <span>
              <small>Next</small>
              {next.title}
            </span>
            <ArrowRight aria-hidden="true" />
          </a>
        ) : null}
      </nav>
    </article>
  );
}

function useSpecimens() {
  const [mode, setMode] = useState<ComposerMode>("do");

  return useMemo<Specimen[]>(
    () => [
      {
        id: "button",
        title: "Button",
        group: "Foundations",
        description: "Actions with a shared hierarchy and focus treatment.",
        states: "default, focus, disabled",
        preview: <ButtonExample />,
      },
      {
        id: "dialog-surface",
        title: "Dialog surface",
        group: "Foundations",
        description:
          "Open a project access dialog and decide, or dismiss it with the backdrop or Escape.",
        states: "closed, open, focus",
        preview: <DialogSurfaceExample />,
      },
      {
        id: "disclosure",
        title: "Disclosure",
        group: "Foundations",
        description: "Expand a summary to read its details.",
        states: "collapsed, expanded, focus",
        preview: <DisclosureExample />,
      },
      {
        id: "segmented-control",
        title: "Segmented control",
        group: "Foundations",
        description:
          "Use arrow keys to focus a layout or select a density. Enter or Space applies a focused layout.",
        states: "selected, focus, disabled",
        preview: <SegmentedControlExample />,
      },
      {
        id: "textarea",
        title: "Textarea",
        group: "Foundations",
        description: "A draft field that grows with its contents.",
        states: "empty, editing, focus",
        preview: <TextareaExample />,
      },
      {
        id: "range-input",
        title: "Range input",
        group: "Foundations",
        description: "Adjust a numeric value within a fixed range.",
        states: "default, focus, disabled",
        preview: <RangeInputExample />,
      },
      {
        id: "particle-select",
        title: "Particle select",
        group: "Foundations",
        description:
          "Choose one option from a menu that assembles out of small squares.",
        states: "closed, open, selected, disabled, particles off",
        preview: <ParticleSelectExample />,
      },
      {
        id: "particle-scroll",
        title: "Particle scroll",
        group: "Foundations",
        description:
          "A scrolling area whose lower edge breaks into grains while more lies below.",
        states: "more below, scrolling, at the end",
        preview: <ParticleScrollExample />,
      },
      {
        id: "decrypt-reveal",
        title: "Decrypt reveal",
        group: "Foundations",
        description:
          "A veil of cipher characters that opens around the pointer or the focused control.",
        states: "veiled, open at pointer, open at focus, revealed",
        preview: <DecryptRevealExample />,
      },
      {
        id: "checkbox",
        title: "Checkbox",
        group: "Foundations",
        description: "Select independent options or the entire group.",
        states: "unchecked, checked, mixed, focus, disabled",
        preview: <CheckboxExample />,
      },
      {
        id: "switch",
        title: "Switch",
        group: "Foundations",
        description:
          "A binary preference with a visible thumb and a stable label.",
        states: "on, off, focus, disabled",
        preview: <SwitchExample />,
      },
      {
        id: "mode-switch",
        title: "Mode switch",
        group: "Composer",
        description:
          "A pressed-state control for Chat, Do, and Plan authority.",
        states: "default, selected, focus, disabled",
        preview: (
          <ModeSwitch value={mode} onValueChange={setMode} density={density} />
        ),
      },
      {
        id: "send-control",
        title: "Send control",
        group: "Composer",
        description:
          "The surface's one filled action, with a stable stop state.",
        states: "ready, running, disabled",
        preview: <SendControlExample density={density} />,
      },
      {
        id: "completion-palette",
        title: "Completion palette",
        group: "Composer",
        description:
          "Keyboard-ready slash commands in a collision-aware overlay.",
        states: "closed, open, focused, disabled",
        preview: <CompletionPaletteExample />,
      },
      {
        id: "attachment-chip",
        title: "Attachment chip",
        group: "Composer",
        description: "A file attachment with explicit operational state.",
        states: "ready, uploading, failed",
        preview: (
          <div className="flex flex-wrap gap-2">
            <AttachmentChip name="spec.md" meta="4.2 KB" />
            <AttachmentChip
              name="preview.png"
              state="uploading"
              progress={62}
            />
            <AttachmentChip name="trace.har" state="failed" meta="too large" />
          </div>
        ),
      },
      {
        id: "file-picker-button",
        title: "File picker button",
        group: "Composer",
        description: "Choose a local file with the keyboard or pointer.",
        states: "ready, focus, selected",
        preview: <FilePickerButtonExample />,
      },
      {
        id: "dropzone",
        title: "Dropzone",
        group: "Composer",
        description:
          "A place to drop files or choose them, reachable by keyboard.",
        states: "ready, dragging, disabled",
        preview: <DropzoneExample />,
      },
      {
        id: "source-confluence",
        title: "Source confluence",
        group: "Composer",
        description:
          "Lines from each source the assistant may read, meeting at the question.",
        states: "all on, some off, none on, working",
        preview: <SourceConfluenceExample />,
      },
      {
        id: "summoning-altar",
        title: "Summoning altar",
        group: "Composer",
        description:
          "A request drawn before it is sent: its words, its sources, and the familiar it calls.",
        states: "empty, drafted, sourced, working",
        preview: <SummoningAltarExample />,
      },
      {
        id: "boundary-map",
        title: "Boundary map",
        group: "Run rail",
        description:
          "What sits inside a boundary, what crosses it, and what stays out of reach.",
        states: "overview, selected, links drawn, links listed",
        preview: <BoundaryMapExample />,
      },
      {
        id: "connection-status",
        title: "Connection status",
        group: "Run rail",
        description:
          "One integration: whether it is reachable, and what it is allowed to do.",
        states: "connected, pending, degraded, disconnected, unavailable",
        preview: <ConnectionStatusExample />,
      },
      {
        id: "command-receipt",
        title: "Command receipt",
        group: "Run rail",
        description:
          "One invocation as evidence: the command, how it ended, and its receipt.",
        states: "accepted, running, succeeded, failed, blocked, unknown",
        preview: <CommandReceiptExample />,
      },
      {
        id: "notification-item",
        title: "Notification item",
        group: "Run rail",
        description:
          "One notification as a claim with its evidence: what happened, where from, and whether it is settled.",
        states: "unread, read, open, settled",
        preview: <NotificationItemExample />,
      },
      {
        id: "answer-ledger",
        title: "Answer ledger",
        group: "Run rail",
        description:
          "An answer as a claim with its evidence, its scope, and whether it was accepted.",
        states: "arriving, open, accepted, unsupported",
        preview: <AnswerLedgerExample />,
      },
      {
        id: "browser-window",
        title: "Browser window",
        group: "Run rail",
        description:
          "Browser chrome that frames a screenshot or a live surface.",
        states: "compact, tabs, paging, autoplay, reduced motion",
        preview: <BrowserWindowExample />,
      },
      {
        id: "familiar-profile-card",
        title: "Familiar profile card",
        group: "Run rail",
        description:
          "A portrait, role, and status for rosters and profile pages.",
        states: "portrait, fallback, compact, detail",
        preview: <FamiliarProfileCardExample />,
      },
      {
        id: "metric-display",
        title: "Metric display",
        group: "Run rail",
        description:
          "Comparable run figures in stable tabular numeric typography.",
        states: "neutral, success, warning, information",
        preview: (
          <Card className="grid grid-cols-3 divide-x divide-border">
            <MetricDisplay value="12.4" unit="k" label="Tokens" />
            <MetricDisplay value={8} label="Files" tone="success" />
            <MetricDisplay value="2:14" label="Elapsed" />
          </Card>
        ),
      },
      {
        id: "simple-graph",
        title: "Simple graph",
        group: "Run rail",
        description:
          "One measure over time, read point by point on hover, touch, or arrow keys.",
        states: "idle, selected, empty, reduced motion",
        preview: <SimpleGraphExample />,
      },
      {
        id: "plan-row",
        title: "Plan row",
        group: "Run rail",
        description:
          "A task step whose icon, text treatment, and label carry state.",
        states: "pending, active, complete, blocked",
        preview: (
          <Card>
            <PlanRow
              title="Read the failing test"
              status="complete"
              duration="0:41"
            />
            <PlanRow title="Run the suite" status="active" />
            <PlanRow title="Write the changelog" status="pending" />
          </Card>
        ),
      },
      {
        id: "activity-item",
        title: "Activity item",
        group: "Run rail",
        description:
          "One append-only tool event using the canonical class mapping.",
        states: "read, write, exec, net, running",
        preview: (
          <div className="run-spine grid gap-1 ps-6">
            <ActivityItem tool="read" target="src/parser.ts" duration="0.3s" />
            <ActivityItem tool="exec" target="pnpm test" duration="6.1s" />
            <ActivityItem tool="write" target="src/parser.ts" duration="0.2s" />
            <ActivityItem tool="net" target="push branch" running />
          </div>
        ),
      },
      {
        id: "resource-row",
        title: "Resource row",
        group: "Run rail",
        description:
          "A direction-aware path row with operation and diff evidence.",
        states: "modified, added, deleted, renamed",
        preview: (
          <Card>
            <ResourceRow
              path="src/parser/tokenizer.ts"
              operation="M"
              additions={34}
              deletions={9}
            />
            <ResourceRow
              path="src/parser/escapes.test.ts"
              operation="A"
              additions={61}
              deletions={0}
            />
          </Card>
        ),
      },
      {
        id: "tool-mix",
        title: "Tool mix",
        group: "Run rail",
        description:
          "A readable summary with one fixed read/exec/write/net order.",
        states: "populated, empty",
        preview: (
          <ToolMix
            values={[
              { tool: "read", value: 38 },
              { tool: "exec", value: 27 },
              { tool: "write", value: 24 },
              { tool: "net", value: 11 },
            ]}
          />
        ),
      },
      {
        id: "failure-surface",
        title: "Failure surface",
        group: "Run rail",
        description:
          "A durable failure receipt with quiet output and explicit next moves.",
        states: "failed, retried",
        preview: <FailureSurfaceExample />,
      },
      {
        id: "recovery-card",
        title: "Recovery card",
        group: "Run rail",
        description:
          "What stopped and the ways on: one main action, quiet alternatives, and details on request.",
        states: "attention, failure, details open, long text, no actions",
        preview: <RecoveryCardExample />,
      },
      {
        id: "context-meter",
        title: "Context meter",
        group: "Run rail",
        description:
          "Window consumption with a fixed threshold and stable numbers.",
        states: "normal, warning, full",
        preview: (
          <div className="grid gap-4">
            <ContextMeter used={82_000} total={200_000} />
            <ContextMeter used={172_000} total={200_000} />
          </div>
        ),
      },
      {
        id: "budget-pill",
        title: "Budget pill",
        group: "Run rail",
        description:
          "Spend against a limit with icon, text weight, and semantic tone.",
        states: "normal, warning, over",
        preview: (
          <div className="flex flex-wrap gap-2">
            <BudgetPill used={0.41} limit={5} />
            <BudgetPill used={4.12} limit={5} />
            <BudgetPill used={5.37} limit={5} />
          </div>
        ),
      },
      {
        id: "app-frame",
        title: "App frame",
        group: "Frame",
        description:
          "A window with panels that resize, fold away, and become drawers when the window itself is narrow.",
        states: "open, collapsed, icons, drawer, resizing",
        preview: <AppFrameExample />,
      },
      {
        id: "nav-tree",
        title: "Nav tree",
        group: "Frame",
        description:
          "Groups, pages and pages within pages, with a line that reaches down to the open one.",
        states: "open, folded, current, disabled, loading",
        preview: <NavTreeExample />,
      },
      {
        id: "pane-split",
        title: "Pane split",
        group: "Frame",
        description:
          "Two panes with a divider to drag, or to move with the arrow keys. A narrow row stacks.",
        states: "row, column, stacked, resizing",
        preview: <PaneSplitExample />,
      },
      {
        id: "skeleton",
        title: "Skeleton",
        group: "Foundations",
        description: "The shape of something still on its way.",
        states: "default, strong, still",
        preview: <SkeletonExample />,
      },
      {
        id: "composer",
        title: "Composer block",
        group: "Blocks",
        description:
          "The full intent-taking surface, built only from public modules.",
        states: "empty, ready, running, disabled",
        preview: <ComposerDemo density={density} />,
      },
      {
        id: "run-rail",
        title: "Run rail block",
        group: "Blocks",
        description:
          "Metrics, activity, context, and budget as one operational report.",
        states: "populated, loading, empty, error",
        preview: <RunRailDemo density={density} />,
      },
      {
        id: "transcript-turn",
        title: "Transcript turn",
        group: "Blocks",
        description:
          "Familiar identity and provenance lead an editorial response.",
        states: "streaming, complete, with artifacts",
        preview: (
          <TranscriptTurn
            familiar="Cody"
            initials="CO"
            role="Code Familiar"
            model="GPT-5.6 Sol"
            timestamp="now"
            utilities={
              <>
                <span>Reply</span>
                <span>Copy</span>
                <span className="numeric">1.8K tokens</span>
              </>
            }
          >
            <p>
              The component source, registry item, and specimen now share one
              implementation boundary.
            </p>
          </TranscriptTurn>
        ),
      },
      {
        id: "session-header",
        title: "Session header",
        group: "Blocks",
        description:
          "The session task, branch, execution state, and spend in one line.",
        states: "pending, active, complete, blocked",
        preview: (
          <SessionHeader
            title="Keep escaped delimiters"
            branch="fix/tokenizer-escapes"
            status="active"
            budget={{ used: 0.41, limit: 5 }}
          />
        ),
      },
      {
        id: "developer-surface",
        title: "Developer surface",
        group: "Blocks",
        description:
          "A project's integrations and recent invocations on one surface.",
        states: "populated, empty, with guidance",
        preview: <DeveloperSurfaceExample />,
      },
      {
        id: "upload-panel",
        title: "Upload panel",
        group: "Blocks",
        description:
          "A dropzone and the files it has taken, each with its evidence and state.",
        states: "empty, uploading, stored, refused",
        preview: <UploadPanelExample />,
      },
      {
        id: "assistant-panel",
        title: "Assistant panel",
        group: "Blocks",
        description:
          "A question, the sources it may be answered from, and the answer with its evidence.",
        states: "empty, ready, no sources, working, answered, accepted",
        preview: <AssistantPanelExample />,
      },
      {
        id: "command-menu",
        title: "Command menu",
        group: "Blocks",
        description:
          "Search and run commands by keyboard, with a preview of what each one does.",
        states: "all, filtered, no match, ran, closed",
        preview: <CommandMenuExample />,
      },
      {
        id: "notification-panel",
        title: "Notification panel",
        group: "Blocks",
        description:
          "Notifications grouped by day, narrowed by tabs, with decisions taken in place.",
        states: "populated, filtered, all read, empty",
        preview: <NotificationPanelExample />,
      },
      {
        id: "fold-send",
        title: "Fold send",
        group: "Composer",
        description:
          "A send button whose letter folds into a dart, waits for the answer, and flies once the message is received.",
        states: "ready, folding, waiting, flying, sent, failed, disabled",
        preview: <FoldSendExample />,
      },
      {
        id: "hold-seal",
        title: "Hold seal",
        group: "Run rail",
        description:
          "An approval pressed and held until it seals in wax, with a second press for anyone who cannot hold.",
        states: "open, holding, armed, sealed, disabled",
        preview: <HoldSealExample />,
      },
      {
        id: "moon-progress",
        title: "Moon progress",
        group: "Run rail",
        description:
          "Progress as a moon that waxes to full, or keeps turning when the end is not known.",
        states: "waxing, full, turning",
        preview: <MoonProgressExample />,
      },
      {
        id: "session-thread",
        title: "Session thread",
        group: "Run rail",
        description:
          "A session drawn as one unbroken line while the windows onto it connect, leave and return.",
        states: "running, ended, connected, away",
        preview: <SessionThreadExample />,
      },
      {
        id: "fuse-button",
        title: "Fuse button",
        group: "Run rail",
        description:
          "A button that acts at once, then offers undo for as long as its candle burns.",
        states: "ready, burning, spent, disabled",
        preview: <FuseButtonExample />,
      },
      {
        id: "voice-pill",
        title: "Voice pill",
        group: "Composer",
        description:
          "A microphone button that opens into a thread plucked by your voice. Tap, or hold to talk, and slide away to cancel.",
        states: "idle, opening, listening, cancelling, failed, disabled",
        preview: <VoicePillExample />,
      },
      {
        id: "rubber-segment",
        title: "Rubber segment",
        group: "Composer",
        description:
          "A choice whose thumb stretches and thins like warm wax as it moves, and can be dragged or thrown.",
        states: "selected, travelling, held, disabled",
        preview: <RubberSegmentExample />,
      },
      {
        id: "trim-range",
        title: "Trim range",
        group: "Composer",
        description:
          "Trims a recording between two half moons, with the kept part played back on request.",
        states: "still, dragging, playing, disabled",
        preview: <TrimRangeExample />,
      },
      {
        id: "swipe-toast",
        title: "Swipe toast",
        group: "Run rail",
        description:
          "Brief notes that stack, wait while you read, and are pulled off their thread to dismiss.",
        states: "done, waiting, failed, stacked, expanded, swiping",
        preview: <SwipeToastExample />,
      },
      {
        id: "activity-ribbon",
        title: "Activity ribbon",
        group: "Run rail",
        description:
          "Activity over time as a ribbon that widens where work was done, read by drawing it through a ring.",
        states: "latest, kept, peeking, empty",
        preview: <ActivityRibbonExample />,
      },
      {
        id: "rewrite-diff",
        title: "Rewrite diff",
        group: "Run rail",
        description:
          "A suggested rewrite marked up like a manuscript, and decided one edit at a time.",
        states: "open, accepted, kept, reviewed, unchanged",
        preview: <RewriteDiffExample />,
      },
      {
        id: "source-stack",
        title: "Source stack",
        group: "Run rail",
        description:
          "The sources behind an answer as a pile of leaves, saying which were cited, only read, or never opened.",
        states: "closed, open, highlighted, empty",
        preview: <SourceStackExample />,
      },
      {
        id: "familiar-relay",
        title: "Familiar relay",
        group: "Composer",
        description:
          "Hands work to one familiar along a thread that is whole only once they have it.",
        states: "open, chosen, sending, received, failed, unavailable",
        preview: <FamiliarRelayExample />,
      },
      {
        id: "context-dial",
        title: "Context dial",
        group: "Run rail",
        description:
          "What is filling the context window, engraved around a dial and read one part at a time.",
        states: "closed, open, reading, tight, over",
        preview: <ContextDialExample />,
      },
      {
        id: "letter-page",
        title: "Letter page",
        group: "Pages",
        description:
          "A page for writing to one familiar: a ruled letter, what goes with it, and a send button that folds it.",
        states: "empty, drafted, sending, sent, failed",
        preview: <LetterPageExample />,
      },
      {
        id: "decision-page",
        title: "Decision page",
        group: "Pages",
        description:
          "A page for one approval: the claim and its evidence, how the work was done, then the seal.",
        states: "open, approved",
        preview: <DecisionPageExample />,
      },
      {
        id: "lost-thread-page",
        title: "Lost thread page",
        group: "Pages",
        description:
          "A not-found page where the thread comes in, loops, and stops short.",
        states: "default, with path",
        preview: <LostThreadPageExample />,
      },
      {
        id: "fan-hover",
        title: "Fan hover",
        group: "Showcase",
        description:
          "Decks of covers that fan open on hover, focus, or a first tap, then link onward.",
        states: "closed, open, receded, reduced motion",
        preview: <FanHoverExample />,
      },
    ],
    [mode],
  );
}

type Entry = {
  id: string;
  title: string;
  group: SpecimenGroup;
  description: string;
};

/** Every page of a surface, by group. All three surfaces share it. */
function Overview({
  id,
  title,
  summary,
  noun,
  entries,
  drawing,
}: {
  id: string;
  title: string;
  summary: string;
  noun: string;
  entries: ReadonlyArray<Entry>;
  /** A picture for each entry, where a picture says more than its name. */
  drawing?: (id: string) => ReactNode;
}) {
  return (
    <>
      <header className="specimen-hero" id={id} tabIndex={-1}>
        <div className="specimen-hero__copy">
          <h1>{title}</h1>
          <p>{summary}</p>
        </div>
      </header>
      <div className="catalog" id={`${noun}-catalog`}>
        {groupOrder.map((group) => {
          const detail = groupDetails[group];
          const members = entries.filter((entry) => entry.group === group);
          return members.length ? (
            <section className="catalog-group" id={detail.id} key={group}>
              <header className="catalog-group__header">
                <div>
                  <h2>{group}</h2>
                  <p className="catalog-group__summary">{detail.description}</p>
                </div>
              </header>
              <ul
                className="specimen-grid"
                data-drawn={drawing ? "" : undefined}
                aria-label={`${group} ${noun}s`}
              >
                {members.map((entry) => (
                  <li key={entry.id}>
                    {drawing ? (
                      <div className="specimen-tile specimen-tile--drawn">
                        {drawing(entry.id)}
                        <a href={`#${entry.id}`}>
                          <strong>{entry.title}</strong>
                          <span>{entry.description}</span>
                        </a>
                      </div>
                    ) : (
                      <a className="specimen-tile" href={`#${entry.id}`}>
                        <strong>{entry.title}</strong>
                        <span>{entry.description}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null;
        })}
      </div>
    </>
  );
}

const labEntries = labScenes.map((scene) => ({
  id: scene.id,
  title: scene.title,
  group: scene.set,
  description: scene.subtitle,
  states: "",
}));

const layoutEntries = layouts.map((layout) => ({ ...layout, states: "" }));

/** The fragment names the page: one component, or the overview. */
function useLocationHash() {
  const [hash, setHash] = useState(() => window.location.hash.slice(1));
  // Back and Forward return to where the reader was; links open at the top.
  const traversing = useRef(false);
  const positions = useRef(new Map<string, number>());

  useEffect(() => {
    let current = window.location.hash.slice(1);
    const onScroll = () => {
      positions.current.set(current, document.documentElement.scrollTop);
    };
    const onPopState = () => {
      traversing.current = true;
    };
    const onHashChange = () => {
      current = window.location.hash.slice(1);
      setHash(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPopState);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  /** Where to scroll for the page just opened: a saved place, or the top. */
  const takeScroll = useCallback((id: string) => {
    const saved = traversing.current ? positions.current.get(id) : undefined;
    traversing.current = false;
    return saved ?? 0;
  }, []);

  return { hash, takeScroll };
}

function App() {
  const [scheme, setScheme] = useState<Scheme>(() =>
    preference("coven-ui:scheme", "dark") === "light" ? "light" : "dark",
  );
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const topbarRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
  const surface: Surface =
    normalizedPath === "/lab"
      ? "lab"
      : normalizedPath === "/layouts"
        ? "layouts"
        : "library";
  const isLab = surface === "lab";
  const specimens = useSpecimens();
  // Pages follow the order of the side rail.
  const ordered = useMemo(
    () =>
      groupOrder.flatMap((group) =>
        specimens.filter((specimen) => specimen.group === group),
      ),
    [specimens],
  );
  const entries: ReadonlyArray<Entry & { states: string }> = {
    library: ordered,
    lab: labEntries,
    layouts: layoutEntries,
  }[surface];
  const normalizedQuery = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      entries.filter((specimen) =>
        `${specimen.title} ${specimen.group} ${specimen.description} ${specimen.states}`
          .toLowerCase()
          .includes(normalizedQuery),
      ),
    [normalizedQuery, entries],
  );
  const sidebarGroups = groupOrder.map((group) => ({
    title: group,
    items: matches.filter((specimen) => specimen.group === group),
  }));
  const { hash, takeScroll } = useLocationHash();
  const firstPage = useRef(true);
  const overviewId = `${surface}-overview`;
  const scene = isLab ? labScenes.find(({ id }) => id === hash) : undefined;
  const layout =
    surface === "layouts" ? layouts.find(({ id }) => id === hash) : undefined;
  const pageIndex =
    surface === "library"
      ? ordered.findIndex((specimen) => specimen.id === hash)
      : -1;
  const page = ordered[pageIndex];
  const isGroupLink = groupOrder.some(
    (group) =>
      groupDetails[group].id === hash &&
      entries.some((entry) => entry.group === group),
  );
  const isKnownHash =
    !hash ||
    Boolean(page ?? scene ?? layout) ||
    isGroupLink ||
    hash === overviewId;
  const pageTitle = (page ?? scene ?? layout)?.title;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", scheme === "dark");
    document.documentElement.dataset.density = density;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        getComputedStyle(document.documentElement)
          .getPropertyValue("--oc-bg")
          .trim(),
      );
    try {
      localStorage.setItem("coven-ui:scheme", scheme);
      localStorage.removeItem("coven-ui:density");
    } catch {
      /* Preferences remain session-local when browser storage is blocked. */
    }
  }, [scheme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const topbar = topbarRef.current;
    if (!topbar) return;

    const updateTopbarHeight = () => {
      document.documentElement.style.setProperty(
        "--specimen-topbar-height",
        `${Math.ceil(topbar.getBoundingClientRect().height)}px`,
      );
    };
    const observer = new ResizeObserver(updateTopbarHeight);

    updateTopbarHeight();
    observer.observe(topbar);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--specimen-topbar-height");
    };
  }, []);

  useEffect(() => {
    if (!isKnownHash) {
      // A link to something that no longer exists lands on the overview.
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    const first = firstPage.current;
    firstPage.current = false;
    if (isGroupLink) {
      document.getElementById(hash)?.scrollIntoView?.({ block: "start" });
      return;
    }
    // Each page opens at its top, as a new document would, unless the
    // reader came back with Back or Forward.
    const top = takeScroll(hash);
    document.documentElement.scrollTop = top;
    // The followed link has gone with the old page, so focus moves to the
    // new page's heading. A first visit only does this when the address
    // names a page.
    if (first && !hash) return;
    const heading = mainRef.current?.querySelector<HTMLElement>(
      ".specimen-main__inner h1",
    );
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [hash, isGroupLink, isKnownHash, takeScroll]);

  useEffect(() => {
    if (!pageTitle) return;
    const siteTitle = document.title;
    document.title = siteTitle ? `${pageTitle} · ${siteTitle}` : pageTitle;
    return () => {
      document.title = siteTitle;
    };
  }, [pageTitle]);

  return (
    <TooltipProvider>
      <SidebarProvider
        // A block fills the window; the Lab's overview scrolls like any page.
        className={`specimen-app${scene ? " specimen-app--lab" : ""}`}
      >
        <a
          className="skip-link"
          href="#specimen-main"
          onClick={(event) => {
            // The fragment names the page, so focus moves without changing it.
            event.preventDefault();
            mainRef.current?.focus({ preventScroll: true });
          }}
        >
          Skip to specimens
        </a>
        <AppSidebar
          groups={sidebarGroups}
          total={entries.length}
          resultCount={matches.length}
          activeId={(page ?? scene ?? layout)?.id ?? overviewId}
          surface={surface}
          query={query}
          onQueryChange={setQuery}
          searchRef={searchRef}
        />
        <SidebarInset
          ref={mainRef}
          className="specimen-main"
          id="specimen-main"
          tabIndex={-1}
        >
          <header className="specimen-topbar" ref={topbarRef}>
            <div className="specimen-topbar__inner">
              <div className="specimen-topbar__leading">
                <SidebarTrigger className="sidebar-control" />
                <Separator orientation="vertical" />
                <span className="specimen-topbar__title">
                  {
                    { library: "Library", lab: "Lab", layouts: "Layouts" }[
                      surface
                    ]
                  }
                </span>
              </div>
              <div className="specimen-topbar__actions">
                <a
                  href={repository}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "repository-control",
                  )}
                  aria-label="OpenCoven UI on GitHub"
                  title="OpenCoven UI on GitHub"
                >
                  <GitHubMark />
                </a>
                <Button
                  variant="ghost"
                  className="scheme-control"
                  aria-label={`Use ${scheme === "dark" ? "light" : "dark"} scheme`}
                  title={`Use ${scheme === "dark" ? "light" : "dark"} scheme`}
                  onClick={() =>
                    setScheme((current) =>
                      current === "dark" ? "light" : "dark",
                    )
                  }
                >
                  {scheme === "dark" ? <Sun /> : <Moon />}
                </Button>
              </div>
            </div>
          </header>
          <div className="specimen-main__inner">
            {scene ? (
              <Lab
                sceneId={scene.id}
                density={density}
                breadcrumb={
                  <Trail
                    home={{ href: "#lab-overview", title: "Lab" }}
                    group={scene.set}
                    title={scene.title}
                  />
                }
              />
            ) : isLab ? (
              <Overview
                id="lab-overview"
                title="Component lab"
                summary={`${labScenes.length} working blocks in ${labSets.length} sets, assembled from the library. Open one and use it.`}
                noun="block"
                entries={labEntries}
              />
            ) : layout ? (
              <LayoutPage
                key={layout.id}
                layoutId={layout.id}
                breadcrumb={
                  <Trail
                    home={{ href: "#layouts-overview", title: "Layouts" }}
                    group={layout.group}
                    title={layout.title}
                  />
                }
              />
            ) : surface === "layouts" ? (
              <Overview
                id="layouts-overview"
                title="Layouts"
                summary={`${layouts.length} windows to start from, all built from one frame. Open one, change its width, and copy it.`}
                noun="layout"
                entries={layoutEntries}
                drawing={(id) => <LayoutMiniature id={id} />}
              />
            ) : page ? (
              // One page at a time: the key gives each component a fresh start.
              <SpecimenPage
                key={page.id}
                specimen={page}
                previous={ordered[pageIndex - 1]}
                next={ordered[pageIndex + 1]}
              />
            ) : (
              <Overview
                id="library-overview"
                title="Component library"
                summary={`${ordered.length} components, blocks and pages, one page each. Preview, inspect, and reuse.`}
                noun="component"
                entries={ordered}
              />
            )}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

export { App };
