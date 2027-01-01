import { chromium } from "playwright";
import assert from "node:assert/strict";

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
  await p.addInitScript(() => localStorage.setItem("quality", "low"));
  await p.goto("http://localhost:5173/?department=assembly");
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
      const { Raycaster, Vector2, Box3 } =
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
        if (t >= 146 && t < 164) {
          assert(
            line.stations.length === 4 &&
              line.stations.every((d) => d.node.parent === d.carrier),
            "door guard " + t,
          );

          if (t >= 146.58 && t <= 147.43) {
            const bounds = new Box3().setFromObject(line.consolePod, true);
            assert(
              bounds.min.x > 33.836 &&
                bounds.max.x < 34.83 &&
                bounds.min.y > 0.96 &&
                bounds.max.y < 1.96,
              "console aperture " + t,
            );
          }
          if (t >= 148)
            assert(
              line.consolePod.parent === cell.body,
              "console attachment " + t,
            );
          const tool = new Box3().setFromObject(line.sling, true);
          if (tool.min.z < -0.69 && tool.max.z > -0.92) {
            assert(
              tool.min.x > 33.836 &&
                tool.max.x < 34.83 &&
                tool.min.y > 0.96 &&
                tool.max.y < 1.96,
              "console gripper aperture " + t,
            );
          }
          const boxes = [];
          for (const { seat, start } of line.seats) {
            const box = new Box3().setFromObject(seat, true);
            const { min, max } = box;
            if (t >= start + 2.22)
              assert(
                seat.parent === cell.body && seat.userData.state === "VERIFIED",
                "seat fastening",
              );
            for (const other of boxes)
              assert(
                !other.intersectsBox(box),
                "seat overlap " +
                  t +
                  " " +
                  seat.name +
                  JSON.stringify([box, other]),
              );
            boxes.push(box);
            const near = Math.min(Math.abs(min.z), Math.abs(max.z)),
              far = Math.max(Math.abs(min.z), Math.abs(max.z));
            if (near < 0.92 && far > 0.69) {
              const front = seat.name.startsWith("SF");
              assert(
                min.x - 34 > (front ? -0.164 : -0.8965) &&
                  max.x - 34 < (front ? 0.52 : -0.273) &&
                  min.y > 0.96 &&
                  max.y < 2.01,
                "aperture " + seat.name + " " + t + " " + JSON.stringify(box),
              );
            }
          }
        }
        if (t >= 181)
          assert(
            line.stations.every(
              (d) =>
                d.node.parent === cell.body &&
                d.node.userData.inspected &&
                d.node.userData.connected &&
                d.node.userData.equipped,
            ),
            "final door check",
          );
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
      assert(
        line.stations.every((d) => d.node.parent === d.carrier),
        "door transfer",
      );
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

      for (let i = 0; i < 1350; i++)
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
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
