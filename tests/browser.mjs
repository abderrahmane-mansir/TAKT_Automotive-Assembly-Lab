import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const errors = [];
try {
  const p = await b.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(120000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]", { timeout: 90000 });
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [360, 800],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    const invalid = await p.evaluate(() =>
      [...document.querySelectorAll("button,input,h1,nav,header,footer")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.width &&
            (r.left < 0 ||
              r.right > innerWidth + 0.5 ||
              r.bottom > innerHeight ||
              r.top < 0)
          );
        })
        .map((e) => e.outerHTML.slice(0, 60)),
    );
    console.log(width, height, invalid);
    assert.deepEqual(invalid, []);
    if (width === 1366 || width === 360)
      await p.screenshot({
        path: "docs/shots/0311-layout-" + width + ".jpg",
        quality: 90,
      });
  }
  await p.setViewportSize({ width: 800, height: 600 });
  const key = (k) => p.keyboard.press(k);
  await key("3");
  await p.waitForFunction(() => lab.director.station === 3);
  await key("h");
  assert.ok(await p.locator("main").isHidden());
  await key("Escape");
  await p.mouse.move(300, 240);
  await p.mouse.down();
  await p.mouse.move(370, 260);
  await p.mouse.up();
  assert.equal(await p.evaluate(() => lab.director.mode), "Orbit");
  await key("r");
  await key("c");
  await p.waitForFunction(() => lab.cycle.running);
  await key("Space");
  const paused = await p.evaluate(() => lab.cycle.time);
  await p.waitForTimeout(450);
  assert.equal(await p.evaluate(() => lab.cycle.time), paused);
  await p.click("#settings");
  await p.click("#fault");
  await p.evaluate(() => {
    lab.cycle.advance(3);
    lab.refresh();
  });
  await p.click("#repair");
  await p.evaluate(() => {
    lab.cycle.advance(1.7);
    lab.cycle.advance(6);
    lab.cycle.running = false;
    lab.refresh();
  });
  await p.click("#settings");
  const download = p.waitForEvent("download");
  await p.click("#csv");
  const csv = await readFile(await (await download).path(), "utf8");
  assert.match(csv, /82,yes,pass/);
  console.log(csv);
  await key("Escape");
  console.log(
    "loops",
    await p.evaluate(async () => {
      const { renderer, cycle, director, refresh } = lab;
      director.focus(0);
      const samples = [];
      for (let j = 0; j < 3; j++) {
        for (const t of [1, 7, 11, 18, 24, 31, 34]) {
          cycle.seek(t);
          refresh();
          await new Promise((r) => requestAnimationFrame(r));
        }
        samples.push({ ...renderer.info.memory });
      }
      return samples;
    }),
  );
  console.log(
    "benchmark",
    await p.evaluate(async () => {
      const { renderer, cycle, director } = lab;
      director.focus(0);
      cycle.seek(1);
      cycle.running = true;
      const start = performance.now();
      for (let i = 0; i < 12; i++)
        await new Promise((r) => requestAnimationFrame(r));
      cycle.running = false;
      return {
        msPerFrame: (performance.now() - start) / 12,
        dpr: renderer.getPixelRatio(),
        ...renderer.info.render,
      };
    }),
  );
  assert.deepEqual(errors, []);
  console.log("browser checks passed");
} finally {
  await b.close();
}
