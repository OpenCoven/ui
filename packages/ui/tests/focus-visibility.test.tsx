import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Composer } from "@opencoven/ui/blocks/composer";
import { FilePickerButton } from "@opencoven/ui/components/file-picker-button";
import { SendControl } from "@opencoven/ui/components/send-control";
import { Button } from "@opencoven/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@opencoven/ui/components/ui/dropdown-menu";
import { Input } from "@opencoven/ui/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@opencoven/ui/components/ui/tabs";
import { Textarea } from "@opencoven/ui/components/ui/textarea";

const src = join(__dirname, "../src");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(entry.name) ? [path] : [];
  });
}

const composerProps = {
  value: "",
  onValueChange: () => undefined,
  mode: "do" as const,
  onModeChange: () => undefined,
};

describe("focus visibility", () => {
  it("gives every button variant a full-strength, offset focus outline", () => {
    render(<Button variant="primary">Send</Button>);
    const classes = screen.getByRole("button", { name: "Send" }).className;
    expect(classes).toContain("focus-visible:outline-2");
    expect(classes).toContain("focus-visible:outline-offset-2");
    expect(classes).toContain("focus-visible:outline-ring");
    // A translucent ring measured below 3:1 against every theme background.
    expect(classes).not.toMatch(/ring-ring\/\d+/);
  });

  it("never removes the outline that forced-colors mode depends on", () => {
    for (const file of sourceFiles(src)) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/\boutline-none\b/);
    }
  });

  it("does not clip the send button's focus outline", () => {
    render(<SendControl onSend={() => undefined} />);
    const group = document.querySelector('[data-slot="send-control"]');
    expect(group?.className).not.toContain("overflow-hidden");
  });

  it("insets the tab panel outline so a clipping parent cannot hide it", () => {
    render(
      <Tabs defaultValue="preview">
        <TabsList>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        <TabsContent value="preview">Panel</TabsContent>
      </Tabs>,
    );
    const classes = screen.getByRole("tabpanel").className;
    expect(classes).toContain("focus-visible:outline-2");
    expect(classes).toContain("focus-visible:-outline-offset-2");
    expect(classes).toContain("focus-visible:outline-ring");
  });

  it("outlines the file picker when its hidden input has focus", () => {
    render(<FilePickerButton>Choose files</FilePickerButton>);
    const classes =
      document.querySelector('input[type="file"]')?.parentElement?.className;
    expect(classes).toContain("has-[:focus-visible]:outline-2");
    expect(classes).toContain("has-[:focus-visible]:outline-offset-2");
    expect(classes).toContain("has-[:focus-visible]:outline-ring");
    expect(classes).not.toMatch(/ring-ring\/\d+/);
  });

  it("gives text fields a full-strength focus outline", () => {
    render(
      <>
        <Input aria-label="Name" />
        <Textarea aria-label="Notes" />
      </>,
    );
    for (const name of ["Name", "Notes"]) {
      const classes = screen.getByRole("textbox", { name }).className;
      expect(classes).toContain("focus-visible:outline-2");
      expect(classes).toContain("focus-visible:outline-offset-0");
      expect(classes).toContain("focus-visible:outline-ring");
      // The 30% halo measured 1.5:1; the outline must not be suppressed.
      expect(classes).not.toMatch(/ring-ring\/\d+/);
      expect(classes).not.toMatch(/(^|\s)outline-hidden\b/);
    }
  });

  it("outlines the keyboard-highlighted menu item", () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const classes = screen.getByRole("menuitem", { name: "Rename" }).className;
    expect(classes).toContain("focus-visible:outline-2");
    expect(classes).toContain("focus-visible:-outline-offset-2");
    expect(classes).toContain("focus-visible:outline-ring");
    // bg-muted on the popover measured about 1.03:1 in dark.
    expect(classes).not.toContain("focus:bg-muted");
    expect(classes).not.toMatch(/(^|\s)outline-hidden\b/);
  });

  it("marks selected segments in forced-colors mode", () => {
    const globals = readFileSync(join(src, "styles/globals.css"), "utf8");
    const forced = globals.slice(globals.indexOf("(forced-colors: active)"));
    expect(forced).toContain('[data-slot="segment"][data-selected]');
    expect(forced).toContain('[data-slot="radio-segment"][data-selected]');
  });

  it("surfaces composer focus on the panel border", () => {
    render(<Composer {...composerProps} />);
    expect(
      document.querySelector('[data-slot="composer"]')?.className,
    ).toContain("has-[textarea:focus-visible]:border-ring");
  });
});

describe("motion", () => {
  it("only uses animation utilities the stylesheet defines", () => {
    for (const file of sourceFiles(src)) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/\b(animate-in|fade-in)\b/);
    }
  });
});

describe("composer model label", () => {
  it("renders no model unless the host supplies one", () => {
    const { rerender } = render(<Composer {...composerProps} />);
    expect(document.querySelector('[data-slot="composer-model"]')).toBeNull();

    rerender(<Composer {...composerProps} model="Host model" />);
    expect(
      document.querySelector('[data-slot="composer-model"]'),
    ).toHaveTextContent("Host model");
  });
});
