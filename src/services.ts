import * as T from "three";
import {
  group,
  box,
  cyl,
  steel,
  alu,
  dark,
  ink,
  gold,
  green,
  strip,
  label,
  bake,
  sides,
  type Part,
  finishes,
} from "./parts";
export function serviceBay(parent: Part, center: number, rear: number) {
  const bay = group(parent, center, 0, rear),
    detail = group(bay);
  // Modular overhead service duct, cable ladder, extractors and feeder bays.
  const cube = new T.BoxGeometry(),
    m = new T.Matrix4();
  function repeat(
    n: number,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    step: number,
  ) {
    const batch = new T.InstancedMesh(cube, mat, n);
    for (let i = 0; i < n; i++)
      batch.setMatrixAt(
        i,
        m.makeScale(w, h, d).setPosition(x + step * i, y, z),
      );
    batch.receiveShadow = true;
    if (mat === finishes.structure)
      batch.name = center ? "Finishing mesh" : "Press guard mesh";
    bay.add(batch);
  }
  repeat(63, finishes.machined, -15.5, 3.85, 0.94, 0.038, 0.05, 0.55, 0.5);
  repeat(9, finishes.brushed, -15, 4.62, 0.65, 0.083, 0.72, 0.79, 3.75);
  for (const s of sides) {
    box(detail, steel, 0, 3.88, 0.94 + s * 0.268, 31.2, 0.12, 0.034);
    cyl(
      detail,
      s === 1 ? alu : 0x255b70,
      0,
      3.51 + s * 0.13,
      0.57,
      0.087,
      31,
      "x",
    );
  }
  box(detail, 0x536371, 0, 4.62, 0.65, 31, 0.655, 0.74, 0.054);
  for (const x of [-13, -5, 3, 11]) {
    box(detail, dark, x, 2.21, 0.55, 2.83, 2.08, 0.61, 0.046);
    box(detail, steel, x, 2.36, 0.91, 2.57, 1.3, 0.085);
    for (let i = 0; i < 11; i++)
      box(detail, ink, x, 1.83 + i * 0.109, 0.97, 2.43, 0.042, 0.059);
    box(detail, strip, x, 3.26, 1, 2.72, 0.048, 0.043);
    box(detail, 0x42505c, x + 2, 1.03, 1, 1.03, 2.06, 0.76, 0.042);
    for (const s of sides) {
      box(detail, alu, x + 2 + s * 0.24, 1.075, 1.39, 0.465, 1.91, 0.033);
      box(detail, ink, x + 2 + s * 0.079, 1.05, 1.44, 0.041, 0.295, 0.056);
    }
    box(detail, green, x + 2, 1.69, 1.43, 0.16, 0.044, 0.015);
  }
  const rackZ = center ? 2.16 : 1.8;
  for (const x of center ? [-9, 0, 8] : [-13.8, 0, 8]) {
    for (const s of sides)
      for (const k of sides)
        box(
          detail,
          steel,
          x + s * 1.07,
          1.21,
          rackZ + k * 0.46,
          0.069,
          2.42,
          0.069,
        );
    for (let j = 0; j < 3; j++) {
      box(detail, gold, x, 0.28 + j * 0.84, rackZ, 2.2, 0.09, 0.98);
      for (let i = -1; i <= 1; i++) {
        box(
          detail,
          0x23496c,
          x + 0.655 * i,
          0.54 + j * 0.84,
          rackZ,
          0.61,
          0.43,
          0.85,
          0.04,
        );
        box(
          detail,
          alu,
          x + 0.655 * i,
          0.585 + j * 0.84,
          rackZ + 0.432,
          0.216,
          0.093,
          0.02,
        );
      }
    }
  }
  if (!center) detail.position.z = -0.46;
  bake(detail);
  const fence = group(bay),
    fenceZ = center ? 3.35 : 1.99;
  fence.name = center ? "Finishing guard" : "Press rear guard";
  for (const x of center === 0 ? [-6, 5, 12] : [-14, -6, 5, 13]) {
    repeat(33, finishes.structure, x, 0.86, fenceZ, 0.012, 1.5, 0.016, 0.07);
    for (let i = 0; i < 12; i++)
      box(fence, ink, x + 1.12, 0.173 + i * 0.12, fenceZ, 2.28, 0.014, 0.015);
    for (const s of [0, 2.24])
      box(fence, gold, x + s, 0.84, fenceZ, 0.059, 1.68, 0.055);
  }
  bake(fence);
}
