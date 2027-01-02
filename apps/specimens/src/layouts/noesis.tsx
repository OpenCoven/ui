import {
  AppFrame,
  Badge,
  Button,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
  PaneSplit,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@opencoven/ui";
import { Check, FileJson, Plus } from "lucide-react";
import { useState } from "react";

import { Code, type LayoutProps, Words } from "./sample";
import { settings } from "./sample-data";

const decisions: NavTreeGroup[] = [
  {
    id: "decisions",
    label: "Decisions",
    foldable: true,
    items: [
      { id: "patch", label: "patch.json", icon: <FileJson /> },
      { id: "release", label: "release.json", icon: <FileJson /> },
      { id: "access", label: "access.json", icon: <FileJson /> },
    ],
  },
];

const program = [
  "decision patch {",
  "  require tests.passed",
  "  require review.approved",
  "  require scope within plan",
  "",
  "  allow when all",
  "}",
];

const evidence = [
  "{",
  '  "tests": { "passed": true },',
  '  "review": { "approved": true },',
  '  "scope": ["src/parser"]',
  "}",
];

const rules = ["Tests passed", "Review approved", "Scope within plan"];
const figures = [
  ["Rules", "3"],
  ["Beliefs", "7"],
  ["Forks", "0"],
  ["Steps", "12"],
] as const;

export function NoesisLayout({ loading, ...frame }: LayoutProps) {
  const [file, setFile] = useState("patch");
  return (
    <AppFrame variant="inset" {...frame}>
      <FrameBody>
        <FramePanel
          id="decisions"
          label="Decisions"
          defaultWidth={220}
          resizable
        >
          <div className="flex h-13 flex-none items-center px-3.5 text-base font-semibold group-data-[state=drawer]/frame-panel:hidden">
            Noesis
          </div>
          <div className="flex-none px-2">
            <Button
              variant="outline"
              className="w-full pointer-coarse:min-h-11"
            >
              <Plus aria-hidden="true" />
              New file
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <NavTree
              label="Decisions"
              groups={decisions}
              current={file}
              onSelect={setFile}
              loading={loading}
              branches
            />
          </div>
          <div className="flex-none p-2">
            <NavTree label="Account" groups={settings} loading={loading} />
          </div>
        </FramePanel>
        <FrameMain>
          <FrameBar className="@container flex-wrap py-1">
            <FrameToggle panel="decisions" label="Decisions" />
            <span className="min-w-24 flex-1 truncate">
              <span className="text-muted-foreground">Decisions / </span>
              <span className="font-medium">{file}.json</span>
            </span>
            <Button
              variant="ghost"
              className="hidden flex-none @xl:inline-flex pointer-coarse:min-h-11"
            >
              Analyze
            </Button>
            <Button
              variant="primary"
              className="flex-none pointer-coarse:min-h-11"
            >
              Allow and run
            </Button>
            <FrameToggle panel="result" label="Result" side="end" />
          </FrameBar>
          {/* The result belongs to the canvas, so it opens inside it. */}
          <FrameBody>
            <PaneSplit
              label="Resize program and trace"
              direction="column"
              defaultSize={56}
              className="flex-1"
            >
              <PaneSplit label="Resize program and evidence" defaultSize={52}>
                <FrameScroll label="Program">
                  <div className="px-3 pt-3 text-xs text-muted-foreground">
                    Program
                  </div>
                  <Code lines={program} loading={loading} />
                </FrameScroll>
                <FrameScroll label="Evidence">
                  <div className="px-3 pt-3 text-xs text-muted-foreground">
                    Evidence
                  </div>
                  <Code lines={evidence} loading={loading} />
                </FrameScroll>
              </PaneSplit>
              <Tabs defaultValue="overview" className="min-h-0 flex-1 gap-0">
                <div className="flex-none overflow-x-auto px-2 pb-px">
                  <TabsList
                    variant="line"
                    aria-label="Run"
                    className="h-10 pointer-coarse:h-13"
                  >
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="trace">Trace</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent
                  value="overview"
                  className="@container min-h-0 flex-1 overflow-y-auto border-t border-border"
                >
                  <dl className="m-0 grid grid-cols-2 @md:grid-cols-4">
                    {figures.map(([term, value]) => (
                      <div key={term} className="grid gap-1 px-4 py-3">
                        <dt className="text-xs text-muted-foreground">
                          {term}
                        </dt>
                        <dd className="numeric m-0 flex h-7 items-center text-lg">
                          <Words loading={loading} width="1.5rem">
                            {value}
                          </Words>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </TabsContent>
                <TabsContent
                  value="trace"
                  className="min-h-0 flex-1 overflow-y-auto border-t border-border"
                >
                  <Code
                    lines={rules.map((rule) => `${rule}: true`)}
                    loading={loading}
                  />
                </TabsContent>
              </Tabs>
            </PaneSplit>
            <FramePanel
              id="result"
              label="Result"
              side="end"
              defaultWidth={240}
              resizable
            >
              <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="m-0 text-sm font-semibold">Saved decision</h3>
                  {loading ? null : (
                    <Badge variant="success">
                      <Check aria-hidden="true" className="size-3" />
                      Passed
                    </Badge>
                  )}
                </div>
                <ol className="m-0 grid list-none p-0">
                  {rules.map((rule) => (
                    <li
                      key={rule}
                      className="flex min-h-10 items-center gap-2 border-t border-border text-[0.8125rem]"
                    >
                      <Check
                        aria-hidden="true"
                        className="size-3.5 flex-none text-success"
                      />
                      <Words loading={loading} width="70%">
                        {rule}
                      </Words>
                    </li>
                  ))}
                </ol>
              </div>
            </FramePanel>
          </FrameBody>
        </FrameMain>
      </FrameBody>
      <FrameBar
        edge="bottom"
        className="numeric min-h-7 gap-4 overflow-hidden border-0 text-[0.6875rem] whitespace-nowrap text-muted-foreground"
      >
        <span>Engine ready</span>
        <span>3 decisions</span>
        <span className="ms-auto">Saved on this device</span>
      </FrameBar>
    </AppFrame>
  );
}
