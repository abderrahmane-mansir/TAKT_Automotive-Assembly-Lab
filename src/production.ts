import { marriage, bodyLift } from "./marriage";
import { pbr } from "./surfaces";
import { serviceBay } from "./services";
import { finishes } from "./parts";
import * as T from "three";
import {
  box,
  group,
  cyl,
  steel,
  ink,
  dark,
  alu,
  gold,
  strip,
  green,
  V,
  bake,
  label,
  mesh,
  standard,
  sides,
  type Part,
} from "./parts";
import { worker } from "./worker";
import { terminal } from "./bodyTools";
import { ease as e } from "./simulation";
import { coating } from "./finish";
import { fitment } from "./fitment";
import type { Car } from "./vehicle";
import type { shop } from "./shop";

export function pathX(t: number) {
  return (
    13 +
    7 * e(t, 98, 102) +
    7 * e(t, 109, 113) +
    7 * e(t, 141, 144) +
    7 * e(t, 168, 172) +
    7 * e(t, 185, 191)
  );
}
export function operation(t: number) {
  return t < 98
    ? "Surface cleaning"
    : t < 102
      ? "Pretreatment"
      : t < 107
        ? "Electrocoat"
        : t < 109
          ? "Drainage"
          : t < 114
            ? "Curing"
            : t < 123
              ? "Primer"
              : t < 131
                ? "Base colour"
                : t < 139
                  ? "Clearcoat"
                  : t < 141
                    ? "Finish inspection"
                    : t < 146
                      ? "Door removal"
                      : t < 152
                        ? "Interior trim"
                        : t < 153.5
                          ? "Lighting and fascia"
                          : t < 157.75
                            ? "Powertrain marriage"
                            : t < 159
                              ? "Gear selector and wheels"
                              : t < 160.6
                                ? "Glazing and wheels"
                                : t < 164
                                  ? "Wheel installation"
                                  : t < 168
                                    ? "Closure fit"
                                    : t < 175
                                      ? "Lighting and diagnostics"
                                      : t < 178
                                        ? "Brake and alignment"
                                        : t < 181
                                          ? "Hinge inspection"
                                          : t < 185
                                            ? "Water test"
                                            : "Dispatch";
}
const span = (t: number, a: number, b: number, c: number, d: number) =>
  e(t, a, b) - e(t, c, d);
