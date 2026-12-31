import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

import { SummoningAltar } from "../src";

const slot = (name: string) =>
  document.querySelectorAll(`[data-slot="summoning-altar-${name}"]`);
const altar = () =>
  document.querySelector<SVGElement>('[data-slot="summoning-altar"]')!;
const shown = (group: Element) =>
  [...group.children].filter(
    (child) =>
      child.tagName === "g" &&
      !child.getAttribute("class")?.includes("opacity-0"),
  ).length;

it("is decorative until it is given a name", async () => {
  const { container, rerender } = render(<SummoningAltar />);
  expect(altar()).toHaveAttribute("aria-hidden", "true");
  expect(screen.queryByRole("img")).toBeNull();

  rerender(<SummoningAltar label="12 words, 2 sources, not sent" />);
  expect(
    screen.getByRole("img", { name: "12 words, 2 sources, not sent" }),
  ).toBe(altar());
  expect(altar()).not.toHaveAttribute("aria-hidden");
  expect((await axe(container)).violations).toEqual([]);
});

it("writes one line at a time as the words fill the page", () => {
  const { rerender } = render(<SummoningAltar words={0} />);
  expect(slot("line")).toHaveLength(0);
  rerender(<SummoningAltar words={0.5} />);
  expect(slot("line")).toHaveLength(4);
  rerender(<SummoningAltar words={1} />);
  expect(slot("line")).toHaveLength(8);
  // Out-of-range and unusable values are held to the page.
  rerender(<SummoningAltar words={9} />);
  expect(slot("line")).toHaveLength(8);
  rerender(<SummoningAltar words={Number.NaN} />);
  expect(slot("line")).toHaveLength(0);
});

it("stacks up to five sources and marks the empty place when there are none", () => {
  const { rerender } = render(<SummoningAltar sources={0} />);
  const sources = slot("sources")[0]!;
  const place = sources.querySelector(":scope > polygon")!;
  expect(shown(sources)).toBe(0);
  expect(place.getAttribute("class")).not.toContain("opacity-0");

  rerender(<SummoningAltar sources={3} />);
  expect(shown(sources)).toBe(3);
  expect(place.getAttribute("class")).toContain("opacity-0");
  expect(altar()).toHaveAttribute("data-sources", "3");

  rerender(<SummoningAltar sources={40} />);
  expect(shown(sources)).toBe(5);
  rerender(<SummoningAltar sources={-2} />);
  expect(shown(sources)).toBe(0);
});

it("raises the vessel with the tier and carries its cap up with it", () => {
  const { rerender } = render(<SummoningAltar tier={1} />);
  const vessel = slot("vessel")[0]!;
  const cap = vessel.lastElementChild as SVGGElement;
  expect(shown(vessel) - 1).toBe(1);
  expect(cap.style.translate).toBe("0 0px");

  rerender(<SummoningAltar tier={3} />);
  expect(shown(vessel) - 1).toBe(3);
  expect(cap.style.translate).toBe("0 -26.4px");
  expect(altar()).toHaveAttribute("data-tier", "3");
});

it("lights the spark and closes the circle only while working", () => {
  const { rerender } = render(<SummoningAltar />);
  const spark = slot("spark")[0]!;
  const [outer, innerRing] = slot("circle")[0]!.children;
  expect(altar()).toHaveAttribute("data-state", "rest");
  expect(spark.getAttribute("class")).not.toContain("fill-presence");
  expect(outer).toHaveAttribute("stroke-dasharray");
  expect(innerRing!.getAttribute("class")).toContain("opacity-0");

  rerender(<SummoningAltar working />);
  expect(altar()).toHaveAttribute("data-state", "working");
  expect(spark.getAttribute("class")).toContain("fill-presence");
  expect(outer).not.toHaveAttribute("stroke-dasharray");
  expect(innerRing!.getAttribute("class")).not.toContain("opacity-0");
});
