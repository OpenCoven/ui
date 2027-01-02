import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import {
  DecisionPage,
  LetterPage,
  LostThreadPage,
  MoonProgress,
  SessionThread,
} from "../src";

const thread = {
  label: "Session 41",
  now: 40,
  clients: [{ id: "a", label: "Laptop", spans: [[0, 10], [30]] as const }],
  events: [{ at: 10, label: "Laptop closed" }],
};

describe("MoonProgress", () => {
  it("reports its value within bounds, and none when the end is unknown", () => {
    const { rerender } = render(<MoonProgress label="Reading" value={0.375} />);
    const moon = screen.getByRole("progressbar", { name: "Reading" });
    expect(moon).toHaveAttribute("aria-valuenow", "38");
    rerender(<MoonProgress label="Reading" value={4} />);
    expect(moon).toHaveAttribute("aria-valuenow", "100");
    expect(moon).toHaveAttribute("data-state", "full");
    rerender(<MoonProgress label="Reading" value={Number.NaN} />);
    expect(moon).toHaveAttribute("aria-valuenow", "0");
    rerender(<MoonProgress label="Reading" />);
    expect(moon).not.toHaveAttribute("aria-valuenow");
    expect(moon).toHaveAttribute("data-state", "turning");
  });
});

describe("SessionThread", () => {
  it("says in words what the drawing shows", async () => {
    const { container } = render(<SessionThread {...thread} />);
    expect(screen.getByRole("figure", { name: "Session 41" })).toBeVisible();
    expect(screen.getByText("Runtime: 0m – 40m")).toBeInTheDocument();
    expect(screen.getByText("Laptop: 0m – 10m, 30m – 40m")).toBeInTheDocument();
    expect(screen.getByText("Laptop closed")).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("holds together before any time has passed", () => {
    const { container } = render(
      <SessionThread label="New" now={0} clients={thread.clients} />,
    );
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});

describe("page templates", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const settle = () => act(() => vi.advanceTimersByTimeAsync(5));

  it("sends the trimmed letter, and keeps the words when that fails", async () => {
    const onSend = vi.fn().mockRejectedValueOnce(new Error("offline"));
    render(<LetterPage title="Write" recipient="Sage" onSend={onSend} />);
    expect(screen.getByRole("button")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Letter"), {
      target: { value: " Hello " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send letter" }));
    await settle();
    expect(onSend).toHaveBeenCalledWith({ subject: "", body: "Hello" });
    expect(screen.getByRole("alert")).toHaveTextContent("not sent");
    expect(screen.getByLabelText("Letter")).toHaveValue(" Hello ");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await settle();
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    expect(screen.getByRole("button")).toHaveAccessibleName("Sent");
  });

  it("puts the decision after what it rests on", async () => {
    vi.useRealTimers();
    const props = {
      title: "Merge?",
      claim: "It works",
      evidence: [],
      scope: "Desktop",
      thread,
      onApprove: () => undefined,
      actions: <button type="button">Send back</button>,
    };
    const { container, rerender } = render(
      <DecisionPage {...props} approved={false} />,
    );
    const claim = screen.getByText("It works");
    const seal = screen.getByRole("button", { name: /Hold to approve/ });
    expect(
      claim.compareDocumentPosition(seal) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText(/Unsupported/)).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
    rerender(<DecisionPage {...props} approved />);
    expect(screen.queryByRole("button", { name: "Send back" })).toBeNull();
  });

  it("names the page that was not found", async () => {
    vi.useRealTimers();
    const { container } = render(
      <LostThreadPage path="/nowhere" actions={<a href="/">Home</a>} />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "The thread ends here" }),
    ).toBeVisible();
    expect(screen.getByText("/nowhere")).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });
});
