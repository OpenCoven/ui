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
import { BookOpen, Folder, House, Inbox } from "lucide-react";
import { useState } from "react";

import { Brand, type LayoutProps, Reading } from "./sample";
import { settings } from "./sample-data";

const pages: NavTreeGroup[] = [
  {
    id: "start",
    items: [
      { id: "home", label: "Overview", icon: <House /> },
      { id: "inbox", label: "Inbox", icon: <Inbox />, badge: "4" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    foldable: true,
    items: [
      {
        id: "tokenizer",
        label: "Tokenizer",
        icon: <Folder />,
        children: [
          { id: "plan", label: "Plan" },
          { id: "escapes", label: "Escaped delimiters" },
          { id: "tests", label: "Tests" },
        ],
      },
      {
        id: "release",
        label: "Release notes",
        icon: <Folder />,
        folded: true,
        children: [
          { id: "draft", label: "Draft" },
          { id: "published", label: "Published" },
        ],
      },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    foldable: true,
    folded: true,
    items: [
      { id: "guides", label: "Guides", icon: <BookOpen /> },
      { id: "glossary", label: "Glossary", icon: <BookOpen /> },
    ],
  },
];

export function GroupedSidebarLayout({ loading, ...frame }: LayoutProps) {
  const [page, setPage] = useState("escapes");
  return (
    <AppFrame {...frame}>
      <FrameBody>
        <FramePanel id="pages" label="Pages" resizable>
          <Brand />
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <NavTree
              label="Pages"
              groups={pages}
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
            <FrameToggle panel="pages" label="Pages" />
            <span className="truncate text-muted-foreground">Tokenizer</span>
          </FrameBar>
          <FrameScroll label="Page">
            <Reading loading={loading} />
          </FrameScroll>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}
