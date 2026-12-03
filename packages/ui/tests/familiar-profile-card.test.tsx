import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";

import { FamiliarProfileCard } from "../src";

const props = { name: "Mira Vale", role: "Archive guide" };

it("labels a portrait-first card and keeps the name link and action independently focusable", async () => {
  const action = vi.fn();
  const user = userEvent.setup();
  const { container } = render(
    <FamiliarProfileCard
      {...props}
      status="active"
      details={[{ label: "Sessions", value: 0 }]}
      renderName={(name) => <a href="/profiles/mira">{name}</a>}
      actions={<button onClick={action}>Open notes</button>}
    />,
  );

  const card = screen.getByRole("article", { name: "Mira Vale" });
  const link = within(card).getByRole("link", { name: "Mira Vale" });
  const button = within(card).getByRole("button", { name: "Open notes" });
  expect(card.firstElementChild).toHaveAttribute(
    "data-slot",
    "familiar-portrait",
  );
  expect(link).toHaveAttribute("href", "/profiles/mira");
  expect(within(card).getByText("active")).toBeInTheDocument();
  expect(within(card).getByText("0")).toBeInTheDocument();
  await user.tab();
  expect(link).toHaveFocus();
  await user.tab();
  expect(button).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(action).toHaveBeenCalledOnce();
  expect((await axe(container)).violations).toEqual([]);
});

it("shows an initial for missing or broken portraits and retries when the source changes", () => {
  const { rerender } = render(<FamiliarProfileCard {...props} />);
  expect(screen.getByText("M")).toHaveAttribute("aria-hidden", "true");

  rerender(<FamiliarProfileCard {...props} portraitSrc="mira.jpg" />);
  const image = document.querySelector("img")!;
  expect(image).toHaveAttribute("alt", "");
  fireEvent.error(image);
  expect(document.querySelector("img")).toBeNull();
  expect(screen.getByText("M")).toBeVisible();

  rerender(<FamiliarProfileCard {...props} portraitSrc="mira-new.jpg" />);
  expect(document.querySelector("img")).toHaveAttribute("src", "mira-new.jpg");
});

it("renders a detail page heading and supporting fields", () => {
  render(
    <FamiliarProfileCard
      {...props}
      headingLevel={1}
      variant="detail"
      pronouns="they/them"
      description="Keeps the index current."
    />,
  );
  expect(
    screen.getByRole("heading", { level: 1, name: "Mira Vale" }),
  ).toBeVisible();
  expect(screen.getByText(/they\/them/)).toBeVisible();
  expect(screen.getByText("Keeps the index current.")).toBeVisible();
});

it("keeps a single native name link and an independent action on compact portrait tiles", async () => {
  const activate = vi.fn();
  const user = userEvent.setup();
  render(
    <FamiliarProfileCard
      {...props}
      variant="compact"
      portraitSrc="/specimens/mira-vale.webp"
      status="idle"
      details={[
        { label: "Channel", value: <a href="/channels/field">Field notes</a> },
      ]}
      renderName={(name) => <a href="/profiles/mira">{name}</a>}
      actions={<button onClick={activate}>Pin familiar</button>}
    />,
  );
  const card = screen.getByRole("article", { name: props.name });
  expect(within(card).getByText("idle")).toBeVisible();
  expect(within(card).getByText("Channel")).toBeInTheDocument();
  await user.tab();
  expect(within(card).getByRole("link", { name: props.name })).toHaveFocus();
  await user.tab();
  expect(within(card).getByRole("link", { name: "Field notes" })).toHaveFocus();
  await user.tab();
  expect(
    within(card).getByRole("button", { name: "Pin familiar" }),
  ).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(activate).toHaveBeenCalledOnce();
});
