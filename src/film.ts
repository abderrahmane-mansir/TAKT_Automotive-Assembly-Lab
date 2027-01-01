import { ease } from "./simulation";
import { pathX } from "./production";
import type { Director } from "./director";
const cuts = [
  [0, 61.19, 62.82, 7],
  [3, 39, 46, 0],
  [6, 2, 5.6, 1],
  [7.4, 41, 44.8, 4],
  [10, 54, 62, 6],
  [14, 101.6, 109, 12],
  [18, 123, 131.1, 13],
  [22, 144, 146, 16],
  [23, 146.45, 151.8, 14],
  [26, 152, 155, 10],
  [27.4, 158, 163.4, 15],
  [29, 164, 167.6, 16],
  [30.6, 178, 181, 16],
  [32, 60, 63, 4],
  [36, 188, 192, 17],
];
export function cutAt(seconds: number) {
  let i = 0;
  while (i + 1 < cuts.length && seconds >= cuts[i + 1][0]) i++;
  const [start, a, b, view] = cuts[i],
    u = (seconds - start) / ((cuts[i + 1]?.[0] ?? 40) - start);
  return { time: a + (b - a) * u, view, u };
}
export function compose(d: Director, t: number, view: number, u: number) {
  const x = t > 96 ? pathX(t) : 0,
    cam = d.camera;
  const aim = (
    px: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
  ) => {
    d.target.set(px, y, z);
    d.eye
      .set(dx, dy, dz)
      .multiplyScalar(Math.max(1, 1.17 / cam.aspect))
      .add(d.target);
  };
  const drift = ease(u, 0, 1);
  if (view === 0) aim(0, 1, 0, 18 - 6 * drift, 22, 30);
  else if (view === 7) aim(-1.49, 2.08, 0.56, 1.34 - drift * 0.44, 1.22, 2.15);
  else if (view === 1) aim(-10, 1.98, -6, -2.6 + drift, 1.73, 5.9);
  else if (view === 4) aim(-1, 1.3, 0, 4.7 - drift, 3.75, 6.65);
  else if (view === 6) aim(-1.45, 2, -2.35 + drift * 2.35, 5.05, 4.45, 6.18);
  else if (view === 12) aim(x, 2.61, 0, 4.65 - drift, 4.54, 6.85);
  else if (view === 13)
    aim(x, 1.55, 0, 3.35 - drift, 2.75 + drift * 0.42, 5.85);
  else if (view === 14)
    aim(x + 0.12, 1.49, 1.58, 2.75 - drift * 0.83, 1.73, 4.29);
  else if (view === 15)
    aim(x + 1.325, 1.04, 1.44, 2.44 - 0.25 * drift, 1.18, 1.26);
  else if (view === 16) aim(x + 0.5, 1.4, 0, 4.6, 2.21, 6.5);
  else if (view === 17) aim(x, 1.28, 0, 5.5 - 2 * drift, 1.35, 4.76 + drift);
  else aim(x, 1.75, 0, 4.72, 3.78, 7);
  cam.fov = 38;
  cam.position.copy(d.eye);
  d.controls.target.copy(d.target);
  cam.lookAt(d.target);
  cam.updateProjectionMatrix();
}
export function liveView(t: number) {
  return t < 113
    ? 12
    : t < 141
      ? 13
      : t < 144
        ? 10
        : t < 153
          ? 14
          : t < 158
            ? 10
            : t < 164
              ? 15
              : t < 172
                ? 10
                : t < 185
                  ? 16
                  : 17;
}
