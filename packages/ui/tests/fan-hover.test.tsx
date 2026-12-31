import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { FanHover } from "../src";

const items = [
  {
    id: "one",
    title: "One",
    detail: "First deck",
    count: 12,
    href: "#one",
    covers: [<i key="a" />, <i key="b" />, <i key="c" />],
  },
  { id: "two", title: "Two", href: "#two", covers: [<i key="a" />] },
];

const deck = (name: RegExp) => screen.getByRole("link", { name });
const pointer = (pointerType: string) => ({ pointerType });

it("renders decks as named links with their real totals", async () => {
  const { container } = render(<FanHover label="Collections" items={items} />);
  expect(screen.getByRole("list", { name: "Collections" })).toBeVisible();
  expect(deck(/One.*First deck.*12/)).toHaveAttribute("href", "#one");
  expect(deck(/Two/)).toHaveAttribute("data-state", "closed");
  expect((await axe(container)).violations).toEqual([]);
});

it("fans symmetrically and leaves a single card upright", () => {
  render(<FanHover label="Collections" items={items} spread={20} />);
  const turns = (link: HTMLElement) =>
    [...link.querySelectorAll<HTMLElement>('[data-slot="fan-hover-card"]')].map(
      (card) => card.style.transform.match(/rotate\((.+)\)/)?.[1],
    );
  fireEvent.pointerEnter(deck(/One/), pointer("mouse"));
  expect(turns(deck(/One/))).toEqual(["10deg", "0deg", "-10deg"]);
  fireEvent.pointerLeave(deck(/One/), pointer("mouse"));
  fireEvent.pointerEnter(deck(/Two/), pointer("mouse"));
  expect(turns(deck(/Two/))).toEqual(["0deg"]);
});

it("returns to the focused deck when the pointer leaves another", () => {
  const onActiveChange = vi.fn();
  render(
    <FanHover
      label="Collections"
      items={items}
      onActiveChange={onActiveChange}
    />,
  );
  // jsdom does not treat scripted focus as keyboard focus.
  const first = deck(/One/);
  const matches = first.matches.bind(first);
  vi.spyOn(first, "matches").mockImplementation(
    (selector: string) => selector === ":focus-visible" || matches(selector),
  );
  act(() => deck(/One/).focus());
  fireEvent.pointerEnter(deck(/Two/), pointer("mouse"));
  expect(deck(/One/)).toHaveAttribute("data-state", "closed");
  fireEvent.pointerLeave(deck(/Two/), pointer("mouse"));
  expect(deck(/One/)).toHaveAttribute("data-state", "open");
  // The first Escape closes the deck and is claimed; the next is left for
  // the host, such as full screen.
  expect(fireEvent.keyDown(deck(/One/), { key: "Escape" })).toBe(false);
  expect(deck(/One/)).toHaveAttribute("data-state", "closed");
  expect(fireEvent.keyDown(deck(/One/), { key: "Escape" })).toBe(true);
  expect(onActiveChange.mock.calls).toEqual([
    ["one"],
    ["two"],
    ["one"],
    [null],
  ]);
});

it("opens on the first tap, follows on the second, and closes outside", () => {
  render(<FanHover label="Collections" items={items} />);
  const tap = () => {
    fireEvent.pointerDown(deck(/One/), pointer("touch"));
    return fireEvent.click(deck(/One/));
  };
  expect(tap()).toBe(false);
  expect(deck(/One/)).toHaveAttribute("data-state", "open");
  expect(tap()).toBe(true);
  fireEvent.pointerDown(document.body, pointer("touch"));
  expect(deck(/One/)).toHaveAttribute("data-state", "closed");
});

it("follows the link straight away for mouse and keyboard clicks", () => {
  render(<FanHover label="Collections" items={items} />);
  fireEvent.pointerDown(deck(/One/), pointer("mouse"));
  expect(fireEvent.click(deck(/One/))).toBe(true);
  expect(fireEvent.click(deck(/Two/))).toBe(true);
});
