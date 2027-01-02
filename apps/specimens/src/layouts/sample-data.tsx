import type { NavTreeGroup, Status } from "@opencoven/ui";
import {
  BookOpen,
  CalendarDays,
  CirclePlay,
  Folder,
  House,
  Inbox,
  Settings,
} from "lucide-react";

export const places: NavTreeGroup[] = [
  {
    id: "places",
    items: [
      { id: "home", label: "Overview", icon: <House /> },
      { id: "inbox", label: "Inbox", icon: <Inbox />, badge: "4" },
      { id: "runs", label: "Runs", icon: <CirclePlay /> },
      { id: "calendar", label: "Calendar", icon: <CalendarDays /> },
      { id: "library", label: "Library", icon: <BookOpen /> },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "tokenizer", label: "Tokenizer", icon: <Folder /> },
      { id: "release", label: "Release notes", icon: <Folder /> },
      { id: "archive", label: "Archive", icon: <Folder /> },
    ],
  },
];

/** The name of a page, for the bar above it. */
export const placeName = (id: string) =>
  [...places, ...settings]
    .flatMap((group) => group.items)
    .find((item) => item.id === id)?.label ?? "";

export const settings: NavTreeGroup[] = [
  {
    id: "settings",
    items: [{ id: "settings", label: "Settings", icon: <Settings /> }],
  },
];

export type Run = {
  id: string;
  task: string;
  familiar: string;
  status: Status;
  time: string;
  cost: string;
};

export const runs: Run[] = [
  {
    id: "escapes",
    task: "Keep escaped delimiters",
    familiar: "Cody",
    status: "active",
    time: "2:14",
    cost: "$0.41",
  },
  {
    id: "changelog",
    task: "Draft the changelog",
    familiar: "Charm",
    status: "complete",
    time: "1:02",
    cost: "$0.18",
  },
  {
    id: "sources",
    task: "Check the cited sources",
    familiar: "Sage",
    status: "blocked",
    time: "5:47",
    cost: "$0.93",
  },
  {
    id: "tokens",
    task: "Audit colour tokens",
    familiar: "Lucian",
    status: "complete",
    time: "3:30",
    cost: "$0.52",
  },
  {
    id: "handoff",
    task: "Write the handoff",
    familiar: "Nova",
    status: "pending",
    time: "–",
    cost: "–",
  },
];
