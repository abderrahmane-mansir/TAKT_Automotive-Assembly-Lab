import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 960, height: 600 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]", { timeout: 120000 });
  await p.mouse.move(260, 300);
  await p.mouse.down();
  await p.mouse.move(330, 324);
  await p.mouse.up();
  assert.equal(await p.evaluate(() => lab.director.mode), "Orbit");
  console.log(
    await p.evaluate(() => {
      const { cars, cycle, scene } = lab,
        car = cars.terminal;
      const nodes = [car.doors[1].node, ...car.wheels.map((w) => w.tire)];
      const ids = nodes.map((n) => n.uuid);
      let last,
        max = 0,
        changes = 0;
      cycle.speed = 0.25;
      for (let i = 0; i < 1920; i++) {
        if (i === 0) {
          cycle.seek(0);
          cycle.running = true;
        } else cycle.advance(0.2);
        cars.update(cycle, 0x16487c);
        const points = nodes.map((n, k) => {
          if (
            n.uuid !== ids[k] ||
            n.parent.children.filter((o) => o === n).length !== 1 ||
            !n.visible ||
            n.scale.x !== 1
          )
            throw Error("Identity or location");
          if (scene.getObjectByProperty("uuid", ids[k]) !== n)
            throw Error("Missing from plant");
          const point = n.getWorldPosition(n.position.clone());
          if (last) {
            const d = point.distanceTo(last[k].point);
            // Exit peak = 1.5 * 6.7 m / 5 s at 20 Hz.
            if (d > (i > 1800 ? 0.101 : 0.099))
              throw Error("Jump " + i + " " + k + " " + d);
            max = Math.max(d, max);
            if (last[k].parent !== n.parent) {
              changes++;
              if (d > 0.003) throw Error("handoff drift " + d);
            }
          }
          return { point, parent: n.parent };
        });
        last = points;
      }
      cycle.running = false;
      if (changes !== 10) throw Error("Expected 10 transfers, saw " + changes);
      return { changes, max, results: [...cars.results] };
    }),
  );
  await p.evaluate(() => {
    lab.director.focus(0);
    lab.cycle.seek(11);
    lab.refresh();
  });
  console.log(
    await p.evaluate(async () => {
      const { cycle, renderer, refresh } = lab;
      const a = [];
      for (const t of [0, 11, 16, 18, 21, 25, 31, 34, 35, 11]) {
        cycle.seek(t);
        refresh();
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const { render, memory } = renderer.info;
        a.push([
          t,
          render.calls,
          render.triangles,
          memory.geometries,
          memory.textures,
          performance.now(),
          performance.memory.usedJSHeapSize,
        ]);
      }
      return a;
    }),
  );
} finally {
  await b.close();
}
