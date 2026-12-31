import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { VoicePill, type VoicePillProps } from "../src";

const button = () => screen.getByRole("button");
const settle = () => act(async () => {});

function exampleStream() {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() });
  return {
    track,
    stream: { getTracks: () => [track] } as unknown as MediaStream,
  };
}

function setup(props: VoicePillProps = {}) {
  const { stream, track } = exampleStream();
  const calls = { onStart: vi.fn(), onStop: vi.fn(), onFailed: vi.fn() };
  const view = render(
    <VoicePill openStream={async () => stream} {...calls} {...props} />,
  );
  return { ...calls, ...view, stream, track };
}
const press = (type: "pointerDown" | "pointerUp" | "pointerMove", x = 0) => {
  const event = new MouseEvent(type.toLowerCase(), {
    bubbles: true,
    clientX: x,
  });
  Object.assign(event, { pointerId: 1, isPrimary: true });
  fireEvent(button(), event);
};

describe("VoicePill", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts and stops from the keyboard, and closes the microphone", async () => {
    const { onStart, onStop, stream, track } = setup();
    fireEvent.click(button());
    expect(button()).toHaveAttribute("data-state", "opening");
    expect(onStart).not.toHaveBeenCalled();
    await settle();
    expect(onStart).toHaveBeenCalledWith(stream);
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Listening");
    onStop.mockImplementation(() => expect(track.stop).not.toHaveBeenCalled());
    fireEvent.click(button());
    expect(onStop).toHaveBeenCalledExactlyOnceWith({
      reason: "finished",
      duration: expect.any(Number),
    });
    expect(track.stop).toHaveBeenCalled();
  });

  it("cancels on Escape", async () => {
    const { onStop } = setup();
    fireEvent.click(button());
    await settle();
    fireEvent.keyDown(button(), { key: "Escape" });
    expect(onStop.mock.lastCall![0].reason).toBe("cancelled");
    expect(screen.getByRole("status")).toHaveTextContent("Cancelled");
  });

  it("stays on after a tap, and stops when a hold is let go", async () => {
    vi.useFakeTimers();
    const { onStop } = setup();
    press("pointerDown");
    await settle();
    press("pointerUp");
    expect(button()).toHaveAttribute("data-state", "listening");
    press("pointerDown");
    press("pointerUp");
    expect(onStop.mock.lastCall![0].reason).toBe("finished");
    press("pointerDown");
    await settle();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    press("pointerUp");
    expect(onStop).toHaveBeenCalledTimes(2);
  });

  it("throws the recording away when slid aside", async () => {
    const { onStop } = setup();
    press("pointerDown", 200);
    await settle();
    press("pointerMove", 150);
    expect(onStop).not.toHaveBeenCalled();
    press("pointerMove", 120);
    expect(onStop.mock.lastCall![0].reason).toBe("cancelled");
    press("pointerUp", 120);
    expect(onStop).toHaveBeenCalledOnce();
  });

  it("closes a microphone that opens after it was let go", async () => {
    const late = exampleStream();
    let grant: (stream: MediaStream) => void = () => {};
    const { onStart, onStop } = setup({
      openStream: () => new Promise((resolve) => (grant = resolve)),
    });
    fireEvent.click(button());
    fireEvent.keyDown(button(), { key: "Escape" });
    await act(async () => grant(late.stream));
    expect(late.track.stop).toHaveBeenCalled();
    expect(onStart).not.toHaveBeenCalled();
    expect(onStop).not.toHaveBeenCalled();
  });

  it("says when there is no microphone, and can be tried again", async () => {
    const { onFailed } = setup({ openStream: undefined });
    fireEvent.click(button());
    await settle();
    expect(onFailed).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent("No microphone");
    fireEvent.click(button());
    await settle();
    expect(onFailed).toHaveBeenCalledTimes(2);
  });

  it("stops listening when the page is hidden, unplugged or removed", async () => {
    const { onStop, track, unmount } = setup();
    fireEvent.click(button());
    await settle();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    hidden.mockRestore();
    expect(onStop.mock.lastCall![0].reason).toBe("interrupted");
    fireEvent.click(button());
    await settle();
    act(() => void track.dispatchEvent(new Event("ended")));
    expect(onStop).toHaveBeenCalledTimes(2);
    fireEvent.click(button());
    await settle();
    unmount();
    expect(onStop).toHaveBeenCalledTimes(3);
    expect(track.stop).toHaveBeenCalledTimes(3);
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = setup();
    fireEvent.click(button());
    await settle();
    expect((await axe(container)).violations).toEqual([]);
  });
});
