import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";

import { ParticleSelect } from "../src";
import { particleBurst } from "../src/lib/particle-burst";

const items = [
  { value: "nova", label: "Nova", detail: "supreme" },
  { value: "sage", label: "Sage" },
  { value: "thoth", label: "Thoth", disabled: true },
];

const trigger = () => screen.getByRole("combobox", { name: "Familiar" });

function fakeContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: "",
    globalAlpha: 1,
  };
}

function stubMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: reduced,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
}

function sizedCanvas() {
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () =>
    ({ width: 200, height: 120, top: 0, left: 0 }) as DOMRect;
  return canvas;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("particle burst", () => {
  it("draws squares and clears the canvas when it finishes", () => {
    vi.useFakeTimers();
    stubMotion(false);
    const context = fakeContext();
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
    particleBurst(canvas, { duration: 100 });
    act(() => vi.advanceTimersByTime(60));
    expect(context.fillRect).toHaveBeenCalled();
    const [, , width, height] = context.fillRect.mock.calls[0]!;
    expect([width, height]).toEqual([3, 3]);
    act(() => vi.advanceTimersByTime(200));
    expect(context.clearRect).toHaveBeenLastCalledWith(0, 0, 200, 120);
    const drawn = context.fillRect.mock.calls.length;
    act(() => vi.advanceTimersByTime(200));
    expect(context.fillRect.mock.calls.length).toBe(drawn);
  });

  it("draws nothing when reduced motion is asked for", () => {
    stubMotion(true);
    const canvas = sizedCanvas();
    const getContext = vi.spyOn(canvas, "getContext");
    particleBurst(canvas);
    expect(getContext).not.toHaveBeenCalled();
  });

  it("stops when told to", () => {
    vi.useFakeTimers();
    stubMotion(false);
    const context = fakeContext();
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
    const stop = particleBurst(canvas, { duration: 500 });
    stop();
    act(() => vi.advanceTimersByTime(300));
    expect(context.fillRect).not.toHaveBeenCalled();
  });

  it("survives a canvas that cannot be drawn on", () => {
    stubMotion(false);
    const canvas = sizedCanvas();
    vi.spyOn(canvas, "getContext").mockReturnValue(null);
    expect(() => particleBurst(canvas)()).not.toThrow();
  });
});

describe("particle select", () => {
  it("is a named combobox showing its value", async () => {
    const { container } = render(
      <ParticleSelect label="Familiar" items={items} defaultValue="nova" />,
    );
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveTextContent("Nova");
    expect(
      container.querySelector('[data-slot="particle-select-value-canvas"]'),
    ).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows the placeholder while nothing is chosen", () => {
    render(
      <ParticleSelect label="Familiar" items={items} placeholder="Pick" />,
    );
    expect(trigger()).toHaveTextContent("Pick");
  });

  it("opens a listbox, reports the choice and closes", async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ParticleSelect
        label="Familiar"
        items={items}
        defaultValue="nova"
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />,
    );
    const user = userEvent.setup();
    await user.click(trigger());
    const list = await screen.findByRole("listbox");
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(list).toBeVisible();
    expect(screen.getByRole("option", { name: /Nova/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("option", { name: /Thoth/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("sage");
    expect(trigger()).toHaveTextContent("Sage");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("works the same with the particles turned off", async () => {
    const onValueChange = vi.fn();
    render(
      <ParticleSelect
        label="Familiar"
        items={items}
        particles={false}
        onValueChange={onValueChange}
      />,
    );
    expect(document.querySelector("canvas")).toBeNull();
    const user = userEvent.setup();
    await user.click(trigger());
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("nova");
    expect(trigger()).toHaveTextContent("Nova");
  });

  it("does not open when disabled", () => {
    render(<ParticleSelect label="Familiar" items={items} disabled />);
    fireEvent.click(trigger());
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("submits its value with a form", () => {
    const { container } = render(
      <form>
        <ParticleSelect
          label="Familiar"
          name="familiar"
          items={items}
          defaultValue="sage"
        />
      </form>,
    );
    expect(new FormData(container.querySelector("form")!).get("familiar")).toBe(
      "sage",
    );
  });
});
