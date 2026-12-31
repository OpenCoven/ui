import {
  Badge,
  Button,
  Card,
  FanHover,
  ResourceRow,
  SegmentedControl,
  SimpleGraph,
  StatusIndicator,
  TranscriptTurn,
} from "@opencoven/ui";
import {
  ArrowRight,
  FileCode2,
  TrendingDown,
  TrendingUp,
  Wand2,
} from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { CodeSnippet, HighlightedCode } from "./code-snippet";
import { fanDecks } from "./fan-covers";

/* ---------------------------------------------------------------- Dashboard */

const day = 86_400_000;
const lastDay = Date.UTC(2026, 11, 16);

// Sample data: a steady rise with a weekly rhythm, quiet at weekends.
const dailyRuns = Array.from({ length: 180 }, (_, index) => {
  const date = new Date(lastDay - (179 - index) * day);
  const weekend = date.getUTCDay() % 6 === 0;
  const runs = Math.round(
    (22 + index * 0.16 + Math.sin(index / 5) * 6 + ((index * 7) % 5)) *
      (weekend ? 0.45 : 1),
  );
  return {
    label: date.toLocaleDateString("en", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    runs,
    failed: Math.round(runs * (0.05 - index * 0.00015) + ((index * 3) % 2)),
  };
});

const periods = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
] as const;
type Period = (typeof periods)[number]["value"];

const sessions = [
  {
    task: "Recover attachment ingestion",
    familiar: "Cody",
    status: "complete",
    label: "Merged",
    tokens: "48.2k",
  },
  {
    task: "Refine the composer spacing",
    familiar: "Lucian",
    status: "active",
    label: "Running",
    tokens: "12.4k",
  },
  {
    task: "Audit registry exports",
    familiar: "Sage",
    status: "complete",
    label: "Merged",
    tokens: "31.0k",
  },
  {
    task: "Migrate the session ledger",
    familiar: "Nova",
    status: "blocked",
    label: "Needs review",
    tokens: "86.7k",
  },
  {
    task: "Draft the weekly notes",
    familiar: "Echo",
    status: "pending",
    label: "Queued",
    tokens: "—",
  },
] as const;

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function totals(days: number, offset = 0) {
  const slice = dailyRuns.slice(
    dailyRuns.length - days - offset,
    dailyRuns.length - offset,
  );
  const runs = slice.reduce((sum, entry) => sum + entry.runs, 0);
  const failed = slice.reduce((sum, entry) => sum + entry.failed, 0);
  return {
    runs,
    // Earlier periods ran leaner prompts on a pricier model.
    tokens: runs * (offset ? 13_650 : 14_400),
    spend: runs * (offset ? 0.338 : 0.32),
    failureRate: (failed / runs) * 100,
  };
}

const tallQuery = "(min-height: 860px)";
function useTallViewport() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia?.(tallQuery);
      query?.addEventListener("change", notify);
      return () => query?.removeEventListener("change", notify);
    },
    () => window.matchMedia?.(tallQuery).matches ?? false,
    () => false,
  );
}

function Kpi({
  label,
  value,
  now,
  before,
  lowerIsBetter = false,
  note,
}: {
  label: string;
  value: string;
  now: number;
  before: number;
  lowerIsBetter?: boolean;
  note: string;
}) {
  const change = ((now - before) / before) * 100;
  const flat = Math.abs(change) < 0.05;
  const Trend = change < 0 ? TrendingDown : TrendingUp;
  return (
    <Card className="lab-kpi">
      <dt>{label}</dt>
      <dd className="lab-kpi__value numeric">{value}</dd>
      <dd className="lab-kpi__trend">
        <Badge
          variant={
            flat
              ? "neutral"
              : change > 0 !== lowerIsBetter
                ? "success"
                : "destructive"
          }
        >
          {flat ? null : <Trend aria-hidden="true" />}
          <span className="sr-only">{change < 0 ? "Down" : "Up"}</span>
          <span className="numeric">{Math.abs(change).toFixed(1)}%</span>
        </Badge>
      </dd>
      <dd className="lab-kpi__note">{note}</dd>
    </Card>
  );
}

