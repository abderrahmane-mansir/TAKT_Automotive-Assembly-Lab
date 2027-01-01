import { ease, bay } from "./simulation.ts";
export const windows = [
  [0, 96],
  [0, 16],
  [29, 49],
  [54, 73],
  [78, 90],
];
export function route(t: number) {
  return (
    -16 +
    6.7 * ease(t, 1, 7) +
    6.2 * (ease(t, 16, 21) + ease(t, 49, 54) + ease(t, 73, 78)) +
    6.7 * ease(t, 90, 95)
  );
}
export class Joint {
  parent = "rack";
  handler = "";
  status = "stored";
  verified = false;
  reserve() {
    if (this.parent !== "rack" || this.status !== "stored")
      throw Error("Unavailable");
    this.status = "reserved";
  }
  grip(id: string) {
    if (!id || this.handler) throw Error("Exclusive handler");
    this.handler = id;
  }
  detach() {
    if (!this.handler || this.parent !== "car") throw Error("Support required");
    this.parent = this.handler;
    this.status = "removed";
    this.verified = false;
  }
  collect() {
    if (!this.handler || this.status !== "reserved")
      throw Error("Reserve first");
    this.parent = this.handler;
    this.status = "collected";
  }
  transfer(status: string) {
    if (this.parent !== this.handler) throw Error("Unsupported");
    this.status = status;
  }
  install(ready: boolean) {
    if (!ready || this.parent !== this.handler || this.status !== "positioning")
      throw Error("Invalid installation");
    this.parent = "car";
    this.status = "installed";
  }
  release() {
    if (this.parent === this.handler) throw Error("Still carrying");
    this.handler = "";
  }
  inspect() {
    if (this.handler || this.parent !== "car" || this.status !== "installed")
      throw Error("Incomplete");
    this.status = "approved";
    this.verified = true;
  }
}
export function clear(parts: Joint[]) {
  return parts.every((p) => p.verified && !p.handler && p.parent === "car");
}
export function doorJob(t: number) {
  const j = new Joint();
  j.parent = "car";
  j.status = "installed";
  if (t >= 34) j.grip("sling");
  if (t >= 35) j.detach();
  if (t >= 35.3) j.transfer("in transit");
  if (t >= 38) {
    j.parent = "rack";
    j.status = "stored";
    j.release();
  }
  if (t >= 39) j.reserve();
  if (t >= 40) {
    j.grip("sling");
    j.collect();
  }
  if (t >= 41) j.transfer("positioning");
  if (t >= 43) j.install(Math.abs(route(43) - bay(1)) < 1e-6);
  if (t >= 43.5) j.release();
  if (t >= 47.5) j.inspect();
  return j;
}
export function wheelJob(t: number, front: boolean) {
  const u = t - (front ? 0 : 1),
    j = new Joint();
  if (u >= 54) j.reserve();
  if (u >= 59) {
    j.grip("nutrunner");
    j.collect();
  }
  if (u >= 60) j.transfer("in transit");
  if (u >= 62) j.transfer("positioning");
  if (u >= 64)
    j.install(
      Math.abs(route(64) - bay(2)) < 1e-6 &&
        Math.abs(wheelPath(t, front).z - 0.804) < 1e-6,
    );
  if (u >= 67) j.release();
  if (u >= 69) j.inspect();
  return j;
}
export function guard(t: number) {
  if (t >= 49 && !clear([doorJob(t)])) throw Error("Door interlock");
  if (
    t >= 73 &&
    (!clear([wheelJob(t, true), wheelJob(t, false)]) ||
      wheelPath(t, false).tool < 2.49)
  )
    throw Error("Wheel interlock");
}
export function wheelPath(t: number, front: boolean) {
  const u = t - (front ? 0 : 1),
    lift = ease(u, 47, 51),
    raised = ease(u, 59, 60),
    seat = ease(u, 60, 63) + 0.16 * ease(u, 63, 64);
  const z = 1.964 - seat,
    y = 0.917 - 1.4 * (1 - lift) - 0.055 * (1 - raised);
  return {
    u,
    z,
    y,
    tool: z + 0.118 + 0.42 * (1 - ease(u, 57, 59)) + 1.58 * ease(u, 67, 70),
    tray: 0.505 - 1.4 * (1 - lift + ease(u, 60, 62)),
    x: bay(2) + (front ? 1 : -1) * 1.325,
  };
}
