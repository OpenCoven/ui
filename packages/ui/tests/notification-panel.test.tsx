import { fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";

import {
  NotificationItem,
  NotificationPanel,
  type NotificationPanelGroup,
} from "../src";

const groups: NotificationPanelGroup[] = [
  {
    id: "today",
    label: "Today",
    items: [
      {
        id: "maya",
        initials: "MC",
        title: (
          <>
            <strong>Maya Chen</strong> mentioned you
          </>
        ),
        quote: "Can you check the numbers?",
        evidence: [{ label: "src", value: "thread" }],
        time: "4 min",
        dateTime: "2026-12-30T10:00:00Z",
        status: { label: "Reply pending" },
        unread: true,
      },
      {
        id: "juno",
        initials: "JF",
        system: true,
        title: "Juno Freight paid an invoice",
        status: { label: "Reconciled", settled: true },
      },
    ],
  },
  { id: "yesterday", label: "Yesterday", items: [] },
];

describe("notification item", () => {
  it("states the claim, its evidence and its status in text", () => {
    render(<NotificationItem {...groups[0]!.items[0]!} />);
    const item = screen.getByRole("article");
    expect(item).toHaveTextContent("Maya Chen mentioned you");
    expect(item).toHaveTextContent("“Can you check the numbers?”");
    expect(within(item).getByText("src")).toBeInTheDocument();
    expect(within(item).getByText("thread")).toBeInTheDocument();
    expect(within(item).getByText("4 min")).toHaveAttribute(
      "datetime",
      "2026-12-30T10:00:00Z",
    );
    expect(within(item).getByText("Reply pending")).toBeInTheDocument();
    expect(item).toHaveAttribute("data-status", "open");
    expect(within(item).getByText("Unread")).toBeInTheDocument();
  });

  it("marks a settled, read notification without the unread label", () => {
    render(<NotificationItem {...groups[0]!.items[1]!} />);
    const item = screen.getByRole("article");
    expect(item).toHaveAttribute("data-status", "settled");
    expect(item).not.toHaveAttribute("data-unread");
    expect(within(item).queryByText("Unread")).toBeNull();
    // Nothing to open, so nothing is a button.
    expect(within(item).queryByRole("button")).toBeNull();
  });

  it("opens from its title and keeps its actions separate", () => {
    const onOpen = vi.fn();
    const onDecide = vi.fn();
    render(
      <NotificationItem
        initials="KM"
        title="Kofi asked to join Payments"
        onOpen={onOpen}
        actions={<button onClick={onDecide}>Let in</button>}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Kofi asked to join Payments" }),
    );
    expect(onOpen).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Let in" }));
    expect(onDecide).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe("notification panel", () => {
  it("groups notifications under headings and skips empty groups", async () => {
    const { container } = render(
      <NotificationPanel
        title="1 new notice"
        summary="2 total · 1 unread"
        groups={groups}
        onMarkAllRead={() => undefined}
      />,
    );
    expect(
      screen.getByRole("region", { name: "1 new notice" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 total · 1 unread")).toBeInTheDocument();
    const today = screen.getByRole("region", { name: "Today" });
    expect(within(today).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("heading", { name: "Yesterday" })).toBeNull();
    expect(screen.queryByRole("tablist")).toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("reports which notification was opened and marks all read", () => {
    const onOpenItem = vi.fn();
    const onMarkAllRead = vi.fn();
    const { rerender } = render(
      <NotificationPanel
        title="Notices"
        groups={groups}
        onOpenItem={onOpenItem}
        onMarkAllRead={onMarkAllRead}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Juno Freight paid an invoice" }),
    );
    expect(onOpenItem).toHaveBeenCalledWith("juno");
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    expect(onMarkAllRead).toHaveBeenCalledOnce();

    // With nothing unread there is nothing to mark.
    rerender(
      <NotificationPanel
        title="Notices"
        groups={[
          {
            ...groups[0]!,
            items: groups[0]!.items.map((item) => ({ ...item, unread: false })),
          },
        ]}
        onMarkAllRead={onMarkAllRead}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Mark all read" }),
    ).toBeDisabled();
  });

  it("offers filters as tabs and says when nothing is left", async () => {
    const onFilterChange = vi.fn();
    const { container } = render(
      <NotificationPanel
        title="No new notices"
        groups={[]}
        filters={[
          { value: "all", label: "All" },
          { value: "unread", label: "Unread", count: 2 },
          { value: "mentions", label: "Mentions", count: 0 },
        ]}
        filter="unread"
        onFilterChange={onFilterChange}
        empty="All caught up."
      />,
    );
    const unread = screen.getByRole("tab", { name: "Unread 2" });
    expect(unread).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Mentions" })).toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("All caught up.");
    fireEvent.click(screen.getByRole("tab", { name: "All" }));
    expect(onFilterChange).toHaveBeenCalledWith("all");
    expect((await axe(container)).violations).toEqual([]);
  });
});
