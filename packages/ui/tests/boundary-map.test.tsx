import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";

import {
  BoundaryMap,
  type BoundaryMapLink,
  type BoundaryMapNode,
  type BoundaryMapZone,
} from "../src";

const zones: BoundaryMapZone[] = [
  { id: "host", label: "Host" },
  { id: "sandbox", label: "Sandbox", parent: "host", tone: "presence" },
];
const nodes: BoundaryMapNode[] = [
  {
    id: "agent",
    zone: "sandbox",
    tone: "presence",
    label: "Agent",
    description: "Runs here",
    category: "Inside",
    details: "Has sudo.",
  },
  { id: "disk", zone: "sandbox", label: "Disk", details: "Private." },
  {
    id: "workspace",
    zone: "host",
    tone: "warning",
    label: "Workspace",
    category: "Shared",
    details: "Mounted.",
  },
  { id: "rest", zone: "host", tone: "blocked", label: "Everything else" },
];
const links: BoundaryMapLink[] = [
  {
    id: "mount",
    from: "agent",
    to: "workspace",
    label: "Mount",
    category: "Link",
    details: "Read-write.",
  },
];
const overview = { category: "Overview", label: "Contained", details: "All." };

const map = (props: Partial<Parameters<typeof BoundaryMap>[0]> = {}) => (
  <BoundaryMap
    label="Isolation"
    zones={zones}
    nodes={nodes}
    links={links}
    overview={overview}
    {...props}
  />
);
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="boundary-map-${name}"]`)!;
const part = (name: string | RegExp) => screen.getByRole("button", { name });
const faded = (name: string | RegExp) =>
  /opacity-45|text-muted-foreground\/70/.test(part(name).className);

afterEach(() => vi.unstubAllGlobals());

it("names the map, nests its zones, and lists links without measuring", async () => {
  const { container } = render(
    map({ legend: { presence: "Agent", blocked: "Out of reach" } }),
  );
  expect(screen.getByRole("figure", { name: "Isolation" })).toBeVisible();
  const host = screen.getByRole("group", { name: "Host" });
  const sandbox = within(host).getByRole("group", { name: "Sandbox" });
  expect(within(sandbox).getByRole("button", { name: /^Agent/ })).toBeVisible();
  expect(within(sandbox).queryByRole("button", { name: /Workspace/ })).toBe(
    null,
  );
  expect(slot("stage")).toHaveAttribute("data-links", "listed");
  expect(
    within(screen.getByRole("group", { name: "Connections" })).getByRole(
      "button",
      { name: "Mount: Agent to Workspace" },
    ),
  ).toBeVisible();
  expect(slot("legend")).toHaveTextContent("AgentOut of reach");
  expect(part(/Everything else/)).toHaveClass("border-dashed");
  expect((await axe(container)).violations).toEqual([]);
});

it("reads a part, fades what is unrelated, and returns to the overview", () => {
  const onSelectedChange = vi.fn();
  render(map({ onSelectedChange }));
  expect(slot("panel")).toHaveTextContent("OverviewContainedAll.");
  expect(part("Show overview")).toBeDisabled();

  fireEvent.click(part(/^Agent/));
  expect(part(/^Agent/)).toHaveAttribute("aria-pressed", "true");
  expect(slot("panel")).toHaveTextContent("InsideAgentHas sudo.");
  expect(faded(/^Workspace/)).toBe(false);
  expect(faded(/^Mount/)).toBe(false);
  expect(faded(/Disk/)).toBe(true);
  expect(faded(/Everything else/)).toBe(true);

  fireEvent.click(part(/^Mount/));
  expect(slot("panel")).toHaveTextContent("LinkMountRead-write.");
  expect(faded(/^Agent/)).toBe(false);
  expect(faded(/Disk/)).toBe(true);

  fireEvent.click(part("Show overview"));
  expect(slot("panel")).toHaveTextContent("Contained");
  expect(faded(/Disk/)).toBe(false);
  expect(onSelectedChange.mock.calls).toEqual([["agent"], ["mount"], [null]]);
});

it("clears with Escape or a second press, and follows a controlled value", () => {
  const { rerender } = render(map());
  fireEvent.click(part(/Disk/));
  fireEvent.keyDown(part(/Disk/), { key: "Escape" });
  expect(part(/Disk/)).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(part(/Disk/));
  fireEvent.click(part(/Disk/));
  expect(slot("panel")).toHaveTextContent("Contained");

  rerender(map({ selected: "workspace" }));
  fireEvent.click(part(/Disk/));
  expect(slot("panel")).toHaveTextContent("SharedWorkspaceMounted.");
  rerender(map({ selected: "gone" }));
  expect(slot("panel")).toHaveTextContent("Contained");
});

it("draws links on the map once each has room between its nodes", () => {
  let resize: () => void = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  const boxes: Record<string, DOMRect> = {
    stage: new DOMRect(10, 10, 600, 300),
    Agent: new DOMRect(30, 50, 180, 60),
    Workspace: new DOMRect(400, 150, 180, 60),
    Mount: new DOMRect(0, 0, 80, 24),
  };
  const place = (element: HTMLElement, name: string) =>
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue(boxes[name]!);

  render(map());
  place(slot("stage"), "stage");
  place(part(/^Agent/), "Agent");
  const workspace = place(part(/^Workspace/), "Workspace");
  place(part(/^Mount/), "Mount");

  act(() => resize());
  expect(slot("stage")).toHaveAttribute("data-links", "drawn");
  const line = slot("lines").querySelector("line")!;
  expect(
    ["x1", "y1", "x2", "y2"].map((name) => line.getAttribute(name)),
  ).toEqual(["200", "70", "390", "170"]);
  expect(part(/^Mount/)).toHaveStyle({ left: "295px", top: "120px" });

  // Too close for the label: back to the list.
  workspace.mockReturnValue(new DOMRect(290, 150, 180, 60));
  act(() => resize());
  expect(slot("stage")).toHaveAttribute("data-links", "listed");
  expect(document.querySelector('[data-slot="boundary-map-lines"]')).toBeNull();
});

it("ignores links to missing nodes, parent loops, and unplaced zones", () => {
  render(
    <BoundaryMap
      label="Odd"
      zones={[
        { id: "a", label: "A", parent: "b" },
        { id: "b", label: "B", parent: "a" },
        { id: "c", label: "C", parent: "nowhere" },
      ]}
      nodes={[
        { id: "one", zone: "a", label: "<b>One</b>" },
        { id: "two", zone: "c", label: "Two" },
      ]}
      links={[{ id: "l", from: "one", to: "missing", label: "Broken" }]}
    />,
  );
  expect(document.querySelector("b")).toBeNull();
  expect(part("<b>One</b>")).toBeVisible();
  expect(
    within(screen.getByRole("group", { name: "C" })).getByRole("button"),
  ).toHaveTextContent("Two");
  expect(screen.queryByRole("button", { name: /Broken/ })).toBeNull();
  expect(document.querySelector('[data-slot="boundary-map-panel"]')).toBeNull();
});

it("says when there is nothing to map", () => {
  render(<BoundaryMap label="Empty" zones={[]} nodes={[]} />);
  expect(screen.getByText("Nothing mapped yet")).toBeVisible();
});
