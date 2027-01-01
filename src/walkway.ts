import { V } from "./parts";
import * as T from "three";
import { ease as e } from "./simulation";
type Point = [number, number];
// Validate each pedestrian segment against expanded equipment footprints.
export function walkway(
  points: Point[],
  blocks: number[][],
  parent?: T.Object3D,
) {
  const clear = (a: Point, b: Point) =>
    blocks.every((rect) => {
      let enter = 0,
        exit = 1;
      for (let j = 0; j < 2; j++) {
        const lo = rect[j] - 0.27,
          hi = rect[j + 2] + 0.27,
          d = b[j] - a[j];
        if (!d) {
          if (a[j] < lo || a[j] > hi) return true;
          continue;
        }
        const u = (lo - a[j]) / d,
          v = (hi - a[j]) / d;
        enter = Math.max(enter, Math.min(u, v));
        exit = Math.min(exit, Math.max(u, v));
      }
      return enter > exit;
    });
  const route = [points[0]];
  for (const b of points.slice(1)) {
    const a = route[route.length - 1];
    if (!clear(a, b)) {
      // Visibility graph over inflated corners on this cell's platform.
      const nodes: Point[] = [a, b];
      if (!clear(b, b)) break;
      for (const [x, z, r, d] of blocks)
        for (const X of [x - 0.3, r + 0.3])
          for (const Z of [z - 0.3, d + 0.3]) {
            if (
              X >= Math.min(a[0], b[0]) - 0.55 &&
              X <= Math.max(a[0], b[0]) + 0.55 &&
              Z >= Math.min(a[1], b[1]) - 0.55 &&
              Z <= Math.max(a[1], b[1]) + 0.55 &&
              clear([X, Z], [X, Z])
            )
              nodes.push([X, Z]);
          }
      const distance = nodes.map(() => Infinity),
        prev = nodes.map(() => -1),
        visited = new Set<number>();
      distance[0] = 0;
      while (true) {
        let i = -1;
        for (let k = 0; k < nodes.length; k++)
          if (
            !visited.has(k) &&
            distance[k] < Infinity &&
            (i < 0 || distance[k] < distance[i])
          )
            i = k;
        if (i < 0 || i === 1) break;
        visited.add(i);
        nodes.forEach((p, j) => {
          if (visited.has(j) || !clear(nodes[i], p)) return;
          const cost =
            distance[i] + Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]);
          if (cost < distance[j]) {
            distance[j] = cost;
            prev[j] = i;
          }
        });
      }
      if (prev[1] < 0) break;
      const path: Point[] = [];
      for (let j = prev[1]; j > 0; j = prev[j]) path.unshift(nodes[j]);
      route.push(...path);
    }
    route.push(b);
  }
  if (parent && location.search.includes("paths")) {
    const debug = new T.Group();
    parent.add(debug);
    for (const [x, z, r, d] of blocks) {
      const o = new T.Mesh(
        new T.BoxGeometry(r - x + 0.54, 0.04, d - z + 0.54),
        new T.MeshBasicMaterial({
          color: 0xff5533,
          transparent: true,
          opacity: 0.28,
          depthTest: false,
        }),
      );
      o.position.set((x + r) / 2, 0.35, (z + d) / 2);
      debug.add(o);
    }
    const g = new T.BufferGeometry().setFromPoints(
      route.map(([x, z]) => V(x, 0.4, z)),
    );
    debug.add(
      new T.Line(
        g,
        new T.LineBasicMaterial({ color: 0x44ff88, depthTest: false }),
      ),
      new T.Points(
        g,
        new T.PointsMaterial({ size: 0.13, color: 0xffffff, depthTest: false }),
      ),
    );
  }

  // Round only those corners whose shortcut fits the clear pedestrian corridor.
  const curve = [route[0]];
  for (let i = 1; i < route.length - 1; i++) {
    const c = route[i];
    function trim(p: Point): Point {
      const f = Math.min(
        0.46,
        0.26 / Math.max(0.001, Math.hypot(c[0] - p[0], c[1] - p[1])),
      );
      return [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f];
    }
    const a = trim(route[i - 1]),
      b = trim(route[i + 1]);
    if (!clear(a, b)) {
      curve.push(c);
      continue;
    }
    for (let j = 0; j <= 8; j++) {
      const u = j / 8,
        v = 1 - u;
      curve.push([
        v * v * a[0] + 2 * u * v * c[0] + u * u * b[0],
        v * v * a[1] + 2 * u * v * c[1] + u * u * b[1],
      ]);
    }
  }
  if (route.length > 1) curve.push(route[route.length - 1]);
  const arc = [0];
  for (let i = 1; i < curve.length; i++) {
    arc.push(
      arc[i - 1] +
        Math.hypot(
          curve[i][0] - curve[i - 1][0],
          curve[i][1] - curve[i - 1][1],
        ),
    );
  }
  const length = arc[arc.length - 1],
    p = V(),
    ahead = V(),
    behind = V();
  function at(distance: number, out: T.Vector3) {
    const d = T.MathUtils.clamp(distance, 0, length);
    let i = 1;
    while (i < arc.length - 1 && d > arc[i]) i++;
    const a = curve[i - 1],
      b = curve[i] ?? a,
      f = (d - arc[i - 1]) / (arc[i] - arc[i - 1] || 1);
    return out.set(
      T.MathUtils.lerp(a[0], b[0], f),
      0,
      T.MathUtils.lerp(a[1], b[1], f),
    );
  }
  function heading(d: number) {
    at(d + 0.21, ahead);
    at(d - 0.21, behind);
    return Math.atan2(behind.x - ahead.x, behind.z - ahead.z);
  }
  const sample = (f: number) => at(f * length, p);
  const steps = Math.max(2, Math.ceil(length / 0.47)),
    a = V(),
    b = V();
  function journey(
    t: number,
    depart: number,
    arrive: number,
    leave: number,
    home: number,
  ) {
    const back = t >= leave;
    const from = back ? leave + 0.86 : depart + 0.44,
      to = back ? home - 0.44 : arrive;
    const u = T.MathUtils.clamp((t - from) / (to - from), 0, 1);
    // Trapezoidal speed profile with short acceleration and braking ramps.
    const dist =
      (u < 0.16
        ? (u * u) / 0.32
        : u > 0.84
          ? 0.84 - (1 - u) ** 2 / 0.32
          : u - 0.08) / 0.84;
    const station = length * (back ? 1 - dist : dist),
      turn = heading(0) > 0 ? -Math.PI : Math.PI;
    const pivot = back ? e(t, leave, from) : e(t, depart, from);
    const settle = back ? e(t, to, home) : 0;
    const yaw = length
      ? (heading(station) + (back ? turn : 0)) * pivot * (1 - settle)
      : 0;
    const gait = dist * steps,
      stride = length ? e(u, 0, 0.13) * (1 - e(u, 0.87, 1)) : 0;
    const pos = at(station, p);
    // Store each support foot at a point on the path while the other swings past.
    function foot(side: number, out: T.Vector3) {
      if (!length) return;
      const k = Math.floor(gait),
        f = gait - k;
      const swing = (k % 2 === 0) === side > 0;
      const place = (step: number, target: T.Vector3) => {
        const d = length * (back ? 1 - step / steps : step / steps);
        const angle =
          step === 0 || step === steps ? yaw : heading(d) + (back ? turn : 0);
        at(d, target);
        target.x += 0.105 * side * Math.cos(angle);
        target.z -= 0.105 * side * Math.sin(angle);
      };
      place(
        k === steps || (!swing && k === steps - 1)
          ? steps
          : (!swing && k === 0) || (swing && k === 1)
            ? 0
            : Math.max(0, k - (swing ? 0.5 : -0.5)),
        a,
      );
      if (swing && k < steps) {
        place(k >= steps - 2 ? steps : k + 1.5, b);
        a.lerp(b, e(f, 0, 1));
        a.y = 0.074 * Math.sin(Math.PI * f) ** 2;
      }
      if (!stride)
        a.y +=
          0.037 *
          Math.sin(Math.PI * (settle || pivot) * 2) ** 2 *
          ((settle || pivot) < 0.5 ? (side > 0 ? 1 : 0) : side < 0 ? 1 : 0);
      out.copy(a).sub(pos).applyAxisAngle(up, -yaw);
      out.y += 0.105;
    }
    return { pos, yaw, gait, stride, foot, back };
  }
  return Object.assign(sample, { journey });
}
const up = V(0, 1, 0);
export type Journey = ReturnType<ReturnType<typeof walkway>["journey"]>;
