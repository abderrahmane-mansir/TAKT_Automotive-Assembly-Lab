import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 768, height: 432 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => console.error(e));
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text().slice(0, 1100));
      errors.push(m.text());
    }
  });
  await p.goto("http://localhost:5173/");
  await p.waitForFunction(
    () =>
      document.body.dataset.ready ||
      document.querySelector("#stage").textContent.includes("retry"),
    null,
    { timeout: 90000 },
  );
  console.log(await p.locator("#stage").textContent());
  console.log(
    await p.evaluate(async () => {
      const { line, cell, cycle, scene } = lab;
      const { cutAt } = await import("/src/film.ts");
      const { walkway } = await import("/src/walkway.ts");
      const blocked = walkway(
        [
          [0, 0],
          [2, 0],
        ],
        [[0.9, -1, 1.1, 1]],
      );
      if (blocked(1).x !== 0) throw Error("obstacle");
      const assert = (v, msg) => {
        if (!v) throw Error(msg);
      };
      assert(window.taktMachines.length === 6, "machine interfaces");
      const id = cell.body.uuid;
      const { compose } = await import("/src/film.ts");
      const { Raycaster, Vector2 } =
        await import("/node_modules/three/build/three.module.js");
      let prev = [],
        max = 0;
      for (let i = 0; i <= 1920; i++) {
        const t = i / 10;
        line.update(t, 0x16487c);
        if (t < 96) {
          const [press, hem, inspect] = cell.people.map((o) => o.root.position);
          assert(press.z > -3.9 && hem.z > 3.5, "operator station");
          assert(
            inspect.z > 1.51 && (inspect.x > 10.36 || inspect.z > 2.64),
            "inspection cabinet " + t,
          );
        }
        if (t >= 158 && t <= 163 && i % 5 === 0) {
          compose(lab.director, t, 15, (t - 158) / 5);
          scene.updateMatrixWorld();
          const ray = new Raycaster();
          ray.setFromCamera(new Vector2(0, 0), lab.director.camera);
          assert(
            !ray.intersectObject(line.person.root, true).length,
            "wheel camera obstructed",
          );
        }
        if (t >= 96)
          assert(
            cell.body.uuid === id && cell.installed.size === 27,
            "identity",
          );
        if (t === 105)
          assert(
            cell.body.position.y < 1 && !line.tires[0].tire.parent.isScene,
            "dip",
          );
        if (t >= 115 && t < 139) {
          line.paint.arms.forEach(({ job, rail }, k) => {
            const tcp = rail.getObjectByName("TCP Coat " + (k ? 1 : -1));
            if (!tcp) throw Error("tcp");
            const at = tcp
              .getWorldPosition(job.point.clone())
              .sub(rail.position);
            assert(
              at.distanceTo(job.point) < 0.001,
              "tool " + t + " " + at.distanceTo(job.point),
            );
            const u = ((t - 115) % 8) / 2,
              j = Math.floor(u);
            if (job.fire)
              assert(
                Math.abs(
                  rail.position.x -
                    27 -
                    (j % 2 ? -1 : 1) *
                      line.paint.uniforms.sweep.value.getComponent(j),
                ) < 0.001,
                "spray",
              );
            if (prev[k]) max = Math.max(max, at.distanceTo(prev[k]));
            prev[k] = at;
          });
        }
        if (t >= 144 && t <= 154) {
          const { x, z } = line.person.root.position;
          assert(z > 2.85 && (x < 34.82 || z > 3.79), "walk " + t);
        }
      }
      assert(max < 0.84, "flip " + max);
      assert(
        line.tires.every((w) => w.tire.parent === cell.body),
        "wheels",
      );
      assert(cell.body.position.x === 48, "dispatch");
      line.update(148, 0x16487c);
      assert(cell.doors[1].node.parent !== cell.body, "door transfer");
      line.update(96, 0x16487c);
      assert(
        cell.doors.every((d) => d.node.parent === cell.body) &&
          !cell.body.getObjectByName("ICE"),
        "bare rewind",
      );
      line.update(192, 0x16487c);
      assert(
        cell.doors.every((d) => d.node.parent === cell.body) &&
          cell.body.getObjectByName("ICE"),
        "equipped",
      );

      for (let i = 0; i < 1140; i++)
        assert(Number.isFinite(cutAt(i / 30).time), "reel");
      cycle.seek(183);
      cycle.inject();
      cycle.advance(4);
      assert(cycle.phase === "held", "hold");
      cycle.repair();
      cycle.advance(2);
      cycle.advance(10);
      assert(cycle.time === 192, "release");
      return { max };
    }),
  );
  for (const [width, height] of [
    [1200, 1200],
    [1440, 500],
    [360, 800],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height });
    const r = await p.locator("footer input").boundingBox();
    assert.ok(
      r &&
        r.x >= 0 &&
        r.width > 100 &&
        r.x + r.width <= width &&
        r.y + r.height <= height,
    );
  }
  await p.keyboard.press("s");
  await p.waitForTimeout(500);
  assert.ok(await p.locator("#film").isVisible());
  await p.keyboard.press("Escape");
  if (process.argv.includes("--review")) {
    for (const t of [103, 126, 148, 192]) {
      const data = await p.evaluate(async (t) => {
        const { line, scene, renderer, director, hall } = lab;
        const { compose, liveView } = await import("/src/film.ts");
        line.hall.visible = true;
        line.update(t, 0x16487c);
        compose(director, t, liveView(t), 0.4);
        hall.update(director.camera, false);
        renderer.render(scene, director.camera);
        return renderer.domElement.toDataURL("image/jpeg", 0.9).split(",")[1];
      }, t);
      fs.writeFileSync("dist/review" + t + ".jpg", Buffer.from(data, "base64"));
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
