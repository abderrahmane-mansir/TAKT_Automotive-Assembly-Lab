import { V } from "./parts";
import * as T from "three";
import { ease as e } from "./simulation";
type Point = [number, number];
// Validate each pedestrian segment against expanded equipment footprints.
export function walkway(points: Point[], blocks: number[][]) {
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
      const via = points.find((p) => clear(a, p) && clear(p, b));
      if (!via) break;
      route.push(via);
    }
    route.push(b);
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
