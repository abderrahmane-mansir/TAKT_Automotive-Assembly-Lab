import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 350));
  });
  await p.goto("http://localhost:4173/?record");
  await p.waitForSelector("[data-ready]", { timeout: 150000 });
  const result = await p.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const t = window.renderFrame(1040);
    const alarm = document
      .querySelector("#health")
      .textContent.includes("Anomaly detected");
    const end = window.renderFrame(1199);
    const credits = document
      .querySelector("#film")
      .classList.contains("credits");
    return [
      canvas.width,
      canvas.height,
      alarm,
      credits,
      end > 191,
      t === window.renderFrame(1040),
    ];
  });
  console.log(result, errors);
  assert.deepEqual(result, [1920, 1080, true, true, true, true]);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
