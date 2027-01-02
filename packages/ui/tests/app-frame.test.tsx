import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { axe } from "vitest-axe";

import {
  AppFrame,
  type AppFrameProps,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  type FramePanelProps,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
  PaneSplit,
} from "../src";

let width = 1000;
const observers = new Set<() => void>();
const resize = (next: number) =>
  act(() => {
    width = next;
    for (const measure of observers) measure();
  });

beforeEach(() => {
  width = 1000;
  observers.clear();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      measure: () => void;
      constructor(measure: () => void) {
        this.measure = measure;
      }
      observe() {
        observers.add(this.measure);
      }
      disconnect() {
        observers.delete(this.measure);
      }
      unobserve() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
    () => width,
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const groups: NavTreeGroup[] = [
  {
    id: "work",
    label: "Work",
    foldable: true,
    items: [
      { id: "plan", label: "Plan" },
      {
        id: "sessions",
        label: "Sessions",
        children: [
          { id: "first", label: "First" },
          { id: "second", label: "Second" },
          { id: "third", label: "Third" },
        ],
      },
      { id: "guide", label: "Guide", href: "#guide" },
    ],
  },
];

function Window({
  panel,
  ...props
}: AppFrameProps & { panel?: Partial<FramePanelProps> }) {
  return (
    <AppFrame {...props}>
      <FrameBody>
        <FramePanel id="places" label="Places" resizable {...panel}>
          <NavTree label="Places" groups={groups} current="second" />
        </FramePanel>
        <FrameMain>
          <FrameBar>
            <FrameToggle panel="places" label="Places" />
          </FrameBar>
          <p>The page</p>
        </FrameMain>
      </FrameBody>
    </AppFrame>
  );
}

const toggle = () => screen.getByRole("button", { name: "Places" });
const panelOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="frame-panel"]')!;

describe("AppFrame", () => {
  it("puts a panel away and brings it back, out of reach while closed", async () => {
    const onCollapsedChange = vi.fn();
    const { container } = render(
      <Window onCollapsedChange={onCollapsedChange} />,
    );
    const panel = panelOf(container);
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(toggle()).toHaveAttribute("aria-controls", panel.id);
    expect((await axe(container)).violations).toEqual([]);
    fireEvent.click(toggle());
    expect(onCollapsedChange).toHaveBeenLastCalledWith(["places"]);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("inert");
    expect(panel).toHaveStyle({ width: "0px" });
    fireEvent.click(toggle());
    expect(panel).not.toHaveAttribute("inert");
  });

  it("follows the host when the host keeps track", () => {
    const { container, rerender } = render(<Window collapsed={["places"]} />);
    fireEvent.click(toggle());
    expect(panelOf(container)).toHaveAttribute("data-state", "closed");
    rerender(<Window collapsed={[]} />);
    expect(panelOf(container)).toHaveAttribute("data-state", "open");
  });

  it("keeps names in a panel narrowed to icons", () => {
    const { container } = render(
      <Window defaultCollapsed={["places"]} panel={{ collapse: "icons" }} />,
    );
    expect(panelOf(container)).toHaveAttribute("data-state", "icons");
    expect(panelOf(container)).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Plan" })).toBeInTheDocument();
  });

  it("opens over the page when the frame is narrow, and hands focus back", async () => {
    const { container } = render(<Window />);
    resize(400);
    const panel = panelOf(container);
    expect(panel).toHaveAttribute("data-state", "closed");
    toggle().focus();
    fireEvent.click(toggle());
    const drawer = screen.getByRole("dialog", { name: "Places" });
    expect(drawer).toBe(panel);
    expect(drawer).toHaveFocus();
    const page = container.querySelector('[data-slot="frame-main"]')!;
    expect(page).toHaveAttribute("inert");
    const outside = vi.fn();
    document.addEventListener("keydown", outside);
    fireEvent.keyDown(drawer, { key: "Escape" });
    document.removeEventListener("keydown", outside);
    // The press closed the drawer; it must not also close what is around it.
    expect(outside).not.toHaveBeenCalled();
    expect(page).not.toHaveAttribute("inert");
    expect(toggle()).toHaveFocus();
  });

  it("closes the drawer on a choice, on its scrim, and when there is room", () => {
    const { container } = render(<Window />);
    resize(400);
    fireEvent.click(toggle());
    // Folding a group is not a choice.
    fireEvent.click(screen.getByRole("button", { name: "Sessions" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Plan" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(toggle());
    fireEvent.click(container.querySelector('[data-slot="frame-scrim"]')!);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(toggle());
    resize(1000);
    expect(panelOf(container)).toHaveAttribute("data-state", "open");
    expect(container.querySelector("[inert]")).toBeNull();
  });

  it("resizes by keyboard within its limits, and resets", () => {
    const { container } = render(<Window />);
    const handle = screen.getByRole("separator", { name: "Resize places" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "264");
    expect(panelOf(container)).toHaveStyle({ width: "264px" });
    fireEvent.keyDown(handle, { key: "End" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "420");
    fireEvent.doubleClick(handle);
    expect(handle).toHaveAttribute("aria-valuenow", "248");
  });

  it("offers one main landmark, or none inside another page", () => {
    const { rerender } = render(<Window />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    rerender(<Window landmarks={false} />);
    expect(screen.queryByRole("main")).toBeNull();
  });

  it("renders on the server", () => {
    expect(renderToString(<Window />)).toContain("The page");
  });
});

describe("NavTree", () => {
  it("marks the open page and draws the line only as far as it", () => {
    const { container } = render(
      <NavTree label="Places" groups={groups} current="second" />,
    );
    expect(screen.getByRole("button", { name: "Second" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      [...container.querySelectorAll("[data-reach]")].map((line) =>
        line.getAttribute("data-reach"),
      ),
    ).toEqual(["by", "to"]);
  });

  it("folds groups and pages, and reports only choices", async () => {
    const onSelect = vi.fn();
    render(<NavTree label="Places" groups={groups} onSelect={onSelect} />);
    const parent = screen.getByRole("button", { name: "Sessions" });
    await userEvent.click(parent);
    expect(parent).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "First" })).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("link", { name: "Guide" }));
    expect(onSelect).toHaveBeenLastCalledWith("guide");
    await userEvent.click(screen.getByRole("button", { name: /Work/ }));
    expect(screen.queryByRole("button", { name: "Plan" })).toBeNull();
  });

  it("says it is loading, once", () => {
    render(<NavTree label="Places" groups={groups} loading />);
    const nav = screen.getByRole("navigation", { name: "Places" });
    expect(nav).toHaveAttribute("aria-busy", "true");
    expect(within(nav).queryAllByRole("button")).toHaveLength(0);
    expect(within(nav).getByText("Loading")).toBeInTheDocument();
  });
});

describe("PaneSplit", () => {
  it("moves its divider, and stacks when narrow", () => {
    const onSizeChange = vi.fn();
    const { container } = render(
      <PaneSplit label="Resize panes" onSizeChange={onSizeChange}>
        <p>One</p>
        <p>Two</p>
      </PaneSplit>,
    );
    const handle = screen.getByRole("separator", { name: "Resize panes" });
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    fireEvent.keyDown(handle, { key: "ArrowRight", shiftKey: true });
    expect(onSizeChange).toHaveBeenLastCalledWith(60);
    expect(handle).toHaveAttribute("aria-valuetext", "60%");
    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle).toHaveAttribute("aria-valuenow", "20");
    resize(300);
    expect(container.firstChild).toHaveAttribute("data-direction", "column");
    expect(handle).toHaveAttribute("aria-orientation", "horizontal");
  });
});
