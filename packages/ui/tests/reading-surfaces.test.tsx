import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { axe } from "vitest-axe";

import { ActivityRibbon, RewriteDiff, SourceStack } from "../src";

const hours = [
  { label: "08:00", value: 100 },
  { label: "09:00", value: 0 },
  { label: "10:00", value: 400 },
  { label: "11:00", value: 300 },
];

describe("ActivityRibbon", () => {
  it("starts at the latest point and reads each one by key", async () => {
    const onIndexChange = vi.fn();
    const { container } = render(
      <ActivityRibbon
        label="Tokens used"
        unit="tokens"
        data={hours}
        onIndexChange={onIndexChange}
      />,
    );
    const slider = screen.getByRole("slider", { name: "Tokens used" });
    expect(slider).toHaveAttribute("aria-valuetext", "11:00, 300 tokens");
    expect(screen.getByText("down 25% from 10:00")).toBeInTheDocument();
    act(() => slider.focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(slider).toHaveAttribute("aria-valuetext", "10:00, 400 tokens");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    // Nothing can be a percentage up from zero.
    expect(
      container.querySelector('[data-slot="activity-ribbon-change"]'),
    ).toBeEmptyDOMElement();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("follows new data until a point is kept", async () => {
    const { rerender } = render(<ActivityRibbon label="Runs" data={hours} />);
    const more = [...hours, { label: "12:00", value: 20 }];
    rerender(<ActivityRibbon label="Runs" data={more} />);
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuetext", "12:00, 20");
    act(() => slider.focus());
    await userEvent.keyboard("{Home}");
    rerender(
      <ActivityRibbon
        label="Runs"
        data={[...more, { label: "13:00", value: 5 }]}
      />,
    );
    expect(slider).toHaveAttribute("aria-valuetext", "08:00, 100");
  });

  it("draws to scale from zero, and copes with one point, none, or all zeros", () => {
    const { container, rerender } = render(
      <ActivityRibbon label="Runs" data={hours} />,
    );
    const cloth = () =>
      container
        .querySelector('[data-slot="activity-ribbon-cloth"]')!
        .getAttribute("d")!;
    // 100 of 400 reaches a quarter of the 48 that 400 does.
    expect(cloth()).toMatch(/^M0 38L/);
    expect(cloth()).toContain("33.33 50L");
    for (const data of [
      [{ label: "Now", value: 3 }],
      [
        { label: "a", value: 0 },
        { label: "b", value: 0 },
      ],
    ]) {
      rerender(<ActivityRibbon label="Runs" data={data} />);
      expect(cloth()).not.toContain("NaN");
    }
    rerender(<ActivityRibbon label="Runs" data={[]} />);
    expect(screen.getByText("Nothing recorded yet")).toBeInTheDocument();
  });
});

const original = "We can meet on Friday to review the design.";
const suggestion = "We can meet on Thursday to finish the design together.";

describe("RewriteDiff", () => {
  it("changes only what is accepted, and hands back the exact text", async () => {
    const onTextChange = vi.fn();
    const onReviewed = vi.fn();
    const { container } = render(
      <RewriteDiff
        original={original}
        suggestion={suggestion}
        onTextChange={onTextChange}
        onReviewed={onReviewed}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Replace “Friday” with “Thursday”",
    );
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onTextChange).toHaveBeenLastCalledWith(
      "We can meet on Thursday to review the design.",
      2,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Keep original" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Add “together”");
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onReviewed).toHaveBeenCalledExactlyOnceWith(
      "We can meet on Thursday to review the design together.",
    );
    expect(screen.getByRole("status")).toHaveTextContent("2 accepted, 1 kept");
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus();
  });

  it("undoes to the start without losing focus", async () => {
    const onTextChange = vi.fn();
    render(
      <RewriteDiff
        original="one two"
        suggestion="one three"
        onTextChange={onTextChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onTextChange).toHaveBeenLastCalledWith("one two", 1);
    expect(screen.getByRole("button", { name: "Accept" })).toHaveFocus();
  });

  it("moves between edits by arrow and by pressing one", async () => {
    const { container } = render(
      <RewriteDiff original={original} suggestion={suggestion} />,
    );
    act(() => screen.getByRole("button", { name: "Accept" }).focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByText("3 of 3")).toBeInTheDocument();
    fireEvent.click(
      container.querySelectorAll('[data-slot="rewrite-diff-edit"]')[1]!,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Replace “review” with “finish”",
    );
  });

  it("rebuilds the suggestion exactly when everything is accepted", async () => {
    const pairs = [
      ["", "New words here"],
      ["Gone entirely.", ""],
      ["a  b\nc", "a b\n\nc"],
      ["the cat sat on the mat", "a dog sat, on that old mat!"],
      ["café — 你好 🜁", "cafe — 你们好 🜂 ok"],
    ] as const;
    for (const [from, to] of pairs) {
      const onReviewed = vi.fn();
      const { unmount } = render(
        <RewriteDiff original={from} suggestion={to} onReviewed={onReviewed} />,
      );
      for (;;) {
        const accept = screen.queryByRole("button", { name: "Accept" });
        if (!accept) break;
        fireEvent.click(accept);
      }
      expect(onReviewed).toHaveBeenCalledExactlyOnceWith(to);
      unmount();
    }
  });

  it("says so when the texts match, and starts over with new ones", async () => {
    const { rerender } = render(<RewriteDiff original="a" suggestion="a" />);
    expect(screen.getByRole("status")).toHaveTextContent("Nothing to change");
    rerender(<RewriteDiff original="a" suggestion="b" />);
    expect(screen.getByRole("button", { name: "Accept" })).toBeEnabled();
  });
});

describe("SourceStack", () => {
  const sources = [
    {
      id: "a",
      title: "The guide",
      standing: "cited",
      href: "https://www.example.com/guide",
      excerpt: "Exactly this.",
    },
    {
      id: "b",
      title: "A trap",
      standing: "read",
      href: "javascript:alert(1)",
    },
    { id: "c", title: "Locked", standing: "unopened" },
  ] as const;

  it("counts by standing, and keeps closed leaves out of reach", async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <SourceStack sources={sources} onOpenChange={onOpenChange} />,
    );
    const cover = screen.getByRole("button", { expanded: false });
    expect(cover).toHaveAccessibleName(
      /3 sources.*1 cited.*1 read, not used.*1 never opened/,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(container.querySelector("li")).toHaveAttribute("inert");
    await userEvent.click(cover);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("links only to web addresses", () => {
    render(<SourceStack sources={sources} defaultOpen />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link")).toHaveAccessibleName("The guide");
  });

  it("can be held by the host, with a leaf pointed out", async () => {
    const { container } = render(
      <SourceStack sources={sources} open={false} highlighted="b" />,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button", { expanded: false })).toBeVisible();
    expect(container.querySelectorAll("[data-highlighted]")).toHaveLength(1);
  });

  it("says when there is nothing behind an answer", () => {
    render(<SourceStack sources={[]} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(/Nothing was read/)).toBeInTheDocument();
  });
});

it("draws all three on the server", () => {
  const html = renderToString(
    <>
      <ActivityRibbon label="Runs" data={hours} />
      <RewriteDiff original="one" suggestion="two" />
      <SourceStack sources={[{ id: "a", title: "A", standing: "read" }]} />
    </>,
  );
  expect(html).toContain("activity-ribbon-cloth");
  expect(html).toContain("rewrite-diff-edit");
  expect(html).toContain("source-stack-leaf");
});
