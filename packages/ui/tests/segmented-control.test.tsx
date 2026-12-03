import { useState } from "react";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import {
  SegmentedControl,
  SegmentedRadioGroup,
} from "../src/components/ui/segmented-control";

const options = [
  { value: "table", label: "Table" },
  { value: "timeline", label: "Timeline", disabled: true },
  { value: "board", label: "Board" },
] as const;

it("preserves selection until a different available option is activated", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const submit = vi.fn();
  const group = (
    <SegmentedControl
      aria-label="View"
      options={options}
      value="table"
      onValueChange={change}
    />
  );
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {group}
    </form>,
  );
  const table = screen.getByRole("button", { name: "Table" });
  const board = screen.getByRole("button", { name: "Board" });
  await user.click(table);
  expect(change).not.toHaveBeenCalled();
  await user.keyboard("{ArrowRight}");
  expect(board).toHaveFocus();
  expect(change).not.toHaveBeenCalled();
  await user.keyboard(" ");
  expect(change).toHaveBeenCalledWith("board");
  expect(table).toHaveAttribute("aria-pressed", "true");
  expect(submit).not.toHaveBeenCalled();
});

it("supports an external view and exposes a stable selection before hydration", () => {
  const html = document.createElement("div");
  html.innerHTML = renderToString(
    <SegmentedControl
      aria-label="View"
      options={options}
      value="board"
      onValueChange={() => {}}
    />,
  );
  expect(html.querySelector('[aria-pressed="true"]')).toHaveTextContent(
    "Board",
  );
  for (const button of html.querySelectorAll("button"))
    expect(button).toBeDisabled();
  render(
    <SegmentedControl
      aria-label="View"
      options={options}
      value={null}
      onValueChange={() => {}}
    />,
  );
  expect(screen.queryByRole("button", { pressed: true })).toBeNull();
  expect(screen.getByRole("button", { name: "Timeline" })).toBeDisabled();
});

it("selects the focused radio, skips disabled options and wraps in both directions", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  function View() {
    const [value, setValue] = useState<"table" | "timeline" | "board">("table");
    return (
      <SegmentedRadioGroup
        aria-label="View"
        options={options}
        value={value}
        onValueChange={(next) => {
          changed(next);
          setValue(next);
        }}
      />
    );
  }
  render(<View />);
  const table = screen.getByRole("radio", { name: "Table" });
  const board = screen.getByRole("radio", { name: "Board" });
  await user.tab();
  expect(table).toHaveFocus();
  for (const [key, target] of [
    ["{ArrowRight}", board],
    ["{ArrowDown}", table],
    ["{ArrowLeft}", board],
    ["{Home}", table],
    ["{End}", board],
    ["{ArrowUp}", table],
  ] as const) {
    await user.keyboard(key);
    expect(target).toHaveFocus();
    expect(target).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(1);
  }
  expect(changed.mock.calls.map(([value]) => value)).toEqual([
    "board",
    "table",
    "board",
    "table",
    "board",
    "table",
  ]);
  await user.tab();
  expect(table).not.toHaveFocus();
  expect(board).not.toHaveFocus();
});

it("announces the saved radio on the server and enables selection on the client", () => {
  const html = document.createElement("div");
  html.innerHTML = renderToString(
    <SegmentedRadioGroup
      aria-label="View"
      options={options}
      value="board"
      onValueChange={() => {}}
    />,
  );
  expect(
    html.querySelector('[role="radio"][aria-checked="true"]'),
  ).toHaveTextContent("Board");
  for (const radio of html.querySelectorAll("button"))
    expect(radio).toBeDisabled();
});

it("leaves a required choice unanswered until the user selects an option", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  function Permissions() {
    const [value, setValue] = useState<"read" | "full" | null>(null);
    return (
      <form aria-label="Workspace">
        <SegmentedRadioGroup
          aria-label="Access"
          name="access"
          required
          options={[
            { value: "read", label: "Read" },
            { value: "full", label: "Full" },
          ]}
          value={value}
          onValueChange={(next) => {
            changed(next);
            setValue(next);
          }}
        />
        <button type="button" onClick={() => setValue(null)}>
          Clear
        </button>
      </form>
    );
  }
  render(<Permissions />);
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Workspace" });
  const read = screen.getByRole("radio", { name: "Read" });
  await user.tab();
  expect(read).toHaveFocus();
  expect(changed).not.toHaveBeenCalled();
  expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  expect(new FormData(form).has("access")).toBe(false);
  expect(form.checkValidity()).toBe(false);
  await user.keyboard(" ");
  expect(read).toHaveAttribute("aria-checked", "true");
  expect(new FormData(form).get("access")).toBe("read");
  expect(form.checkValidity()).toBe(true);
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  expect(new FormData(form).has("access")).toBe(false);
  expect(changed.mock.calls).toEqual([["read"]]);
});
