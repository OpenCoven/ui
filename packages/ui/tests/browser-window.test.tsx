import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";

import { BrowserWindow } from "../src";

const pages = [
  { url: "studio.example", title: "Overview", src: "/overview.webp" },
  {
    url: "studio.example/projects",
    title: "Projects",
    content: (
      <p>
        Project list <button type="button">Open project</button>
      </p>
    ),
  },
  { url: "studio.example/settings" },
];

afterEach(() => {
  vi.useRealTimers();
});

it("frames live content behind a labelled address bar", async () => {
  const { container } = render(
    <BrowserWindow url="cave.local" label="Cave preview">
      <p>Dashboard</p>
    </BrowserWindow>,
  );

  const frame = screen.getByRole("group", { name: "Cave preview" });
  expect(frame).toHaveAttribute("data-slot", "browser-window");
  expect(within(frame).getByText("cave.local")).toBeVisible();
  expect(within(frame).getByText("Dashboard")).toBeVisible();
  expect(
    within(frame).getByRole("button", { name: "Previous page" }),
  ).toBeDisabled();
  expect(
    within(frame).queryByRole("button", { name: "Pause autoplay" }),
  ).toBeNull();
  expect((await axe(container)).violations).toEqual([]);
});

it("selects pages from tabs and reports each change once", async () => {
  const onPageChange = vi.fn();
  const { container } = render(
    <BrowserWindow
      chrome="tabs"
      autoplay={false}
      pages={pages}
      onPageChange={onPageChange}
    />,
  );

  expect(onPageChange).not.toHaveBeenCalled();
  expect(screen.getByRole("img", { name: "Overview" })).toHaveAttribute(
    "src",
    "/overview.webp",
  );
  const tabs = within(screen.getByRole("group", { name: "Pages" }));
  const projects = tabs.getByRole("button", { name: "Projects" });
  fireEvent.click(projects);
  expect(projects).toHaveAttribute("aria-pressed", "true");
  expect(tabs.getByRole("button", { name: "Overview" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(screen.getByText("Project list")).toBeVisible();
  fireEvent.click(projects);
  expect(onPageChange.mock.calls).toEqual([[1]]);

  fireEvent.click(
    tabs.getByRole("button", { name: "studio.example/settings" }),
  );
  expect(screen.getByText("Add a screenshot or page content.")).toBeVisible();
  expect((await axe(container)).violations).toEqual([]);
});

it("wraps with the arrows when looping and stops at the ends otherwise", () => {
  const { rerender } = render(<BrowserWindow autoplay={false} pages={pages} />);
  const address = () =>
    document.querySelector("[data-slot=browser-window-address]");

  fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
  expect(address()).toHaveTextContent("studio.example/settings");
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(address()).toHaveTextContent("studio.example");

  rerender(<BrowserWindow autoplay={false} loop={false} pages={pages} />);
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
});

it("advances on a timer until paused, hovered, or focused", () => {
  vi.useFakeTimers();
  const onPageChange = vi.fn();
  render(
    <BrowserWindow pages={pages} interval={2000} onPageChange={onPageChange} />,
  );
  const frame = screen.getByRole("group", { name: "Browser preview" });
  const tick = () => act(() => vi.advanceTimersByTime(2000));

  tick();
  expect(onPageChange).toHaveBeenLastCalledWith(1);

  fireEvent.mouseEnter(frame);
  tick();
  expect(onPageChange).toHaveBeenCalledTimes(1);
  fireEvent.mouseLeave(frame);
  tick();
  expect(onPageChange).toHaveBeenLastCalledWith(2);

  fireEvent.click(screen.getByRole("button", { name: "Pause autoplay" }));
  tick();
  expect(onPageChange).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Resume autoplay" }));
  tick();
  expect(onPageChange).toHaveBeenLastCalledWith(0);

  // Focus on the toolbar, such as the Resume button itself, keeps playing.
  const reload = screen.getByRole("button", { name: "Reload preview" });
  act(() => reload.focus());
  tick();
  expect(onPageChange).toHaveBeenLastCalledWith(1);
  expect(onPageChange).toHaveBeenCalledTimes(4);

  // Focus inside the page holds it still.
  const inside = screen.getByRole("button", { name: "Open project" });
  act(() => inside.focus());
  tick();
  expect(onPageChange).toHaveBeenCalledTimes(4);
});

it("keeps playing after Resume even though the button still has focus", () => {
  vi.useFakeTimers();
  const onPageChange = vi.fn();
  render(
    <BrowserWindow pages={pages} interval={2000} onPageChange={onPageChange} />,
  );
  const pause = screen.getByRole("button", { name: "Pause autoplay" });
  act(() => pause.focus());
  fireEvent.click(pause);
  fireEvent.click(screen.getByRole("button", { name: "Resume autoplay" }));
  act(() => vi.advanceTimersByTime(2000));
  expect(onPageChange).toHaveBeenLastCalledWith(1);
});

it("keeps its off-screen pause when a consumer passes a ref", () => {
  const observe = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = observe;
      disconnect() {}
    },
  );
  try {
    const ref = { current: null as HTMLDivElement | null };
    render(<BrowserWindow ref={ref} pages={pages} />);
    const frame = screen.getByRole("group", { name: "Browser preview" });
    expect(ref.current).toBe(frame);
    expect(observe).toHaveBeenCalledWith(frame);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("offers paging at every width, even without tabs or autoplay", () => {
  render(<BrowserWindow pages={pages} autoplay={false} />);
  const next = screen.getByRole("button", { name: "Next page" });
  expect(next.parentElement).not.toHaveClass("hidden");
  fireEvent.click(next);
  expect(screen.getByText("studio.example/projects")).toBeVisible();
});

it("holds still and hides the pause control when motion is reduced", () => {
  vi.useFakeTimers();
  const matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal("matchMedia", matchMedia);
  const onPageChange = vi.fn();
  try {
    render(<BrowserWindow pages={pages} onPageChange={onPageChange} />);
    act(() => vi.advanceTimersByTime(20_000));
    expect(onPageChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Pause autoplay" })).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
