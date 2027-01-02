import test from "node:test";
import assert from "node:assert/strict";
import { Cycle, ease, solve } from "../src/simulation.ts";
test("pause, speed and boundary carry", () => {
  const c = new Cycle();
  c.speed = 2;
  c.advance(1);
  assert.equal(c.time, 2);
  c.seek(95);
  c.advance(3);
  assert.equal(c.time, 95);
  c.running = true;
  c.advance(1);
  assert.equal(c.time, 1);
  assert.equal(c.unit, 2);
});
test("seek and replay never log a release without crossing the end in playback", () => {
  const c = new Cycle();
  for (let i = 0; i < 4; i++) {
    c.seek(96);
    c.seek(12);
  }
  assert.equal(c.events.length, 0);
  c.seek(95);
  c.running = true;
  c.advance(1);
  assert.equal(c.csv().split("\n").length, 2);
  assert.equal(c.events.at(-1).metadata.synthetic, true);
});
test("fault cannot bypass hold, retest can pause and CSV records original reading once", () => {
  const c = new Cycle();
  c.inject();
  c.advance(3.2);
  assert.equal(c.phase, "held");
  c.seek(96);
  c.advance(10);
  assert.equal(c.time, 90);
  c.repair();
  c.running = false;
  c.advance(3);
  assert.equal(c.remaining, 1.6);
  c.running = true;
  c.advance(1.7);
  assert.equal(c.phase, "reworked");
  c.advance(6);
  assert.match(c.csv(), /1,96,82,yes,pass/);
  assert.equal(new Set(c.events.map((e) => e.eventId)).size, 5);
});
test("IK forward reconstruction and finite, limited unreachable poses", () => {
  for (const [h, y] of [
    [1.23, -0.28],
    [1.5, 1.18],
    [2.4, 1.3],
  ]) {
    const { shoulder: a, bend: b, reachable } = solve(h, y, 1.62, 1.57);
    assert.ok(reachable);
    assert.ok(
      Math.abs(-1.62 * Math.sin(a) - 1.57 * Math.sin(a - b) - h) < 1e-6,
    );
    assert.ok(Math.abs(1.62 * Math.cos(a) + 1.57 * Math.cos(a - b) - y) < 1e-6);
  }
  for (const h of [0, 25]) {
    const r = solve(h, 0, 1, 1);
    assert.ok(!r.reachable && Number.isFinite(r.shoulder) && r.bend <= 2.77);
  }
  assert.deepEqual(
    [-1, 0, 0.5, 1, 2].map((t) => ease(t, 0, 1)),
    [0, 0, 0.5, 1, 1],
  );
});

test("continuous full line carries time, counts one vehicle and respects holds", () => {
  const c = new Cycle();
  c.structural = c.repeat = true;
  c.advance(192.25);
  assert.equal(c.time, 0.25);
  assert.equal(c.running, true);
  c.advance(192);
  assert.equal(
    c.events.filter((e) => e.eventType === "VEHICLE_EXITED").length,
    1,
  );
  c.inject();
  c.advance(5);
  assert.equal(c.phase, "held");
  assert.equal(c.running, false);
});
