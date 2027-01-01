import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 960, height: 600 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  await p.addInitScript(() => localStorage.setItem("quality", "low"));
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]", { timeout: 120000 });
  assert(!p.url().includes("assembly"));
  assert.equal(await p.locator("#show").count(), 1);
  const shot = async (name) => {
    if (!process.argv.includes("--review")) return;
    fs.mkdirSync("docs/v1", { recursive: true });
    await p.screenshot({
      path: "docs/v1/" + name + ".jpg",
      quality: 88,
      timeout: 120000,
    });
    console.log(name);
  };
  await shot("factory");
  for (const [name, t] of [
    ["seats", 150.12],
    ["doors", 147],
  ]) {
    await p.evaluate(async (t) => {
      const { cycle, line, director } = lab;
      cycle.seek(t);
      director.mode = "Orbit";
      const { compose } = await import("/src/film.ts");
      compose(director, t, t === 147 ? 16 : 14, 0.4);
      lab.refresh();
      await new Promise(requestAnimationFrame);
    }, t);
    await shot(name);
  }
  const before = await p.evaluate(() => [
    lab.cycle.time,
    ...lab.director.camera.position.toArray(),
  ]);
  await p.evaluate(() => document.querySelector("#explore").click());
  await p.waitForTimeout(900);
  await shot("studio");
  for (const n of [1, 2, 3, 4])
    await p.evaluate((n) => {
      const sel = document.querySelector("#studioView");
      sel.selectedIndex = n;
      sel.dispatchEvent(new Event("change"));
      lab.refresh();
    }, n);
  await p.waitForTimeout(900);
  await shot("exploded");
  await p.evaluate(() => {
    const view = document.querySelector("#studioView");
    view.selectedIndex = 0;
    view.dispatchEvent(new Event("change"));
    for (const part of lab.bench.car.registry.parts.values())
      if (!part.node.position.equals(part.home))
        throw Error(part.key + " did not return home");
    document.querySelector("#lamps").click();
    document.querySelector("#lamps").click();
  });
  await p.evaluate(() => lab.bench.leave());
  assert.deepEqual(
    await p.evaluate(() => [
      lab.cycle.time,
      ...lab.director.camera.position.toArray(),
    ]),
    before,
  );
  await p.evaluate(async () => {
    const { compose } = await import("/src/film.ts");
    lab.cycle.seek(61);
    compose(lab.director, 61, 4, 0.3);
    document.querySelector("#intel").click();
    document.querySelector("#injectWear").click();
    for (let i = 0; i < 32; i++) lab.intel.update(0.25, -1);
    lab.refresh();
  });
  await p.waitForTimeout(900);
  await shot("anomaly");
  assert(await p.evaluate(() => taktMachines.some((m) => m.synthetic.alarm)));
  await p.evaluate(() => {
    document.querySelector("#service").click();
    for (let i = 0; i < 14; i++) lab.intel.update(0.25, -1);
  });
  assert(await p.evaluate(() => !taktMachines.some((m) => m.synthetic.alarm)));
  assert.deepEqual(errors, []);
  console.log("V1 OK");
} finally {
  await b.close();
}
