/* global document, window */
import assert from "node:assert/strict";

import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const origin = process.env.BASE_URL ?? "http://127.0.0.1:5173";
  await page.goto(origin);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page
    .getByRole("button", { name: "Changes saved", exact: true })
    .waitFor();
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  assert.equal(await reset.getAttribute("data-variant"), "link");
  const linkContrast = await reset.evaluate((button) => {
    // A consumer can supply its palette in a nested surface.
    const surface = button.parentElement;
    const previous = surface.getAttribute("style");
    try {
      surface.style.setProperty("--presence", "rgb(147 119 230)");
      surface.style.setProperty("--foreground", "rgb(46 37 49)");
      surface.style.backgroundColor = "rgb(250 243 252)";
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      function luminance(color) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const channels = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => {
          const channel = v / 255;
          return channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return (
          0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
        );
      }
      button.style.transition = "none";
      const text = luminance(window.getComputedStyle(button).color);
      const fill = luminance(window.getComputedStyle(surface).backgroundColor);
      return (Math.max(text, fill) + 0.05) / (Math.min(text, fill) + 0.05);
    } finally {
      button.style.removeProperty("transition");
      if (previous === null) surface.removeAttribute("style");
      else surface.setAttribute("style", previous);
    }
  });
  assert.ok(linkContrast >= 4.5, `Link text contrast was ${linkContrast}:1`);
  await reset.focus();
  await reset.press("Enter");
  await page.getByRole("button", { name: "Save changes" }).waitFor();
  console.log(
    `Link contrast ${linkContrast.toFixed(2)}:1. Keyboard reset passed.`,
  );
} finally {
  await browser.close();
}
