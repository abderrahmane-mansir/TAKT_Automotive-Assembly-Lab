import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1120, height: 700 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text().slice(0, 500));
      errors.push(m.text());
    }
  });
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]");
  const snap = async (name) => {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    console.log(
      name,
      await p.evaluate(() => {
        const { render, memory } = lab.renderer.info;
        return [
          render.calls,
          render.triangles,
          memory.geometries,
          memory.textures,
        ];
      }),
    );
    await p.screenshot({
      path: "docs/shots/031-" + name + ".jpg",
      quality: 91,
    });
  };
  await snap("factory");
  const command = async (...items) =>
    p.evaluate((items) => {
      for (const item of items) {
        if (typeof item === "number") {
          lab.cycle.seek(item);
          lab.refresh();
          continue;
        }
        const [key, value] = item.split("=");
        const el = document.getElementById(key);
        if (value === undefined) el.click();
        else {
          el.value = value;
          el.dispatchEvent(
            new Event(el.tagName === "SELECT" ? "change" : "input", {
              bubbles: true,
            }),
          );
        }
      }
    }, items);
  await command("explore");
  await snap("closed");
  await command("openAll");
  await snap("open");
  await command("closeAll", "bonnet", "focusPart");
  await snap("engine");
  await command("structure");
  await snap("empty-bay");
  await command("structure");
  await command("homeCar", "closeAll", "part=WFR", "focusPart", "separate=61");
  await snap("wheel");
  await command("separate=0", "homeCar", "part=FR", "explode=86");
  await snap("exploded");
  await command("explode=0", "part=FR");
  for (const key of ["FR", "RR", "FL", "RL"]) {
    await command("part=" + key, "handoff");
    await p.waitForFunction(() => !lab.bench.moving);
  }
  await snap("removed");
  await command("handoff");
  await p.waitForFunction(() => !lab.bench.moving);
  await command("leave");
  await command(11);
  await p.keyboard.press("1");
  await snap("white");
  await p.keyboard.press("0");
  await command("roof");
  await snap("roof");
  await command("roof");
  await p.keyboard.press("4");
  await snap("interior");
  await command("explore", "boot", "focusPart");
  await snap("hatch");
  await p.setViewportSize({ width: 390, height: 844 });
  await command("homeCar", "part=FR", "openAll");
  await snap("mobile");
  await command("leave");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
