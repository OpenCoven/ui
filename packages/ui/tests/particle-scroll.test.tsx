import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { ParticleScroll } from "../src";
import { particleDissolve } from "../src/lib/particle-dissolve";

function fakeContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: "",
    globalAlpha: 1,
  };
}

function sizedCanvas(width = 40, height = 40) {
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () => ({ width, height }) as DOMRect;
  return canvas;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("particle dissolve", () => {
  it("draws nothing at no strength", () => {
    const context = fakeContext();
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
    particleDissolve(canvas, { strength: 0 });
    expect(context.clearRect).toHaveBeenCalled();
    expect(context.fillRect).not.toHaveBeenCalled();
  });

  it("is sparse at the top and solid along the bottom", () => {
    const context = fakeContext();
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
    particleDissolve(canvas, { strength: 1, grain: 2 });
    const rows = new Map<number, number>();
    for (const [, y] of context.fillRect.mock.calls)
      rows.set(y, (rows.get(y) ?? 0) + 1);
    expect(rows.get(38)).toBe(20);
    expect(rows.get(0) ?? 0).toBeLessThan(5);
  });

  it("draws the same grains for the same offset, and different ones after a shift", () => {
    const grains = (offset: number) => {
      const context = fakeContext();
      const canvas = sizedCanvas();
      vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
      particleDissolve(canvas, { strength: 0.6, offset });
      return JSON.stringify(context.fillRect.mock.calls);
    };
    expect(grains(0)).toBe(grains(0));
    expect(grains(0)).not.toBe(grains(40));
  });

  it("survives a canvas that cannot be drawn on", () => {
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(null);
    expect(() => particleDissolve(canvas, { strength: 1 })).not.toThrow();
  });
});

describe("particle scroll", () => {
  it("is a named region the keyboard can reach, with a hidden edge", async () => {
    const { container } = render(
      <ParticleScroll label="This week">
        <p>Notes</p>
      </ParticleScroll>,
    );
    const region = screen.getByRole("region", { name: "This week" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveTextContent("Notes");
    const edge = container.querySelector('[data-slot="particle-scroll-edge"]')!;
    expect(edge).toHaveAttribute("aria-hidden", "true");
    expect(edge).toHaveStyle({ height: "96px" });
    expect(edge.getAttribute("class")).toContain("text-card");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("redraws the edge once per frame while scrolling, and clears it at the end", () => {
    vi.useFakeTimers();
    const context = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as never,
    );
    vi.spyOn(
      HTMLCanvasElement.prototype,
      "getBoundingClientRect",
    ).mockReturnValue({ width: 40, height: 40 } as DOMRect);
    render(
      <ParticleScroll label="This week" band={40}>
        <p>Notes</p>
      </ParticleScroll>,
    );
    const region = screen.getByRole("region", { name: "This week" });
    Object.defineProperties(region, {
      scrollHeight: { value: 400, configurable: true },
      clientHeight: { value: 100, configurable: true },
    });
    const clears = () => context.clearRect.mock.calls.length;
    const before = clears();
    fireEvent.scroll(region, { target: { scrollTop: 10 } });
    fireEvent.scroll(region, { target: { scrollTop: 20 } });
    act(() => vi.advanceTimersByTime(50));
    expect(clears()).toBe(before + 1);
    expect(context.fillRect).toHaveBeenCalled();

    context.fillRect.mockClear();
    fireEvent.scroll(region, { target: { scrollTop: 300 } });
    act(() => vi.advanceTimersByTime(50));
    expect(context.fillRect).not.toHaveBeenCalled();
  });
});
