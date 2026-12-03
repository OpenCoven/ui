import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { createRef } from "react";
import { expect, it, vi } from "vitest";
import { FilePickerButton } from "../src/components/file-picker-button";

it("uses a single focusable native file control and preserves multiple selection", async () => {
  const user = userEvent.setup();
  const ref = createRef<HTMLInputElement>();
  const change = vi.fn();
  render(
    <>
      <FilePickerButton disabled>Unavailable</FilePickerButton>
      <FilePickerButton
        name="attachments"
        ref={ref}
        multiple
        accept="text/plain"
        onChange={change}
      >
        Attach files
      </FilePickerButton>
      <button>Continue</button>
    </>,
  );
  await user.tab();
  expect(ref.current).toHaveFocus();
  // WebKit needs an explicit stop for a file input in its standard Tab sequence.
  expect(ref.current).toHaveAttribute("tabindex", "0");
  expect(ref.current).toBe(screen.getByLabelText("Attach files"));
  const files = ["one.txt", "two.txt"].map(
    (name) => new File(["test"], name, { type: "text/plain" }),
  );
  await user.upload(ref.current!, files);
  expect(Array.from(ref.current!.files!)).toEqual(files);
  expect(change).toHaveBeenCalledTimes(1);
  await user.tab();
  expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();
});

it("keeps a form chooser available before hydration and waits for client callbacks", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToString(
    <form>
      <FilePickerButton name="source" required>
        Source
      </FilePickerButton>
      <FilePickerButton name="avatar" onChange={() => {}}>
        Portrait
      </FilePickerButton>
    </form>,
  );
  expect(host.querySelector('[name="source"]')).toBeEnabled();
  expect(host.querySelector('[name="source"]')).toBeRequired();
  expect(host.querySelector('[name="avatar"]')).toBeDisabled();
});
