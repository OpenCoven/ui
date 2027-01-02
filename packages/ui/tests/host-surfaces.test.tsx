import { ListRow } from "@opencoven/ui/components/ui/list-row";
import { createPortal } from "react-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Disclosure } from "@opencoven/ui/components/ui/disclosure";
import { Notice } from "@opencoven/ui/components/ui/notice";
import {
  DialogBackdrop,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSurface,
  DialogTitle,
} from "@opencoven/ui/components/ui/dialog-surface";
import { MenuSurface } from "@opencoven/ui/components/ui/dropdown-menu";
import {
  Check,
  CovenIconProvider,
} from "@opencoven/ui/components/icon-provider";

it("closes an expanded disclosure with Escape and returns focus to its summary", async () => {
  const user = userEvent.setup();
  render(
    <Disclosure open summary="Activity">
      <button>Inspect run</button>
    </Disclosure>,
  );
  const action = screen.getByRole("button", { name: "Inspect run" });
  action.focus();
  await user.keyboard("{Escape}");
  const summary = screen.getByText("Activity");
  expect(summary.closest("details")).not.toHaveAttribute("open");
  expect(summary).toHaveFocus();
});

it("honors the host glyph renderer inside a portaled menu", () => {
  const { container } = render(
    <CovenIconProvider renderer={({ glyph }) => <svg data-testid={glyph} />}>
      {createPortal(
        <MenuSurface aria-label="Actions" role="menu">
          <Check />
        </MenuSurface>,
        document.body,
      )}
    </CovenIconProvider>,
  );
  const menu = screen.getByRole("menu", { name: "Actions" });
  expect(container).not.toContainElement(menu);
  expect(menu).toContainElement(screen.getByTestId("Check"));
});

it("preserves dialog naming, polite notices and urgent notices", () => {
  render(
    <DialogSurface aria-labelledby="heading">
      <h2 id="heading">Workspace</h2>
      <Notice>Saved</Notice>
      <Notice role="alert">Disconnected</Notice>
    </DialogSurface>,
  );
  expect(screen.getByRole("dialog", { name: "Workspace" })).toHaveAttribute(
    "aria-modal",
    "true",
  );
  expect(screen.getByRole("status")).toHaveTextContent("Saved");
  expect(screen.getByRole("alert")).toHaveTextContent("Disconnected");
});

it("names and describes a dialog from its title and description", () => {
  render(
    <DialogSurface aria-labelledby="title" aria-describedby="description">
      <DialogHeader>
        <DialogTitle id="title">Allow access?</DialogTitle>
        <DialogDescription id="description">Change it later.</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <button>Allow</button>
      </DialogFooter>
    </DialogSurface>,
  );
  const dialog = screen.getByRole("dialog", { name: "Allow access?" });
  expect(dialog).toHaveAccessibleDescription("Change it later.");
  expect(
    screen.getByRole("heading", { level: 2, name: "Allow access?" }),
  ).toBeVisible();
});

it("retains list semantics and keeps row actions separately focusable", async () => {
  const user = userEvent.setup();
  render(
    <ul>
      <ListRow selected>
        <button aria-current="true">Open note</button>
        <button>More</button>
      </ListRow>
    </ul>,
  );
  expect(screen.getByRole("listitem")).toHaveAttribute("data-selected", "true");
  await user.tab();
  expect(screen.getByRole("button", { name: "Open note" })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "More" })).toHaveFocus();
});

it("keeps backdrop dismissal and pending state under host control", async () => {
  const user = userEvent.setup();
  const dismiss = vi.fn();
  const { rerender } = render(
    <DialogBackdrop aria-label="Close project" onClick={dismiss} />,
  );
  const backdrop = screen.getByRole("button", { name: "Close project" });
  expect(backdrop).toHaveAttribute("type", "button");
  await user.click(backdrop);
  expect(dismiss).toHaveBeenCalledTimes(1);
  rerender(
    <DialogBackdrop disabled aria-label="Close project" onClick={dismiss} />,
  );
  await user.click(backdrop);
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it("keeps a spoken summary independent of the visible tool count", () => {
  const { container } = render(
    <Disclosure
      summary="3 tools"
      summaryProps={{ "aria-label": "3 tools, 1 running" }}
    >
      Output
    </Disclosure>,
  );
  expect(container.querySelector("summary")).toHaveAccessibleName(
    "3 tools, 1 running",
  );
});
