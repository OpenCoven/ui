import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import { RangeInput } from "../src/components/ui/range-input";

it("preserves the label, decimal step, associated form value and input ref", () => {
  const ref = createRef<HTMLInputElement>();
  render(
    <form aria-label="Graph forces">
      <label htmlFor="repel">Repel</label>
      <RangeInput
        ref={ref}
        id="repel"
        name="repel"
        min={0.25}
        max={3}
        step={0.05}
        defaultValue={0.5}
      />
    </form>,
  );
  const slider = screen.getByRole("slider", { name: "Repel" });
  expect(ref.current).toBe(slider);
  fireEvent.change(slider, { target: { value: "0.55" } });
  expect(ref.current?.valueAsNumber).toBe(0.55);
  expect(ref.current?.validity.stepMismatch).toBe(false);
  expect(
    new FormData(screen.getByRole("form") as HTMLFormElement).get("repel"),
  ).toBe("0.55");
});

it("forwards continuous edits, commit events, formatted values and disabled state", () => {
  const change = vi.fn();
  const commit = vi.fn();
  const { rerender } = render(
    <RangeInput
      aria-label="Intensity"
      aria-valuetext="40 percent"
      value={40}
      onChange={(e) => change(e.currentTarget.valueAsNumber)}
      onPointerUp={commit}
    />,
  );
  const slider = screen.getByRole("slider", { name: "Intensity" });
  expect(slider).toHaveAttribute("aria-valuetext", "40 percent");
  fireEvent.change(slider, { target: { value: "55" } });
  expect(change).toHaveBeenCalledWith(55);
  expect(commit).not.toHaveBeenCalled();
  fireEvent.pointerUp(slider);
  expect(commit).toHaveBeenCalledTimes(1);
  rerender(<RangeInput aria-label="Intensity" disabled value={55} readOnly />);
  expect(slider).toBeDisabled();
});
