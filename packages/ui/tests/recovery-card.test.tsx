import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import {
  Button,
  RecoveryCard,
  RecoveryCardActions,
  RecoveryCardDescription,
  RecoveryCardDetails,
  RecoveryCardDetailsTrigger,
  RecoveryCardDismiss,
  RecoveryCardFact,
  RecoveryCardHeader,
  RecoveryCardTitle,
} from "../src";

function Example({ onDismiss = () => {} }: { onDismiss?: () => void }) {
  return (
    <RecoveryCard tone="attention">
      <RecoveryCardHeader role="alert">
        <RecoveryCardTitle>Codex can’t change files here</RecoveryCardTitle>
        <RecoveryCardDescription>
          Codex is set to read only.
        </RecoveryCardDescription>
      </RecoveryCardHeader>
      <RecoveryCardDismiss onClick={onDismiss} />
      <RecoveryCardActions>
        <Button variant="primary" density="compact">
          Try again
        </Button>
        <RecoveryCardDetailsTrigger />
      </RecoveryCardActions>
      <RecoveryCardDetails
        footer={<Button density="compact">Copy details</Button>}
      >
        <RecoveryCardFact label="Setting">sandbox_mode</RecoveryCardFact>
        <RecoveryCardFact label="Code">sandbox_read_only</RecoveryCardFact>
      </RecoveryCardDetails>
    </RecoveryCard>
  );
}

describe("RecoveryCard", () => {
  it("is named by its title", () => {
    render(<Example />);
    expect(
      screen.getByRole("region", { name: "Codex can’t change files here" }),
    ).toHaveAttribute("data-tone", "attention");
  });

  it("announces only the words when the header is an alert", () => {
    render(<Example />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Codex can’t change files hereCodex is set to read only.",
    );
    expect(within(alert).queryByRole("button")).toBeNull();
  });

  it("keeps details closed, then opens labelled facts from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const trigger = screen.getByRole("button", { name: "Details" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("sandbox_mode")).toBeNull();

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveFocus();
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(
      ["Setting", "Code"],
    );
    expect(
      screen.getAllByRole("definition").map((fact) => fact.textContent),
    ).toEqual(["sandbox_mode", "sandbox_read_only"]);
    // The footer is not a fact, so it stays outside the list.
    const copy = screen.getByRole("button", { name: "Copy details" });
    expect(copy.closest("dl")).toBeNull();

    await user.keyboard("{Enter}");
    expect(screen.queryByText("sandbox_mode")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("lets the host control whether details are open", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <RecoveryCard tone="failure" open={false} onOpenChange={onOpenChange}>
        <RecoveryCardHeader>
          <RecoveryCardTitle>The reply stopped</RecoveryCardTitle>
        </RecoveryCardHeader>
        <RecoveryCardActions>
          <RecoveryCardDetailsTrigger>What happened</RecoveryCardDetailsTrigger>
        </RecoveryCardActions>
        <RecoveryCardDetails>
          <RecoveryCardFact label="Code">stopped</RecoveryCardFact>
        </RecoveryCardDetails>
      </RecoveryCard>,
    );
    await user.click(screen.getByRole("button", { name: "What happened" }));
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      true,
      expect.anything(),
    );
    expect(screen.queryByText("stopped")).toBeNull();
  });

  it("dismisses once, with a name for screen readers", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Example onDismiss={onDismiss} />);
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility faults, closed or open", async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Details" }));
    expect((await axe(container)).violations).toEqual([]);
  });

  it("marks the tone without adding words to the title", () => {
    render(<Example />);
    const title = screen.getByText("Codex can’t change files here");
    const dot = title.parentElement!.querySelector(
      '[data-slot="recovery-card-dot"]',
    );
    expect(dot).toHaveAttribute("aria-hidden", "true");
  });
});
