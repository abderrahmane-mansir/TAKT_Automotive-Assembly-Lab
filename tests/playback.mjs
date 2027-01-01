import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 800, height: 600 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]");
  console.log(
    await p.evaluate(async () => {
      const { cycle, director, renderer } = lab;
      const click = (id) => document.getElementById(id).click();
      for (const [i, t] of [
        [1, 0],
        [2, 29],
        [3, 54],
        [4, 78],
      ]) {
        document.querySelectorAll("nav button")[i].click();
        click("loop");
        if (cycle.loop !== i || cycle.time !== t) throw Error("Replay " + i);
      }
      click("follow");
      if (cycle.loop || director.mode !== "Follow") throw Error("follow");
      for (const speed of [2, 4, 0.25, 0.5, 1]) {
        click("speed");
        if (cycle.speed !== speed) throw Error("speed");
      }
      director.focus(0);
      cycle.seek(1);
      cycle.running = true;
      const start = performance.now();
      for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
      cycle.running = false;
      return {
        ms: (performance.now() - start) / 12,
        dpr: renderer.getPixelRatio(),
        ...renderer.info.render,
      };
    }),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
