import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 500 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("quality", "low"));
  await page.goto("http://localhost:5173/");
  await page.waitForSelector("[data-ready]", { timeout: 180000 });
  const result = await page.evaluate(async () => {
    const { bench, cell, line, scene, director } = lab;
    const { Box3, Vector3 } =
      await import("/node_modules/three/build/three.module.js");
    const ok = (v, text) => {
      if (!v) throw Error(text);
    };
    const bounds = (node) => new Box3().setFromObject(node, true);
    const lane = new Box3(
      new Vector3(-14.2, 0, -7),
      new Vector3(9.2, 2.08, -5),
    );
    const guards = [];
    scene.updateMatrixWorld(true);
    scene.traverse((n) => {
      if (
        ["Press guard mesh", "Press rear guard", "Press aisle guard"].includes(
          n.name,
        )
      ) {
        const box = bounds(n);
        ok(!box.intersectsBox(lane), "Guard crosses feed " + n.name);
        guards.push(n.name);
      }
    });
    ok(guards.length === 5, "Missing guards " + guards.length);
    const platform = bounds(scene.getObjectByName("Trim platform"));
    let peakFootSpeed = 0,
      peakTurn = 0,
      contactError = 0,
      peakStep = 0;
    for (const [worker, a, b] of [
      [cell.people[2], 84, 95],
      [line.person, 143, 156],
    ]) {
      let last = null;
      for (let i = a * 30; i <= b * 30; i++) {
        const t = i / 30;
        line.update(t, 0x12283f);
        const { root, limbs } = worker;
        const foot = limbs.map(({ shoe }) =>
          shoe.getWorldPosition(new Vector3()),
        );
        const pos = root.position.clone();
        for (const { hand, shoulder } of limbs)
          ok(hand.position.distanceTo(shoulder) < 0.665, "Reach " + t);
        if (t > 147 && t < 151) {
          for (const { hand, s } of limbs) {
            contactError = Math.max(
              contactError,
              hand
                .getWorldPosition(new Vector3())
                .distanceTo(new Vector3(34.19 + s * 0.16, 1.46, 2.53)),
            );
          }
        }
        if (last) {
          peakStep = Math.max(peakStep, pos.distanceTo(last.pos));
          peakTurn = Math.max(peakTurn, Math.abs(last.angle - root.rotation.y));
          foot.forEach((v, k) => {
            peakFootSpeed = Math.max(
              peakFootSpeed,
              30 * v.distanceTo(last.foot[k]),
            );
          });
        }
        last = { pos, angle: root.rotation.y, foot };
      }
    }
    ok(
      peakTurn < 0.25 && peakStep < 0.052,
      "Discontinuous step or pivot " + peakTurn + " " + peakStep,
    );
    ok(peakFootSpeed < 5, "Foot speed " + peakFootSpeed);
    ok(contactError < 0.002, "Missed handles " + contactError);
    for (let i = 157 * 10; i <= 164 * 10; i++) {
      line.update(i / 10, 0x12283f);
      for (const { base, tire, s } of line.tires) {
        if (s < 0) continue;
        for (const item of [base, tire]) {
          const box = bounds(item);
          ok(!platform.intersectsBox(box), "Carrier or tire in podium " + i);
          ok(
            !bounds(line.person.root).intersectsBox(box),
            "Carrier or tire intersects worker " + i,
          );
        }
      }
    }
    const el = (id) => document.getElementById(id);
    const choose = (id, i) => {
      el(id).selectedIndex = i;
      el(id).dispatchEvent(new Event("change"));
      bench.update(1);
    };
    bench.enter();
    for (let i = 0; i < 13; i++) {
      choose("studioView", i);
      ok(
        director.camera.position.toArray().every(Number.isFinite),
        "Bad camera " + i,
      );
    }
    const car = bench.car;
    ok(
      car.mechanical.visible &&
        !car.trim.visible &&
        !car.registry.parts.get("EX").node.visible,
      "Engine isolation",
    );
    for (let i = 0; i < 8; i++) {
      choose("milestone", i);
      ok(
        car.trim.visible === i >= 4 && car.mechanical.visible === i >= 5,
        "History " + i,
      );
      ok(
        car.doors.every((d) => d.node.visible === (i !== 4 && i !== 5)),
        "Closure history " + i,
      );
    }
    const finishes = new Set();
    for (const btn of el("finishes").children) {
      btn.click();
      finishes.add(car.paint.color.getHex());
    }
    ok(finishes.size === 6, "Paint");
    for (const id of ["lamps", "stoplights", "signal", "dome"]) {
      el(id).click();
      ok(el(id).getAttribute("aria-pressed") === "true", id);
      el(id).click();
    }
    const slider = (id, n) => {
      el(id).value = n;
      el(id).dispatchEvent(new Event("input"));
    };
    for (const id of ["FR", "FL", "RR", "RL"]) {
      el("part").value = id;
      el("part").dispatchEvent(new Event("change"));
      slider("hinge", 75);
      slider("windowLift", 45);
      const door = bench.vehicle.doors.find((d) => d.corner === id);
      ok(door.open === 0.75 && door.window === 0.45, "Door " + id);
      slider("hinge", 0);
      slider("windowLift", 0);
    }
    choose("studioView", 1);
    const seat = car.registry.parts.get("SFR");
    slider("travel", 100);
    ok(
      Math.abs(seat.node.position.x - seat.home.x - 0.05) < 1e-4,
      "Seat travel",
    );
    choose("studioView", 3);
    ok(car.wheels[1].tire.position.z > 1.6, "Wheel removal");
    bench.leave();
    return {
      guards,
      peakStep,
      peakFootSpeed,
      peakTurn,
      contactError,
      presets: 13,
      history: 8,
      paints: finishes.size,
    };
  });
  console.log(result);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
