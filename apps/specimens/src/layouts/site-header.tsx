import {
  AppFrame,
  Button,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  SearchField,
} from "@opencoven/ui";
import { Moon, Plus } from "lucide-react";
import { useState } from "react";

import { type LayoutProps, Report } from "./sample";
import { places } from "./sample-data";

export function SiteHeaderLayout({ loading, ...frame }: LayoutProps) {
  const [page, setPage] = useState("home");
  return (
    <AppFrame {...frame}>
      <FrameBar className="@container flex-wrap py-1">
        <FrameToggle panel="places" label="Places" />
        <Moon aria-hidden="true" className="size-4 flex-none text-presence" />
        <span className="min-w-24 flex-1 truncate font-medium">Night desk</span>
        <SearchField
          aria-label="Search everything"
          placeholder="Search everything…"
          className="hidden w-64 @2xl:flex"
        />
        <Button variant="outline" className="flex-none pointer-coarse:min-h-11">
          <Plus aria-hidden="true" />
          New run
        </Button>
      </FrameBar>
      <FrameBody>
        <FramePanel id="places" label="Places" defaultWidth={220}>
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
          <FrameScroll label="Overview">
            <Report loading={loading} />
          </FrameScroll>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}
