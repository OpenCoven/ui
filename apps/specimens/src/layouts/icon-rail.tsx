import {
  AppFrame,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
} from "@opencoven/ui";
import { useState } from "react";

import { Board, Brand, type LayoutProps } from "./sample";
import { placeName, places, settings } from "./sample-data";

export function IconRailLayout({ loading, ...frame }: LayoutProps) {
  const [page, setPage] = useState("runs");
  return (
    <AppFrame defaultCollapsed={["places"]} {...frame}>
      <FrameBody>
        <FramePanel id="places" label="Places" collapse="icons">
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
          <div className="flex-none p-2">
            <NavTree
              label="Account"
              groups={settings}
              current={page}
              onSelect={setPage}
              loading={loading}
            />
          </div>
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="places" label="Places" />
            <span className="truncate font-medium">{placeName(page)}</span>
          </FrameBar>
          <FrameScroll label="Runs">
            <Board loading={loading} />
          </FrameScroll>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}
