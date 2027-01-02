import type { ComponentType } from "react";

import { CalendarSidebarLayout } from "./calendar-sidebar";
import { DrawerSidebarLayout } from "./drawer-sidebar";
import { FileTreeLayout } from "./file-tree";
import { FloatingSidebarLayout } from "./floating-sidebar";
import { GroupedSidebarLayout } from "./grouped-sidebar";
import { IconRailLayout } from "./icon-rail";
import { InsetCanvasLayout } from "./inset-canvas";
import { InspectorLayout } from "./inspector";
import { NoesisLayout } from "./noesis";
import { PsycheBuildLayout } from "./psyche-build";
import { RailAndListLayout } from "./rail-and-list";
import type { LayoutProps } from "./sample";
import { SettingsDialogLayout } from "./settings-dialog";
import { SiteHeaderLayout } from "./site-header";
import { TwoPanelsLayout } from "./two-panels";

export type LayoutGroup = "Sidebars" | "Side panels" | "Workbenches";

type Layout = {
  /** Its address, and the name of its file in this folder. */
  id: string;
  title: string;
  group: LayoutGroup;
  description: string;
  Component: ComponentType<LayoutProps>;
};

// Ordered by group, so stepping through never jumps between them.
export const layouts: ReadonlyArray<Layout> = [
  {
    id: "grouped-sidebar",
    title: "Grouped sidebar",
    group: "Sidebars",
    description:
      "Pages in groups that fold, with a line reaching down to the open one.",
    Component: GroupedSidebarLayout,
  },
  {
    id: "icon-rail",
    title: "Icon rail",
    group: "Sidebars",
    description:
      "A sidebar that narrows to its icons and keeps every name for screen readers.",
    Component: IconRailLayout,
  },
  {
    id: "inset-canvas",
    title: "Inset canvas",
    group: "Sidebars",
    description: "The page as its own sheet, resting on the window behind it.",
    Component: InsetCanvasLayout,
  },
  {
    id: "floating-sidebar",
    title: "Floating sidebar",
    group: "Sidebars",
    description: "The sidebar as a loose card beside an open page.",
    Component: FloatingSidebarLayout,
  },
  {
    id: "drawer-sidebar",
    title: "Drawer sidebar",
    group: "Sidebars",
    description:
      "The page takes the whole window, and places slide over it when called.",
    Component: DrawerSidebarLayout,
  },
  {
    id: "site-header",
    title: "Site header",
    group: "Sidebars",
    description: "One bar across the top, with the sidebar beneath it.",
    Component: SiteHeaderLayout,
  },
  {
    id: "rail-and-list",
    title: "Rail and list",
    group: "Side panels",
    description: "Places, then a list, then the one thing you opened.",
    Component: RailAndListLayout,
  },
  {
    id: "inspector",
    title: "Inspector",
    group: "Side panels",
    description: "A table, with the chosen row explained beside it.",
    Component: InspectorLayout,
  },
  {
    id: "two-panels",
    title: "Two panels",
    group: "Side panels",
    description:
      "Places on one side and contents on the other, each put away on its own.",
    Component: TwoPanelsLayout,
  },
  {
    id: "file-tree",
    title: "File tree",
    group: "Side panels",
    description: "Nested folders beside a file and what it printed.",
    Component: FileTreeLayout,
  },
  {
    id: "calendar-sidebar",
    title: "Calendar sidebar",
    group: "Side panels",
    description: "A month to choose from, and the chosen day beside it.",
    Component: CalendarSidebarLayout,
  },
  {
    id: "settings-dialog",
    title: "Settings dialog",
    group: "Side panels",
    description: "The same frame inside a dialog, for settings with sections.",
    Component: SettingsDialogLayout,
  },
  {
    id: "psyche-build",
    title: "Psyche Build",
    group: "Workbenches",
    description:
      "Sessions, split terminals and one command line, after our desktop app.",
    Component: PsycheBuildLayout,
  },
  {
    id: "noesis",
    title: "Noesis",
    group: "Workbenches",
    description:
      "A program, its evidence and the decision they lead to, after our editor.",
    Component: NoesisLayout,
  },
];

export const layoutSources = import.meta.glob<string>("./*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
});
