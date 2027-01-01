import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("quality", "low"));
  for (const department of ["body"]) {
    await page.goto("http://localhost:5173/");
    await page.waitForSelector("[data-ready]", { timeout: 120000 });
    for (const [width, height] of [
      [1920, 1080],
      [1366, 768],
      [1280, 720],
      [1201, 800],
      [1200, 1200],
      [1440, 1600],
      [1101, 1200],
      [1024, 768],
      [801, 551],
      [800, 600],
      [1440, 500],
      [1280, 540],
      [844, 390],
      [768, 1024],
      [390, 844],
      [381, 550],
      [360, 800],
      [320, 500],
      [320, 240],
      [280, 640],
    ]) {
      await page.setViewportSize({ width, height });
      const issues = await page.evaluate(() => {
        const errors = [];
        const footer = document.querySelector("footer").getBoundingClientRect();
        if (Math.abs(footer.left + footer.right - innerWidth) > 1)
          errors.push("off centre");
        for (const el of document.querySelectorAll(
          "footer,footer button,footer input",
        )) {
          const r = el.getBoundingClientRect();
          if (
            !r.width ||
            r.left < 0 ||
            r.top < 0 ||
            r.right > innerWidth + 0.5 ||
            r.bottom > innerHeight
          )
            errors.push(el.id || el.tagName);
        }
        const slider = document.querySelector("footer input");
        const r = slider.getBoundingClientRect();
        if (r.width < 100) errors.push("slider width " + r.width);
        for (const x of [r.left + 2, r.left + r.width / 2, r.right - 2]) {
          if (document.elementFromPoint(x, r.top + r.height / 2) !== slider)
            errors.push("blocked at " + x);
        }
        return errors;
      });
      assert.deepEqual(
        issues,
        [],
        department + " " + width + "x" + height + " " + issues,
      );
    }
    console.log(department, "20 window sizes passed");
  }
} finally {
  await browser.close();
}
