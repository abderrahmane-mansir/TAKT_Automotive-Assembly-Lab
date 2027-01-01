import test from "node:test";
import assert from "node:assert/strict";
import {
  batches,
  required,
  attachBatch,
  welds,
  validContact,
  release,
  stageAt,
  measurements,
  positionsAt,
  bodyX,
} from "../src/structurePlan.ts";
import { Cycle } from "../src/simulation.ts";
test("27 unique parts, floor before framing, both sides before roof", () => {
  const p = new Set();
  assert.equal(new Set(required).size, 27);
  for (const i of batches.keys()) {
    if (i < 5) assert.throws(() => attachBatch(5, p));
    attachBatch(i, p);
    assert.throws(() => attachBatch(i, p));
  }
  assert.deepEqual([...p], required);
  assert.equal(stageAt(96), "READY_FOR_PRETREATMENT");
});
test("fixture release requires complete valid welds and clear guns", () => {
  const p = new Set(required),
    done = new Set();
  for (const w of welds) {
    assert.ok(validContact(w, p, true, 1, 0));
    assert.ok(!validContact({ ...w }, p, true, 1, 0));
    assert.ok(!validContact(w, new Set([w.a]), true, 1, 0));
    assert.ok(!validContact(w, p, false, 1, 0));
    assert.ok(!validContact(w, p, true, 0, 0));
    assert.ok(!validContact(w, p, true, 1, 0.1));
    assert.throws(() => release(welds, done, false));
    done.add(w.id);
  }
  assert.throws(() => release(welds, done, true));
  release(welds, done, false);
});
test("stationary clamps, quarter-speed pause and repeatable dimensional reports", () => {
  const c = new Cycle();
  c.structural = true;
  c.speed = 0.25;
  for (let i = 0; i < 9600; i++) {
    const t = i / 100,
      q = positionsAt(t);
    if (q.floor || q.frame || q.datum) assert.equal(bodyX(t), bodyX(t + 0.01));
  }
  c.seek(61);
  c.advance(6);
  assert.equal(c.time, 61);
  c.running = true;
  c.advance(4);
  assert.equal(c.time, 62);
  const results = measurements(96, "A");
  assert.equal(results.length, 6);
  assert.equal(measurements(87, "A").length, 2);
  assert.deepEqual(results, measurements(96, "A"));
  assert.ok(measurements(96, "A", 0.01).every((m) => !m.pass));
  c.advance(140);
  assert.equal(c.events.length, 0);
  assert.equal(c.running, true);
  assert.equal(c.time, 97);
  c.advance(380);
  assert.equal(c.time, 192);
  assert.equal(c.events.at(-1).eventType, "VEHICLE_EXITED");
  assert.equal(c.running, false);
});
