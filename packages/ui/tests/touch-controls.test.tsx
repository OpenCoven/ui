import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { axe } from "vitest-axe";

import {
  Button,
  RubberSegment,
  SwipeToast,
  TrimRange,
  type TrimRangeValue,
  useSwipeToast,
} from "../src";

const options = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week", disabled: true },
  { value: "month", label: "Month" },
] as const;

function Range({ onChange = () => {} }: { onChange?: (next: string) => void }) {
  const [value, setValue] = useState<"day" | "week" | "month">("day");
  return (
    <RubberSegment
      aria-label="Range"
      options={options}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe("RubberSegment", () => {
  it("is one radio group, with the thumb's labels kept out of it", async () => {
    const { container } = render(<Range />);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Day" })).toBeChecked();
    expect(
      container.querySelector('[data-slot="rubber-segment-thumb"]'),
    ).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("chooses by press and by key, passing over what is disabled", async () => {
    const onChange = vi.fn();
    render(<Range onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "Month" }));
    expect(onChange).toHaveBeenLastCalledWith("month");
    await userEvent.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith("day");
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith("month");
    await userEvent.click(screen.getByRole("radio", { name: "Week" }));
    expect(screen.getByRole("radio", { name: "Month" })).toBeChecked();
  });
});

const peaks = Array.from({ length: 200 }, (_, index) => Math.sin(index) ** 2);

function Trim({ committed = () => {} }: { committed?: (v: unknown) => void }) {
  const [value, setValue] = useState<TrimRangeValue>([2, 8]);
  return (
    <TrimRange
      label="Trim the note"
      peaks={peaks}
      duration={10}
      minLength={1}
      value={value}
      onValueChange={setValue}
      onValueCommitted={committed}
    />
  );
}

describe("TrimRange", () => {
  it("moves each end by key and keeps the shortest length", async () => {
    const committed = vi.fn();
    render(<Trim committed={committed} />);
    const start = screen.getByRole("slider", { name: "Start" });
    expect(start).toHaveAttribute("aria-valuetext", "0:02.0");
    act(() => start.focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(start).toHaveAttribute("aria-valuenow", "2.1");
    expect(committed).toHaveBeenLastCalledWith([2.1, 8]);
    await userEvent.keyboard("{End}");
    expect(start).toHaveAttribute("aria-valuenow", "7");
    expect(screen.getByText("1.0 s")).toBeInTheDocument();
  });

  it("offers to play only when it has the sound", () => {
    render(<Trim />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("slides the kept part whole, and stops at the end", () => {
    const committed = vi.fn();
    const { container } = render(<Trim committed={committed} />);
    const middle = container.querySelector<HTMLElement>(
      ".touch-pan-y.cursor-grab",
    )!;
    vi.spyOn(middle.parentElement!, "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 100,
    } as DOMRect);
    const point = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientX });
      fireEvent(
        middle,
        Object.assign(event, { pointerId: 1, isPrimary: true }),
      );
    };
    point("pointerdown", 50);
    point("pointermove", 60);
    expect(screen.getByRole("slider", { name: "Start" })).toHaveAttribute(
      "aria-valuenow",
      "3",
    );
    point("pointermove", 95);
    point("pointerup", 95);
    expect(committed).toHaveBeenCalledExactlyOnceWith([4, 10]);
    // A press without a drag brings the nearer end to it.
    point("pointerdown", 50);
    point("pointerup", 50);
    expect(committed).toHaveBeenLastCalledWith([5, 10]);
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<Trim />);
    expect((await axe(container)).violations).toEqual([]);
  });
});

function Raise({ onUndo }: { onUndo: () => void }) {
  const toasts = useSwipeToast();
  return (
    <Button
      onClick={() =>
        toasts.add({
          type: "done",
          title: "Session archived",
          description: "Nothing was deleted.",
          actionProps: { children: "Undo", onClick: onUndo },
        })
      }
    >
      Archive
    </Button>
  );
}

describe("SwipeToast", () => {
  it("raises a note with its action, and dismisses it", async () => {
    const onUndo = vi.fn();
    render(
      <SwipeToast>
        <Raise onUndo={onUndo} />
      </SwipeToast>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    const note = await screen.findByRole("dialog", {
      name: "Session archived",
    });
    expect(note).toHaveAccessibleDescription("Nothing was deleted.");
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalledOnce();
    expect(
      (await axe(document.body, { rules: { region: { enabled: false } } }))
        .violations,
    ).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(note).not.toBeInTheDocument());
  });
});
