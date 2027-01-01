import test from "node:test";
import assert from "node:assert/strict";
import {
  Joint,
  doorJob,
  wheelJob,
  wheelPath,
  clear,
  route,
} from "../src/flow.ts";
import { Cycle } from "../src/simulation.ts";
test("one holder and one parent, with attachment and approval interlocks", () => {
  const j = new Joint();
  assert.throws(() => j.detach());
  assert.throws(() => j.inspect());
  j.reserve();
  j.grip("tool");
  assert.throws(() => j.grip("other"));
  j.collect();
  assert.equal(j.parent, "tool");
  assert.throws(() => j.release());
  assert.throws(() => j.install(true));
  j.transfer("positioning");
  assert.throws(() => j.install(false));
  j.install(true);
  assert.throws(() => j.install(true));
  assert.throws(() => j.inspect());
  assert.equal(clear([j]), false);
  j.release();
  j.inspect();
  assert.equal(clear([j]), true);
  assert.throws(() => j.detach());
});
test("carrier stands still for support, seating, fastening and release", () => {
  for (let i = 0; i < 9600; i++) {
    const t = i / 100,
      parts = [doorJob(t), wheelJob(t, true), wheelJob(t, false)];
    if (parts.some((p) => p.handler)) assert.equal(route(t), route(t + 0.01));
    if (t >= 73) assert.ok(clear(parts));
    if (t >= 49) assert.ok(parts[0].verified);
    for (const front of [true, false]) {
      const a = wheelPath(t, front),
        b = wheelPath(t + 0.01, front);
      assert.ok(Math.hypot(a.y - b.y, a.z - b.z) < 0.006);
    }
  }
});
test("quarter speed, pause, replay and arbitrary seeking", () => {
  const c = new Cycle();
  c.speed = 0.25;
  c.advance(4);
  assert.equal(c.time, 1);
  c.seek(61);
  const before = wheelJob(c.time, true);
  c.advance(20);
  assert.deepEqual(before, wheelJob(c.time, true));
  c.loop = 3;
  c.running = true;
  for (let i = 0; i < 200; i++) c.advance(1);
  assert.equal(c.events.length, 0);
  c.seek(61);
  assert.deepEqual(before, wheelJob(c.time, true));
});
