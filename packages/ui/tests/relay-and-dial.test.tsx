import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { axe } from "vitest-axe";

import { ContextDial, FamiliarRelay } from "../src";

const coven = [
  { id: "cody", name: "Cody", role: "Code" },
  { id: "charm", name: "Charm", role: "Words" },
  { id: "echo", name: "Echo", unavailable: "Away until morning" },
];

describe("FamiliarRelay", () => {
  it("chooses nobody for you, and says a choice is not a handover", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <FamiliarRelay familiars={coven} onValueChange={onValueChange} />,
    );
    expect(screen.getByRole("group", { name: "Hand this to" })).toBeVisible();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Choose who");
    await userEvent.click(screen.getByRole("radio", { name: /Cody/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("cody");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Cody is chosen. Nothing is sent yet.",
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it("says why somebody cannot take it", () => {
    render(<FamiliarRelay familiars={coven} />);
    expect(
      screen.getByRole("radio", { name: "Echo Away until morning" }),
    ).toBeDisabled();
  });

  it("holds the choice once sent, and frees it when it did not arrive", () => {
    const at = (delivery: "sending" | "received" | "failed") => (
      <FamiliarRelay familiars={coven} value="charm" delivery={delivery} />
    );
    const { rerender } = render(at("sending"));
    const charm = screen.getByRole("radio", { name: /Charm/ });
    expect(charm).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Handing this to");
    rerender(at("received"));
    expect(charm).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Charm has it.");
    rerender(at("failed"));
    expect(charm).toBeEnabled();
    expect(charm).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("did not reach Charm");
  });

  it("ignores a choice that is not on the list, and renders on a server", () => {
    const html = renderToString(
      <FamiliarRelay familiars={coven} value="nobody" delivery="received" />,
    );
    expect(html).toContain("Choose who takes this.");
    expect(html).toContain('data-state="open"');
    expect(() => render(<FamiliarRelay familiars={[]} />)).not.toThrow();
  });
});

describe("ContextDial", () => {
  const parts = [
    { id: "talk", label: "Conversation", tokens: 40_000 },
    { id: "files", label: "Files", tokens: 20_000 },
  ];
  const ticks = (container: HTMLElement, id: string) =>
    container.querySelectorAll(`[data-part="${id}"]`).length;

  it("draws each part to scale and names the total", async () => {
    const { container } = render(
      <ContextDial defaultOpen parts={parts} total={100_000} />,
    );
    expect(
      screen.getByRole("button", {
        name: "Context window, 60% used, 60,000 of 100,000 tokens",
      }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(ticks(container, "talk")).toBe(16);
    expect(ticks(container, "files")).toBe(8);
    expect(screen.getByText("Gets tight at 80%")).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("keeps a part in view when pressed, and lets go when pressed again", async () => {
    const { container } = render(
      <ContextDial defaultOpen parts={parts} total={100_000} />,
    );
    const files = screen.getByRole("button", { name: /^Files/ });
    const arc = () => container.querySelector('[data-slot="context-dial-arc"]');
    fireEvent.click(files);
    expect(files).toHaveAttribute("aria-pressed", "true");
    expect(arc()).toHaveAttribute("stroke-dasharray", "20 200");
    expect(arc()).toHaveAttribute("stroke-dashoffset", "-40");
    fireEvent.click(files);
    expect(arc()).toBeNull();
  });

  it("owns up to room the parts do not explain", () => {
    render(
      <ContextDial defaultOpen parts={parts} used={85_000} total={100_000} />,
    );
    const row = screen.getByRole("button", { name: /^Not broken down/ });
    expect(row).toHaveTextContent("25,000");
    expect(screen.getByText("Past the 80% mark")).toBeVisible();
  });

  it("goes over without calling it full, and rounds neither limit away", () => {
    const { container, rerender } = render(
      <ContextDial defaultOpen parts={parts} total={50_000} />,
    );
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute("data-state", "over");
    expect(root).toHaveTextContent("Over the limit 10,000");
    expect(ticks(container, "talk") + ticks(container, "files")).toBe(40);
    rerender(<ContextDial parts={parts} total={60_100} />);
    expect(screen.getByRole("button", { name: /99% used/ })).toBeVisible();
    rerender(
      <ContextDial
        parts={[{ id: "a", label: "A", tokens: Number.NaN }]}
        total={0}
      />,
    );
    expect(screen.getByRole("button", { name: /0% used/ })).toBeVisible();
  });

  it("starts closed, out of reach until opened", async () => {
    const onOpenChange = vi.fn();
    render(
      <ContextDial parts={parts} total={100_000} onOpenChange={onOpenChange} />,
    );
    const toggle = screen.getByRole("button", { name: /Context window/ });
    const list = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    )!;
    expect(list).toHaveAttribute("inert");
    await act(async () => fireEvent.click(toggle));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(list).not.toHaveAttribute("inert");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });
});
