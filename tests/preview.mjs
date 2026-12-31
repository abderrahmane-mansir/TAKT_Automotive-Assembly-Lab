import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  for (const quality of ["off", "low", "medium", "high"]) {
    const p = await b.newPage({
      viewport: { width: 700, height: 480 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 250));
    });
    await p.addInitScript((q) => {
      if (q === "off") HTMLCanvasElement.prototype.getContext = () => null;
      else localStorage.setItem("quality", q);
    }, quality);
    await p.goto("http://localhost:4173/", { timeout: 90000 });
    if (quality === "off") {
      await p.waitForFunction(() =>
        document
          .querySelector("#stage")
          .innerText.includes("WebGL 2 is unavailable"),
      );
    } else {
      await p.waitForSelector("[data-ready]", { timeout: 120000 });
      assert.equal(await p.evaluate(() => window.lab), undefined);
      await p.screenshot();
      assert.deepEqual(errors, []);
    }
    console.log(quality, "passed");
    await p.close();
  }
} finally {
  await b.close();
}
