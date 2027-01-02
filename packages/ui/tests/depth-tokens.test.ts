import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const src = join(__dirname, "../src");
const tokens = [
  "--elevation-3",
  "--elevation-inset",
  "--surface-well",
  "--surface-raised",
];

function componentFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return componentFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

// Cave loads coven.css without globals.css, and its other palettes load neither
// set of names. An undefined variable drops the whole shadow or fill.
describe("depth tokens", () => {
  it("are all named by the Coven sheet on its own", () => {
    const sheet = readFileSync(join(src, "styles/coven.css"), "utf8");
    for (const token of tokens) expect(sheet).toContain(`${token}: `);
  });

  it("always carry a fallback where a component uses them", () => {
    const files = ["components", "blocks"].flatMap((directory) =>
      componentFiles(join(src, directory)),
    );
    const bare = new RegExp(`var\\((?:${tokens.join("|")})\\)`);
    for (const file of files)
      expect(readFileSync(file, "utf8"), file).not.toMatch(bare);
  });
});