function DashboardBlock() {
  const [period, setPeriod] = useState<Period>("30");
  const tall = useTallViewport();
  const days = Number(period);
  const now = totals(days);
  const before = totals(days, days);
  const note = `vs previous ${days} days`;

  return (
    <div className="lab-dashboard">
      <dl className="lab-kpis">
        <Kpi
          label="Runs"
          value={now.runs.toLocaleString("en")}
          now={now.runs}
          before={before.runs}
          note={note}
        />
        <Kpi
          label="Tokens"
          value={compact.format(now.tokens)}
          now={now.tokens}
          before={before.tokens}
          note={note}
        />
        <Kpi
          label="Spend"
          value={`$${now.spend.toFixed(2)}`}
          now={now.spend}
          before={before.spend}
          lowerIsBetter
          note={note}
        />
        <Kpi
          label="Failed runs"
          value={`${now.failureRate.toFixed(1)}%`}
          now={now.failureRate}
          before={before.failureRate}
          lowerIsBetter
          note={note}
        />
      </dl>
      <Card className="lab-panel lab-dashboard__chart">
        <header>
          <div>
            <h3>Runs per day</h3>
            <p>All familiars, sample data</p>
          </div>
          <SegmentedControl
            aria-label="Period"
            density="compact"
            options={periods}
            value={period}
            onValueChange={setPeriod}
          />
        </header>
        <SimpleGraph
          key={period}
          label={`Runs per day, last ${days} days`}
          data={dailyRuns
            .slice(-days)
            .map(({ label, runs }) => ({ label, value: runs }))}
          height={tall ? 220 : 128}
          dots={days <= 30}
          dotSize={7}
          lineWidth={2}
          duration={700}
          percentChange
        />
      </Card>
      <Card className="lab-panel lab-dashboard__sessions">
        <header>
          <div>
            <h3>Recent sessions</h3>
            <p>Latest first</p>
          </div>
        </header>
        <table>
          <thead className="sr-only">
            <tr>
              <th scope="col">Session</th>
              <th scope="col">Status</th>
              <th scope="col">Tokens</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.task}>
                <th scope="row">
                  <span>{session.task}</span>
                  <small>{session.familiar}</small>
                </th>
                <td>
                  <StatusIndicator
                    status={session.status}
                    label={session.label}
                  />
                </td>
                <td className="numeric">{session.tokens}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ----------------------------------------------------------------- Messages */

function MessagesBlock() {
  return (
    <div className="lab-message-stack">
      <TranscriptTurn
        familiar="Cody"
        initials="CO"
        role="Code Familiar"
        model="GPT-5.6 Sol"
        timestamp="now"
      >
        <p>
          The draft stays yours. Use <HighlightedCode code="onValueChange" /> to
          keep it in sync with your application.
        </p>
        <CodeSnippet
          label="Controlled draft"
          language="typescript"
          code={
            'const [draft, setDraft] = useState("");\nconst [mode, setMode] = useState<ComposerMode>("do");\n\n<Composer\n  value={draft}\n  onValueChange={setDraft}\n  mode={mode}\n  onModeChange={setMode}\n/>'
          }
        />
      </TranscriptTurn>
    </div>
  );
}

/* ------------------------------------------------------------------ Context */

function ContextBlock() {
  return (
    <div className="lab-context">
      <div className="lab-context__heading">
        <FileCode2 aria-hidden="true" />
        <h3>Linked to this session</h3>
        <Badge>3 resources</Badge>
      </div>
      <Card>
        <ResourceRow path="OpenCoven/ui" meta="main · component library" />
        <ResourceRow
          path="src/blocks/composer.tsx"
          operation="M"
          additions={24}
          deletions={8}
        />
        <ResourceRow
          path="tests/composer.test.tsx"
          operation="A"
          additions={18}
        />
      </Card>
      <p className="demo-status">
        Context stays explicit. File operations keep their own color and label.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Actions */

function ActionsBlock() {
  const [status, setStatus] = useState(
    "Choose an action to try its local preview.",
  );
  const [attached, setAttached] = useState(false);
  const [prompt, setPrompt] = useState("Review this change.");

  return (
    <div className="lab-actions">
      <div className="lab-action-grid">
        <Button
          variant="outline"
          onClick={() => {
            setAttached((value) => !value);
            setStatus(
              attached
                ? "Sample context removed."
                : "Sample changes.diff attached.",
            );
          }}
        >
          <FileCode2 />
          <span>
            <strong>{attached ? "Remove context" : "Attach context"}</strong>
            <small>A sample diff, ready to reference</small>
          </span>
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setPrompt(
              "Review the changed files for behavior regressions. Suggest the smallest fix and explain the tradeoff.",
            );
            setStatus(
              "Prompt expanded. Your scope stays focused on the changed files.",
            );
          }}
        >
          <Wand2 />
          <span>
            <strong>Clarify the prompt</strong>
            <small>Make the next step more specific</small>
          </span>
        </Button>
      </div>
      <Card className="lab-action-result">
        <span className="specimen-kicker numeric">Your draft</span>
        <p>{prompt}</p>
        {attached ? (
          <Badge variant="presence">changes.diff · 8.1 KB</Badge>
        ) : null}
      </Card>
      <p className="demo-status" role="status">
        {status}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------- Cards */

const artifacts = [
  {
    kind: "Pull request",
    title: "Recover attachment ingestion",
    meta: "12 checks passed",
    detail:
      "The sample change keeps attachment metadata intact across retries.",
  },
  {
    kind: "Proposal",
    title: "A smaller composer",
    meta: "Ready for your review",
    detail:
      "Keep the draft visible, group supporting controls, and retain one primary send action.",
  },
  {
    kind: "Attachment",
    title: "Component preview",
    meta: "384 KB · added by Cody",
    detail: "A sample image artifact associated with the current review.",
  },
  {
    kind: "Handoff",
    title: "Deployment notes",
    meta: "Source, registry, package",
    detail:
      "Build the package and publish the same component source through the registry.",
  },
];

function CardsBlock() {
  return (
    <div className="lab-card-grid">
      {artifacts.map((card) => (
        <Card key={card.kind} className="lab-artifact">
          <details>
            <summary>
              <Badge
                variant={card.kind === "Proposal" ? "presence" : "neutral"}
              >
                {card.kind}
              </Badge>
              <strong>{card.title}</strong>
              <small>{card.meta}</small>
              <span className="lab-artifact__open">
                Read details <ArrowRight aria-hidden="true" />
              </span>
            </summary>
            <p>{card.detail}</p>
          </details>
        </Card>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Gallery */

// The Lab picks its scene from the address, so decks here stay on Gallery
// rather than following the Library's link to the Fan hover page.
const galleryDecks = fanDecks.map((deck) => ({ ...deck, href: "#gallery" }));

function GalleryBlock() {
  return <FanHover label="Collections" items={galleryDecks} />;
}

export {
  ActionsBlock,
  CardsBlock,
  ContextBlock,
  DashboardBlock,
  GalleryBlock,
  MessagesBlock,
};
