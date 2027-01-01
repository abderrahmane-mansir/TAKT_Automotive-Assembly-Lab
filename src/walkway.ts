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
  const p = V();
  return (f: number) => {
    const u = f * (route.length - 1),
      i = Math.floor(u),
      a = route[i],
      b = route[i + 1] ?? a;
    return p.set(
      T.MathUtils.lerp(a[0], b[0], e(u, i, i + 1)),
      0,
      T.MathUtils.lerp(a[1], b[1], e(u, i, i + 1)),
    );
  };
}
