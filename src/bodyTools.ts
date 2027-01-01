import * as T from "three";
import {
  box,
  group,
  bake,
  cyl,
  gold,
  steel,
  dark,
  ink,
  alu,
  sides,
  label,
  tube,
  green,
  red,
  V,
  type Part,
} from "./parts";
import { ease } from "./simulation";
import { bodyX, positionsAt } from "./structurePlan";
export const Y = 0.63;
export function terminal(p: Part, x: number, z: number, id: string) {
  const c = group(p, x, 0, z);
  box(c, steel, 0, 0.88, 0, 0.62, 1.57, 0.38, 0.034);
  box(c, ink, 0, 1.41, 0.201, 0.54, 0.383, 0.035);
  label(c, id, 0, 1.45, 0.224, 0.47, 0.121, "#133746", "#83ffce");
  for (let i = 0; i < 4; i++) {
    box(c, dark, 0, 0.41 + i * 0.054, 0.194, 0.463, 0.02, 0.015);
    cyl(
      c,
      i ? green : red,
      -0.19 + i * 0.124,
      1.08,
      0.217,
      i ? 0.026 : 0.054,
      0.075,
      "z",
    );
  }
  box(c, ink, 0.247, 0.79, 0.22, 0.021, 0.229, 0.061);
}
export function infrastructure(scene: Part) {
  const fixed = group(scene);
  const instances = (
    geometry: T.BufferGeometry,
    color: number,
    coords: number[][],
  ) => {
    const m = new T.InstancedMesh(
      geometry,
      new T.MeshStandardMaterial({ color, roughness: 0.39, metalness: 0.59 }),
      coords.length,
    );
    coords.forEach(([x, y, z], i) =>
      m.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, z)),
    );
    scene.add(m);
  };
  const rollers: number[][] = [],
    bolts: number[][] = [],
    posts: number[][] = [],
    stops: number[][] = [];
  for (const [a, b, y, z] of [
    [-14, 15, 0.39, 0],
    [-14, 9, 0.86, -6],
  ]) {
    for (let x = a; x <= b; x += 0.247) rollers.push([x, y, z]);
    for (const s of sides) {
      box(fixed, dark, (a + b) / 2, y, z + s * 0.907, b - a + 0.2, 0.184, 0.13);
      box(
        fixed,
        gold,
        (a + b) / 2,
        y + 0.054,
        z + s * 0.981,
        b - a,
        0.031,
        0.015,
      );
      for (let x = a; x <= b; x += 1.18) {
        posts.push([x, y - 0.26, z + s * 0.87]);
        bolts.push([x, y + 0.103, z + s * 0.906]);
      }
    }
  }
  instances(
    new T.CylinderGeometry(0.073, 0.073, 1.73, 12).rotateX(Math.PI / 2),
    steel,
    rollers,
  );
  instances(new T.BoxGeometry(0.103, 0.65, 0.103), dark, posts);
  instances(new T.CylinderGeometry(0.031, 0.031, 0.034, 6), alu, bolts);
  const skid = group(scene);
  for (const s of sides) {
    box(skid, dark, 0, 0.512, s * 0.493, 4.38, 0.097, 0.165);
    for (const k of sides) {
      box(skid, gold, k * 0.827, 0.643, s * 0.493, 0.173, 0.19, 0.134);
      cyl(skid, alu, k * 0.827, 0.749, s * 0.493, 0.056, 0.065);
    }
  }
  bake(skid);
  const clamps: { arm: T.Group; pin: T.Group; x: number; s: number }[] = [];
  for (const x of [-7, -1]) {
    box(fixed, ink, x, 0.113, 0, 4.97, 0.22, 3.38, 0.046);
    for (const s of sides)
      for (const k of sides) {
        const px = x + k * 0.706;
        box(fixed, steel, px, 0.45, s * 1.16, 0.24, 0.48, 0.24, 0.023);
        cyl(fixed, ink, px, 0.68, s * 1.16, 0.1, 0.323, "x");
        const arm = group(scene, px, 0.68, s * 1.16),
          pin = group(scene, px, 0, s * 0.614);
        box(arm, gold, 0, 0.091, -s * 0.228, 0.104, 0.101, 0.543, 0.017);
        box(arm, steel, 0, 0.137, -s * 0.442, 0.098, 0.138, 0.096);
        cyl(arm, ink, 0, 0.213, -s * 0.442, 0.051, 0.057);
        cyl(pin, alu, 0, 0.585, 0, 0.052, 0.421);
        cyl(pin, gold, 0, 0.756, 0, 0.092, 0.037);
        bake(pin);
        bake(arm);
        clamps.push({ arm, pin, x, s });
        stops.push([px, 0.601, s * 0.967]);
        box(fixed, green, px, 0.683, s * 1.294, 0.067, 0.036, 0.017);
      }
  }
  instances(new T.BoxGeometry(0.146, 0.28, 0.12), steel, stops);
  for (const [x, id] of [
    [-7, "C   UNDERBODY"],
    [-1, "D   FRAMING"],
    [6, "G   CLOSURES"],
    [11, "H   METROLOGY"],
  ] as const) {
    box(fixed, dark, x, 0.13, 1.681, 2.29, 0.258, 0.09);
    label(fixed, id, x, 0.143, 1.732, 1.84, 0.203, "#ffb100", "#171a1e");
  }
  for (const x of [-7, -1, 6, 11]) {
    for (const s of sides)
      box(fixed, gold, x, 0.006, s * 4.85, 4.85, 0.009, 0.052);
  }
  for (let i = 0; i < 17; i++) {
    box(fixed, steel, -12 + i * 1.55, 0.423, -3.78, 0.052, 0.846, 0.052);
    box(fixed, gold, -12 + i * 1.55, 0.836, -3.78, 1.55, 0.048, 0.046);
  }
  for (const x of [-8.21, -5.79, -3.65, 1.65]) {
    box(
      fixed,
      dark,
      x,
      0.117,
      x < -5 ? -2.32 : x < 0 ? -2 : 2,
      0.996,
      0.229,
      0.962,
    );
  }
  for (const [x, z, id] of [
    [-12, -4.38, "P01   FEED"],
    [4.27, 3, "HEM   02"],
    [9.78, 2.18, "GAP   03"],
  ] as const)
    terminal(fixed, x, z, id);
  bake(fixed);
  skid.name="Body skid";
  return (t: number) => {
    skid.position.x = bodyX(t);
    const state = positionsAt(t);
    for (const { arm, pin, s, x } of clamps) {
      const u = x === -7 ? state.floor : state.frame;
      arm.rotation.x = s * 1.66 * (1 - u);
      pin.position.y = -0.413 * (1 - (x === -7 ? state.floor : state.datum));
    }
  };
}
export function press(scene: Part) {
  const p = group(scene, -10, 0, -6),
    slide = group(scene, -10, 0, -6),
    feed = group(scene, -10, 0, -6);
  box(p, dark, 0, 0.288, 0, 3.45, 0.569, 3.24, 0.047);
  box(p, steel, 0, 0.713, 0, 2.69, 0.363, 2.35, 0.033);
  box(p, ink, 0, 0.951, 0, 2.04, 0.129, 2.06);
  for (const s of sides) {
    for (const k of sides) {
      box(p, 0x31526d, s * 1.382, 2.31, k * 1.29, 0.373, 4.17, 0.374, 0.046);
      cyl(p, alu, s * 1.117, 2.5, k * 1.039, 0.068, 3.09);
      box(p, gold, s * 1.375, 0.796, k * 1.29, 0.398, 0.469, 0.406);
      for (let j = 0; j < 5; j++)
        cyl(p, alu, s * 1.37, 1.268 + j * 0.54, k * 1.48, 0.035, 0.028, "z", 6);
    }
    cyl(p, dark, s * 0.61, 4.25, 0, 0.328, 1.13);
    cyl(slide, alu, s * 0.61, 1.473, 0, 0.201, 2.025);
    tube(p, ink, 0.045, [
      [s * 0.63, 4.63, 0],
      [s * 0.78, 4.93, 0],
      [s * 1.16, 4.72, 0],
      [s * 1.32, 3.45, 0],
    ]);
    box(p, gold, s * 1.407, 1.862, 1.517, 0.116, 1.406, 0.096);
  }
  box(p, 0x31526d, 0, 4.018, 0, 3.31, 0.707, 3.049, 0.067);
  label(p, "P01   /   FORM", 0, 4.03, 1.531, 2.23, 0.42);
  box(slide, gold, 0, 0.589, 0, 2.53, 0.414, 2.21, 0.048);
  box(slide, steel, 0, 0.287, 0, 2.08, 0.25, 2.016);
  // Perimeter shroud encloses the die cavity before the blank changes shape.
  for (const s of sides) {
    box(slide, ink, 0, 0.14, s * 1.028, 2.16, 0.281, 0.07);
    box(slide, ink, 1.062 * s, 0.14, 0, 0.07, 0.281, 2.07);
  }
  label(
    slide,
    "!    DIE   ZONE",
    0,
    0.591,
    1.113,
    1.38,
    0.246,
    "#ffb300",
    "#12161b",
  );
  for (const s of sides) {
    box(feed, steel, -1.862, 1.018, s * 0.489, 2.091, 0.059, 0.068);
    box(feed, gold, -0.884, 1.079, s * 0.489, 0.111, 0.139, 0.149);
  }
  for (let i = 0; i < 18; i++)
    box(p, dark, -1.134 + i * 0.133, 1.32, -1.518, 0.017, 1.52, 0.017);
  for (const y of [0.65, 2.08]) box(p, gold, 0, y, -1.52, 2.56, 0.061, 0.062);
  [p, slide, feed].forEach(bake);
  return (t: number) => {
    const u = t < 24 ? t % 8 : 0;
    slide.position.y =
      2.49 - 1.514 * (ease(u, 2.3, 3.36) - ease(u, 4.05, 5.12));
    feed.position.x = -13.25 + 3.25 * (ease(u, 0, 1.62) - ease(u, 1.65, 2.25));
  };
}
// Transverse vacuum bridge. Telescoping piston follows the carrier between stops.
export function bridge(
  scene: Part,
  x: number,
  z0: number,
  z1: number,
  w: number,
  d: number,
  height: number,
) {
  const rail = group(scene, x),
    head = group(scene, x),
    mast = group(scene, x),
    slide = group(scene, x);
  for (const s of sides) {
    box(
      rail,
      dark,
      (s * w) / 2,
      height,
      (z0 + z1) / 2,
      0.109,
      0.17,
      Math.abs(z1 - z0) + d + 0.62,
    );
    for (const z of [z0, z1])
      cyl(
        rail,
        steel,
        (s * w) / 2,
        (height + 5.32) / 2,
        z,
        0.026,
        5.32 - height,
      );
    box(head, gold, (s * w) / 2, 0.228, 0, 0.065, 0.093, d + 0.152);
    box(head, dark, 0, 0.246, (s * d) / 2, w, 0.069, 0.062);
    for (const k of sides) {
      cyl(head, steel, (s * w) / 2, 0.126, (k * d) / 2, 0.023, 0.209);
      cyl(
        head,
        ink,
        (s * w) / 2,
        0.023,
        (k * d) / 2,
        0.081,
        0.052,
        "y",
        12,
        0.033,
      );
      tube(head, 0x296491, 0.012, [
        [0, 0.28, 0],
        [s * w * 0.37, 0.411, k * d * 0.32],
        [(s * w) / 2, 0.168, (k * d) / 2],
      ]);
    }
  }
  box(head, gold, 0, 0.283, 0, w + 0.094, 0.095, 0.126);
  cyl(mast, alu, 0, 0.5, 0, 0.049, 1);
  box(slide, gold, 0, height - 0.103, 0, w + 0.25, 0.228, 0.362, 0.034);
  cyl(slide, ink, 0, height - 0.294, 0, 0.092, 0.232);
  [rail, head, mast, slide].forEach(bake);
  return (y: number, z: number) => {
    head.position.set(x, y, z);
    mast.position.set(x, y + 0.282, z);
    mast.scale.y = Math.max(0.08, height - y - 0.44);
    slide.position.z = z;
  };
}
export function shuttle(scene: Part, x: number, z: number, width: number) {
  const deck = group(scene, x, 0, z);
  box(deck, dark, 0, 0.365, 0, width, 0.122, 0.586);
  for (const k of sides) {
    box(deck, gold, k * width * 0.402, 0.52, 0, 0.092, 0.209, 0.486);
    for (const s of sides)
      cyl(deck, ink, k * width * 0.402, 0.234, s * 0.231, 0.088, 0.057, "z");
  }
  bake(deck);
  return deck;
}
