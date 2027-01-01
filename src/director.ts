import { bodyX } from "./structurePlan";
import { route } from "./flow";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { bay, ease } from "./simulation";
import { V } from "./parts";
export class Director {
  controls: OrbitControls;
  camera: T.PerspectiveCamera;
  mode: "Tour" | "Orbit" | "Focus" | "Follow" = "Follow";
  structural = false;
  preset = 0;
  station = 0;
  target = V();
  eye = V();
  constructor(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
    this.camera = camera;
    const c = (this.controls = new OrbitControls(camera, canvas));
    c.enablePan = false;
    c.maxPolarAngle = 1.49;
    c.minDistance = 1.25;
    c.maxDistance = 240;
    c.addEventListener("start", () => (this.mode = "Orbit"));
  }
  focus(i: number) {
    this.preset = 0;
    this.mode = "Focus";
    this.station = i;
  }
  frame(t: number) {
    if (this.mode === "Orbit") return;
    const c = this.camera,
      a = c.aspect,
      portrait = a < 0.94,
      tour = this.mode === "Tour";
    const shot = (
      i: number,
      tx: number,
      y: number,
      z: number,
      dx: number,
      dy: number,
      dz: number,
      fov = 36,
    ) => {
      this.station = i;
      this.target.set(i ? bay(i - 1) + tx : tx, y, z);
      this.eye.set(dx, dy, dz);
      if (!i) this.eye.multiplyScalar(Math.max(1, 1.62 / a));
      else if (portrait) this.eye.multiplyScalar(Math.min(1.96, 1.07 / a));
      this.eye.add(this.target);
      c.fov = fov;
    };
    const overview = (u: number) =>
      shot(0, 0, 1.1, 0, 17 - u * 4, 24.5, 31, 39);
    const bayShot = (i: number) => {
      if (i === 2) shot(2, 0, 1.35, 1.12, 3.44, 1.39, 3.57, 39);
      else if (i === 3) shot(3, 1.04, 1.19, 1.38, 1.05, 1.01, 3.62, 40);
      else if (i === 4) shot(4, 1, 1.39, 0.83, 2.44, 1.42, 4.41, 39);
      else shot(1, 0, 1.4, 0, 2.27, 2.11, 6.36, 38);
    };
    if (this.structural) {
      const i = t < 24 ? 1 : t < 50 ? 2 : t < 68 ? 3 : 4;
      const j = tour ? i : this.station;
      const x = bodyX(t);
      const view =
        this.mode === "Follow"
          ? 10
          : (tour ? 0 : this.preset) ||
            (tour && t < 1.75
              ? 0
              : j === 1
                ? t >= 19 && t < 24
                  ? 11
                  : t % 8 > 5.2
                    ? 2
                    : 1
                : j === 2
                  ? t < 36
                    ? 3
                    : t < 40
                      ? 10
                      : 4
                  : j === 3
                    ? t < 52
                      ? 4
                      : t < 55
                        ? 5
                        : t < 61
                          ? 6
                          : 7
                    : j === 4
                      ? t < 72
                        ? 10
                        : t < 80
                          ? 8
                          : t < 84
                            ? 10
                            : 9
                      : 0);
      const shots = [
        [0, 1, 0, 15.4, 24.5, 31],
        [-10, 2.03, -6, -2.31, 1.83, 6.03],
        [-5.3, 1.21, -6, 2.43, 3.82, 3.64],
        [-7, 1, 0, 3.35, 3.55, 5.07],
        [-1, 1.23, 0, 4.12, 4.19, 6.84],
        [-1.6, 1.62, -5.56, 3.21, 2.55, 4.44],
        [-1.41, 1.85, -2.31, 5.56, 4.21, 6.51],
        [-1.55, 2.14, 0.54, 1.16, 1.35, 2.31],
        [6, 1.43, 0.38, 4, 3.7, 6.24],
        [Math.max(10, x), 1.46, 0.1, 4.26, 2.14, 5.68],
        [x, 1.35, 0, 3.7, 3.87, 7.25],
        [6.24, 1.48, 3.2, 2.54, 1.82, 3.35],
      ];
      const [tx, y, z, dx, dy, dz] = shots[view];
      if (!view) overview(0.4);
      else
        shot(
          this.mode === "Follow" ? i : j,
          tx - bay((this.mode === "Follow" ? i : j) - 1),
          y,
          z,
          dx,
          dy,
          dz,
          39,
        );
    } else if (this.mode === "Follow" || tour) {
      const i = t < 16 ? 1 : t < 49 ? 2 : t < 73 ? 3 : 4;
      if (tour && t < 3) overview(t / 3);
      else if (tour && t > 8 && t < 14)
        shot(1, -0.44, 2, -0.5, 1.4 - 0.24 * (t - 8), 1.8, 3);
      else if (
        tour &&
        ((t >= 29 && t < 49) || (t >= 54 && t < 73) || (t >= 78 && t < 90))
      )
        bayShot(i);
      else
        shot(
          i,
          Math.max(-11.5, Math.min(11.5, route(t))) - bay(i - 1),
          1.32,
          0.35,
          2.48,
          2.32,
          7.33,
          38,
        );
    } else if (this.station) bayShot(this.station);
    else overview(0.4);
    c.position.copy(this.eye);
    this.controls.target.copy(this.target);
    c.lookAt(this.target);
    c.updateProjectionMatrix();
  }
}
