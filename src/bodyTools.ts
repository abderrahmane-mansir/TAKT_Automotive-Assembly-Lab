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
  mesh,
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
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b1822";
  ctx.fillRect(0, 0, 512, 360);
  ctx.fillStyle = "#133746";
  ctx.fillRect(14, 14, 484, 72);
  ctx.fillStyle = "#83ffce";
  ctx.font = "bold 46px Bahnschrift, 'DIN Alternate', system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(id, 28, 52);
  const meta: Record<string, [string, string, number[], string]> = {
    TRIM: ["CABIN & GLAZING", "TORQ 48.2 Nm  SEQ OK", [0.88, 0.74, 0.92, 0.68, 0.95], "#45cd91"],
    DIAG: ["END-OF-LINE QC", "OBD PASS   TOE +0.02", [0.94, 0.89, 0.96, 0.91, 0.85], "#59d2fe"],
    W01: ["UNDERBODY CELL", "WELD 9.4 kA  32 PTS", [0.76, 0.84, 0.79, 0.91, 0.82], "#ffb800"],
    W02: ["FRAMING CELL", "GEO LOCK   0.18 mm", [0.82, 0.93, 0.87, 0.78, 0.90], "#45cd91"],
    W03: ["ROOF & RESPOT", "ARC 11.2 kA  28 PTS", [0.91, 0.85, 0.73, 0.94, 0.88], "#ffb800"],
  };
  const [sub, status, bars, accent] = meta[id] ?? [
    "STATION HMI",
    "CYCLE NOMINAL",
    [0.72, 0.86, 0.64, 0.9, 0.77],
    "#45cd91",
  ];
  ctx.fillStyle = "#9cc6d9";
  ctx.font = "600 22px ui-monospace, Consolas, monospace";
  ctx.fillText(sub, 220, 52);
  ctx.fillStyle = accent;
  ctx.font = "bold 24px ui-monospace, Consolas, monospace";
  ctx.fillText(status, 24, 126);
  bars.forEach((v, idx) => {
    const by = 164 + idx * 34;
    ctx.fillStyle = "#172b3a";
    ctx.fillRect(24, by, 464, 20);
    ctx.fillStyle = idx === bars.length - 1 ? accent : "#3898b8";
    ctx.fillRect(24, by, Math.round(464 * v), 20);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  mesh(
    c,
    new T.PlaneGeometry(0.47, 0.33),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
    0,
    1.41,
    0.224,
  );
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
    [-14, -11.53, 0.86, -6],
    [-8.47, 9, 0.86, -6],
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
        if (z === 0) posts.push([x, 0.153, s * 0.87]);
        else box(fixed, dark, x, 0.39, z + s * 0.87, 0.103, 0.78, 0.103);
        bolts.push([x, y + 0.103, z + s * 0.906]);
      }
    }
  }
  instances(
    new T.CylinderGeometry(0.073, 0.073, 1.73, 12).rotateX(Math.PI / 2),
    steel,
    rollers,
  );
  instances(new T.BoxGeometry(0.103, 0.306, 0.103), dark, posts);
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
  // Keep the press controls and the three transverse transfer lanes open.
  const frontGuard = group(scene);
  frontGuard.name = "Press aisle guard";
  for (const [lo, hi] of [
    [-7.85, -4.4],
    [0.45, 2.9],
    [9.6, 12.88],
  ]) {
    for (const x of [lo, (lo + hi) / 2, hi]) {
      box(frontGuard, steel, x, 0.52, -4.76, 0.06, 1.04, 0.06);
      box(frontGuard, dark, x, 0.035, -4.76, 0.16, 0.07, 0.18);
    }
    for (const y of [0.15, 0.56, 1.04])
      box(frontGuard, gold, (lo + hi) / 2, y, -4.76, hi - lo, 0.047, 0.053);
    for (let x = lo + 0.12; x < hi - 0.06; x += 0.12)
      box(frontGuard, ink, x, 0.594, -4.76, 0.012, 0.875, 0.013);
  }
  bake(frontGuard);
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
  skid.name = "Body skid";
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
  for (const s of sides) box(p, steel, s * 1.24, 0.941, 0, 0.44, 0.104, 1.88);
  box(p, ink, 0, 0.951, 0, 2.04, 0.129, 2.06);
  for (const s of sides) {
    for (const k of sides) {
      box(p, 0x31526d, s * 1.382, 2.31, k * 1.29, 0.373, 4.17, 0.374, 0.046);
      cyl(p, alu, s * 1.125, 2.5, k * 1.203, 0.068, 3.09);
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

  // The pusher rides above the remaining stack. Only the toe touches the top blank.
  const rods = sides.map((s) => {
    const z = s * 0.489;
    box(p, dark, -4.85, 0.515, z, 0.215, 1.03, 0.161, 0.012);
    box(p, steel, -4.85, 0.04, z, 0.52, 0.08, 0.433);
    cyl(p, 0x31526d, -4.83, 1.174, z, 0.112, 1.114, "x");
    cyl(p, gold, -4.269, 1.174, z, 0.09, 0.053, "x");
    box(feed, gold, -0.88, 1.132, z, 0.11, 0.157, 0.128, 0.011);
    return cyl(scene, alu, -14, 1.174, -6 + z, 0.041, 1, "x");
  });
  for (let i = 0; i < 18; i++)
    box(p, dark, -1.134 + i * 0.133, 1.32, -1.518, 0.017, 1.52, 0.017);
  for (const y of [0.65, 2.08]) box(p, gold, 0, y, -1.52, 2.56, 0.061, 0.062);
  [p, slide, feed].forEach(bake);
  return (t: number) => {
    const u = t < 24 ? t % 8 : 0;
    slide.position.y =
      2.49 - 1.514 * (ease(u, 2.3, 3.36) - ease(u, 4.05, 5.12));
    const pickup = t >= 8 && t < 16 ? 0.225 : 0;
    feed.position.x =
      -13.25 +
      pickup * ease(u, 0, 0.2) * (1 - ease(u, 1.65, 2.25)) +
      3.25 * (ease(u, 0, 1.62) - ease(u, 1.65, 2.25));
    const end = feed.position.x - 0.92;
    for (const rod of rods) {
      rod.scale.y = end + 14.26;
      rod.position.x = (end - 14.26) / 2;
    }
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
