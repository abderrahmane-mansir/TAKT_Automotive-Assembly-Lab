import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 640, height: 400 },
    reducedMotion: "reduce",
  });
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]", { timeout: 90000 });
  const checks = await p.evaluate(() => {
    const { scene, cycle, run } = lab;
    const points = [];
    scene.traverse((o) => {
      if (o.name.startsWith("TCP ")) points.push(o);
    });
    const a = scene.getObjectByName("Target P 01"),
      b = scene.getObjectByName("Target P 02");
    for (let i = 0; i <= 960; i++) {
      cycle.time = i / 10;
      run(cycle);
      if (a.position.distanceTo(b.position) < 0.6)
        throw Error("Paint wrist clearance at " + cycle.time);
    }
    return points.map((o) => {
      const target = scene.getObjectByName(o.name.replace("TCP ", "Target "));
      const tip = o.position.clone();
      let max = 0,
        peak = 0;
      for (let i = 0; i <= 960; i++) {
        cycle.time = i / 10;
        run(cycle);
        const distance = o.getWorldPosition(tip).distanceTo(target.position);
        if (distance > max) {
          max = distance;
          peak = cycle.time;
        }
      }
      return [o.name, max, peak];
    });
  });
  console.log(checks);
  assert.equal(checks.length, 9);
  assert.ok(checks.every(([, max]) => max < 0.001));
} finally {
  await b.close();
}
