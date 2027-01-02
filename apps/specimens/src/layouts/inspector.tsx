import {
  AppFrame,
  Button,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  Skeleton,
  StatusIndicator,
} from "@opencoven/ui";
import { useState } from "react";

import { type LayoutProps, RunTable, Words } from "./sample";
import { runs } from "./sample-data";

export function InspectorLayout({ loading, ...frame }: LayoutProps) {
  const [selected, setSelected] = useState(runs[0]!.id);
  const run = runs.find((item) => item.id === selected)!;
  return (
    <AppFrame {...frame}>
      <FrameBody>
        <FrameMain>
          <FrameBar>
            <span className="min-w-0 flex-1 truncate font-medium">Runs</span>
            <FrameToggle panel="details" label="Details" side="end" />
          </FrameBar>
          <FrameScroll label="Runs" className="@container">
            <RunTable
              loading={loading}
              selected={selected}
              onSelect={setSelected}
            />
          </FrameScroll>
        </FrameMain>
        <FramePanel
          id="details"
          label="Details"
          side="end"
          defaultWidth={280}
          resizable
          drawerBelow={720}
        >
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {loading ? (
              <Skeleton strong className="my-1.5 h-3 w-4/5" />
            ) : (
              <h3 className="m-0 text-sm leading-6 font-semibold">
                {run.task}
              </h3>
            )}
            <dl className="m-0 mt-3 grid">
              {[
                [
                  "State",
                  <StatusIndicator
                    key="state"
                    status={run.status}
                    className="flex"
                  />,
                ],
                ["Familiar", run.familiar],
                ["Time", run.time],
                ["Cost", run.cost],
              ].map(([term, value]) => (
                <div
                  key={term as string}
                  className="flex min-h-10 items-center justify-between gap-3 border-t border-border text-[0.8125rem]"
                >
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="m-0">
                    <Words loading={loading} width="4rem">
                      {value}
                    </Words>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex-none border-t border-border p-3">
            <Button
              variant="outline"
              className="w-full pointer-coarse:min-h-11"
              disabled={loading}
            >
              Open run
            </Button>
          </div>
        </FramePanel>
      </FrameBody>
    </AppFrame>
  );
}
