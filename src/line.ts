import * as T from "three";
import {
  group,
  box,
  cyl,
  bake,
  quality,
  alu,
  steel,
  ink,
  dark,
  gold,
  sides,
  tube,
  strip,
  label,
  green,
  red,
  type Part,
} from "./parts";
import { bay, ease, Cycle } from "./simulation";
import { robot } from "./robot";
import { vehicle } from "./vehicle";
export function machinery(scene: Part, debug: boolean) {
  const fixtures = group(scene, bay(0)),
    trays = group(scene, bay(2));
  const arms: ((t: number) => void)[] = [];
  const rollerGeo = new T.CylinderGeometry(
    0.067,
    0.067,
    0.234,
    quality ? 12 : 8,
  ).rotateX(Math.PI / 2);
  const rollers = new T.InstancedMesh(
    rollerGeo,
    new T.MeshStandardMaterial({
      color: alu,
      metalness: 0.81,
      roughness: 0.26,
    }),
    160,
  );
  scene.add(rollers);
  for (let j = 0; j < 160; j++)
    rollers.setMatrixAt(
      j,
      new T.Matrix4().makeTranslation(
        ((j % 80) - 39.5) * 0.309,
        0.38,
        j < 80 ? 0.52 : -0.52,
      ),
    );
  const fault = new T.Mesh(new T.TorusGeometry(0.24, 0.014, 6, 36), red);
  fault.position.set(bay(3) + 1.325, 0.917, 0.946);
  scene.add(fault);
  const scan = group(scene, bay(3));
  const cyan = new T.MeshBasicMaterial({ color: 0x76edff, toneMapped: false });
  for (const s of sides) {
    box(scan, dark, 0, 1.595, s * 1.39, 0.279, 2.759, 0.211, 0.034);
    box(scan, steel, 0, 1.622, s * 1.507, 0.157, 2.49, 0.042);
    box(scan, cyan, 0, 1.66, s * 1.271, 0.151, 2.371, 0.036);
    box(scan, ink, 0, 0.361, s * 1.378, 0.581, 0.236, 0.286, 0.041);
    for (const h of [0.97, 1.69, 2.42]) {
      box(scan, ink, 0, h, s * 1.241, 0.212, 0.154, 0.174, 0.023);
      cyl(scan, cyan, 0, h, s * 1.137, 0.043, 0.04, "z");
    }
  }
  box(scan, dark, 0, 2.971, 0, 0.34, 0.257, 3.169, 0.052);
  box(scan, cyan, 0, 2.824, 0, 0.155, 0.052, 2.64);
  box(
    scan,
    new T.MeshBasicMaterial({
      color: 0x68eaff,
      opacity: 0.12,
      transparent: true,
      depthWrite: false,
    }),
    0,
    1.63,
    0,
    0.01,
    2.4,
    2.55,
  );
  bake(scan);
  const signal = new T.MeshBasicMaterial({
    color: 0x35e6a1,
    toneMapped: false,
  });
  for (let i = 0; i < 4; i++) {
    const x = bay(i),
      p = group(scene, x);
    box(p, ink, 0, 0.13, 0, 6.17, 0.18, 5.89, 0.047);
    box(p, ink, 0, 0.12, 2.937, 6.105, 0.086, 0.04);
    box(p, strip, 0, 0.135, 2.961, 5.91, 0.014, 0.012);
    label(
      p,
      ["01   BODY", "02   PAINT", "03   FIT", "04   QC"][i],
      0,
      0.284,
      2.953,
      1.021,
      0.264,
      "#ffb800",
      "#121418",
    );
    for (let j = -8; j <= 8; j++) {
      box(p, steel, j * 0.355, 0.277, 0, 0.073, 0.103, 1.627);
      if (j % 2 === 0) box(p, ink, j * 0.355, 0.01, 2.58, 0.219, 0.106, 0.58);
      if (Math.abs(j) < 5)
        box(p, gold, j * 0.155, 0.224, 2.43, 0.076, 0.009, 0.372).rotation.y =
          -0.44;
      if (quality === 2)
        for (const s of sides)
          cyl(p, alu, j * 0.355, 0.228, s * 1.13, 0.025, 0.016, "y", 6);
    }
    for (const s of sides) {
      box(p, steel, 0, 0.341, s * 0.707, 6.2, 0.207, 0.081);
      box(p, ink, 0, 0.343, s * 0.36, 6.2, 0.13, 0.075);
      box(p, gold, 0, 0.224, s * 2.814, 6.12, 0.007, 0.039);
      box(p, gold, 0, 0.002, s * 3.324, 6.12, 0.004, 0.047);
      box(p, alu, 0, 0.447, s * 0.716, 6.176, 0.029, 0.091);
      box(p, dark, 0, 0.256, s * 1.369, 6.197, 0.084, 0.179);
      box(p, steel, 0, 0.304, s * 1.369, 6.16, 0.023, 0.074);
      box(p, ink, 0, 0.26, s * 1.699, 6.17, 0.068, 0.156);
      tube(p, ink, 0.023, [
        [-2.99, 0.31, s * 1.68],
        [0, 0.31, s * 1.68],
        [2.66, 0.31, s * 1.68],
        [2.87, 0.31, s * 1.54],
      ]);
      cyl(p, dark, s * 2.59, 0.411, 0.919, 0.144, 0.434, "x");
      cyl(p, steel, s * 2.59, 0.411, 0.919, 0.145, 0.074, "x");
      box(p, gold, s * 2.289, 0.411, 0.919, 0.168, 0.255, 0.213, 0.032);
      box(p, steel, s * 2.915, 0.675, -2.749, 0.074, 0.918, 0.074);
      box(p, gold, 0, 1.08, -2.749, 5.912, 0.057, 0.06);
      box(p, gold, 0, 0.692, -2.749, 5.912, 0.043, 0.043);
      if (i === 0)
        for (const k of sides) {
          box(fixtures, dark, s * 1.78, 0.415, k * 1.081, 0.192, 0.361, 0.174);
          box(fixtures, gold, s * 1.78, 0.651, k * 1.081, 0.089, 0.189, 0.114);
          box(fixtures, steel, s * 1.78, 0.765, k * 0.907, 0.081, 0.078, 0.411);
        }
      if (i === 1) {
        box(p, dark, s * 2.939, 1.998, -1.56, 0.151, 3.561, 0.165);
        box(p, steel, s * 2.939, 3.729, -0.64, 0.164, 0.129, 2.14);
        box(p, strip, s * 2.824, 2.02, -1.493, 0.063, 3.175, 0.039);
        box(p, strip, 0, 3.712, s * 0.69 - 0.55, 5.86, 0.047, 0.082);
        box(p, dark, 0, 3.796, s * 0.69 - 0.55, 6.009, 0.121, 0.137);
        box(
          p,
          new T.MeshStandardMaterial({
            color: 0x598499,
            transparent: true,
            opacity: 0.13,
            depthWrite: false,
          }),
          s * 2.937,
          2,
          -2.209,
          0.029,
          3.4,
          1.216,
        );
      }
      if (i === 2) {
        for (const k of sides) {
          box(trays, steel, s * 1.325, 0.552, k * 1.594, 0.52, 0.061, 0.219);
          box(trays, dark, s * 1.325, 0.374, k * 1.594, 0.187, 0.316, 0.119);
        }
        for (const k of sides) {
          box(
            p,
            steel,
            s * 0.594,
            0.771,
            -2.524 + k * 0.196,
            0.048,
            1.103,
            0.049,
          );
          box(p, steel, 0, 0.505, -2.514 + k * 0.197, 1.239, 0.044, 0.042);
          cyl(p, ink, s * 0.316, 0.829, -2.521, 0.301, 0.199, "z");
          cyl(p, steel, s * 0.316, 0.829, -2.521, 0.189, 0.204, "z");
        }
        for (const k of sides)
          arms.push(
            robot(
              scene,
              {
                x: x + s * 2.61,
                z: k * 2.28,
                tool: "grip",
                side: s,
                id: "G " + (k + 3) + (s + 3),
                upper: 1.35,
                fore: 1.33,
                radius: 0.273,
              },
              debug,
            ),
          );
      } else if (i !== 3 || s < 0)
        arms.push(
          robot(
            scene,
            {
              x: x + s * 1.97,
              z: -1.94,
              upper: i === 1 ? 1.74 : 1.62,
              fore: i === 1 ? 1.73 : 1.57,
              tool: i === 0 ? "weld" : i === 1 ? "paint" : "inspect",
              side: s,
              id: ["W", "P", "", "Q"][i] + " 0" + (s < 0 ? 1 : 2),
            },
            debug,
          ),
        );
    }
    const cab = i === 2 ? 1.295 : 0;
    box(p, steel, cab, 0.904, -2.238, 0.833, 1.348, 0.525, 0.033);
    box(p, dark, cab, 1.131, -1.963, 0.614, 0.451, 0.036);
    box(p, strip, cab, 1.222, -1.939, 0.441, 0.022, 0.014);
    for (let j = 0; j < 7; j++)
      box(p, ink, cab, 0.36 + j * 0.044, -1.969, 0.54, 0.019, 0.017);
    box(p, gold, cab + 0.19, 0.764, -1.941, 0.154, 0.158, 0.079);
    cyl(p, red, cab + 0.19, 0.764, -1.87, 0.048, 0.079, "z");
    cyl(p, ink, cab, 1.806, -2.235, 0.026, 0.457);
    for (let j = 0; j < 3; j++)
      cyl(
        p,
        j ? (j === 1 ? 0xaa5900 : 0x8b2020) : i === 3 ? signal : green,
        cab,
        2.038 + j * 0.112,
        -2.235,
        0.068,
        0.096,
      );
    bake(p);
  }
  bake(fixtures);
  bake(trays);
  return (cycle: Cycle) => {
    const t = cycle.time;
    fixtures.position.y = -0.52 * (1 - ease(t, 1, 4) + ease(t, 14, 16));
    trays.position.y = -0.363 * (1 - ease(t, 15.46, 16.92) + ease(t, 19, 20));
    arms.forEach((f) => f(t));
    scan.position.x =
      bay(3) - 2.407 + 4.814 * (ease(t, 25, 29) - ease(t, 29.1, 30.66));
    fault.visible = cycle.locked;
    signal.color.set(cycle.locked ? 0xff4545 : 0x35e6a1);
  };
}
export function carriers(scene: Part) {
  const cars = [-1, 0, 1, 2, 3].map((i) => vehicle(scene, i));
  return (t: number, color: number) => {
    const travel = ease(t, 32, 35);
    cars.forEach((f) => f(t, travel, color));
  };
}
