import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";

import { App } from "../../../apps/specimens/src/app";
import { layouts } from "../../../apps/specimens/src/layouts";

const open = (id: string) =>
  act(() => {
    window.history.replaceState(null, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });

describe("Layouts", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/layouts");
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("lists every layout in the same rail, with a picture on the overview", () => {
    const { container } = render(<App />);
    const rail = within(
      screen.getByRole("navigation", { name: "Layout navigation" }),
    );
    for (const [name, count] of [
      ["Sidebars", 6],
      ["Side panels", 6],
      ["Workbenches", 2],
    ] as const)
      expect(
        within(rail.getByRole("list", { name })).getAllByRole("link"),
      ).toHaveLength(count);
    expect(screen.getByRole("link", { name: "Layouts" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const pictures = [...container.querySelectorAll(".layout-miniature")];
    expect(pictures).toHaveLength(layouts.length);
    for (const picture of pictures) {
      expect(picture).toHaveAttribute("inert");
      expect(picture).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("gives each layout a page with its source and its parts", () => {
    const { container } = render(<App />);
    for (const { id, title } of layouts) {
      open(id);
      expect(container.querySelectorAll("main")).toHaveLength(1);
      expect(container.querySelector("h1")).toHaveTextContent(title);
      expect(
        container.querySelector('.layout-stage [data-slot="app-frame"]'),
      ).not.toBeNull();
      expect(
        container.querySelector(".specimen-documentation"),
      ).toHaveTextContent("app-frame.json");
    }
    fireEvent.click(screen.getByRole("tab", { name: "Source" }));
    expect(screen.getByLabelText("noesis.tsx")).toHaveTextContent(
      "NoesisLayout",
    );
  });

  it("previews other widths and the loading state", () => {
    const { container } = render(<App />);
    open("inspector");
    fireEvent.click(screen.getByRole("button", { name: "Phone" }));
    expect(container.querySelector(".layout-window")).toHaveAttribute(
      "data-width",
      "phone",
    );
    expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Loading" }));
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
  });

  it.each(layouts.map(({ id, Component }) => [id, Component] as const))(
    "%s has no accessibility violations, ready or loading",
    async (_id, Component) => {
      const { container, rerender } = render(<Component landmarks={false} />);
      expect((await axe(container)).violations).toEqual([]);
      rerender(<Component landmarks={false} loading />);
      expect((await axe(container)).violations).toEqual([]);
    },
  );
});
