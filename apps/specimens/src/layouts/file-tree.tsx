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
  PaneSplit,
} from "@opencoven/ui";
import { FileCode, FileText, Folder } from "lucide-react";
import { useState } from "react";

import { Code, type LayoutProps } from "./sample";

const files: NavTreeGroup[] = [
  {
    id: "files",
    label: "tokenizer",
    items: [
      {
        id: "src",
        label: "src",
        icon: <Folder />,
        children: [
          {
            id: "parser",
            label: "parser",
            icon: <Folder />,
            children: [
              { id: "escapes", label: "escapes.ts", icon: <FileCode /> },
              { id: "fields", label: "fields.ts", icon: <FileCode /> },
            ],
          },
          { id: "index", label: "index.ts", icon: <FileCode /> },
        ],
      },
      {
        id: "tests",
        label: "tests",
        icon: <Folder />,
        folded: true,
        children: [
          { id: "test", label: "escapes.test.ts", icon: <FileCode /> },
        ],
      },
      { id: "readme", label: "README.md", icon: <FileText /> },
    ],
  },
];

const sources: Record<string, { path: string; lines: string[] }> = {
  escapes: {
    path: "src/parser/escapes.ts",
    lines: [
      "export function readField(line: string, from: number) {",
      '  let field = "";',
      "  for (let at = from; at < line.length; at++) {",
      '    if (line[at] === "\\\\" && line[at + 1] === ",") {',
      '      field += ",";',
      "      at++;",
      '    } else if (line[at] === ",") {',
      "      return { field, next: at + 1 };",
      "    } else {",
      "      field += line[at];",
      "    }",
      "  }",
      "  return { field, next: line.length };",
      "}",
    ],
  },
  fields: {
    path: "src/parser/fields.ts",
    lines: [
      'import { readField } from "./escapes";',
      "",
      "export function readLine(line: string) {",
      "  const fields: string[] = [];",
      "  for (let at = 0; at < line.length; ) {",
      "    const { field, next } = readField(line, at);",
      "    fields.push(field);",
      "    at = next;",
      "  }",
      "  return fields;",
      "}",
    ],
  },
  index: {
    path: "src/index.ts",
    lines: ['export { readLine } from "./parser/fields";'],
  },
  test: {
    path: "tests/escapes.test.ts",
    lines: [
      'it("keeps an escaped comma", () => {',
      '  expect(readLine("a\\\\,b,c")).toEqual(["a,b", "c"]);',
      "});",
    ],
  },
  readme: {
    path: "README.md",
    lines: ["# Tokenizer", "", "Reads fields from a line."],
  },
};

const output = [
  "$ pnpm test escapes",
  "",
  "✓ keeps an escaped comma",
  "✓ ends a field at a bare comma",
  "✓ reads the last field",
  "",
  "3 passed in 0.4s",
];

export function FileTreeLayout({ loading, ...frame }: LayoutProps) {
  const [file, setFile] = useState("escapes");
  const { path, lines } = sources[file]!;
  return (
    <AppFrame {...frame}>
      <FrameBody>
        <FramePanel id="files" label="Files" resizable>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <NavTree
              label="Files"
              groups={files}
              current={file}
              onSelect={setFile}
              loading={loading}
            />
          </div>
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="files" label="Files" />
            <span className="numeric truncate text-xs text-muted-foreground">
              {path}
            </span>
          </FrameBar>
          <PaneSplit
            label="Resize source and output"
            direction="column"
            defaultSize={66}
          >
            <FrameScroll label="Source">
              <Code lines={lines} loading={loading} />
            </FrameScroll>
            <FrameScroll label="Output">
              <Code lines={output} numbered={false} loading={loading} />
            </FrameScroll>
          </PaneSplit>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}
