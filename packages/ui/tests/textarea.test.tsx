import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Textarea } from "../src/components/ui/textarea";

it("opens controlled drafts for editing once hydrated and respects explicit read-only fields", () => {
  const controlled = (
    <Textarea aria-label="Draft" autoGrow value="Saved" onChange={() => {}} />
  );
  const root = document.createElement("div");
  root.innerHTML = renderToString(controlled);
  expect(root.querySelector("textarea")).toHaveAttribute("readonly");
  expect(root.querySelector("textarea")).toHaveValue("Saved");
  root.innerHTML = renderToString(<Textarea defaultValue="Native form" />);
  expect(root.querySelector("textarea")).not.toHaveAttribute("readonly");
  const { rerender } = render(controlled);
  expect(screen.getByRole("textbox")).not.toHaveAttribute("readonly");
  rerender(<Textarea readOnly value="Fixed" />);
  expect(screen.getByRole("textbox")).toHaveAttribute("readonly");
});
