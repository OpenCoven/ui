import {
  AppFrame,
  cn,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameRail,
  FrameScroll,
  FrameToggle,
  NavTree,
  SearchField,
} from "@opencoven/ui";
import { useState } from "react";

import { type LayoutProps, Reading, Words } from "./sample";
import { places, runs } from "./sample-data";

export function RailAndListLayout({ loading, ...frame }: LayoutProps) {
  const [place, setPlace] = useState("inbox");
  const [open, setOpen] = useState(runs[0]!.id);
  const letter = runs.find((run) => run.id === open)!;
  return (
    <AppFrame {...frame}>
      <FrameBody>
        <FrameRail>
          <NavTree
            label="Places"
            groups={places.slice(0, 1)}
            current={place}
            onSelect={setPlace}
            loading={loading}
          />
        </FrameRail>
        <FramePanel id="list" label="Inbox" defaultWidth={280} resizable>
          <div className="flex-none border-b border-border p-2">
            <SearchField
              aria-label="Search inbox"
              placeholder="Search inbox…"
            />
          </div>
          <ul
            aria-hidden={loading || undefined}
            className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0"
          >
            {runs.map((run) => (
              <li key={run.id} className="border-b border-border">
                <button
                  type="button"
                  disabled={loading}
                  data-frame-dismiss=""
                  aria-current={open === run.id || undefined}
                  className={cn(
                    "grid w-full gap-1 border-0 bg-transparent px-3 py-2.5 text-start outline-hidden hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                    open === run.id && "bg-foreground/8",
                  )}
                  onClick={() => setOpen(run.id)}
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="min-w-0 flex-1">
                      <Words loading={loading} width="3.5rem">
                        {run.familiar}
                      </Words>
                    </span>
                    <span className="numeric">
                      <Words loading={loading} width="1.75rem">
                        {run.time}
                      </Words>
                    </span>
                  </span>
                  <span className="flex min-h-5 items-center font-medium">
                    <Words loading={loading} width="85%">
                      {run.task}
                    </Words>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="list" label="Inbox" />
            <span className="truncate text-muted-foreground">
              {letter.familiar}
            </span>
          </FrameBar>
          <FrameScroll label="Message">
            <Reading loading={loading} title={letter.task} />
          </FrameScroll>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}
