import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { HoldSeal } from "../src";

const button = () => screen.getByRole("button");
const wait = (time: number) => act(() => vi.advanceTimersByTime(time));

describe("HoldSeal", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("seals only after the whole hold", () => {
    const onSeal = vi.fn();
    render(<HoldSeal sealed={false} onSeal={onSeal} />);
    fireEvent.pointerDown(button(), { button: 0 });
    wait(800);
    expect(onSeal).not.toHaveBeenCalled();
    wait(200);
    expect(onSeal).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(button());
    wait(5000);
    expect(onSeal).toHaveBeenCalledTimes(1);
    // The host has not recorded it, so the button does not say it is approved.
    expect(button()).toHaveAttribute("data-state", "open");
  });

  it("does nothing when the press slides away or focus leaves", () => {
    const onSeal = vi.fn();
    render(<HoldSeal sealed={false} onSeal={onSeal} />);
    fireEvent.pointerDown(button(), { button: 0 });
    wait(500);
    fireEvent.pointerLeave(button());
    wait(2000);
    fireEvent.keyDown(button(), { key: "Enter" });
    wait(500);
    fireEvent.blur(button());
    wait(2000);
    expect(onSeal).not.toHaveBeenCalled();
    expect(button()).toHaveAttribute("data-state", "open");
  });

  it.each(["Enter", " "])("holds with the key %j", (key) => {
    const onSeal = vi.fn();
    render(<HoldSeal sealed={false} onSeal={onSeal} />);
    fireEvent.keyDown(button(), { key });
    wait(300);
    fireEvent.keyDown(button(), { key, repeat: true });
    wait(700);
    fireEvent.keyUp(button(), { key });
    expect(onSeal).toHaveBeenCalledTimes(1);
  });

  it("takes two considered presses instead of a hold, not a double-click", () => {
    const onSeal = vi.fn();
    render(<HoldSeal sealed={false} onSeal={onSeal} />);
    const tap = () => {
      fireEvent.pointerDown(button(), { button: 0 });
      wait(60);
      fireEvent.pointerUp(button());
    };
    tap();
    expect(button()).toHaveAttribute("data-state", "armed");
    expect(screen.getByRole("status")).toHaveTextContent("Press once more");
    tap();
    expect(onSeal).not.toHaveBeenCalled();
    wait(600);
    tap();
    expect(onSeal).toHaveBeenCalledTimes(1);
  });

  it("forgets a first press left alone", () => {
    const onSeal = vi.fn();
    render(<HoldSeal sealed={false} onSeal={onSeal} />);
    fireEvent.click(button(), { detail: 0 });
    expect(button()).toHaveAttribute("data-state", "armed");
    wait(6100);
    expect(button()).toHaveAttribute("data-state", "open");
    fireEvent.click(button(), { detail: 0 });
    expect(onSeal).not.toHaveBeenCalled();
  });

  it("cannot be sealed again, and shows the record", async () => {
    vi.useRealTimers();
    const onSeal = vi.fn();
    const { container } = render(
      <HoldSeal sealed onSeal={onSeal} record="Val, 16:20" />,
    );
    fireEvent.click(button(), { detail: 0 });
    fireEvent.click(button(), { detail: 0 });
    expect(onSeal).not.toHaveBeenCalled();
    expect(button()).toHaveTextContent("ApprovedVal, 16:20");
    expect((await axe(container)).violations).toEqual([]);
  });
});
