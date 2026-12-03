"use client";

import {
  createContext,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";
import {
  Activity as ActivityIcon,
  AlertCircle as AlertCircleIcon,
  AlertTriangle as AlertTriangleIcon,
  ArrowUp as ArrowUpIcon,
  Bot as BotIcon,
  ChartNoAxesCombined as ChartNoAxesCombinedIcon,
  Check as CheckIcon,
  ChevronDown as ChevronDownIcon,
  Circle as CircleIcon,
  CircleStop as CircleStopIcon,
  CornerDownLeft as CornerDownLeftIcon,
  File as FileIcon,
  FileCode2 as FileCode2Icon,
  Files as FilesIcon,
  GitBranch as GitBranchIcon,
  Inbox as InboxIcon,
  ListChecks as ListChecksIcon,
  LoaderCircle as LoaderCircleIcon,
  PenLine as PenLineIcon,
  Search as SearchIcon,
  ShieldCheck as ShieldCheckIcon,
  TriangleAlert as TriangleAlertIcon,
  X as XIcon,
} from "lucide-react";

const defaults = {
  Activity: ActivityIcon,
  AlertCircle: AlertCircleIcon,
  AlertTriangle: AlertTriangleIcon,
  ArrowUp: ArrowUpIcon,
  Bot: BotIcon,
  ChartNoAxesCombined: ChartNoAxesCombinedIcon,
  Check: CheckIcon,
  ChevronDown: ChevronDownIcon,
  Circle: CircleIcon,
  CircleStop: CircleStopIcon,
  CornerDownLeft: CornerDownLeftIcon,
  File: FileIcon,
  FileCode2: FileCode2Icon,
  Files: FilesIcon,
  GitBranch: GitBranchIcon,
  Inbox: InboxIcon,
  ListChecks: ListChecksIcon,
  LoaderCircle: LoaderCircleIcon,
  PenLine: PenLineIcon,
  Search: SearchIcon,
  ShieldCheck: ShieldCheckIcon,
  TriangleAlert: TriangleAlertIcon,
  X: XIcon,
};
export type CovenGlyph = keyof typeof defaults;
export type CovenGlyphProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  size?: string | number;
};
export type CovenIconRenderer = ComponentType<
  CovenGlyphProps & { glyph: CovenGlyph }
>;
const IconContext = createContext<CovenIconRenderer | null>(null);

export function CovenIconProvider({
  renderer,
  children,
}: {
  renderer: CovenIconRenderer;
  children: ReactNode;
}) {
  return (
    <IconContext.Provider value={renderer}>{children}</IconContext.Provider>
  );
}

function glyph(name: CovenGlyph) {
  const Default = defaults[name];
  function Glyph(props: CovenGlyphProps) {
    return (
      <IconContext.Consumer>
        {(Renderer) =>
          Renderer ? (
            <Renderer glyph={name} {...props} />
          ) : (
            <Default {...props} />
          )
        }
      </IconContext.Consumer>
    );
  }
  Glyph.displayName = name;
  return Glyph;
}

export const Activity = glyph("Activity");
export const AlertCircle = glyph("AlertCircle");
export const AlertTriangle = glyph("AlertTriangle");
export const ArrowUp = glyph("ArrowUp");
export const Bot = glyph("Bot");
export const ChartNoAxesCombined = glyph("ChartNoAxesCombined");
export const Check = glyph("Check");
export const ChevronDown = glyph("ChevronDown");
export const Circle = glyph("Circle");
export const CircleStop = glyph("CircleStop");
export const CornerDownLeft = glyph("CornerDownLeft");
export const File = glyph("File");
export const FileCode2 = glyph("FileCode2");
export const Files = glyph("Files");
export const GitBranch = glyph("GitBranch");
export const Inbox = glyph("Inbox");
export const ListChecks = glyph("ListChecks");
export const LoaderCircle = glyph("LoaderCircle");
export const PenLine = glyph("PenLine");
export const Search = glyph("Search");
export const ShieldCheck = glyph("ShieldCheck");
export const TriangleAlert = glyph("TriangleAlert");
export const X = glyph("X");
