import {
  AppFrame,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
} from "@opencoven/ui";
import { useState } from "react";

import { Brand, type LayoutProps, Reading } from "./sample";
import { placeName, places } from "./sample-data";

const contents: NavTreeGroup[] = [
  {
    id: "contents",
    label: "On this page",
    items: [
      { id: "claim", label: "The claim" },
      { id: "tests", label: "Three tests" },
      { id: "unchanged", label: "What did not change" },
    ],
  },
];

export function TwoPanelsLayout({ loading, ...frame }: LayoutProps) {
  const [page, setPage] = useState("library");
  const [part, setPart] = useState("claim");
  return (
    <AppFrame {...frame}>
      <FrameBody>
        <FramePanel id="places" label="Places" defaultWidth={220} resizable>
          <Brand />
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <NavTree
              label="Places"
              groups={places}
              current={page}
              onSelect={setPage}
              loading={loading}
            />
          </div>
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="places" label="Places" />
            <span className="min-w-0 flex-1 truncate font-medium">
              {placeName(page)}
            </span>
            <FrameToggle panel="contents" label="Contents" side="end" />
          </FrameBar>
          <FrameScroll label="Page">
            <Reading loading={loading} />
          </FrameScroll>
        </FrameMain>
        <FramePanel
          id="contents"
          label="Contents"
          side="end"
          defaultWidth={220}
          resizable
        >
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <NavTree
              label="Contents"
              groups={contents}
              current={part}
              onSelect={setPart}
              loading={loading}
              branches
            />
          </div>
        </FramePanel>
      </FrameBody>
    </AppFrame>
  );
}
