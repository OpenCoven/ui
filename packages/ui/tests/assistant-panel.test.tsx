import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { axe } from "vitest-axe";

import {
  AnswerLedger,
  AssistantPanel,
  type AssistantPanelSource,
  SourceConfluence,
} from "../src";

const all: AssistantPanelSource[] = [
  { id: "docs", label: "Docs", active: true },
  { id: "tasks", label: "Tasks", active: true },
  { id: "code", label: "Code", active: true },
];

function Harness({
  onAsk = () => {},
  initial = all,
  working = false,
  children,
}: {
  onAsk?: (question: string) => void;
  initial?: AssistantPanelSource[];
  working?: boolean;
  children?: React.ReactNode;
}) {
  const [value, setValue] = useState("");
  const [sources, setSources] = useState(initial);
  return (
    <AssistantPanel
      title="What do you want to know?"
      value={value}
      onValueChange={setValue}
      onAsk={onAsk}
      working={working}
      sources={sources}
      onSourceToggle={(id, active) =>
        setSources((current) =>
          current.map((source) =>
            source.id === id ? { ...source, active } : source,
          ),
        )
      }
      suggestions={["What changed this week?"]}
    >
      {children}
    </AssistantPanel>
  );
}

const field = () => screen.getByRole("textbox", { name: "Your question" });
const askButton = () => screen.getByRole("button", { name: "Ask" });
const lead = () =>
  document.querySelector('[data-slot="assistant-panel-lead"]')!;

describe("source confluence", () => {
  it("draws one line per source and motes only for those that are on", () => {
    render(
      <SourceConfluence
        sources={[{ id: "a" }, { id: "b", active: false }, { id: "c" }]}
      />,
    );
    const svg = document.querySelector('[data-slot="source-confluence"]')!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 300 100");
    const paths = svg.querySelectorAll('[data-slot="source-confluence-path"]');
    expect(paths).toHaveLength(3);
    expect(paths[1]).not.toHaveAttribute("data-active");
    expect(
      paths[1]!.querySelectorAll('[data-slot="source-confluence-mote"]'),
    ).toHaveLength(0);
    expect(
      paths[0]!.querySelectorAll('[data-slot="source-confluence-mote"]'),
    ).toHaveLength(7);
    // Every line ends at the same point.
    for (const path of paths)
      expect(path.querySelector("path")!.getAttribute("d")).toMatch(/150 6$/);
  });

  it("moves only while working, and can be named", () => {
    const { rerender } = render(
      <SourceConfluence sources={[{ id: "a" }]} label="One source" />,
    );
    expect(screen.getByRole("img", { name: "One source" })).toBeVisible();
    const mote = () =>
      document.querySelector('[data-slot="source-confluence-mote"]')!;
    expect(mote().getAttribute("class")).not.toContain("animate-");
    rerender(<SourceConfluence sources={[{ id: "a" }]} working />);
    expect(mote().getAttribute("class")).toContain("coven-pulse");
    expect(mote().getAttribute("class")).toContain("stroke-presence");
  });
});

