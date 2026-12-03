import { useState } from "react";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Checkbox } from "../src/components/ui/checkbox";

describe("Checkbox", () => {
  it("exposes the mixed state before hydration and enables interaction after mount", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(
      <Checkbox indeterminate>Select all</Checkbox>,
    );
    const button = host.querySelector("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-checked", "mixed");
    render(<Checkbox indeterminate>Select all</Checkbox>);
    expect(screen.getByRole("checkbox", { name: "Select all" })).toBeEnabled();
  });

  it("moves from mixed to checked and back using the keyboard, reporting the value to the form", async () => {
    function Selection() {
      const [value, setValue] = useState<"mixed" | boolean>("mixed");
      return (
        <form aria-label="Fields">
          <Checkbox
            name="fields"
            value="all"
            checked={value === true}
            indeterminate={value === "mixed"}
            onCheckedChange={setValue}
          >
            Select all
          </Checkbox>
        </form>
      );
    }
    render(<Selection />);
    const user = userEvent.setup();
    const control = screen.getByRole("checkbox", { name: "Select all" });
    const form = screen.getByRole("form", {
      name: "Fields",
    }) as HTMLFormElement;
    expect(control).toBePartiallyChecked();
    expect(new FormData(form).has("fields")).toBe(false);
    await user.tab();
    expect(control).toHaveFocus();
    await user.keyboard(" ");
    expect(control).toBeChecked();
    expect(new FormData(form).get("fields")).toBe("all");
    await user.click(control);
    expect(control).not.toBeChecked();
    expect(new FormData(form).has("fields")).toBe(false);
  });

  it("preserves independent choices, unavailable rows and read-only selections", async () => {
    const change = vi.fn();
    render(
      <>
        <Checkbox defaultChecked>Notes</Checkbox>
        <Checkbox>Tasks</Checkbox>
        <Checkbox disabled onCheckedChange={change}>
          Unavailable
        </Checkbox>
        <Checkbox checked readOnly onCheckedChange={change}>
          Locked
        </Checkbox>
      </>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: "Tasks" }));
    expect(screen.getByRole("checkbox", { name: "Notes" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Tasks" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Unavailable" }));
    await user.click(screen.getByRole("checkbox", { name: "Locked" }));
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: "Locked" })).toBeChecked();
  });
});
