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
    source: "composer",
    set: "Composer",
  },
  {
    id: "messages",
    title: "Messages",
    subtitle: "A familiar voice, with evidence",
    source: "transcript-turn",
    set: "Composer",
  },
  {
    id: "actions",
    title: "Actions",
    subtitle: "Small controls, clear intent",
    source: "completion-palette",
    set: "Composer",
  },
  {
    id: "cards",
    title: "Cards",
    subtitle: "Outcomes you can open",
    source: "session-header",
    set: "Foundations",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    subtitle: "A period of runs at a glance",
    source: "simple-graph",
    set: "Run rail",
  },
  {
    id: "run-rail",
    title: "Run rail",
    subtitle: "Every step, accounted for",
    source: "run-rail",
    set: "Run rail",
  },
  {
    id: "context",
    title: "Context",
    subtitle: "The right files, within reach",
    source: "resource-row",
    set: "Run rail",
  },
  {
    id: "gallery",
    title: "Gallery",
    subtitle: "Collections that open on approach",
    source: "fan-hover",
    set: "Showcase",
  },
] as const satisfies ReadonlyArray<{ set: LabSet; [key: string]: unknown }>;

export type LabSceneId = (typeof labScenes)[number]["id"];
