import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { CommandMenu, type CommandMenuItem } from "../src";

const items: CommandMenuItem[] = [
  {
    id: "runs",
    group: "Suggested",
    label: "Open run report",
    description: "What your familiars finished.",
    shortcut: ["G", "R"],
    actionLabel: "Open report",
    facts: [{ label: "This week", value: "96 runs" }],
    evidence: "src session ledger · as of today 09:00",
  },
  {
    id: "theme",
    group: "Suggested",
    label: "Change theme",
    description: "Light or dark.",
    opensMore: true,
  },
  { id: "locked", group: "Go to", label: "Billing", disabled: true },
  { id: "board", group: "Go to", label: "Board", actionLabel: "Go to Board" },
];

const input = () => screen.getByRole("combobox");
const activeOption = () =>
  document.getElementById(input().getAttribute("aria-activedescendant")!)!;
const preview = () =>
  document.querySelector('[data-slot="command-menu-preview"]')!;
const status = () => screen.getByRole("status");

describe("command menu", () => {
  it("is a combobox over a listbox with no accessibility violations", async () => {
    const { container } = render(
      <CommandMenu items={items} onRun={() => {}} onClose={() => {}} />,
    );
    expect(screen.getByRole("region", { name: "Command menu" })).toBeVisible();
    expect(input()).toHaveAttribute(
      "aria-controls",
      screen.getByRole("listbox", { name: "Commands" }).id,
    );
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(activeOption()).toHaveTextContent("Open run report");
    expect(activeOption()).toHaveAttribute("aria-selected", "true");
    expect(activeOption()).toHaveAccessibleDescription(
      "What your familiars finished.",
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it("previews the active command with its figures and their source", () => {
    render(<CommandMenu items={items} onRun={() => {}} />);
    expect(preview()).toHaveTextContent("Open run report");
    expect(preview()).toHaveTextContent("This week96 runs");
    expect(
      document.querySelector('[data-slot="command-menu-evidence"]'),
    ).toHaveTextContent("src session ledger · as of today 09:00");
  });

  it("moves with the arrows, wraps, and skips what is disabled", () => {
    render(<CommandMenu items={items} onRun={() => {}} />);
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(activeOption()).toHaveTextContent("Change theme");
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(activeOption()).toHaveTextContent("Board");
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(activeOption()).toHaveTextContent("Open run report");
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(activeOption()).toHaveTextContent("Board");
    fireEvent.keyDown(input(), { key: "Home" });
    expect(activeOption()).toHaveTextContent("Open run report");
    fireEvent.keyDown(input(), { key: "End" });
    expect(activeOption()).toHaveTextContent("Board");
    expect(preview()).toHaveTextContent("Board");
  });

  it("runs the active command on Enter, a click, or the preview button", () => {
    const onRun = vi.fn();
    render(<CommandMenu items={items} onRun={onRun} />);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onRun).toHaveBeenLastCalledWith(items[0]);
    fireEvent.click(screen.getByRole("option", { name: /Board/ }));
    expect(onRun).toHaveBeenLastCalledWith(items[3]);
    fireEvent.click(screen.getByRole("button", { name: "Open report" }));
    expect(onRun).toHaveBeenLastCalledWith(items[0]);
    fireEvent.click(screen.getByRole("option", { name: /Billing/ }));
    expect(onRun).toHaveBeenCalledTimes(3);
  });

  it("follows the pointer", () => {
    render(<CommandMenu items={items} onRun={() => {}} />);
    fireEvent.pointerMove(screen.getByRole("option", { name: /Change theme/ }));
    expect(activeOption()).toHaveTextContent("Change theme");
    fireEvent.pointerMove(screen.getByRole("option", { name: /Billing/ }));
    expect(activeOption()).toHaveTextContent("Change theme");
  });

  it("filters by label and description, marks the match and counts", () => {
    render(<CommandMenu items={items} onRun={() => {}} />);
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    fireEvent.change(input(), { target: { value: "the" } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(activeOption()).toHaveTextContent("Change theme");
    expect(document.querySelector("mark")).toHaveTextContent("the");
    expect(status()).toHaveTextContent("1 of 4");
    fireEvent.change(input(), { target: { value: "familiars" } });
    expect(activeOption()).toHaveTextContent("Open run report");
  });

  it("says so when nothing matches, and Enter does nothing", () => {
    const onRun = vi.fn();
    render(<CommandMenu items={items} onRun={onRun} />);
    fireEvent.change(input(), { target: { value: "zzz" } });
    expect(screen.getByText("Nothing matches “zzz”.")).toBeVisible();
    expect(input()).not.toHaveAttribute("aria-activedescendant");
    expect(
      document.querySelector('[data-slot="command-menu-preview"]'),
    ).toBeNull();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onRun).not.toHaveBeenCalled();
    expect(status()).toHaveTextContent("0 of 4");
  });

  it("closes on Escape or the Esc control, only when it can", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <CommandMenu items={items} onRun={() => {}} onClose={onClose} />,
    );
    fireEvent.keyDown(input(), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    rerender(<CommandMenu items={items} onRun={() => {}} />);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("lets the host own the query, the filtering and the status", () => {
    const onQueryChange = vi.fn();
    render(
      <CommandMenu
        items={items}
        onRun={() => {}}
        query="the"
        onQueryChange={onQueryChange}
        filter={false}
        status="Ran · open report"
      />,
    );
    expect(input()).toHaveValue("the");
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(status()).toHaveTextContent("Ran · open report");
    fireEvent.change(input(), { target: { value: "them" } });
    expect(onQueryChange).toHaveBeenCalledWith("them");
  });
});
