import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const packageRoot = path.join(root, "packages", "ui");
const manifest = JSON.parse(
  await readFile(path.join(packageRoot, "package.json"), "utf8"),
);

for (const [subpath, declaration] of Object.entries(manifest.exports)) {
  const sample = subpath.startsWith("./components/")
    ? "mode-switch"
    : subpath.startsWith("./blocks/")
      ? "composer"
      : "";
  if (typeof declaration === "string") {
    await access(path.join(packageRoot, declaration.replace("*", sample)));
    continue;
  }
  await access(path.join(packageRoot, declaration.types.replace("*", sample)));
  await access(path.join(packageRoot, declaration.import.replace("*", sample)));
  if (!subpath.startsWith(".")) {
    throw new Error(`Invalid package export key: ${subpath}`);
  }
}

const publicApi = await import(
  pathToFileURL(path.join(packageRoot, "dist", "index.js")).href
);
const requiredExports = [
  "Button",
  "Checkbox",
  "RangeInput",
  "FilePickerButton",
  "FamiliarProfileCard",
  "BoundaryMap",
  "BrowserWindow",
  "RecoveryCard",
  "FanHover",
  "SimpleGraph",
  "SummoningAltar",
  "Switch",
  "SegmentedControl",
  "Tabs",
  "Tooltip",
  "Composer",
  "RunRail",
  "TranscriptTurn",
  "SessionHeader",
  "DeveloperSurface",
  "NotificationPanel",
  "NotificationItem",
  "Dropzone",
  "UploadPanel",
  "AssistantPanel",
  "AnswerLedger",
  "SourceConfluence",
  "ParticleSelect",
  "FoldSend",
  "FuseButton",
  "VoicePill",
  "RubberSegment",
  "TrimRange",
  "SwipeToast",
  "ActivityRibbon",
  "RewriteDiff",
  "SourceStack",
  "FamiliarRelay",
  "ContextDial",
  "HoldSeal",
  "MoonProgress",
  "SessionThread",
  "LetterPage",
  "DecisionPage",
  "LostThreadPage",
  "DecryptReveal",
  "ParticleScroll",
  "CommandMenu",
  "ConnectionStatus",
  "CommandReceipt",
  "ToolClassBadge",
  "ModeSwitch",
  "CompletionPalette",
];

const familiarProfileCard = await import(
  pathToFileURL(
    path.join(packageRoot, "dist", "components", "familiar-profile-card.js"),
  ).href
);
await access(
  path.join(packageRoot, "dist", "components", "familiar-profile-card.d.ts"),
);
if (familiarProfileCard.FamiliarProfileCard !== publicApi.FamiliarProfileCard) {
  throw new Error("FamiliarProfileCard package exports disagree");
}

const missing = requiredExports.filter((name) => !(name in publicApi));
if (missing.length > 0) {
  throw new Error(`Missing public package exports: ${missing.join(", ")}`);
}

console.log(
  `Verified ${requiredExports.length} public exports and all declared paths.`,
);
