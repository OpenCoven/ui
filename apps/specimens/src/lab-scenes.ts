import {
  Activity,
  FileCode2,
  GalleryHorizontalEnd,
  LayoutDashboard,
  Layers3,
  MessageSquare,
  PenLine,
  Wand2,
} from "lucide-react";

// Sets follow the library's component groups. Each block sits in the set
// whose components it is mostly built from.
export const labSets = [
  "Composer",
  "Foundations",
  "Run rail",
  "Showcase",
] as const;

export type LabSet = (typeof labSets)[number];

// Ordered by set, so stepping through the blocks never jumps between sets.
export const labScenes = [
  {
    id: "composer",
    title: "Composer",
    subtitle: "From intent to action",
    icon: PenLine,
    source: "composer",
    set: "Composer",
  },
  {
    id: "messages",
    title: "Messages",
    subtitle: "A familiar voice, with evidence",
    icon: MessageSquare,
    source: "transcript-turn",
    set: "Composer",
  },
  {
    id: "actions",
    title: "Actions",
    subtitle: "Small controls, clear intent",
    icon: Wand2,
    source: "completion-palette",
    set: "Composer",
  },
  {
    id: "cards",
    title: "Cards",
    subtitle: "Outcomes you can open",
    icon: Layers3,
    source: "session-header",
    set: "Foundations",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    subtitle: "A period of runs at a glance",
    icon: LayoutDashboard,
    source: "simple-graph",
    set: "Run rail",
  },
  {
    id: "run-rail",
    title: "Run rail",
    subtitle: "Every step, accounted for",
    icon: Activity,
    source: "run-rail",
    set: "Run rail",
  },
  {
    id: "context",
    title: "Context",
    subtitle: "The right files, within reach",
    icon: FileCode2,
    source: "resource-row",
    set: "Run rail",
  },
  {
    id: "gallery",
    title: "Gallery",
    subtitle: "Collections that open on approach",
    icon: GalleryHorizontalEnd,
    source: "fan-hover",
    set: "Showcase",
  },
] as const satisfies ReadonlyArray<{ set: LabSet; [key: string]: unknown }>;
