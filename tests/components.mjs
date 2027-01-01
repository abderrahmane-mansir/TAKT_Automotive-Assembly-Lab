import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 960, height: 600 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(120000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]");
  const result = await p.evaluate(async () => {
    const { bench, cycle, director } = lab,
      car = bench.car;
    const { Raycaster, Vector3 } =
      await import("/node_modules/three/build/three.module.js");
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    const matrices = () => {
      lab.scene.updateMatrixWorld(true);
      return [...car.registry.parts.values()].map((p) =>
        p.node.matrixWorld.clone(),
      );
    };
    const previous = matrices(),
      clock = JSON.stringify(cycle);
    const el = (id) => document.getElementById(id);
    const input = (id, value) => {
      el(id).value = value;
      el(id).dispatchEvent(
        new Event(id === "part" || id === "lifecycle" ? "change" : "input", {
          bubbles: true,
        }),
      );
    };
    const cast = (x, y) =>
      new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1), 0, 2.33)
        .intersectObject(car.root)
        .filter((hit) => {
          let item = hit.object;
          while (item) {
            if (!item.visible) return false;
            item = item.parent;
          }
          return true;
        });
    bench.enter();
    bench.update(0.1);
    matrices();
    for (const [i, d] of car.doors.entries()) {
      const state = bench.vehicle.doors[i],
        id = state.id;
      input("part", state.corner);
      const pos = d.pivot.getWorldPosition(new Vector3());
      if (i % 2)
        check(
          cast(i === 1 ? 0.32 : -0.55, 0.74).length > 0,
          "closed surface missing",
        );
      input("hinge", 81);
      matrices();
      check(
        pos.distanceTo(d.pivot.getWorldPosition(new Vector3())) < 1e-6,
        "hinge drift",
      );
      check(Math.sign(d.pivot.rotation.y) === (i % 2 ? 1 : -1), "wrong side");
      input("hinge", 0);
      input("windowLift", 100);
      check(!d.pane.visible, "glass failed to lower");
      input("windowLift", 0);
      input("handle", 100);
      check(!state.latched, "handle did not release");
      input("handle", 0);
      check(state.latched, "latch");
      const home = d.node.matrixWorld.clone();
      el("handoff").click();
      matrices();
      check(home.equals(d.node.matrixWorld), "jump on handoff");
      bench.update(1);
      matrices();
      check(
        d.node.parent === d.socket && d.support.visible,
        "carrier or support",
      );
      check(
        id === state.id &&
          car.root.getObjectsByProperty("uuid", d.node.uuid).length === 1,
        "duplicate door",
      );
      if (i % 2)
        check(
          cast(i === 1 ? 0.32 : -0.55, 0.74).filter((h) => h.distance > 1.36)
            .length === 0,
          "solid behind door",
        );
      el("handoff").click();
      bench.update(1);
      matrices();
      check(d.node.matrixWorld.equals(home), "failed to return");
    }
    el("bonnet").click();
    check(
      car.registry.parts.get("HD").node.rotation.z > 1 &&
        car.mechanical.visible,
      "hood",
    );
    el("boot").click();
    check(car.registry.parts.get("TG").node.rotation.z < 0, "tailgate");
    for (const [i, w] of car.wheels.entries()) {
      input("part", w.tire.name);
      input("spin", 32);
      check(
        w.spinning.rotation.z === w.disc.rotation.z &&
          w.disc.rotation.z > 1 &&
          w.stationary.rotation.z === 0,
        "wheel coupling",
      );
    }
    input("part", "FR");
    el("handoff").click();
    bench.update(0.4);
    input("explode", 84);
    bench.leave();
    lab.cars.update(cycle, 0x16487c);
    const now = matrices();
    check(
      now.every((m, i) => m.equals(previous[i])),
      "rest transform mismatch",
    );
    check(JSON.stringify(cycle) === clock, "explorer modified production");
    return [now.length, car.doors.length, car.wheels.length];
  });
  assert.equal(result[1], 4);
  console.log("restored components, doors, wheels", result);
} finally {
  await browser.close();
}
