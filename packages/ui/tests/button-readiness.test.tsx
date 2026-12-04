import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Button, buttonVariants } from "../src/components/ui/button";

it("enables client actions when their handler is ready and preserves native form submission", async () => {
  const action = vi.fn();
  const host = document.createElement("div");
  const controls = (
    <>
      <Button onClick={action}>Options</Button>
      <Button type="submit" onClick={action}>
        Save
      </Button>
    </>
  );
  host.innerHTML = renderToString(controls);
  const [options, submit] = host.querySelectorAll("button");
  expect(options).toBeDisabled();
  expect(submit).toBeEnabled();
  render(controls);
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Options" }));
  expect(action).toHaveBeenCalledOnce();
});

it("preserves the shared variant function across a Button module refresh", async () => {
  // A distinct module URL re-evaluates Button while its dependencies stay cached.
  const refreshedUrl = "../src/components/ui/button.tsx?refresh-proof";
  const refreshed = await import(/* @vite-ignore */ refreshedUrl);
  expect(refreshed.Button).not.toBe(Button);
  expect(refreshed.buttonVariants).toBe(buttonVariants);
});
