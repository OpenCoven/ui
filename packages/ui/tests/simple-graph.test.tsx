import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { SimpleGraph } from "../src";

const data = [
  { label: "Jan", value: 20 },
  { label: "Feb", value: 30 },
  { label: "Mar", value: 15 },
];

const cursor = () => screen.getByRole("slider");
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="simple-graph-${name}"]`);
const scale = () =>
  [...slot("scale")!.children].map((tick) => tick.textContent);

function placePlot() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 200, 100),
  );
}

afterEach(() => vi.restoreAllMocks());

it("names the graph and keeps every value readable without the pointer", async () => {
  const { container } = render(<SimpleGraph label="Users" data={data} />);
  expect(screen.getByRole("figure", { name: "Users" })).toBeVisible();
  expect(screen.getByRole("table", { name: "Users" })).toHaveTextContent(
    "Jan20Feb30Mar15",
  );
  expect((await axe(container)).violations).toEqual([]);
});

it("starts at zero unless asked to zoom in on the data", () => {
  const close = [
    { label: "a", value: 101 },
    { label: "b", value: 104 },
  ];
  const { rerender } = render(<SimpleGraph label="Users" data={close} />);
  expect(scale()[0]).toBe("0");
  rerender(<SimpleGraph label="Users" data={close} baseline="data" />);
  expect(scale()).toEqual(["101", "102", "103", "104"]);
});

it("covers negative, flat, and fractional values", () => {
  const { rerender } = render(
    <SimpleGraph
      label="Net"
      data={[
        { label: "a", value: -8 },
        { label: "b", value: 4 },
      ]}
    />,
  );
  expect(scale()).toEqual(["-10", "-5", "0", "5"]);
  rerender(<SimpleGraph label="Net" data={[{ label: "a", value: 0 }]} />);
  expect(scale()[0]).toBe("0");
  expect(slot("line")).toBeNull();
  expect(slot("dot")).not.toBeNull();
  rerender(
    <SimpleGraph
      label="Net"
      data={[
        { label: "a", value: 0.1 },
        { label: "b", value: 0.3 },
      ]}
    />,
  );
  expect(scale()).toEqual(["0", "0.1", "0.2", "0.3"]);
});

it("steps through points from the latest with the keyboard", () => {
  const onActiveChange = vi.fn();
  render(
    <SimpleGraph
      label="Users"
      data={data}
      percentChange
      onActiveChange={onActiveChange}
    />,
  );
  expect(cursor()).toHaveAttribute("aria-valuetext", "Mar: 15, down 50%");
  act(() => cursor().focus());
  fireEvent.keyDown(cursor(), { key: "ArrowLeft" });
  expect(cursor()).toHaveAttribute("aria-valuetext", "Feb: 30, up 50%");
  fireEvent.keyDown(cursor(), { key: "Home" });
  fireEvent.keyDown(cursor(), { key: "ArrowLeft" });
  expect(cursor()).toHaveAttribute("aria-valuetext", "Jan: 20");
  expect(fireEvent.keyDown(cursor(), { key: "Escape" })).toBe(false);
  expect(slot("readout")).toBeNull();
  // Nothing left to clear, so the host gets this one.
  expect(fireEvent.keyDown(cursor(), { key: "Escape" })).toBe(true);
  expect(onActiveChange.mock.calls.slice(-2)).toEqual([[0], [null]]);
});

it("reads the nearest point anywhere in the plot", () => {
  placePlot();
  render(<SimpleGraph label="Users" data={data} />);
  fireEvent.pointerMove(cursor(), { clientX: 110, clientY: 99 });
  expect(slot("readout")).toHaveTextContent("30Feb");
  fireEvent.pointerLeave(cursor(), { pointerType: "mouse" });
  expect(slot("readout")).toBeNull();
});

it("keeps a tapped point until a tap lands elsewhere", () => {
  placePlot();
  render(<SimpleGraph label="Users" data={data} />);
  fireEvent.pointerDown(cursor(), { clientX: 0, pointerType: "touch" });
  fireEvent.pointerLeave(cursor(), { pointerType: "touch" });
  expect(slot("readout")).toHaveTextContent("20Jan");
  fireEvent.pointerDown(cursor(), { clientX: 200, pointerType: "touch" });
  expect(slot("readout")).toHaveTextContent("15Mar");
  fireEvent.pointerDown(document.body);
  expect(slot("readout")).toBeNull();
});

it("waits for the plot, not the clipped line, to scroll into view", () => {
  const observe = vi.fn();
  const draw = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
  let reveal: (entries: Array<{ isIntersecting: boolean }>) => void = () => {};
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: typeof reveal) {
        reveal = callback;
      }
      observe = observe;
      disconnect() {}
    },
  );
  const animate = vi.fn<(keyframes: Keyframe[]) => typeof draw>(() => draw);
  Object.assign(Element.prototype, { animate });
  try {
    render(<SimpleGraph label="Users" data={data} />);
    expect(observe.mock.calls[0]![0]).not.toBe(animate.mock.contexts[0]);
    expect(draw.play).not.toHaveBeenCalled();
    reveal([{ isIntersecting: true }]);
    expect(draw.play).toHaveBeenCalledOnce();
  } finally {
    Reflect.deleteProperty(Element.prototype, "animate");
    vi.unstubAllGlobals();
  }
});

it("colours a fall as good news when lower is better", () => {
  const { rerender } = render(
    <SimpleGraph label="Cost" data={data} percentChange />,
  );
  fireEvent.keyDown(cursor(), { key: "End" });
  expect(slot("change")).toHaveClass("text-destructive");
  rerender(
    <SimpleGraph label="Cost" data={data} percentChange lowerIsBetter />,
  );
  expect(slot("change")).toHaveClass("text-success");
});

it("shows labels as text and says when there is no data", () => {
  const { rerender } = render(
    <SimpleGraph label="Users" data={[{ label: "<b>x</b>", value: 1 }]} />,
  );
  expect(document.querySelector("b")).toBeNull();
  rerender(<SimpleGraph label="Users" data={[]} />);
  expect(screen.getByText("No data yet")).toBeVisible();
  expect(screen.queryByRole("slider")).toBeNull();
});

it("marks only the latest point, even when the other dots are off", () => {
  const { rerender } = render(
    <SimpleGraph label="Users" data={data} dots={false} />,
  );
  const dots = () =>
    document.querySelectorAll('[data-slot="simple-graph-dot"]').length;
  expect(slot("latest")).toHaveStyle({ left: "100%" });
  expect(dots()).toBe(1);
  rerender(<SimpleGraph label="Users" data={data} />);
  expect(dots()).toBe(3);
  rerender(<SimpleGraph label="Users" data={data} highlightLatest={false} />);
  expect(slot("latest")).toBeNull();
  expect(dots()).toBe(3);
  expect(slot("line")).toHaveAttribute("stroke", "var(--graph-color)");
});
