import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { bay, ease } from "./simulation";
import { V } from "./parts";
export class Director {
  controls: OrbitControls;
  camera: T.PerspectiveCamera;
  mode: "Tour" | "Orbit" | "Focus" = "Tour";
  station = 0;
  target = V();
  eye = V();
  constructor(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
    this.camera = camera;
    const c = (this.controls = new OrbitControls(camera, canvas));
    c.enablePan = false;
    c.maxPolarAngle = 1.49;
    c.minDistance = 1.25;
    c.maxDistance = 80;
    c.addEventListener("start", () => (this.mode = "Orbit"));
  }
  focus(i: number) {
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
      shot(0, 1.02, 1.07, 0, 9 - u * 4, 10.2, 25.2, 34);
    if (!tour) {
      if (!this.station) overview(0.4);
      else
        shot(
          this.station,
          0,
          1.52,
          0,
          this.station === 3 ? 0.48 : 2.69,
          2.18,
          7.62,
          portrait ? 41 : 37,
        );
    } else if (t < 4) {
      if (portrait) shot(1, 0, 1.87, 0, 2.4 - t * 0.36, 2.4, 6, 41);
      else overview(t / 4);
    } else if (t < 8)
      shot(1, 0, 1.21, 0, -2 + 4 * ease(t, 4, 8), 1.23, 5.56, 39);
    else if (t < 13)
      shot(1, -0.44, 2.12, -0.64, 1.23 - (t - 8) * 0.24, 1.8, 2.69, 36);
    else if (t < 16)
      shot(1, 1.58, 2.51, -1.65, 1.31 - 0.33 * (t - 13), 0.61, 3.94, 36);
    else if (t < 21)
      shot(
        2,
        -0.51 + ease(t, 16, 21),
        1.46,
        0,
        2.54 - 0.23 * (t - 16),
        1.78,
        5.49,
        38,
      );
    else if (t < 26)
      shot(3, 1.32, 1.03, 1.08, -2.56, 0.977, 2.08 - 0.178 * (t - 21), 38);
    else if (t < 30)
      shot(4, 0, 1.504, 0, -2.41 + 0.47 * (t - 26), 1.38, 6.461, 36);
    else if (t < 32)
      shot(
        4,
        6.2 * ease(t, 32, 35),
        1.291,
        0,
        3.98 - 0.49 * (t - 30),
        1.017,
        5.34,
        36,
      );
    else overview(ease(t, 32, 35) - 1);
    c.position.copy(this.eye);
    this.controls.target.copy(this.target);
    c.lookAt(this.target);
    c.updateProjectionMatrix();
  }
}