describe("answer ledger", () => {
  it("states the claim with its evidence, scope and status", async () => {
    const { container } = render(
      <AnswerLedger
        question="What is blocking the launch?"
        claim="The payments review is unapproved."
        evidence={[{ source: "Tasks", detail: "PAY-88 · awaiting review" }]}
        scope="tasks · 1 of 4 sources"
        status={{ label: "Not yet accepted" }}
        actions={<button type="button">Accept</button>}
      />,
    );
    const ledger = container.querySelector('[data-slot="answer-ledger"]')!;
    expect(ledger).toHaveAttribute("data-status", "open");
    expect(ledger).toHaveTextContent("Asked · What is blocking the launch?");
    expect(screen.getByText("Evidence").tagName).toBe("DT");
    expect(
      container.querySelector('[data-slot="answer-ledger-evidence"]'),
    ).toHaveTextContent("Tasks PAY-88 · awaiting review");
    expect(
      container.querySelector('[data-slot="answer-ledger-scope"]'),
    ).toHaveTextContent("tasks · 1 of 4 sources");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("says in words when nothing supports the claim", () => {
    render(<AnswerLedger claim="Unknown." evidence={[]} />);
    expect(
      screen.getByText("None from the allowed sources. Unsupported."),
    ).toBeVisible();
  });

  it("leaves out rows it was not given", () => {
    const { container } = render(<AnswerLedger claim="Just a claim." />);
    expect(container.querySelector("dl")).toBeNull();
    expect(container.querySelector("footer")).toBeNull();
  });

  it("marks itself busy while the claim arrives, then settled", () => {
    const { container, rerender } = render(
      <AnswerLedger claim="Two th" pending />,
    );
    const ledger = () =>
      container.querySelector('[data-slot="answer-ledger"]')!;
    expect(ledger()).toHaveAttribute("aria-busy", "true");
    expect(
      container.querySelector('[data-slot="answer-ledger-caret"]'),
    ).toHaveAttribute("aria-hidden", "true");
    rerender(
      <AnswerLedger
        claim="Two things."
        status={{ label: "Accepted by you", settled: true }}
      />,
    );
    expect(ledger()).not.toHaveAttribute("aria-busy");
    expect(ledger()).toHaveAttribute("data-status", "settled");
    expect(
      container.querySelector('[data-slot="answer-ledger-caret"]'),
    ).toBeNull();
  });
});

describe("assistant panel", () => {
  it("is a labelled region with no accessibility violations", async () => {
    const { container } = render(<Harness />);
    expect(
      screen.getByRole("region", { name: "What do you want to know?" }),
    ).toBeVisible();
    expect(lead()).toHaveTextContent("It can read your docs, tasks, and code");
    expect(screen.getByText("3 of 3 sources")).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("cannot ask until there is a question", () => {
    const onAsk = vi.fn();
    render(<Harness onAsk={onAsk} />);
    expect(askButton()).toBeDisabled();
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.change(field(), { target: { value: "   " } });
    expect(askButton()).toBeDisabled();
    expect(onAsk).not.toHaveBeenCalled();
  });

  it("asks the trimmed question on Enter, and keeps Shift+Enter for a new line", () => {
    const onAsk = vi.fn();
    render(<Harness onAsk={onAsk} />);
    fireEvent.change(field(), { target: { value: "  Why?  " } });
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(onAsk).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onAsk).toHaveBeenCalledWith("Why?");
    fireEvent.click(askButton());
    expect(onAsk).toHaveBeenCalledTimes(2);
  });

  it("does not send while text is still being composed", () => {
    const onAsk = vi.fn();
    render(<Harness onAsk={onAsk} />);
    fireEvent.change(field(), { target: { value: "にほん" } });
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(onAsk).not.toHaveBeenCalled();
  });

  it("toggles sources, and refuses to ask with none allowed", () => {
    const onAsk = vi.fn();
    render(<Harness onAsk={onAsk} />);
    const group = screen.getByRole("group", { name: "What it can read" });
    const docs = within(group).getByRole("button", { name: "Docs" });
    expect(docs).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(docs);
    expect(docs).toHaveAttribute("aria-pressed", "false");
    expect(lead()).toHaveTextContent("It can read your tasks and code");
    expect(screen.getByText("2 of 3 sources")).toBeVisible();
    expect(
      document.querySelectorAll(
        '[data-slot="source-confluence-path"][data-active]',
      ),
    ).toHaveLength(2);

    fireEvent.click(within(group).getByRole("button", { name: "Tasks" }));
    fireEvent.click(within(group).getByRole("button", { name: "Code" }));
    expect(lead()).toHaveTextContent("Choose at least one source to read");
    fireEvent.change(field(), { target: { value: "Why?" } });
    expect(askButton()).toBeDisabled();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onAsk).not.toHaveBeenCalled();
  });

  it("fills the field from a suggestion and moves focus there", () => {
    render(<Harness />);
    fireEvent.click(
      screen.getByRole("button", { name: "What changed this week?" }),
    );
    expect(field()).toHaveValue("What changed this week?");
    expect(field()).toHaveFocus();
    expect(askButton()).toBeEnabled();
  });

  it("waits while an answer is on its way", () => {
    const onAsk = vi.fn();
    render(<Harness onAsk={onAsk} working />);
    fireEvent.change(field(), { target: { value: "Why?" } });
    expect(askButton()).toBeDisabled();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onAsk).not.toHaveBeenCalled();
    expect(
      document.querySelector('[data-slot="assistant-panel"]'),
    ).toHaveAttribute("data-working");
  });

  it("shows the answer inside a live region that is always present", () => {
    const { rerender } = render(<Harness />);
    const region = () =>
      document.querySelector('[data-slot="assistant-panel-answer"]')!;
    expect(region()).toHaveAttribute("aria-live", "polite");
    expect(region()).toBeEmptyDOMElement();
    rerender(
      <Harness>
        <AnswerLedger claim="Because." />
      </Harness>,
    );
    expect(region()).toHaveTextContent("Because.");
  });
});