import { walkway } from "./walkway";
export function production(
  scene: Part,
  cell: ReturnType<typeof shop>,
  ref: Car,
) {
  const { body, doors, metal, parts } = cell;
  cell.update(96);
  const skid = scene.getObjectByName("Body skid")!;
  scene.add(body, skid);
  const hall = group(scene),
    fixed = group(hall);

  // The near wall peels away for the external overview.
  const nearWall = group(hall, 34, 0, 8.88);
  nearWall.rotation.y = Math.PI;
  const shutter = pbr("GalvanizedSteel", 0x63717b);
  box(nearWall, 0x303943, 0, 3, 0, 36, 6, 0.16);
  for (let i = -17; i <= 17; i++) {
    box(nearWall, steel, i, 2.14, 0.1, 0.033, 4.28, 0.057);
    box(nearWall, 0x7691a0, i + 0.5, 4.84, 0.12, 0.95, 1.07, 0.055);
    if (i % 4 === 0) {
      box(nearWall, steel, i, 2.96, 0.24, 0.24, 5.92, 0.204);
      box(nearWall, gold, i, 0.647, 0.24, 0.268, 1.294, 0.251);
      box(nearWall, strip, i + 1.75, 3.862, 0.18, 2.82, 0.091, 0.045);
    }
  }
  for (const x of [-10, 2, 14]) {
    box(nearWall, ink, x, 1.728, 0.147, 3.43, 3.456, 0.115);
    for (let j = 0; j < 24; j++)
      box(nearWall, shutter, x, 0.071 + j * 0.142, 0.217, 3.2, 0.135, 0.052);
    for (const k of sides) {
      box(nearWall, dark, x + k * 1.656, 1.716, 0.259, 0.141, 3.432, 0.16);
      cyl(nearWall, gold, x + k * 1.52, 0.411, 0.619, 0.071, 0.822);
    }
    box(nearWall, steel, x, 3.55, 0.21, 3.49, 0.238, 0.373, 0.034);
  }
  bake(nearWall);
  for (const k of sides) {
    box(
      fixed,
      pbr("IndustrialEpoxy", 0x385655),
      34,
      0.002,
      k * 5.873,
      36,
      0.005,
      1.251,
    );
    box(fixed, 0xe3d4a0, 34, 0.006, k * 6.52, 36, 0.008, 0.04);
    box(
      fixed,
      pbr("PerforatedMetal", 0x222932),
      23.5,
      0.007,
      k * 3.03,
      13,
      0.012,
      0.261,
    );
    for (let i = 0; i < 18; i++) {
      box(fixed, steel, 17 + i * 0.748, 0.014, k * 3.03, 0.019, 0.008, 0.269);
      if (i % 2 === 0)
        box(fixed, alu, 17 + i * 2, 0.008, k * 5.887, 0.58, 0.007, 0.045);
    }
  }
  for (let x = 18; x < 52; x += 4) {
    box(fixed, steel, x, 5.8, 0, 0.136, 0.23, 17.5);
    for (const k of sides) {
      box(fixed, dark, x, 5.65, k * 7.97, 0.39, 0.11, 0.48);
      box(fixed, steel, x, 5.38, k * 7.99, 0.089, 0.106, 1.63).rotation.x =
        -k * 0.45;
      box(fixed, steel, x, 5.507, k * 4.4, 0.034, 0.502, 0.034);
      box(fixed, dark, x, 5.252, k * 4.4, 2.95, 0.115, 0.31);
      box(fixed, strip, x, 5.185, k * 4.4, 2.77, 0.035, 0.235);
    }
  }
  const paint = coating(hall, body, metal);
  serviceBay(hall, 34, -8.88);
  // Open well beneath the assembly station for the complete powertrain.
  for (const s of sides) {
    box(fixed, finishes.concrete, 34 + s * 10.2, -0.09, 0, 15.6, 0.17, 18);
    box(fixed, finishes.concrete, 34, -0.09, s * 5, 4.8, 0.17, 8);
    box(fixed, dark, 34, -0.85, s * 1.04, 4.8, 1.7, 0.08);
    box(fixed, dark, 34 + s * 2.44, -0.85, 0, 0.08, 1.7, 2);
    for (const [a, b] of [
      [36.4, 39.39],
      [39.96, 42.04],
      [42.61, 51.88],
    ]) {
      box(fixed, dark, (a + b) / 2, 0.55, s * 0.804, b - a, 0.157, 0.302);
      box(fixed, steel, (a + b) / 2, 0.317, s * 0.804, b - a, 0.31, 0.13);
    }
  }
  box(fixed, ink, 34, -1.73, 0, 4.8, 0.06, 2);
  box(fixed, dark, 34, 2.75, -8.95, 36, 5.5, 0.18);
  for (let x = 16; x <= 52; x += 4) {
    box(fixed, steel, x, 2.8, -8.75, 0.21, 5.6, 0.21);
    box(fixed, strip, x + 1.8, 4.3, -8.78, 3.1, 0.14, 0.09);
    if (x !== 34) box(fixed, ink, x, 0.001, 0, 0.016, 0.005, 17.8);
  }
  for (const s of sides) {
    box(fixed, gold, 34, 0.006, s * 5.2, 36, 0.01, 0.07);
    for (const [cx, len] of [
      [27.375, 8.45],
      [44.125, 15.45],
    ]) {
      box(fixed, steel, cx, 0.28, s * 0.51, len, 0.34, 0.18);
      box(fixed, ink, cx, 0.453, s * 0.51, len, 0.025, 0.19);
    }

    box(fixed, dark, 20, 1.16, s * 1.75, 5.95, 2.32, 0.13);
    box(fixed, gold, 20, 2.35, s * 1.75, 6.1, 0.09, 0.19);

    box(fixed, dark, 20 + s * 2.92, 1.15, 0, 0.16, 2.3, 3.5);
    box(fixed, gold, 20, 2.34, s * 1.66, 5.9, 0.13, 0.08);
    box(fixed, steel, 20, 5.38, s * 0.75, 17.3, 0.19, 0.17);
    for (const x of [16.7, 23.3, 30, 38, 44]) {
      if (x === 30 && s === 1) continue;
      box(fixed, dark, x, 2.66, s * 2.25, 0.18, 5.33, 0.18);
      box(fixed, gold, x, 0.58, s * 2.25, 0.22, 1.16, 0.22);
      box(fixed, strip, x, 3.42, s * 2.15, 0.08, 2.71, 0.07);
      if (s === 1) box(fixed, steel, x, 5.31, 0, 0.23, 0.22, 4.78);
    }
    for (let i = 0; i < 3; i++)
      box(fixed, strip, 27, 3.85 + i * 0.32, s * 2.65, 5.53, 0.066, 0.066);
  }
  const rollers = new T.InstancedMesh(
    new T.CylinderGeometry(0.061, 0.061, 1.17, 12),
    standard(steel),
    95,
  );
  const m = new T.Matrix4();
  rollers.count = 0;
  for (let i = 0; i < 95; i++) {
    if (Math.abs(23.36 + 0.296 * i - 34) < 2.48) continue;
    rollers.setMatrixAt(
      rollers.count++,
      m.makeRotationX(Math.PI / 2).setPosition(23.36 + 0.296 * i, 0.37, 0),
    );
  }
  hall.add(rollers);
  for (const [x, name] of [
    [20, "E-COAT"],
    [27, "FINISH"],
    [34, "ASSEMBLY"],
    [41, "VALIDATION"],
    [48, "TAKT"],
  ] as const)
    label(fixed, name, x, 3, -8.8, 4.4, 1.1);
  label(fixed, "E-COAT", 20, 1.5, 1.83, 2, 0.54);
  const water = box(
    hall,
    new T.MeshPhysicalMaterial({
      color: 0x137d88,
      transparent: true,
      opacity: 0.81,
      roughness: 0.18,
      metalness: 0.35,
    }),
    20,
    2.24,
    0,
    5.66,
    0.05,
    3.33,
  );
  const rings = [0, 1, 2].map(() =>
    mesh(
      hall,
      new T.RingGeometry(0.98, 1, 56),
      new T.MeshBasicMaterial({
        color: 0x9ce7df,
        transparent: true,
        side: T.DoubleSide,
      }),
      20,
      2.29,
      0,
    ),
  );
  const hook = group(hall),
    trolley = group(hall),
    chains: T.Mesh[] = [];
  for (const s of sides) {
    box(trolley, gold, s * 1.31, 5.17, 0, 0.26, 0.24, 2.72);
    for (const k of sides) {
      box(hook, gold, s * 1.31, 0.035, k * 0.84, 0.11, 0.105, 0.69);
      box(hook, gold, s * 1.31, 0.9, k * 1.16, 0.095, 1.84, 0.09);
      chains.push(cyl(hall, steel, s * 1.31, 0, k * 1.16, 0.029, 1));
    }
  }
  bake(trolley);
  bake(hook);
  function jets(x: number, h: number) {
    const p = group(hall, x);
    for (const s of sides)
      for (let j = -2; j <= 2; j++) {
        const q = mesh(
          p,
          new T.ConeGeometry(0.35, 1.03, 10),
          spray,
          j * 0.73,
          h,
          s * 1.14,
        );
        q.rotation.x = s * 0.84;
      }
    return p;
  }
  const spray = new T.MeshBasicMaterial({
    color: 0xafdfff,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const rinse = jets(13, 1.98),
    test = jets(41, 2.16);
  for (const s of sides) {
    box(fixed, steel, 41, 2.62, s * 1.55, 5.6, 0.14, 0.14);
    box(fixed, ink, 41, 2.85, s * 1.52, 5.7, 0.28, 0.22);
    box(fixed, steel, 13, 2.39, s * 1.54, 3.22, 0.09, 0.09);
    for (const k of sides) {
      box(fixed, steel, 41 + 2.64 * s, 1.33, k * 1.55, 0.14, 2.66, 0.14);
      box(fixed, strip, 41 + 2.64 * s, 1.33, k * 1.46, 0.06, 2.45, 0.04);
    }
  }
  const oven = group(hall),
    scan = group(hall);
  for (const s of sides) {
    for (let j = -3; j <= 3; j++)
      box(oven, 0xff6321, 22.8 + j * 0.21, 2.9, s * 1.63, 0.08, 3.2, 0.08);
    box(scan, strip, 0, 1.7, s * 1.38, 0.06, 2.8, 0.07);
  }
  box(scan, strip, 0, 3.12, 0, 0.07, 0.07, 2.82);
  bake(oven);
  bake(scan);
  const stock = group(hall),
    modules: ((t: number) => void)[] = [];
  function deliver(
    node: Part,
    parent: Part,
    start: number,
    end: number,
    x: number,
    y: number,
    z: number,
  ) {
    const home = node.position.clone(),
      supply = V(34 + x, 0.63 + y, z).add(home);
    stock.add(node);
    Object.assign(node.userData, {
      vehicle: body.name,
      id: body.name + "-" + (node.name || "module-" + modules.length),
      home,
      pickup: supply,
      operation: [start, end],
    });
    modules.push((t) => {
      node.userData.state =
        t < start ? "STAGED" : t < end ? "TRANSFER" : "ATTACHED";
      const target = t >= end ? parent : stock;
      if (node.parent !== target) target.add(node);
      if (t >= end) node.position.copy(home);
      else
        node.position
          .copy(supply)
          .lerp(home, e(t, start, end))
          .addScaledVector(body.position, e(t, start, end));
    });
  }
  const rack = group(hall);
  const podium = group(hall);
  podium.name = "Trim platform";
  box(podium, dark, 34, 0.14, 3.68, 1.84, 0.28, 1.72);
  box(
    podium,
    pbr("DiamondPlateSteel", 0x637280),
    34,
    0.295,
    3.68,
    1.84,
    0.03,
    1.72,
  );
  for (const s of sides)
    box(podium, gold, 34 + s * 0.887, 0.31, 3.69, 0.05, 0.003, 1.66);
  bake(podium);
  terminal(hall, 36.56, 3.28, "TRIM");
  const person = worker(hall, 1),
    hand = V(),
    leftHand = V(),
    walk = walkway(
      [
        [34.62, 3.96],
        [34.19, 3.96],
        [34.19, 2.97],
      ],
      [
        [36.25, 3.09, 36.87, 3.54],
        [34.98, 1.16, 35.68, 4.02],
        [32, 0, 36, 2.59],
        [30, 0, 31, 4],
        [16.9, -1.9, 23, 1.9],
        [23.1, -4, 30, 4],
        [37.8, 2, 38.3, 2.5],
        [31, 4.52, 37, 4.6],
        [32.32, 1.16, 33.02, 4.02],
      ],
      hall,
    );

  const trim = ref.trim.clone();
  const stations = doors.map(({ node, pivot, inner }, i) => {
    const id = node.name,
      side = id.endsWith("R") ? 1 : -1,
      front = id.startsWith("F");
    const dx = front ? 2.68 : -2.55,
      dz = side * 0.64,
      center = front ? 0.28 : -0.59;
    const carrier = group(hall, 34, 0.63, 0);
    carrier.name = "Carrier " + id;
    for (const k of sides) {
      const x = center + k * 0.245;
      box(carrier, gold, x, -0.16, side * 1.04, 0.055, 0.91, 0.06);
      box(carrier, ink, x, 0.21, side * 0.915, 0.075, 0.083, 0.31);
      cyl(carrier, steel, x, -0.55, side * 1.04, 0.08, 0.07, "z");
      box(carrier, steel, x, 0.43, side * 1.04, 0.045, 0.34, 0.045);
      cyl(carrier, ink, x, 0.57, side * 0.98, 0.062, 0.13, "z");
    }
    box(carrier, dark, center, -0.41, side * 1.04, 0.71, 0.12, 0.16);
    bake(carrier);
    const door = ref.doors[i],
      mount = inner.parent!;
    const card = door.equipment.clone();
    card.getObjectByName("Outer trim")!.removeFromParent();
    card.add(door.regulator.clone(), door.electric.clone());
    const outer = group(stock),
      pane = door.pane.clone();
    pane.name = "Door glass " + id;
    // The interactive car deforms its window buffers independently.
    pane.traverse((n) => {
      if (n instanceof T.Mesh) n.geometry = n.geometry.clone();
    });
    outer.add(pane, door.exterior.clone(), door.handle.clone());
    // The latch stays on the trailing edge of the door throughout transfer.
    inner.add(door.latch.clone());
    const loader = group(hall),
      press = group(hall);
    loader.name = "Window loader " + id;
    press.name = "Door card press " + id;
    const gripX = front ? 0.127 : center;
    // Locate both pads on the curved pane and keep their motion rigid.
    for (const u of [1 / 3, 2 / 3]) {
      const [x, y, z] = door.glassPoint(u, 0.5);
      const pad = group(loader, x, y, z);
      pad.rotation.x = -side * 0.38;
      cyl(pad, ink, 0, 0, side * 0.011, 0.043, 0.022, "z");
      cyl(
        loader,
        steel,
        x,
        y,
        (side * (Math.abs(z) + 1.058)) / 2,
        0.016,
        1.058 - Math.abs(z),
        "z",
      );
    }
    box(
      loader,
      gold,
      gripX,
      front ? 1.185 : 1.221,
      side * 1.058,
      0.428,
      0.105,
      0.065,
      0.008,
    );
    box(loader, dark, gripX, 1.53, side * 1.058, 0.07, 0.7, 0.07);
    // A lower jaw on the same fixture carries the exterior handle.
    const handleX = front ? -0.062 : -0.761;
    const handleY = front ? 0.892 : 0.917;
    box(
      loader,
      steel,
      handleX,
      handleY + 0.15,
      side * 1.058,
      0.032,
      0.3,
      0.038,
    );
    box(
      loader,
      ink,
      handleX,
      handleY,
      side * 0.994,
      0.086,
      0.036,
      0.151,
      0.005,
    );
    // Seat the card from the cabin side and lift the press out of the lane.
    box(press, gold, center, 0.59, side * 0.529, 0.42, 0.08, 0.072);
    for (const k of sides)
      cyl(press, ink, center + k * 0.12, 0.59, side * 0.58, 0.041, 0.116, "z");
    bake(press);
    bake(loader);
    box(
      fixed,
      dark,
      34 + dx + (center + gripX) / 2,
      5.15,
      side * 1.4,
      0.13 + Math.abs(center - gripX),
      0.12,
      2.44,
    );
    function slide(x: number, y: number) {
      const stem = box(hall, steel, 34 + dx + x, 0, 0, 0.054, 1, 0.054);
      return (tool: Part, z: number) => {
        const base = tool.position.y + y;
        stem.position.set(
          34 + dx + x,
          (base + 5.12) / 2,
          tool.position.z + side * z,
        );
        stem.scale.y = 5.12 - base;
      };
    }
    const glassSlide = slide(gripX, 1.86),
      cardSlide = slide(center, 0.6);
    function fit(
      part: Part,
      tool: Part,
      t: number,
      end: number,
      z: number,
      y: number,
    ) {
      tool.position.set(34 + dx, 0.63 + y, dz + side * z);
      const parent = t >= end ? mount : stock;
      if (part.parent !== parent) parent.add(part);
      if (t >= end) part.position.set(0, 0, 0);
      else part.position.copy(tool.position);
    }
    return {
      node,
      carrier,
      pane,
      loader,
      update(t: number) {
        const off = t > 144 && t < 167,
          park = span(t, 144.6, 146, 164, 166.4);
        carrier.position.x = 34 + dx * park;
        carrier.position.z =
          dz * span(t, 144, 144.6, 166.4, 167) +
          side * 0.45 * (1 - span(t, 143.6, 144, 167, 167.55));
        if (t > 96) {
          const target = off ? carrier : body;
          if (node.parent !== target) target.add(node);
          node.position.set(0, 0, 0);
          const a = 178 + 0.38 * i;
          pivot.rotation.y =
            side * 0.74 * span(t, a, a + 0.58, a + 0.75, a + 1.38);
        }
        Object.assign(node.userData, {
          vehicle: body.name,
          corner: id,
          carrier: carrier.name,
          state: off
            ? park === 1
              ? "SUPPORTED"
              : "TRANSFER"
            : node.parent === body
              ? "ATTACHED"
              : "STAGED",
          equipped: t >= 149,
          connected: t >= 167.5,
          inspected: t >= 179.38 + 0.38 * i,
        });
        fit(
          card,
          press,
          t,
          147.8,
          -0.47 * (1 - span(t, 147, 147.8, 147.92, 148.56)),
          1.65 * (1 - span(t, 146, 147, 148.56, 149.42)),
        );
        cardSlide(press, 0.529);
        fit(
          outer,
          loader,
          t,
          149,
          0.72 * (1 - span(t, 147.92, 149, 149.18, 150.35)),
          0,
        );
        glassSlide(loader, 1.058);
      },
    };
  });
  for (const k of sides)
    box(fixed, ink, 34.19 + k * 0.16, 1.46, 2.53, 0.05, 0.055, 0.16);
  box(fixed, gold, 34.19, 1.46, 2.46, 0.38, 0.049, 0.043);
  const seats = stations.map(({ node }) => {
    const front = node.name.startsWith("F"),
      s = node.name.endsWith("R") ? 1 : -1;
    const seat = trim.getObjectByName("S" + node.name)!,
      x = front ? 0.068 : -0.662;
    const start = front ? 149 : 146.45;
    const tool = group(hall, 34 + x, 0, 0);
    tool.name = "Seat loader " + node.name;
    box(fixed, dark, 34 + x, 0.44, s * 2.12, 0.6, 0.86, 0.51);
    for (const k of sides) {
      box(fixed, steel, 34 + x + k * 0.17, 0.89, s * 2.12, 0.046, 0.095, 0.5);
      box(tool, gold, k * 0.148, 0.978, s * 0.415, 0.048, 0.029, 0.43);
      box(tool, steel, k * 0.144, 1.157, s * 0.466, 0.03, 0.034, 0.317);
      box(tool, steel, k * 0.148, 1.1, s * 0.62, 0.045, 0.24, 0.045);
    }
    box(tool, dark, 0, 1.24, s * 0.62, 0.41, 0.091, 0.11);
    const shaft = box(hall, steel, 34 + x, 1.24, 0, 0.066, 0.065, 1);
    const driver = group(hall);
    for (const k of sides) {
      cyl(driver, dark, k * 0.144, 1.075, s * 0.313, 0.023, 0.144);
      cyl(driver, steel, k * 0.144, 1.01, s * 0.313, 0.01, 0.035);
    }
    bake(driver);
    box(fixed, gold, 34 + x, 1.14, s * 2.53, 0.14, 0.48, 0.15);
    bake(tool);
    tool.add(driver);
    return {
      seat,
      start,
      update(t: number) {
        const u = t - start;
        const lift = 0.078 * span(u, 0, 0.33, 1.61, 1.95);
        const travel = 1.742 * (1 - e(u, 0.33, 1.64)),
          shift = 0.105 * span(u, 0.28, 0.76, 1.52, 1.72);
        const yaw = s * 0.23 * span(u, 0.28, 0.52, 0.58, 0.83);
        const parent = u >= 1.95 ? body : stock;
        if (seat.parent !== parent) parent.add(seat);
        seat.rotation.y = yaw;
        if (parent === body) seat.position.set(0, 0, 0);
        else
          seat.position
            .set(x, 0, s * 0.378)
            .applyQuaternion(seat.quaternion)
            .negate()
            .add(V(34 + x + shift, 0.63 + lift, s * (0.378 + travel)));
        seat.userData.state =
          u < 0
            ? "RACK"
            : u < 1.95
              ? "TRANSFER"
              : u < 2.22
                ? "FASTENING"
                : "VERIFIED";
        driver.position.y = 0.025 * (1 - span(u, 1.95, 2.03, 2.13, 2.22));
        const withdraw = e(u, 2.22, 2.83);
        tool.position.set(
          34 + x + shift,
          lift,
          s * (0.378 + travel + 1.742 * withdraw),
        );
        tool.rotation.y = yaw;
        const tip = tool.position.z + s * 0.62 * Math.cos(yaw);
        shaft.position.set(
          tool.position.x + s * 0.62 * Math.sin(yaw),
          tool.position.y + 1.24,
          (tip + s * 2.68) / 2,
        );
        shaft.scale.z = Math.abs(tip - s * 2.68) + 0.05;
      },
    };
  });

  // Lower beside the vacant front door, cross the sill, then engage the tunnel.
  const consolePod = trim.getObjectByName("CON")!;
  const sling = group(hall);
  for (const k of sides) {
    const x = k < 0 ? -0.112 : 0.158,
      y = k < 0 ? 0.572 : 0.523;
    box(sling, steel, x, (0.89 + y) / 2, 0, 0.025, 0.89 - y, 0.023);
    box(sling, ink, x, y, 0, 0.051, 0.026, 0.061);
  }
  box(sling, gold, 0, 0.884, 0, 0.35, 0.044, 0.065);
  bake(sling);
  const wire = cyl(hall, steel, 0, 0, 0, 0.012, 1);
  const boom = box(hall, steel, 0, 0, 0, 0.045, 0.051, 1);
  modules.push((t) => {
    const cross = e(t, 146.58, 147.43);
    const seat = e(t, 147.43, 147.95);
    const parent = t >= 147.95 ? body : stock;
    if (consolePod.parent !== parent) parent.add(consolePod);
    const x = 34 + 0.206 * (1 - seat),
      y = 0.63 + 1.58 * (1 - e(t, 146, 146.58)) + 0.16 * (1 - seat),
      z = -1.31 * (1 - cross);
    if (parent === body) consolePod.position.set(0, 0, 0);
    else consolePod.position.set(x, y, z);
    // Retract the gripper through the aperture ahead of seat installation.
    const withdraw = e(t, 148.14, 148.86);
    sling.position.set(
      x + 0.019,
      y + 0.167 * e(t, 147.96, 148.14) + 1.573 * e(t, 148.86, 149.43),
      z - 1.31 * withdraw,
    );
    const hook = sling.position.y + 0.9;
    wire.position.set(sling.position.x, (5.25 + hook) / 2, -1.44);
    boom.position.set(sling.position.x, hook, (sling.position.z - 1.44) / 2);
    boom.scale.z = 1.46 + sling.position.z;
    wire.scale.y = 5.25 - hook;
  });
  const fit = fitment(
    hall,
    stock,
    body,
    trim,
    parts.get("TailgateShell")!.children[0],
    ref,
  );
  parts.get("FloorPan")!.add(trim);
  const powertrain = marriage(hall, stock, body, skid, ref);
  const { rotors } = powertrain;
  const tires = ref.wheels.map((w, i) => {
    const tire = w.tire.clone(),
      s = w.s,
      base = group(hall, 34 + w.tire.position.x, 0, 0);
    deliver(tire, body, i < 2 ? 158 : 160, i < 2 ? 161 : 163, 0, 0, s * 2.54);
    box(base, dark, 0, 0.37, s * 1.28, 0.36, 0.73, 0.21);
    box(base, gold, 0, 0.81, s * 1.28, 0.26, 0.48, 0.18);
    cyl(base, steel, 0, 0.967, s * 1.12, 0.113, 0.36, "z");
    for (const k of sides)
      cyl(base, ink, k * 0.123, 0.106, s * 1.26, 0.103, 0.153, "z");
    bake(base);
    return { base, s, tire };
  });
  for (const s of sides) {
    box(rack, steel, 34 + s * 2.31, 2.68, -1.82, 0.105, 5.36, 0.13);
    box(rack, steel, 34, 5.28, s * 1.76, 5.2, 0.16, 0.18);
    box(rack, gold, 34 + s * 1.37, 4.89, 0, 0.14, 0.18, 3.7);
  }
  bake(rack);
  box(fixed, gold, 34, 5.08, 0, 4.55, 0.14, 0.15);
  box(fixed, steel, 34, 5.32, 0, 5.22, 0.11, 5.02);
  for (const s of sides) {
    box(fixed, steel, 34, 5.29, s * 2.32, 5.2, 0.14, 0.12);
    for (const x of [32.675, 35.325])
      box(fixed, dark, x, 0.018, s * 3.35, 0.76, 0.035, 0.58);
  }
  const lights = group(hall),
    gauges = sides.map(() => group(hall)),
    drums: T.Group[] = [];
  terminal(hall, 42.66, 2.48, "DIAG");
  for (const s of sides) {
    box(lights, dark, 43.68, 1.24, s * 0.61, 0.12, 0.77, 0.7);
    box(lights, strip, 43.609, 1.36, s * 0.61, 0.018, 0.32, 0.47);
    for (const k of sides) {
      for (const d of sides) {
        const drum = group(hall, 41 + 1.325 * s + d * 0.15, 0.505, 0.804 * k);
        cyl(drum, dark, 0, 0, 0, 0.122, 0.53, "z");
        box(drum, steel, 0, 0, 0, 0.038, 0.24, 0.54);
        bake(drum);
        drums.push(drum);
      }
      box(
        gauges[k < 0 ? 0 : 1],
        gold,
        41 + 1.325 * s,
        0.97,
        1.25 * k,
        0.35,
        0.45,
        0.21,
      );
      box(
        gauges[k < 0 ? 0 : 1],
        green,
        41 + 1.325 * s,
        0.97,
        1.139 * k,
        0.24,
        0.03,
        0.02,
      );
      box(
        gauges[k < 0 ? 0 : 1],
        dark,
        41 + 1.325 * s,
        0.38,
        1.25 * k,
        0.24,
        0.76,
        0.16,
      );
    }
  }
  bake(lights);
  gauges.forEach(bake);
  bake(fixed);
  const status = box(hall, green, 42.66, 1.49, 2.69, 0.43, 0.04, 0.03);
  const lightsOn = mesh(
    hall,
    new T.ConeGeometry(0.25, 0.53, 18),
    new T.MeshBasicMaterial({
      color: 0xfff2bd,
      transparent: true,
      opacity: 0.41,
    }),
    43.4,
    1.38,
    0.6,
  );
  lightsOn.rotation.z = Math.PI / 2;
  const twin = lightsOn.clone();
  twin.position.z = -0.6;
  hall.add(twin);
  const hd = parts.get("HoodShell")!;

  const drain = new T.InstancedMesh(
      new T.CylinderGeometry(0.006, 0.011, 0.21, 5),
      spray,
      36,
    ),
    drop = new T.Matrix4();
  hall.add(drain);
  let last = -1,
    previousColor = -1;
  function update(t: number, color: number) {
    const before = t <= 96;
    if (before)
      for (const d of stations)
        if (d.node.parent === d.carrier) body.add(d.node);
    if (before || last < 96) cell.update(Math.min(96, t));
    const idle = last >= 0 && last < 94 && t < 94 && previousColor === color;
    last = t;
    previousColor = color;
    if (idle) {
      skid.position.x = body.position.x;
      return;
    }
    const x = before ? body.position.x : pathX(t);
    const rise =
      2.04 * (span(t, 96, 98, 102, 105) + span(t, 106, 109, 111, 113));
    if (!before) body.position.set(x, 0.63 + rise + bodyLift(t), 0);
    skid.position.set(x, rise, 0);
    hook.position.set(
      x,
      0.63 + rise + 2.35 * (1 - span(t, 94, 96, 113, 115)),
      0,
    );
    hook.position.x = t < 96 ? 13 : Math.min(x, 27) - 5.2 * e(t, 115, 118);
    trolley.position.x = hook.position.x;
    chains.forEach((n, i) => {
      const bottom = hook.position.y + 1.78;
      n.position.x = hook.position.x + (i < 2 ? -1 : 1) * 1.31;
      n.position.y = (bottom + 5.1) / 2;
      n.scale.y = 5.1 - bottom;
    });
    water.position.y = 2.24 + 0.015 * Math.sin(t * 3);
    rings.forEach((o, i) => {
      const u = (t * 0.64 + i / 3) % 1;
      o.rotation.x = -Math.PI / 2;
      o.scale.set(1.94 + 0.81 * u, 0.89 + 0.68 * u, 1);
      o.material.opacity = (1 - u) * 0.52;
      o.visible = t > 102 && t < 110;
    });
    drain.visible = t >= 107 && t < 110;
    if (drain.visible) {
      for (let j = 0; j < 36; j++)
        drain.setMatrixAt(
          j,
          drop.makeTranslation(
            x - 1.92 + (3.84 * (j % 18)) / 17,
            body.position.y + 0.21 - ((t * 1.7 + j * 0.27) % 1) * 0.97,
            j < 18 ? -0.71 : 0.71,
          ),
        );
      drain.instanceMatrix.needsUpdate = true;
      drain.computeBoundingSphere();
    }
    rinse.visible = t >= 96 && t < 98;
    test.visible = t >= 181 && t < 184;
    spray.opacity = 0.19 + 0.061 * Math.sin(t * 24);
    scan.position.x = 24.6 + 4.8 * e(t, 139, 141);
    scan.position.y = 2.31 * (1 - span(t, 138, 139, 141, 142));
    paint.update(t, color);
    fit.update(t, color);

    for (const d of stations) d.update(t);
    if (
      t >= 146 &&
      t < 154 &&
      !stations.every(
        (d) =>
          d.node.parent === d.carrier && d.node.userData.state === "SUPPORTED",
      )
    )
      throw Error("Cabin access blocked");
    for (const seat of seats) seat.update(t);
    trim.visible = t >= 146.46;
    if (!before) {
      hd.rotation.z = 0.77 * span(t, 178, 179, 180, 181);
      body.userData.stage = operation(t);
    }
    modules.forEach((move) => move(t));

    powertrain.update(t);
    const motion = walk.journey(t, 143.5, 146.35, 151.95, 155.15),
      reach = span(t, 146.3, 146.94, 151.42, 151.95);
    person.pose(
      t,
      reach
        ? "OperateTool"
        : motion.stride
          ? motion.back
            ? "Return"
            : "Walk"
          : "Wait",
      motion.pos.x,
      motion.pos.z,
      motion,
      0.35 * reach,
      reach,
      hand.set(34.35, 1.46, 2.53),
      leftHand.set(34.03, 1.46, 2.53),
    );
    tires.forEach(({ base, s, tire }, i) => {
      base.position.z =
        s *
        2.54 *
        (1 - span(t, i < 2 ? 158 : 160, i < 2 ? 161 : 163, 163, 164));
      rotors[i].rotation.z = tire.rotation.z =
        -12 * e(t, 175, 178) - Math.max(0, x - 34) / 0.337;
    });
    drums.forEach((d) => (d.rotation.z = 24 * e(t, 175, 178)));
    status.visible = t >= 172 && t <= 185 && Math.sin(10 * t) > 0.1;
    lights.position.y = 2.45 * (1 - span(t, 172, 173, 174.5, 175));
    lightsOn.visible = twin.visible = t >= 173 && t < 174.5;
    gauges.forEach((g, idx) => {
      g.position.z =
        (idx === 0 ? -1 : 1) * 0.68 * (1 - span(t, 175, 176, 177, 178));
    });
  }
  return {
    update,
    hall,
    nearWall,
    fit,
    powertrain,
    skid,
    consolePod,
    sling,
    paint,
    person,
    tires,
    stations,
    seats,
  };
}
