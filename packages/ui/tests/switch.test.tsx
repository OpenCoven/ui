import { useState } from "react";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Switch } from "../src/components/ui/switch";

describe("Switch", () => {
  it("exposes a disabled control before its change handler is available", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(
      <Switch checked aria-label="Scheduled sync" />,
    );
    const button = host.querySelector("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-checked", "true");
  });

  it("keeps the caller in control after keyboard or pointer activation", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(
      <Switch checked={false} onCheckedChange={change}>
        Scheduled sync
      </Switch>,
    );
    const control = screen.getByRole("switch", { name: "Scheduled sync" });
    await user.tab();
    expect(control).toHaveFocus();
    await user.keyboard(" ");
    expect(change.mock.calls.map(([value]) => value)).toEqual([true]);
    expect(control).not.toBeChecked();
    rerender(
      <Switch checked onCheckedChange={change}>
        Scheduled sync
      </Switch>,
    );
    expect(control).toBeChecked();
    await user.click(control);
    expect(change.mock.calls.map(([value]) => value)).toEqual([true, false]);
  });

  it("preserves description and disabled state without submitting its surrounding form", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    function Setting() {
      const [checked, setChecked] = useState(false);
      return (
        <form onSubmit={submit}>
          <p id="help">Applies to future sessions.</p>
          <Switch
            checked={checked}
            disabled={checked}
            aria-label="Reviews"
            aria-describedby="help"
            onCheckedChange={setChecked}
          />
        </form>
      );
    }
    render(<Setting />);
    const control = screen.getByRole("switch", { name: "Reviews" });
    expect(control).toHaveAccessibleDescription("Applies to future sessions.");
    await user.click(control);
    expect(control).toBeDisabled();
    await user.click(control);
    expect(control).toBeChecked();
    expect(submit).not.toHaveBeenCalled();
  });
});
