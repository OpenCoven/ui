import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";

import { ComposerDemo } from "../../../apps/specimens/src/block-demos";
import {
  CodeSnippet,
  HighlightedCode,
} from "../../../apps/specimens/src/code-snippet";
import { App } from "../../../apps/specimens/src/app";
import { ComponentPreview } from "../../../apps/specimens/src/component-preview";

/** Opens the Lab at a block, or at its overview. */
function openLab(hash = "", search = "", state: unknown = null) {
  window.history.replaceState(state, "", `/lab${search}${hash}`);
  return render(<App />);
}

const blocks = () =>
  within(screen.getByRole("navigation", { name: "Block navigation" }));
const block = (name: string) => screen.findByRole("region", { name });

describe("specimen source and scenes", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/lab");
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("lists the Lab's blocks as the Library lists its components", () => {
    const { container } = openLab();
    expect(
      screen.getByRole("heading", { level: 1, name: "Component lab" }),
    ).toBeVisible();
    const tiles = [
      ...container.querySelectorAll<HTMLAnchorElement>(".specimen-tile"),
    ];
    expect(tiles).toHaveLength(8);
    for (const tile of tiles)
      expect(
        blocks().getByRole("link", {
          name: tile.querySelector("strong")!.textContent!,
        }),
      ).toHaveAttribute("href", tile.getAttribute("href"));
    for (const [name, count] of [
      ["Composer", 3],
      ["Run rail", 3],
      ["Foundations", 1],
      ["Showcase", 1],
    ] as const)
      expect(
        within(blocks().getByRole("list", { name })).getAllByRole("link"),
      ).toHaveLength(count);
    // The rail is the only listing: nothing sits under the stage.
    expect(container.querySelector('[role="tablist"]')).toBeNull();
  });

  it("searches the blocks and opens the first match", async () => {
    openLab();
    const search = screen.getByRole("searchbox", { name: "Search blocks" });
    fireEvent.change(search, { target: { value: "run rail" } });
    expect(blocks().getAllByRole("link")).toHaveLength(4);
    fireEvent.change(search, { target: { value: "dash" } });
    expect(screen.getByText("1 result")).toBeInTheDocument();
    expect(blocks().queryByRole("link", { name: "Gallery" })).toBeNull();
  });

  it("opens a linked block and exposes its library return path", () => {
    openLab("#run-rail", "?view=demo", { from: "library" });
    expect(blocks().getByRole("link", { current: "page" })).toHaveTextContent(
      "Run rail",
    );
    const region = screen.getByRole("region", { name: "Run rail" });
    expect(
      within(region).getByRole("link", { name: "View in library" }),
    ).toHaveAttribute("href", "/#run-rail");
    expect(within(region).getByRole("link", { name: "Lab" })).toHaveAttribute(
      "href",
      "#lab-overview",
    );
    expect(window.location.search).toBe("?view=demo");
    expect(window.history.state).toEqual({ from: "library" });
  });

  it("follows the address without replacing a Composer draft", async () => {
    const user = userEvent.setup();
    openLab("#composer");
    const draft = screen.getByRole("textbox", { name: "Message" });
    fireEvent.change(draft, { target: { value: "Keep this local draft" } });
    await user.click(blocks().getByRole("link", { name: "Run rail" }));
    await block("Run rail");
    expect(window.location.hash).toBe("#run-rail");
    expect(screen.queryByRole("textbox", { name: "Message" })).toBeNull();
    await user.click(blocks().getByRole("link", { name: "Composer" }));
    await block("Composer");
    expect(screen.getByRole("textbox", { name: "Message" })).toBe(draft);
    expect(draft).toHaveValue("Keep this local draft");
  });

  it("lands on the overview for a block that is not there", () => {
    openLab("#unknown");
    expect(window.location.hash).toBe("");
    expect(
      screen.getByRole("heading", { level: 1, name: "Component lab" }),
    ).toBeVisible();
    // Pages only exists in the Library, so its address means nothing here.
    act(() => {
      window.history.replaceState(null, "", "/lab#group-pages");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(window.location.hash).toBe("");
  });

  it("covers rather than unmounts the preview and returns focus on Escape", async () => {
    const user = userEvent.setup();
    render(
      <ComponentPreview
        source={"const ready = true;"}
        filename="demo.tsx"
        title="Demo"
      >
        <input aria-label="Draft" defaultValue="Keep me" />
      </ComponentPreview>,
    );
    const draft = screen.getByRole("textbox", { name: "Draft" });
    await user.type(draft, " here");
    const toggle = screen.getByRole("tab", { name: "Source" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Source" })).toHaveTextContent(
      "const ready = true;",
    );
    expect(draft).toBeInTheDocument();
    expect(draft.closest(".specimen-live-panel")).toHaveAttribute("inert");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    act(() => screen.getByLabelText("demo.tsx").focus());
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("tabpanel", { name: "Source" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("Keep me here");
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveFocus();
    expect(toggle).toHaveAttribute("aria-selected", "false");
  });

  it("uses text-only line tabs ahead of the preview canvas", () => {
    const { container } = render(
      <ComponentPreview
        source="const ready = true;"
        filename="demo.tsx"
        title="Demo"
      >
        <button>Try demo</button>
      </ComponentPreview>,
    );
    const tabs = screen.getByRole("tablist", { name: "Demo view" });
    expect(tabs).toHaveAttribute("data-variant", "line");
    expect(tabs.querySelector("svg")).toBeNull();
    expect(tabs.nextElementSibling).toBe(
      container.querySelector(".specimen-preview__canvas"),
    );
  });

  it("highlights TypeScript, JSX and shell source without interpreting HTML", () => {
    const source =
      'const label = "<img src=x onerror=alert(1)>";\n<Composer running={true} />';
    const { container } = render(<HighlightedCode code={source} />);
    expect(container.textContent).toBe(source);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".hljs-keyword")).toHaveTextContent("const");
    expect(container.querySelector(".hljs-string")).toHaveTextContent("<img");
    expect(container.querySelector(".hljs-name")).toHaveTextContent("Composer");
  });

  it("copies exactly the source, announces success, and exposes failure", async () => {
    const user = userEvent.setup();
    const copy = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const code =
      'pnpm dlx shadcn@latest add "https://ui.opencoven.ai/r/composer.json"';
    render(
      <CodeSnippet code={code} language="bash" label="Install composer" />,
    );
    await user.click(
      screen.getByRole("button", { name: "Copy Install composer" }),
    );
    expect(copy).toHaveBeenCalledWith(code);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Copied to clipboard.",
    );
    copy.mockRejectedValueOnce(new Error("Permission denied"));
    await user.click(
      screen.getByRole("button", { name: "Copy Install composer" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Could not copy.");
    expect(screen.getByLabelText("Install composer")).toHaveTextContent(code);
    copy.mockRestore();
  });

  it("keeps copy focus during clipboard work so Escape can restore Preview", async () => {
    const user = userEvent.setup();
    let finishCopy!: () => void;
    const copy = vi.spyOn(navigator.clipboard, "writeText").mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishCopy = resolve;
        }),
    );
    render(
      <ComponentPreview
        source="const ready = true;"
        filename="demo.tsx"
        title="Demo"
      >
        <input aria-label="Draft" />
      </ComponentPreview>,
    );
    await user.click(screen.getByRole("tab", { name: "Source" }));
    const button = screen.getByRole("button", { name: "Copy demo.tsx" });
    await user.click(button);
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toHaveAttribute("disabled");
    await act(async () => finishCopy());
    expect(button).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveFocus();
    copy.mockRestore();
  });

  it("steps through the blocks in the order of the rail, and around", async () => {
    const user = userEvent.setup();
    const { container } = openLab("#composer");
    await user.click(
      screen.getByRole("link", { name: "Previous block: Gallery" }),
    );
    await block("Gallery");
    await user.click(
      screen.getByRole("link", { name: "Next block: Composer" }),
    );
    await block("Composer");
    await user.click(
      screen.getByRole("link", { name: "Next block: Messages" }),
    );
    await block("Messages");
    expect(
      container.querySelectorAll(".lab-scene-panel:not([hidden])"),
    ).toHaveLength(1);
  });

  it("keeps the Gallery's decks pointing at the Gallery scene", async () => {
    const user = userEvent.setup();
    render(<Lab density="compact" />);
    await user.click(screen.getByRole("button", { name: "Previous scene" }));
    const decks = within(
      screen.getByRole("list", { name: "Collections" }),
    ).getAllByRole("link");
    expect(decks.length).toBeGreaterThan(0);
    for (const deck of decks) expect(deck).toHaveAttribute("href", "#gallery");
  });

  // The audit walks about a thousand nodes and took most of the carousel
  // test's time, which timed out on CI at the 5s default. It runs alone
  // with its own limit so a slow runner cannot fail the scene checks.
  it.each(["", "#messages"])(
    "passes the accessibility audit on /lab%s",
    async (hash) => {
      const { container } = openLab(hash);
      await act(async () => {
        expect((await axe(container)).violations).toEqual([]);
      });
    },
    20_000,
  );

  it("fills the screen with the Lab and keeps the draft and block", async () => {
    const user = userEvent.setup();
    const requestFullscreen = vi.fn(() => Promise.reject(new Error("no")));
    document.documentElement.requestFullscreen = requestFullscreen;
    try {
      openLab("#composer");
      const lab = screen.getByRole("region", { name: "Composer" });
      fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
        target: { value: "Keep this draft" },
      });
      await user.click(
        screen.getByRole("button", { name: "View the Lab in full screen" }),
      );
      // The browser refused; the Lab still fills the window.
      expect(requestFullscreen).toHaveBeenCalledOnce();
      expect(lab).toHaveAttribute("data-full-screen");
      expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue(
        "Keep this draft",
      );
      await user.click(
        screen.getByRole("link", { name: "Next block: Messages" }),
      );
      expect(await block("Messages")).toBe(lab);
      expect(lab).toHaveAttribute("data-full-screen");
      await user.click(
        screen.getByRole("button", { name: "Exit full screen" }),
      );
      expect(lab).not.toHaveAttribute("data-full-screen");
    } finally {
      Reflect.deleteProperty(document.documentElement, "requestFullscreen");
    }
  });

  it("keeps demo send, stop, attachment and reset controls functional", async () => {
    const user = userEvent.setup();
    render(<ComposerDemo density="default" />);
    await user.click(screen.getByRole("button", { name: "Attach sample" }));
    expect(screen.getByText("changes.diff")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: /remove changes.diff/i }),
    );
    expect(screen.queryByText("changes.diff")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByRole("status")).toHaveTextContent("Demo run started.");
    await user.click(screen.getByRole("button", { name: /stop/i }));
    expect(screen.getByRole("status")).toHaveTextContent("Demo run stopped.");
    await user.click(
      screen.getByRole("button", { name: "Reset composer demo" }),
    );
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("applies slash commands and keeps local action results when revisiting scenes", async () => {
    const user = userEvent.setup();
    openLab("#composer");
    await user.click(screen.getByRole("button", { name: "Commands" }));
    await user.keyboard("{ArrowDown}");
    await user.click(await screen.findByRole("menuitem", { name: /\/plan/ }));
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue(
      "Plan a focused implementation",
    );
    expect(screen.getByRole("button", { name: "plan" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(blocks().getByRole("link", { name: "Actions" }));
    await block("Actions");
    await user.click(screen.getByRole("button", { name: /Attach context/ }));
    await user.click(
      screen.getByRole("button", { name: /Clarify the prompt/ }),
    );
    expect(screen.getByText("changes.diff · 8.1 KB")).toBeVisible();
    await user.click(blocks().getByRole("link", { name: "Cards" }));
    await block("Cards");
    const summary = screen.getByText("A smaller composer").closest("summary")!;
    await user.click(summary);
    expect(summary.parentElement).toHaveAttribute("open");
    await user.click(blocks().getByRole("link", { name: "Actions" }));
    await block("Actions");
    expect(screen.getByText("changes.diff · 8.1 KB")).toBeVisible();
    expect(
      screen.getByText(/Review the changed files for behavior regressions/),
    ).toBeVisible();
  });
});
