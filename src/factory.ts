import { finishes } from "./parts";
import { pbr } from "./surfaces";
import * as T from "three";
import {
  group,
  mesh,
  box,
  cyl,
  quality,
  strip,
  gold,
  steel,
  ink,
  dark,
  alu,
  bake,
  label,
  tube,
  green,
  sides,
  type Part,
} from "./parts";
export const departments = [
  { id: "01", title: "FORMING", x: -11, z: -7 },
  { id: "02", title: "TREATMENT", x: -3.5, z: -7 },
  { id: "03", title: "DOOR LINE", x: 5, z: -7 },
  { id: "04", title: "POWERTRAIN", x: -8, z: 6.5 },
  { id: "05", title: "WHEEL PREP", x: 3, z: 6.5 },
  { id: "06", title: "SERVICE", x: 13.9, z: -6 },
];
export type ProductionDepartment = (typeof departments)[number];
export const layout = { width: 34, depth: 21, height: 6.3, departments };
function cabinet(p: Part, x: number, z: number) {
  box(p, steel, x, 0.76, z, 0.84, 1.52, 0.48);
  box(p, ink, x, 1.04, z + 0.255, 0.63, 0.45, 0.038);
  box(p, green, x - 0.09, 1.13, z + 0.277, 0.34, 0.021, 0.012);
  for (let j = 0; j < 6; j++)
    box(p, dark, x, 0.19 + j * 0.048, z + 0.247, 0.59, 0.019, 0.02);
  cyl(p, gold, x + 0.19, 0.655, z + 0.28, 0.067, 0.06, "z");
}
function guard(p: Part, x: number, z: number, length: number) {
  for (let j = 0; j <= 4; j++)
    box(p, gold, x + (length * j) / 4, 0.695, z, 0.059, 1.39, 0.059);
  for (const h of [0.13, 1.34])
    box(p, gold, x + length / 2, h, z, length, 0.044, 0.046);
  for (let i = 1; i < length * 8; i++)
    box(p, dark, x + i / 8, 0.73, z, 0.012, 1.18, 0.012);
  for (let i = 1; i < 9; i++)
    box(p, dark, x + length / 2, 0.13 + i * 0.135, z, length, 0.012, 0.012);
}
function conveyor(p: Part, length: number) {
  for (const k of sides) {
    box(p, dark, 0, 0.58, k * 0.55, length, 0.192, 0.124);
    box(p, alu, 0, 0.69, k * 0.55, length, 0.027, 0.123);
    for (let j = -length / 2 + 0.15; j < length / 2; j += 1.25)
      box(p, steel, j, 0.293, k * 0.55, 0.102, 0.59, 0.101);
  }
  for (let x = -length / 2 + 0.1; x < length / 2; x += 0.244)
    cyl(p, steel, x, 0.645, 0, 0.077, 1.02, "z", 10);
}
function department(parent: Part, d: ProductionDepartment) {
  const p = group(parent, d.x, 0, d.z),
    detail = group(p),
    base = group(p);
  const rear = d.z < 0;
  box(base, 0x353e48, 0, 0.026, 0, 6.9, 0.05, 3.81);
  for (const s of sides)
    box(base, gold, 0, 0.057, s * 1.84, 6.79, 0.009, 0.042);
  cabinet(detail, 2.83, -1.18);
  label(
    base,
    d.id + "  " + d.title,
    0,
    0.34,
    1.792,
    2.03,
    0.424,
    "#11171e",
    "#ffbf18",
  );
  box(base, dark, 0, 0.323, 1.741, 2.09, 0.59, 0.085);
  if (d.id === "06") {
    for (const s of sides) {
      box(base, steel, s * 1.41, 1.6, 0, 0.24, 3.2, 0.33);
      box(base, gold, s * 0.91, 0.54, 0, 1.04, 0.19, 0.207);
      box(base, ink, s * 1.41, 0.13, 0, 0.621, 0.26, 0.874);
    }
    box(base, dark, 0, 3.17, 0, 3.21, 0.211, 0.36);
  } else {
    conveyor(base, 6.47);
    if (d.id === "01") {
      for (const s of sides)
        for (const k of sides)
          box(base, steel, s * 1.52, 1.77, k * 0.881, 0.28, 3.54, 0.254);
      box(base, dark, 0, 3.44, 0, 3.59, 0.74, 2.23);
      box(base, gold, 0, 2.53, 0, 2.89, 0.52, 1.996);
      for (const k of sides) cyl(base, steel, k * 0.86, 2.98, 0, 0.241, 0.56);
      guard(detail, -3.29, 1.48, 6.52);
    } else if (d.id === "02") {
      for (const k of sides) {
        box(base, steel, k * 3.19, 1.63, 0, 0.154, 3.26, 2.95);
        box(base, dark, 0, 3.24, k * 1.43, 6.51, 0.18, 0.175);
        box(base, strip, 0, 3.13, k * 1.43, 6.18, 0.025, 0.066);
      }
      box(base, 0x374955, 0, 1.14, 1.42, 6.47, 2.28, 0.09);
      box(base, steel, 0, 2.98, -1.37, 6.41, 0.641, 0.53);
      for (const x of [-2, 0, 2]) cyl(base, dark, x, 3.59, -1.35, 0.33, 0.7);
    } else if (d.id === "03") {
      for (let i = -2; i < 3; i++) {
        const f = group(base, i * 1.08, 0, 0);
        box(f, steel, 0, 1.22, 0, 0.079, 1.022, 1.58);
        box(f, 0x426384, 0, 1.224, 0, 0.114, 0.829, 1.511, 0.052);
        for (const k of sides)
          box(f, alu, 0, 1.993, k * 0.662, 0.081, 0.641, 0.066).rotation.x =
            -k * 0.24;
        box(f, alu, 0, 2.288, 0, 0.081, 0.067, 1.218);
      }
    } else if (d.id === "04") {
      for (const x of [-2, 0, 2]) {
        box(base, dark, x, 1.026, 0, 0.926, 0.581, 0.812, 0.08);
        box(base, alu, x, 1.359, 0, 0.826, 0.128, 0.672, 0.046);
        cyl(base, steel, x + 0.576, 1.01, 0, 0.238, 0.433, "x");
        for (let j = 0; j < 4; j++)
          cyl(
            detail,
            ink,
            x - 0.272 + j * 0.181,
            1.307,
            0.372,
            0.052,
            0.411,
            "z",
            10,
          );
      }
    } else
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.791;
        cyl(base, ink, x, 1.071, 0, 0.339, 0.24, "z");
        cyl(base, steel, x, 1.071, 0.129, 0.204, 0.038, "z");
        cyl(detail, dark, x, 1.071, 0.151, 0.153, 0.014, "z");
      }
  }
  if (rear && d.id !== "06") {
    box(base, dark, 0, 3.981, 0, 7.46, 0.211, 0.17);
    for (const k of sides) box(base, steel, k * 3.28, 2, -1.53, 0.12, 4, 0.12);
    box(base, steel, 0, 4, -0.75, 0.153, 0.14, 1.62);
    for (const k of sides)
      box(base, gold, k * 1.2, 3.837, 0, 0.483, 0.186, 0.263);
  }
  bake(base);
  bake(detail);
  return { p, detail };
}
export function warehouse(parent: Part, config = layout, structural = false) {
  const { width: w, depth: d, height: h } = config;
  const root = group(parent),
    floor = group(root),
    services = group(root),
    roof = group(root);
  box(floor, finishes.concrete, 0, -0.073, 0, w, 0.14, d);
  for (let i = -15; i <= 15; i += 3)
    box(floor, ink, i, -0.001, 0, 0.014, 0.005, d);
  for (let i = -9; i <= 9; i += 3)
    box(floor, ink, 0, -0.001, i, w, 0.005, 0.016);
  for (const k of sides) {
    box(
      floor,
      pbr("PaintedConcrete", 0x3f7574),
      0,
      -0.002,
      k * 4,
      w - 0.2,
      0.006,
      1.05,
    );
    for (const z of [3.44, 4.55])
      box(floor, gold, 0, 0.005, k * z, w - 0.15, 0.006, 0.044);
    for (let j = -15; j <= 15; j += 5)
      for (const s of sides)
        box(
          floor,
          alu,
          j,
          0.007,
          k * 4 + s * 0.087,
          0.32,
          0.005,
          0.044,
        ).rotation.y = s * 0.59;
    for (let j = 0; j < 10; j++)
      box(floor, alu, k * 12.98, 0.009, -3.49 + j * 0.781, 0.859, 0.009, 0.291);
  }
  for (let j = -15; j < 16; j += 5) {
    box(floor, steel, j, 0.192, -9.52, 0.721, 0.384, 0.713);
    box(floor, dark, j, h / 2, -9.52, 0.279, h, 0.282);
    box(floor, gold, j, 0.734, -9.52, 0.292, 1.462, 0.291);
    box(services, steel, j, 5.74, -8.477, 0.147, 0.179, 2.113);
  }
  const back = group(root, 0, 0, -d / 2),
    left = group(root, -w / 2, 0, 0);
  left.rotation.y = Math.PI / 2;
  for (const [p, length] of [
    [back, w],
    [left, d],
  ] as const) {
    box(p, 0x202831, 0, h / 2, 0, length, h, 0.166);
    for (let j = -length / 2 + 0.55; j < length / 2 - 0.44; j += 1.2) {
      box(p, 0x506374, j, 4.218, 0.111, 1.11, 1.69, 0.058);
      box(p, 0x8195a2, j, 4.747, 0.155, 1.06, 0.489, 0.036);
      box(p, steel, j, 5.064, 0.155, 1.19, 0.051, 0.053);
      box(p, 0x303844, j, 1.584, 0.097, 0.029, 3.144, 0.036);
    }
    for (const y of [3.35, 5.137, h])
      box(p, dark, 0, y, 0.089, length, 0.161, 0.15);
    bake(p);
  }
  // Elevated trolley tracks connect the rear carriers and mechanical feeder to the line.
  if (!structural)
    for (const x of [-9.5, 4.41]) {
      const end = x < 0 ? 5.3 : -3.19;
      for (const z of [-7.33, end]) {
        for (const k of sides)
          box(services, dark, x + k * 1.44, 2.42, z, 0.093, 4.84, 0.102);
        box(services, steel, x, 4.79, z, 3.05, 0.138, 0.182);
      }
      box(services, dark, x, 4.88, (end - 7.33) / 2, 0.202, 0.162, end + 7.33);
      box(services, gold, x, 4.795, (end - 7.33) / 2, 0.216, 0.021, end + 7.33);
    }
  for (let j = -15; j < 15; j++) {
    box(services, steel, j + 0.5, 5.79, -9.51, 0.078, 1.244, 0.077).rotation.z =
      j % 2 ? 0.96 : -0.96;
  }
  for (const y of [5.426, 6.157])
    box(services, steel, 0, y, -9.51, 30, 0.086, 0.112);
  for (const z of [-8.56, -5.18]) {
    box(services, steel, 0, 5.51, z, 31, 0.349, 0.41);
    for (let j = -15; j <= 15; j += 2.5)
      box(services, dark, j, 5.51, z, 0.059, 0.604, 0.569);
    box(services, ink, 0, 4.934, z, 31, 0.065, 0.391);
    box(services, strip, 0, 4.893, z, 30, 0.028, 0.091);
  }
  for (const k of sides) {
    tube(services, steel, 0.156, [
      [k * 14.8, 5.5, -8.54],
      [k * 15.7, 5.5, -8.54],
      [k * 16, 5, -8.54],
      [k * 16, 1.31, -8.54],
    ]);
    const rack = group(floor, k * 14.65, 0, structural ? 6 : 1);
    for (const a of sides)
      for (const b of sides)
        box(rack, steel, a * 1.013, 1.27, b * 0.487, 0.098, 2.54, 0.101);
    for (const y of [0.1, 1.18, 2.31]) {
      box(rack, gold, 0, y, 0, 2.18, 0.098, 1.083);
      for (const x of [-0.62, 0, 0.62])
        box(rack, 0x405667, x, y + 0.248, 0, 0.529, 0.406, 0.831);
    }
    const cart = group(floor, k * 10.95, 0, 6.468);
    box(cart, 0x913b29, 0, 0.53, 0, 1.064, 0.771, 0.603);
    box(cart, steel, 0, 0.938, 0, 1.126, 0.066, 0.656);
    for (let i = 0; i < 5; i++)
      box(cart, ink, 0, 0.242 + i * 0.13, 0.305, 0.969, 0.033, 0.026);
    for (const a of sides)
      for (const b of sides)
        cyl(cart, ink, a * 0.451, 0.106, b * 0.25, 0.106, 0.091, "z", 12);
  }
  for (const x of [-14, -7, 0, 7, 14]) {
    const truss = group(roof, x, h, 0);
    for (const y of [0, -0.61]) box(truss, steel, 0, y, 0, 0.143, 0.117, d);
    for (let i = -10; i <= 10; i++)
      box(truss, dark, 0, -0.3, i, 0.086, 1.166, 0.086).rotation.x =
        i % 2 ? 0.999 : -0.999;
    box(roof, strip, x, h - 0.76, 0, 0.139, 0.063, d - 0.57);
  }
  box(
    roof,
    new T.MeshStandardMaterial({
      color: 0x313b46,
      roughness: 0.87,
      metalness: 0.18,
    }),
    0,
    h + 0.164,
    0,
    w,
    0.17,
    d,
  );
  for (let x = -w / 2 + 0.32; x < w / 2; x += 0.63)
    box(roof, dark, x, h + 0.27, 0, 0.047, 0.056, d);
  for (const k of sides) {
    box(roof, ink, 0, h + 0.272, k * d * 0.5, w, 0.189, 0.144);
    box(roof, steel, k * w * 0.5, h + 0.277, 0, 0.124, 0.236, d);
    for (const x of [-10, 0, 10]) {
      const z = k * 4.98;
      box(roof, ink, x, h + 0.354, z, 7.49, 0.189, 1.79);
      for (let i = -3; i <= 3; i++)
        box(roof, 0x456581, x + i * 1.035, h + 0.484, z, 0.986, 0.096, 1.617);
    }
  }
  for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
    box(roof, dark, x, h + 0.391, 0, 2.066, 0.22, 1.593);
    box(roof, steel, x, h + 0.699, 0, 1.87, 0.476, 1.43);
    for (const k of sides) {
      cyl(roof, ink, x + k * 0.455, h + 0.969, 0, 0.369, 0.073);
      cyl(roof, dark, x + k * 0.455, h + 1.013, 0, 0.303, 0.026);
      for (let j = -2; j <= 2; j++)
        box(
          roof,
          steel,
          x + k * 0.455 + j * 0.105,
          h + 1.04,
          0,
          0.017,
          0.019,
          0.491,
        );
    }
  }
  if (!structural) {
    // Service catwalk and railings behind the segregated process cells.
    box(services, steel, -6, 1.345, -9.224, 15, 0.119, 1.164);
    for (let i = -13; i < 2; i++)
      box(services, gold, i, 1.931, -8.67, 0.053, 1.132, 0.051);
    box(services, gold, -6, 2.46, -8.67, 15, 0.06, 0.06);
    for (let j = 0; j < 7; j++)
      box(
        services,
        steel,
        1.596 + j * 0.259,
        1.287 - j * 0.184,
        -9.21,
        0.27,
        0.072,
        1.036,
      );
    guard(floor, -12, -3.057, 5.57);
    guard(floor, 0.28, -3.057, 5.65);
    const transfer = group(floor, 13.86, 0, -2.48);
    transfer.rotation.y = Math.PI / 2;
    conveyor(transfer, 4.36);
  }
  [floor, services, roof].forEach(bake);
  const cells = structural
    ? []
    : config.departments.map((d) => department(root, d));
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    bounds = new T.Sphere(new T.Vector3(), 4.8);
  return {
    root,
    roof,
    back,
    left,
    cells,
    update(camera: T.Camera, showRoof: boolean) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      const v = camera.position;
      back.visible = v.z > -d / 2;
      left.visible = v.x > -w / 2;
      roof.visible = showRoof;
      services.visible = v.y < 5.3 || v.z > -4;
      for (const { p, detail } of cells) {
        bounds.center.copy(p.position);
        bounds.center.y = 2;
        p.visible = frustum.intersectsSphere(bounds);
        const distance = v.distanceTo(p.position);
        detail.visible = quality > 0 && distance < 32;
      }
    },
  };
}
