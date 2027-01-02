import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";

import { App } from "../../../apps/specimens/src/app";

const total = 67;

/** Follows a link to a page, as the browser would. */
function open(id: string) {
  act(() => {
    window.history.replaceState(window.history.state, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

function navigation() {
  return within(
    screen.getByRole("navigation", { name: "Component navigation" }),
  );
}

describe("catalog navigation", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    localStorage.clear();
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
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("defaults to dark and retains an explicitly chosen light scheme", () => {
    const { unmount } = render(<App />);
    expect(document.documentElement).toHaveClass("dark");
    fireEvent.click(screen.getByRole("button", { name: "Use light scheme" }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem("coven-ui:scheme")).toBe("light");
    unmount();
    render(<App />);
    expect(document.documentElement).not.toHaveClass("dark");
    expect(
      screen.getByRole("button", { name: "Use dark scheme" }),
    ).toBeVisible();
  });

  it("opens on an overview that links to every page and renders none of them", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".specimen-hero dl")).toBeNull();
    expect(container.querySelectorAll(".specimen-card")).toHaveLength(0);
    const tiles = [
      ...container.querySelectorAll<HTMLAnchorElement>(".specimen-tile"),
    ];
    expect(tiles).toHaveLength(total);
    expect(container.querySelectorAll(".catalog-group h2")).toHaveLength(7);
    for (const tile of tiles) {
      expect(
        navigation().getByRole("link", {
          name: tile.querySelector("strong")!.textContent!,
        }),
      ).toHaveAttribute("href", tile.getAttribute("href"));
    }
  });

  it("shows one component per page, named by the address", () => {
    window.history.replaceState(null, "", "#session-header");
    const { container } = render(<App />);
    expect(container.querySelectorAll(".specimen-card")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Session header" }),
    ).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.title).toMatch(/^Session header/);
    expect(
      navigation().getByRole("link", { name: "Session header" }),
    ).toHaveAttribute("aria-current", "page");
    expect(navigation().getAllByRole("link", { current: "page" })).toHaveLength(
      1,
    );

    open("mode-switch");
    expect(container.querySelectorAll(".specimen-card")).toHaveLength(1);
    expect(screen.getByRole("article", { name: "Mode switch" })).toBeVisible();
    expect(
      screen.queryByRole("article", { name: "Session header" }),
    ).toBeNull();
    expect(
      navigation().getByRole("link", { name: "Mode switch" }),
    ).toHaveAttribute("aria-current", "page");

    open("library-overview");
    expect(container.querySelectorAll(".specimen-card")).toHaveLength(0);
    expect(
      screen.getByRole("heading", { level: 1, name: "Component library" }),
    ).toBeVisible();
    expect(
      navigation().getByRole("link", { name: "Overview" }),
    ).toHaveAttribute("aria-current", "page");
    expect(document.title).not.toMatch(/Session header|Mode switch/);
  });

  // Renders every page in turn, so the time grows with the library: 59 pages
  // took 5.9 s on the GitHub runner. The limit is the test's, not a page's.
  it("gives every component a page with one full screen control", () => {
    const { container } = render(<App />);
    const ids = [
      ...container.querySelectorAll<HTMLAnchorElement>(".specimen-tile"),
    ].map((tile) => tile.getAttribute("href")!.slice(1));
    expect(new Set(ids).size).toBe(total);
    for (const id of ids) {
      open(id);
      const cards = container.querySelectorAll(".specimen-card");
      expect(cards).toHaveLength(1);
      expect(cards[0]).toHaveAttribute("id", id);
      expect(
        screen.getAllByRole("button", { name: /^View .+ in full screen$/ }),
      ).toHaveLength(1);
    }
  }, 20_000);

  it("leads each page with a trail back to its group and the library", () => {
    window.history.replaceState(null, "", "#plan-row");
    render(<App />);
    const trail = within(
      screen.getByRole("navigation", { name: "breadcrumb" }),
    );
    expect(trail.getByRole("link", { name: "Library" })).toHaveAttribute(
      "href",
      "#library-overview",
    );
    expect(trail.getByRole("link", { name: "Run rail" })).toHaveAttribute(
      "href",
      "#group-run-rail",
    );
    expect(trail.getByText("Plan row")).toHaveAttribute("aria-current", "page");
    // A group link is a place on the overview, not a page of its own.
    open("group-run-rail");
    expect(
      screen.getByRole("heading", { level: 1, name: "Component library" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#group-run-rail");
  });

  it("steps to the previous and next page in the order of the side rail", () => {
    window.history.replaceState(null, "", "#mode-switch");
    render(<App />);
    const order = navigation()
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")!);
    const pager = () =>
      within(screen.getByRole("navigation", { name: "More components" }));
    // The first page has nothing before it.
    expect(order[1]).toBe("#mode-switch");
    expect(pager().getAllByRole("link")).toHaveLength(1);
    expect(pager().getByRole("link")).toHaveAttribute("href", order[2]);
    open(order[2]!.slice(1));
    const [previous, next] = pager().getAllByRole("link");
    expect(previous).toHaveAttribute("href", "#mode-switch");
    expect(next).toHaveAttribute("href", order[3]);
    open(order.at(-1)!.slice(1));
    expect(pager().getAllByRole("link")).toHaveLength(1);
    expect(pager().getByRole("link")).toHaveAttribute("href", order.at(-2));
  });

  it("renders a fictional portrait and package import in the Familiar profile card specimen", () => {
    window.history.replaceState(null, "", "#familiar-profile-card");
    render(<App />);
    const specimen = within(
      screen.getByRole("article", { name: "Familiar profile card" }),
    );
    const profile = specimen.getByRole("article", { name: "Mira Vale" });
    expect(profile.querySelector("img")).toHaveAttribute(
      "src",
      "/specimens/mira-vale.webp",
    );
    fireEvent.click(specimen.getByRole("tab", { name: "Import" }));
    expect(
      specimen.getByLabelText("Import Familiar profile card"),
    ).toHaveTextContent(
      'import { FamiliarProfileCard } from "@opencoven/ui/components/familiar-profile-card";',
    );
  });

  it("keeps documentation headings free of repeated decorative labels", () => {
    const { container } = render(<App />);
    expect(screen.queryByText("Reference lab")).toBeNull();
    expect(screen.queryByText("Input layer")).toBeNull();
    expect(screen.queryByText("Evidence layer")).toBeNull();
    expect(screen.queryByText("Complete surfaces")).toBeNull();
    expect(container.querySelector(".catalog-group__count")).toBeNull();
    expect(container.querySelector(".specimen-rail__nav small")).toBeNull();
    open("button");
    expect(
      container.querySelector(".specimen-card__meta [data-slot=badge]"),
    ).toBeNull();
  });

  it.each([
    ["/", "Component library"],
    ["/lab", "Component lab"],
    ["/layouts", "Layouts"],
  ])("uses a task-focused page title on %s", (path, title) => {
    window.history.replaceState(null, "", path);
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
  });

  it("names the installation and import actions accurately", () => {
    window.history.replaceState(null, "", "#mode-switch");
    render(<App />);
    const specimen = within(
      screen.getByRole("article", { name: "Mode switch" }),
    );
    expect(specimen.getByRole("tab", { name: "Install" })).toBeVisible();
    expect(specimen.getByLabelText("Install Mode switch")).toHaveTextContent(
      'pnpm dlx shadcn@latest add "https://ui.opencoven.ai/r/mode-switch.json"',
    );
    fireEvent.click(specimen.getByRole("tab", { name: "Import" }));
    expect(specimen.getByLabelText("Import Mode switch")).toHaveTextContent(
      'import { ModeSwitch } from "@opencoven/ui/components/mode-switch";',
    );
    expect(specimen.queryByRole("tab", { name: "React API" })).toBeNull();
    expect(
      specimen.getByRole("button", { name: "Copy the name mode-switch" }),
    ).toBeVisible();
    open("switch");
    const foundation = within(
      screen.getByRole("article", { name: /^Switch$/ }),
    );
    fireEvent.click(foundation.getByRole("tab", { name: "Import" }));
    expect(foundation.getByLabelText("Import Switch")).toHaveTextContent(
      'import { Switch } from "@opencoven/ui/components/ui/switch";',
    );
  });

  it("finds a component's source wherever its file lives", () => {
    window.history.replaceState(null, "", "#particle-select");
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Import" }));
    expect(
      screen.getByText(/@opencoven\/ui\/components\/particle-select/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Source" }));
    expect(screen.queryByText(/Source unavailable/)).toBeNull();
  });

  it("imports a page from the blocks it ships with", () => {
    window.history.replaceState(null, "", "#letter-page");
    render(<App />);
    const page = within(screen.getByRole("article", { name: "Letter page" }));
    fireEvent.click(page.getByRole("tab", { name: "Import" }));
    expect(page.getByLabelText("Import Letter page")).toHaveTextContent(
      'import { LetterPage } from "@opencoven/ui/blocks/letter-page";',
    );
  });

  it("uses the shadcn sidebar for the rail and its toggle", () => {
    const { container } = render(<App />);
    const rail = container.querySelector('[data-slot="sidebar"]')!;
    expect(rail).toHaveAttribute("data-variant", "inset");
    expect(rail).toHaveAttribute("data-state", "expanded");
    expect(rail).toContainElement(
      screen.getByRole("navigation", { name: "Component navigation" }),
    );
    expect(rail).toContainElement(
      screen.getByRole("search", { name: "Component search" }),
    );
    expect(rail).toContainElement(
      screen.getByRole("link", { name: "OpenCoven UI home" }),
    );
    expect(container.querySelector('[data-slot="sidebar-inset"]')).toBe(
      screen.getByRole("main"),
    );
    const toggle = container.querySelector('[data-slot="sidebar-trigger"]')!;
    expect(toggle).toHaveAccessibleName("Toggle Sidebar");
    fireEvent.click(toggle);
    expect(rail).toHaveAttribute("data-state", "collapsed");
    expect(rail).toHaveAttribute("data-collapsible", "offcanvas");
    fireEvent.click(toggle);
    expect(rail).toHaveAttribute("data-state", "expanded");
  });

  it("opens the Lab with the same rail, listing its own blocks", () => {
    window.history.replaceState(null, "", "/lab");
    const { container } = render(<App />);
    expect(container.querySelector('[data-slot="sidebar"]')).toHaveAttribute(
      "data-state",
      "expanded",
    );
    const rail = within(
      screen.getByRole("navigation", { name: "Block navigation" }),
    );
    expect(rail.getAllByRole("link")).toHaveLength(9);
    expect(rail.getByRole("link", { current: "page" })).toHaveTextContent(
      "Overview",
    );
    expect(screen.getByRole("link", { name: "Lab" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("keeps search clearing beside the query and restores input focus", () => {
    render(<App />);
    const input = screen.getByRole("searchbox", { name: "Search components" });
    fireEvent.change(input, { target: { value: "metric" } });
    const search = within(
      screen.getByRole("search", { name: "Component search" }),
    );
    fireEvent.click(search.getByRole("button", { name: "Clear search" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(navigation().getAllByRole("link")).toHaveLength(total + 1);
    expect(search.queryByRole("button", { name: "Clear search" })).toBeNull();
  });

  it("keeps the theme action icon-only and accessibly named", () => {
    render(<App />);
    const theme = screen.getByRole("button", { name: "Use light scheme" });
    expect(theme.textContent).toBe("");
    expect(theme).toHaveAttribute("title", "Use light scheme");
    expect(theme.closest(".specimen-topbar__actions")).not.toBeNull();
    fireEvent.click(theme);
    expect(
      screen.getByRole("button", { name: "Use dark scheme" }),
    ).toBeVisible();
  });

  it("links each assembled example to its matching Lab scene", () => {
    const { container } = render(<App />);
    const ids = [
      ...container.querySelectorAll<HTMLAnchorElement>(".specimen-tile"),
    ].map((tile) => tile.getAttribute("href")!.slice(1));
    const linked: [string, string][] = [];
    for (const id of ids) {
      open(id);
      // A class lookup: a role query on every page outruns the time limit.
      const link = container.querySelector("a.specimen-lab-link");
      if (link) {
        expect(link).toHaveTextContent("Open in Lab");
        linked.push([id, link.getAttribute("href")!]);
      }
    }
    expect(linked.sort()).toEqual(
      [
        ["composer", "/lab#composer"],
        ["run-rail", "/lab#run-rail"],
        ["transcript-turn", "/lab#messages"],
        ["resource-row", "/lab#context"],
        ["completion-palette", "/lab#actions"],
        ["session-header", "/lab#cards"],
        ["simple-graph", "/lab#dashboard"],
        ["fan-hover", "/lab#gallery"],
      ].sort(),
    );
  });

  it("keeps the linked Lab scene when skipping to its main content", () => {
    window.history.replaceState(null, "", "/lab#run-rail");
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Skip to specimens" }));
    expect(screen.getByRole("main")).toHaveFocus();
    expect(window.location.hash).toBe("#run-rail");
    expect(screen.getByRole("region", { name: "Run rail" })).toBeVisible();
  });

  it("keeps the open page when skipping to its main content", () => {
    window.history.replaceState(null, "", "#tool-mix");
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Skip to specimens" }));
    expect(screen.getByRole("main")).toHaveFocus();
    expect(window.location.hash).toBe("#tool-mix");
    expect(screen.getByRole("article", { name: "Tool mix" })).toBeVisible();
  });

  it.each([
    ["/", "default"],
    ["/", "compact"],
    ["/lab", "default"],
    ["/lab", "compact"],
  ])(
    "uses only compact sizing on %s with a saved %s preference",
    (path, savedDensity) => {
      window.history.replaceState(null, "", path);
      localStorage.setItem("coven-ui:density", savedDensity);
      render(<App />);
      expect(document.documentElement).toHaveAttribute(
        "data-density",
        "compact",
      );
      expect(
        screen.queryByRole("group", { name: "Display density" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /^(Cozy|Compact)$/ }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("Densities")).not.toBeInTheDocument();
      expect(localStorage.getItem("coven-ui:density")).toBeNull();
    },
  );

  it("lists every component and block once in the rail, in its group", () => {
    render(<App />);
    const links = navigation().getAllByRole("link");
    expect(links).toHaveLength(total + 1);
    expect(new Set(links.map((link) => link.getAttribute("href"))).size).toBe(
      total + 1,
    );
    for (const [name, count] of [
      ["Get started", 1],
      ["Composer", 13],
      ["Run rail", 26],
      ["Foundations", 12],
      ["Frame", 3],
      ["Blocks", 9],
      ["Pages", 3],
      ["Showcase", 1],
    ] as const) {
      expect(
        within(navigation().getByRole("list", { name })).getAllByRole("link"),
      ).toHaveLength(count);
    }
  });

  it("filters the rail without leaving the open page", () => {
    window.history.replaceState(null, "", "#mode-switch");
    render(<App />);
    const search = screen.getByPlaceholderText("Search components…");
    fireEvent.change(search, { target: { value: "Completion palette" } });
    expect(navigation().getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("article", { name: "Mode switch" })).toBeVisible();
    expect(window.location.hash).toBe("#mode-switch");
    fireEvent.change(search, { target: { value: "no-such-specimen" } });
    expect(screen.getByText("No matches found")).toBeVisible();
    expect(navigation().getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("article", { name: "Mode switch" })).toBeVisible();
  });

  it("opens the first match when Enter is pressed in search", () => {
    render(<App />);
    const search = screen.getByPlaceholderText("Search components…");
    fireEvent.change(search, { target: { value: "context meter" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(window.location.hash).toBe("#context-meter");
    act(() => {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(
      screen.getByRole("article", { name: "Context meter" }),
    ).toBeVisible();
  });

  it("announces search results and restores the inventory and focus when cleared", () => {
    render(<App />);
    const search = screen.getByPlaceholderText("Search components…");
    const status = screen.getByRole("status", { name: "Search results" });
    expect(status).toHaveTextContent(`All ${total} components`);
    fireEvent.change(search, { target: { value: "Completion palette" } });
    expect(status).toHaveTextContent("1 result");
    fireEvent.change(search, { target: { value: "no-such-component" } });
    expect(status).toHaveTextContent("0 results");
    expect(screen.getByText("No matches found")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(navigation().getAllByRole("link")).toHaveLength(total + 1);
    expect(status).toHaveTextContent(`All ${total} components`);
    expect(
      screen.queryByRole("button", { name: "Clear search" }),
    ).not.toBeInTheDocument();
  });

  it("clears search with Escape while retaining keyboard focus", () => {
    render(<App />);
    const search = screen.getByPlaceholderText("Search components…");
    act(() => search.focus());
    fireEvent.change(search, { target: { value: "Context meter" } });
    fireEvent.keyDown(search, { key: "Escape" });
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(
      screen.getByRole("status", { name: "Search results" }),
    ).toHaveTextContent(`All ${total} components`);
  });

  it("does not clear an in-progress text composition with Escape", () => {
    render(<App />);
    const search = screen.getByPlaceholderText("Search components…");
    fireEvent.change(search, { target: { value: "Context" } });
    fireEvent.keyDown(search, { key: "Escape", isComposing: true });
    expect(search).toHaveValue("Context");
  });

  it("lands on the overview and clears a link to something that is not there", () => {
    window.history.replaceState(
      { retained: true },
      "",
      "/?navigation=keep#no-such-component",
    );
    render(<App />);
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?navigation=keep");
    expect(window.history.state).toEqual({ retained: true });
    expect(
      screen.getByRole("heading", { level: 1, name: "Component library" }),
    ).toBeVisible();
    expect(
      navigation().getByRole("link", { name: "Overview" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("starts each page fresh and at the top", () => {
    window.history.replaceState(null, "", "#composer");
    render(<App />);
    const draft = within(
      screen.getByRole("article", { name: "Composer block" }),
    ).getByRole("textbox", { name: "Message" });
    fireEvent.change(draft, { target: { value: "A draft on this page" } });
    document.documentElement.scrollTop = 400;
    open("send-control");
    expect(document.documentElement.scrollTop).toBe(0);
    open("composer");
    expect(
      within(screen.getByRole("article", { name: "Composer block" })).getByRole(
        "textbox",
        { name: "Message" },
      ),
    ).not.toHaveValue("A draft on this page");
  });

  it("moves focus to the new page's heading when a link is followed", () => {
    window.history.replaceState(null, "", "#composer");
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    const composer = screen.getByRole("heading", { level: 1 });
    open("send-control");
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).not.toBe(composer);
    expect(heading).toHaveFocus();
  });

  it("returns to the overview where the reader left it on Back", () => {
    render(<App />);
    document.documentElement.scrollTop = 640;
    window.dispatchEvent(new Event("scroll"));
    open("composer");
    expect(document.documentElement.scrollTop).toBe(0);
    act(() => {
      window.history.replaceState(window.history.state, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(document.documentElement.scrollTop).toBe(640);
  });

  it("takes a collapsed rail out of the tab order", () => {
    const { container } = render(<App />);
    const rail = container.querySelector('[data-slot="sidebar-container"]');
    const toggle = () =>
      fireEvent.click(screen.getAllByRole("button", { name: /sidebar/i })[0]!);
    expect(rail).not.toHaveAttribute("inert");
    toggle();
    expect(rail).toHaveAttribute("inert");
    toggle();
    expect(rail).not.toHaveAttribute("inert");
  });

  it("lets a component fill the screen and hand it back", () => {
    window.history.replaceState(null, "", "#button");
    const { container } = render(<App />);
    const card = screen.getByRole("article", { name: "Button" });
    const preview = card.querySelector(".specimen-preview")!;
    fireEvent.click(
      within(card).getByRole("button", { name: "View Button in full screen" }),
    );
    expect(preview).toHaveAttribute("data-full-screen");
    expect(document.documentElement).toHaveAttribute("data-full-screen");
    // The rest of the page is out of reach while one preview is open.
    expect(card.querySelector(".specimen-card__header")).toHaveAttribute(
      "inert",
    );
    expect(container.querySelector(".specimen-topbar")).toHaveAttribute(
      "inert",
    );
    expect(container.querySelector('[data-slot="sidebar"]')).toHaveAttribute(
      "inert",
    );
    expect(preview.closest("[inert]")).toBeNull();
    const exit = within(card).getByRole("button", { name: "Exit full screen" });

    fireEvent.keyDown(exit, { key: "Escape" });
    expect(preview).not.toHaveAttribute("data-full-screen");
    expect(document.documentElement).not.toHaveAttribute("data-full-screen");
    expect(container.querySelector("[inert]")).toBeNull();
  });
});
