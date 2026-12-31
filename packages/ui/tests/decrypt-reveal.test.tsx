import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { DecryptReveal } from "../src";
import { cipherVeil } from "../src/lib/cipher-veil";

function fakeContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    fillStyle: "",
    globalAlpha: 1,
    font: "",
    textAlign: "",
    textBaseline: "",
  };
}

function sizedCanvas(width = 120, height = 96) {
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () => ({ width, height }) as DOMRect;
  return canvas;
}

function draw(options: Partial<Parameters<typeof cipherVeil>[1]> = {}) {
  const context = fakeContext();
  const canvas = sizedCanvas();
  vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
  cipherVeil(canvas, { surface: "black", rim: "violet", ...options });
  return context;
}

function stubCanvas() {
  const context = fakeContext();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as never,
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 120,
    height: 96,
    left: 0,
    top: 0,
  } as DOMRect);
  return context;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("cipher veil", () => {
  it("covers the whole surface with characters when closed", () => {
    const context = draw();
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 120, 96);
    // 120 / (12 * 0.62) columns by 96 / 12 rows.
    expect(context.fillText).toHaveBeenCalledTimes(17 * 8);
    expect(context.clearRect).not.toHaveBeenCalled();
  });

  it("opens around a point and leaves the far cells covered", () => {
    const context = draw({ opening: { x: 60, y: 48, radius: 30 } });
    expect(context.clearRect).toHaveBeenCalled();
    expect(context.fillText.mock.calls.length).toBeLessThan(17 * 8);
    const corner = context.clearRect.mock.calls.some(
      ([x, y]) => x === 0 && y === 0,
    );
    expect(corner).toBe(false);
  });

  it("holds most characters still between ticks", () => {
    const text = (tick: number) =>
      draw({ tick }).fillText.mock.calls.map(([glyph]) => glyph);
    const first = text(0);
    const second = text(1);
    const changed = first.filter((glyph, index) => glyph !== second[index]);
    expect(text(0)).toEqual(first);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed.length).toBeLessThan(first.length / 3);
  });

  it("survives a canvas that cannot be drawn on", () => {
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(null);
    expect(() =>
      cipherVeil(canvas, { surface: "black", rim: "violet" }),
    ).not.toThrow();
  });
});

describe("decrypt reveal", () => {
  it("keeps the content in the page and hides only the veil from assistive technology", async () => {
    const { container } = render(
      <DecryptReveal>
        <p>Sealed note</p>
      </DecryptReveal>,
    );
    expect(screen.getByText("Sealed note")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="decrypt-reveal-veil"]'),
    ).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("draws closed, opens at the pointer, and closes when it leaves", () => {
    vi.useFakeTimers();
    const context = stubCanvas();
    const { container } = render(
      <DecryptReveal radius={30}>
        <p>Sealed note</p>
      </DecryptReveal>,
    );
    const root = container.querySelector('[data-slot="decrypt-reveal"]')!;
    expect(context.fillText).toHaveBeenCalled();
    expect(context.clearRect).not.toHaveBeenCalled();

    fireEvent.pointerMove(root, { clientX: 60, clientY: 48 });
    act(() => vi.advanceTimersByTime(20));
    expect(context.clearRect).toHaveBeenCalled();

    fireEvent.pointerLeave(root);
    context.clearRect.mockClear();
    act(() => vi.advanceTimersByTime(400));
    expect(context.clearRect).not.toHaveBeenCalled();
  });

  it("opens around a control that takes keyboard focus", () => {
    vi.useFakeTimers();
    const context = stubCanvas();
    render(
      <DecryptReveal radius={30}>
        <button type="button">Read</button>
      </DecryptReveal>,
    );
    act(() => screen.getByRole("button", { name: "Read" }).focus());
    act(() => vi.advanceTimersByTime(20));
    expect(context.clearRect).toHaveBeenCalled();
  });

  it("stirs while open, but not when reduced motion is asked for", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    const context = stubCanvas();
    const { container } = render(
      <DecryptReveal>
        <p>Sealed note</p>
      </DecryptReveal>,
    );
    fireEvent.pointerMove(
      container.querySelector('[data-slot="decrypt-reveal"]')!,
      { clientX: 60, clientY: 48 },
    );
    act(() => vi.advanceTimersByTime(20));
    const drawn = context.fillRect.mock.calls.length;
    act(() => vi.advanceTimersByTime(1000));
    expect(context.fillRect.mock.calls.length).toBe(drawn);
  });

  it("removes the veil when revealed", () => {
    const { container, rerender } = render(
      <DecryptReveal>
        <p>Sealed note</p>
      </DecryptReveal>,
    );
    rerender(
      <DecryptReveal revealed>
        <p>Sealed note</p>
      </DecryptReveal>,
    );
    expect(container.querySelector("canvas")).toBeNull();
    expect(
      container.querySelector('[data-slot="decrypt-reveal"]'),
    ).toHaveAttribute("data-revealed");
  });
});
