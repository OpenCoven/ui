import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { FuseButton } from "../src";

const button = () => screen.getByRole("button");
const wait = (time: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(time);
  });
const pointer = (type: "pointerEnter" | "pointerLeave") =>
  fireEvent[type](button(), { pointerType: "mouse" });

function setup(props = {}) {
  const calls = { onAct: vi.fn(), onUndo: vi.fn(), onSpent: vi.fn() };
  return { ...calls, ...render(<FuseButton {...calls} {...props} />) };
}

describe("FuseButton", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("acts at once, then is spent, then resets", async () => {
    const { onAct, onUndo, onSpent } = setup({ undoFor: 3000 });
    fireEvent.click(button());
    expect(onAct).toHaveBeenCalledOnce();
    expect(button()).toHaveAccessibleName("Undo");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Archived. Press again, or press Escape, to undo.",
    );
    await wait(2900);
    expect(onSpent).not.toHaveBeenCalled();
    await wait(200);
    expect(onSpent).toHaveBeenCalledOnce();
    expect(button()).toHaveAttribute("data-state", "spent");
    fireEvent.click(button());
    await wait(2300);
    expect(button()).toHaveAccessibleName("Archive");
    expect(onAct).toHaveBeenCalledOnce();
    expect(onUndo).not.toHaveBeenCalled();
  });

  it("undoes on a considered press, never on a double-click", async () => {
    const { onUndo, onSpent } = setup();
    fireEvent.click(button());
    await wait(120);
    fireEvent.click(button());
    expect(onUndo).not.toHaveBeenCalled();
    await wait(500);
    fireEvent.click(button());
    expect(onUndo).toHaveBeenCalledOnce();
    await wait(9000);
    expect(onSpent).not.toHaveBeenCalled();
    expect(button()).toHaveAttribute("data-state", "ready");
  });

  it("undoes on Escape and keeps the key from a dialog around it", () => {
    const outside = vi.fn();
    const onUndo = vi.fn();
    render(
      <div onKeyDown={outside}>
        <FuseButton onAct={() => {}} onUndo={onUndo} />
      </div>,
    );
    fireEvent.click(button());
    fireEvent.keyDown(button(), { key: "Escape" });
    expect(onUndo).toHaveBeenCalledOnce();
    expect(outside).not.toHaveBeenCalled();
    fireEvent.keyDown(button(), { key: "Escape" });
    expect(outside).toHaveBeenCalledOnce();
  });

  it("waits while a pointer comes back to rest on it", async () => {
    const { onSpent } = setup({ undoFor: 2000 });
    fireEvent.click(button());
    await wait(500);
    pointer("pointerLeave");
    pointer("pointerEnter");
    await wait(10_000);
    expect(onSpent).not.toHaveBeenCalled();
    pointer("pointerLeave");
    await wait(1400);
    expect(onSpent).not.toHaveBeenCalled();
    await wait(200);
    expect(onSpent).toHaveBeenCalledOnce();
  });

  it("waits while the tab is hidden", async () => {
    const { onSpent } = setup({ undoFor: 2000 });
    fireEvent.click(button());
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    await wait(10_000);
    expect(onSpent).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    await wait(2100);
    expect(onSpent).toHaveBeenCalledOnce();
    hidden.mockRestore();
  });

  it("does nothing final once it is gone, and can stay done", async () => {
    const first = setup();
    fireEvent.click(button());
    first.unmount();
    await wait(9000);
    expect(first.onSpent).not.toHaveBeenCalled();
    setup({ resetAfter: null, undoFor: 100 });
    fireEvent.click(button());
    await wait(60_000);
    expect(button()).toHaveAccessibleName("Archived");
  });

  it("has no detectable accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = setup();
    fireEvent.click(button());
    expect((await axe(container)).violations).toEqual([]);
  });
});
