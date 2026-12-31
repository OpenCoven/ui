import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { FoldSend } from "../src";

const button = () => screen.getByRole("button");
const wait = (time: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(time);
  });

function stubMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: reduced }));
}

describe("FoldSend", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("folds, waits for the answer, flies, then settles and resets", async () => {
    let received = () => {};
    const onSend = vi.fn(
      () => new Promise<void>((resolve) => (received = resolve)),
    );
    const onSent = vi.fn();
    render(<FoldSend onSend={onSend} onSent={onSent} />);
    expect(button()).toHaveAccessibleName("Send message");

    fireEvent.click(button());
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAttribute("data-state", "folding");
    expect(button()).toHaveAccessibleName("Sending");
    await wait(600);
    expect(button()).toHaveAttribute("data-state", "waiting");
    // However long it takes, nothing claims to be sent.
    await wait(5000);
    expect(button()).toHaveAttribute("data-state", "waiting");
    expect(onSent).not.toHaveBeenCalled();

    received();
    await wait(0);
    expect(button()).toHaveAttribute("data-state", "flying");
    await wait(700);
    expect(button()).toHaveAttribute("data-state", "sent");
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Sent");
    await wait(1900);
    expect(button()).toHaveAttribute("data-state", "ready");
    expect(button()).toHaveAccessibleName("Send message");
  });

  it("sends once however often it is pressed, and keeps focus", async () => {
    const onSend = vi.fn(() => new Promise(() => {}));
    render(<FoldSend onSend={onSend} />);
    button().focus();
    fireEvent.click(button());
    fireEvent.click(button());
    await wait(600);
    fireEvent.click(button());
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(button()).toHaveFocus();
    expect(button()).toHaveAttribute("aria-disabled", "true");
  });

  it.each([
    ["a rejection", () => Promise.reject(new Error("offline"))],
    [
      "a throw",
      () => {
        throw new Error("offline");
      },
    ],
  ])("offers a retry after %s", async (_, fail) => {
    const onSend = vi.fn<() => unknown>().mockImplementationOnce(fail);
    const onFailed = vi.fn();
    const onSent = vi.fn();
    render(<FoldSend onSend={onSend} onFailed={onFailed} onSent={onSent} />);
    fireEvent.click(button());
    await wait(600);
    expect(button()).toHaveAttribute("data-state", "failed");
    expect(button()).toHaveAccessibleName("Try again");
    expect(screen.getByRole("status")).toHaveTextContent("Not sent");
    expect(onFailed).toHaveBeenCalledWith(new Error("offline"));
    fireEvent.click(button());
    await wait(1300);
    expect(onSend).toHaveBeenCalledTimes(2);
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  it("skips the fold and the flight under reduced motion", async () => {
    stubMotion(true);
    render(<FoldSend onSend={() => undefined} />);
    fireEvent.click(button());
    await wait(1);
    expect(button()).toHaveAttribute("data-state", "sent");
  });

  it("stays sent when it is told not to reset", async () => {
    render(<FoldSend onSend={() => undefined} resetAfter={null} />);
    fireEvent.click(button());
    await wait(60_000);
    expect(button()).toHaveAttribute("data-state", "sent");
  });

  it("reports nothing after it is gone", async () => {
    const onSent = vi.fn();
    const { unmount } = render(
      <FoldSend onSend={() => undefined} onSent={onSent} />,
    );
    fireEvent.click(button());
    unmount();
    await wait(5000);
    expect(onSent).not.toHaveBeenCalled();
  });

  it("does not fold for a form that is not valid", async () => {
    const onSend = vi.fn();
    render(
      <form onSubmit={(event) => event.preventDefault()}>
        <input aria-label="Name" required />
        <FoldSend type="submit" onSend={onSend} />
      </form>,
    );
    fireEvent.click(button());
    expect(onSend).not.toHaveBeenCalled();
    expect(button()).toHaveAttribute("data-state", "ready");
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Val" },
    });
    fireEvent.click(button());
    expect(onSend).toHaveBeenCalledTimes(1);
    await wait(0);
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(<FoldSend onSend={() => undefined} />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
