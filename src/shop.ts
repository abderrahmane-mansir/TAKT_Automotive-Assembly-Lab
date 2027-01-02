import { surface } from "./surfaces";
import { finishes } from "./parts";
import { walkway } from "./walkway";
import * as T from "three";
import { frame, Registry, door, closures } from "./vehicle";
import {
  batches,
  installedAt,
  attachBatch,
  dependencies,
  stageAt,
  bodyX,
  datums,
  measurements,
} from "./structurePlan";
import {
  group,
  box,
  cyl,
  steel,
  gold,
  alu,
  ink,
  dark,
  V,
  bake,
  sides,
  green,
  standard,
  type Part,
} from "./parts";
import { ease } from "./simulation";
import { vehicleId } from "./manufacturing";
import { bridge, press, infrastructure, shuttle, Y } from "./bodyTools";
import { weldCell } from "./welding";
import { worker } from "./worker";

export function shop(scene: Part, debug: boolean) {
  const id = vehicleId(1),
    body = group(scene),
    registry = new Registry(),
    metal = surface(finishes.automotive(), "AutomotivePaint");
  body.name = id;
  const parts = new Map<string, T.Group>(),
    fixed = group(scene),
    installed = new Set<string>();
  function part(name: string) {
    if (!parts.has(name)) parts.set(name, registry.add(body, name, name));
    return parts.get(name)!;
  }
  frame(body, metal, part);
  const pan = part("FloorPan");
  // Leave the engine bay and axle wells open below the body.
  box(pan, metal, -0.069, 0.227, 0, 1.946, 0.041, 1.48, 0.019);
  for (let j = -4; j <= 3; j++)
    box(pan, metal, j * 0.23, 0.249, 0, 0.07, 0.039, 1.32, 0.015);
  for (const s of sides) {
    box(pan, metal, -0.02, 0.269, s * 0.698, 1.85, 0.105, 0.063, 0.015);
    for (const k of sides) {
      const front = k > 0;
      const rail = part((front ? "Front" : "Rear") + "LongitudinalMembers");
      for (const [a, b] of [
        [0.5, 1.078],
        [1.58, 2.043],
      ]) {
        box(
          rail,
          metal,
          (k * (a + b)) / 2,
          0.306,
          s * 0.558,
          b - a,
          0.114,
          0.132,
          0.021,
        );
      }
      // Upper arches leave the vertical sweep of the struts unobstructed.
      for (const u of [1.034, 1.626])
        box(rail, metal, k * u, 0.526, s * 0.558, 0.085, 0.432, 0.126, 0.018);
      box(rail, metal, k * 1.33, 0.719, s * 0.558, 0.65, 0.083, 0.126, 0.021);
      box(
        part((front ? "Front" : "Rear") + "CrossMember"),
        metal,
        k * 2.015,
        0.349,
        0,
        0.138,
        0.152,
        1.315,
        0.02,
      );
    }
  }
  const bows = part("RoofCrossMembers");
  for (const x of [-1.28, -0.82, 0.073])
    box(bows, metal, x, 1.414, 0, 0.078, 0.042, 1.337, 0.014);
  parts.forEach((n) => bake(n));
  const doors = batches[6].map((name, i) => {
    const item = door(body, registry, i, metal, false);
    item.support.removeFromParent();
    parts.set(name, item.node);
    box(
      item.inner,
      metal,
      i < 2 ? 0.39 : -0.54,
      0.649,
      i % 2 ? 0.782 : -0.782,
      i < 2 ? 0.949 : 0.56,
      0.048,
      0.047,
    );
    return item;
  });
  closures(body, registry, metal, false);
  for (const [i, key] of ["HD", "TG"].entries())
    parts.set(batches[7][i], registry.parts.get(key)!.node);
  const homes = new Map([...parts].map(([k, n]) => [k, n.position.clone()]));
  const line = infrastructure(scene),
    stamping = press(scene),
    weld = weldCell(scene, parts, debug);
  const floorCarrier = group(scene);
  const reinforcement = group(scene),
    bowCar = group(scene);
  const sideCars = sides.map((s) => shuttle(scene, -1, 3.12 * s, 4.35));
  const racks = sides.map((s) => shuttle(scene, 6, 3.21 * s, 2.04));
  const endTools = [group(scene), group(scene)];
  const roofCar = group(scene);
  const carriers = [
    floorCarrier,
    reinforcement,
    ...sideCars,
    bowCar,
    roofCar,
    ...racks,
    ...endTools,
  ];
  const liftRoof = bridge(scene, -1.605, -6, 0, 0.962, 0.829, 4.31);
  const liftBow = bridge(scene, -1.61, 3.97, 0, 1.35, 0.82, 4.01);
  const liftFrame = bridge(scene, -7, 3.22, 0, 2.55, 1.11, 3.85);
  const liftHood = bridge(scene, 7.57, -6, 0, 0.8, 1.02, 4.05);
  const liftHatch = bridge(scene, 4.03, -3.47, 0, 0.243, 1.042, 3.67);
  for (const s of sides) {
    const r = group(fixed, -1, 0, s * 3.11);
    for (const k of sides) {
      box(r, steel, k * 2.275, 1.11, 0, 0.084, 2.214, 0.083);
      box(r, dark, k * 2.275, 0.112, 0, 0.234, 0.21, 1.07);
      for (const [x, z] of [
        [-7, 3.22],
        [-1.6, 3.97],
        [4.03, -3.47],
      ]) {
        const h = x === -7 ? 0.86 : x === 4.03 ? 1.17 : 1.31;
        box(
          fixed,
          steel,
          x + k * (x === -7 ? 1.42 : 0.36),
          h / 2,
          z + s * 0.593,
          0.083,
          h,
          0.085,
        );
      }
    }
    box(r, dark, 0, 0.094, 0, 4.56, 0.14, 0.859);
    box(fixed, dark, s * 0.05 - 1, 0.102, s * 2.056, 4.62, 0.083, 2.725);
  }
  box(fixed, dark, -7, 0.824, 3.22, 4.43, 0.077, 1.673);
  box(fixed, steel, -1.6, 1.296, 3.97, 1.61, 0.074, 1.53);
  box(fixed, steel, 4.03, 1.17, -3.47, 0.647, 0.082, 1.48);
  for (const [i, c] of [...sideCars, ...racks].entries()) {
    const detail = group(c),
      s = i % 2 ? 1 : -1;
    for (const k of sides) {
      const px = k * (i < 2 ? 1.066 : 0.561);
      box(detail, steel, px, 0.829, 0.183 * s, 0.063, 0.953, 0.062);
      box(detail, gold, px, 0.733, 0, 0.116, 0.086, 0.483);
      cyl(detail, ink, px, 1.148, 0.097 * s, 0.067, 0.137, "z");
    }
    bake(detail);
  }
  const blanks = [0, 1, 2].map((i) =>
    box(
      scene,
      metal,
      -13.25,
      1.061 - i * 0.025,
      -6,
      i === 1 ? 1.2 : 1.65,
      0.02,
      i === 2 ? 1.42 : 1.77,
    ),
  );
  const pillows = blanks.map(() => {
    const mover = group(scene);
    for (const k of sides) {
      box(mover, steel, 0, 0.965, k * 0.43, 1.65, 0.058, 0.098);
      box(mover, gold, -0.805, 1.021, k * 0.43, 0.067, 0.109, 0.112);
    }
    bake(mover);
    return mover;
  });
  const doorTip = group(scene),
    sampleDoor = doors.find((d) => d.node.name === "FR")!,
    outer = sampleDoor.shell,
    outerHome = outer.parent!;
  const swing = group(scene),
    hemmers = sides.map((s) => {
      const p = group(scene, 6.335, 0.778, 3.21 + s * 0.386);
      box(p, gold, 0, 0.321, 0, 1.118, 0.111, 0.136);
      for (const k of sides)
        box(p, steel, k * 0.446, 0.156, 0, 0.072, 0.312, 0.082);
      bake(p);
      return p;
    });
  for (const end of sides)
    box(swing, dark, 0, 0, end * 0.54, 1.096, 0.086, 0.093);
  for (const s of sides)
    box(swing, gold, s * 0.44, 0.061, 0, 0.068, 0.086, 1.296);
  bake(swing);
  // Powered turnover table, sliding carriage and vertical lift columns.
  const transfer = group(scene, 6.335),
    uprights = group(scene, 6.335);
  for (const s of sides) {
    box(fixed, steel, 6.335 + s * 0.761, 0.147, -0.76, 0.096, 0.223, 11.62);
    box(transfer, gold, s * 0.76, 0.32, 0, 0.183, 0.151, 0.592);
    cyl(uprights, steel, s * 0.76, 0.5, 0, 0.038, 1);
    cyl(swing, gold, s * 0.684, 0, 0, 0.067, 0.387, "x");
  }
  bake(transfer);
  bake(uprights);
  const station = group(scene, 11);
  const sensor = group(station),
    probe = group(sensor);
  for (const s of sides) {
    box(sensor, dark, 0, 1.444, s * 1.383, 0.159, 2.66, 0.178);
    box(sensor, steel, 0, 0.233, s * 1.382, 0.426, 0.204, 0.372);
    box(fixed, steel, 11, 0.109, s * 1.38, 5.13, 0.13, 0.118);
  }
  box(sensor, steel, 0, 2.785, 0, 0.244, 0.194, 2.94);

  box(probe, gold, 0, 0, 0, 0.153, 0.183, 0.28, 0.02);
  cyl(probe, ink, 0, 0, -0.17, 0.056, 0.086, "z");
  cyl(probe, green, 0, 0, -0.22, 0.037, 0.014, "z");
  const shaft = cyl(sensor, steel, 0, 0, 1.289, 0.034, 1, "z");
  if (debug)
    for (const [, x, y, z] of datums)
      box(body, green, x, y, z, 0.055, 0.055, 0.055);
  const people = [0, 1, 2].map((i) => worker(scene, i)),
    hand = V();
  box(fixed, dark, 10.18, 0.154, 1.992, 1.024, 0.307, 1.645);
  // Dished pallet saddles bridge the roller crowns under stored parts.
  for (const s of sides) {
    box(fixed, steel, -13.25, 0.967, -6 + s * 0.36, 1.78, 0.068, 0.081);
    box(fixed, gold, -1.605, 0.968, -6 + s * 0.506, 1.295, 0.071, 0.076);
    box(fixed, steel, 7.57, 0.972, -6 + s * 0.514, 0.97, 0.08, 0.084);
    box(fixed, dark, 6 + s * 0.55, 0.057, 0, 0.134, 0.111, 6.913);
    box(fixed, dark, -1 + s * 1.717, 0.044, 0, 0.134, 0.088, 6.739);
  }
  for (const k of sides) {
    box(fixed, gold, 6.34 + k * 0.553, 0.541, 3.24, 0.056, 1, 0.068);
    box(fixed, steel, 6.34 + k * 0.553, 0.152, 3.25, 0.218, 0.25, 0.289);
  }
  for (const [x, z] of [
    [-12, -4.38],
    [4.27, 3],
    [9.78, 2.18],
  ])
    box(fixed, dark, x, 0.154, z + 0.46, 1.776, 0.307, 1.348);
  bake(fixed);
  const panel = document.createElement("pre");
  if (debug) {
    panel.style.top = "16%";
    document.body.append(panel);
  }
  const feedOrigins = [
    [-13.25, 1.061, -6],
    [-13.25, 1.036, -6],
    [-13.25, 1.011, -6],
  ];
  const ids = ["HoodShell", "FrontRightDoorShell", "RoofPanel"];
  const starts = [
    V(-12, Y, 0),
    V(-7, 0.63, 3.22),
    V(-1, Y, -3.12),
    V(-1, Y, 3.12),
    V(-1, -0.072, 3.97),
    V(-1, -0.404, -6),
    V(6, Y, 3.21),
    V(6, 0.219, -6),
  ];
  batches.forEach((keys, i) =>
    keys.forEach((k, j) => {
      const n = parts.get(k)!,
        stamp = ids.indexOf(k);
      // Storage references use the support origin before the lateral offset.
      const storage = starts[i].clone();
      if (i === 6) storage.z *= sides[j % 2];
      if (k === "TailgateShell") storage.set(6, 0.662, -3.47);
      Object.assign(n.userData, {
        vehicle: id,
        id: id + "-" + n.name,
        component: k,
        home: homes.get(k),
        pickup: stamp < 0 ? storage.toArray() : feedOrigins[stamp],
        storage: storage.toArray(),
        dependencies: dependencies(i),
      });
    }),
  );
  const path = walkway(
    [
      [9.98, 2.9],
      [10.47, 2.9],
      [10.47, 1.57],
    ],
    [
      [9.47, 1.99, 10.09, 2.37],
      [8.5, -1.24, 13.5, 1.24],
      [5.2, 1.3, 7.4, 3.8],
      [10.95, 1.2, 12, 3.8],
      [9.1, 3.38, 10.59, 3.52],
    ],
    scene,
  );
  const previous = V();
  const targets = [V(), V(), V()];
  const check = { threshold: 0.65 };
  function update(t: number) {
    const e = (a: number, b: number) => ease(t, a, b),
      pulse = (a: number, b: number, c: number, d: number) => e(a, b) - e(c, d);
    body.position.set(bodyX(t), Y, 0);
    line(t);
    stamping(t);
    installed.clear();
    floorCarrier.position.copy(body.position);
    const h1 = 0.63 + 1.12 * pulse(28, 28.85, 30, 31);
    reinforcement.position.set(-7, h1, 3.22 * (1 - e(28.85, 30)));
    liftFrame(
      h1 + 0.44 + 0.98 * (1 - e(27, 28) + e(31, 32)),
      reinforcement.position.z + 3.22 * e(32, 34),
    );
    sideCars.forEach((c, i) => {
      const s = sides[i],
        u = e(41 + i * 0.5, 43.5 + i * 0.5);
      c.position.z = s * (3.12 - 2.29 * (u - e(45, 46.6)));
    });
    bowCar.position.set(
      -1,
      -0.072 + 1.111 * e(47.6, 48.86) - 0.409 * e(51, 52),
      3.97 * (1 - e(48.86, 51)),
    );
    liftBow(
      bowCar.position.y + 1.438 + 0.51 * (1 - e(46.6, 47.6) + e(52, 53)),
      bowCar.position.z + 3.97 * e(53, 55),
    );
    const ry = -0.404 + 1.909 * e(53.5, 55.2) - 0.875 * e(58, 60);
    roofCar.position.set(-1, ry, -6 + 6 * e(55.2, 58));
    liftRoof(
      ry + 1.484 + 1.073 * (1 - e(52, 53.5) + e(60, 61)),
      roofCar.position.z - 6 * e(61, 64),
    );
    racks.forEach(
      (c, i) =>
        (c.position.z = sides[i] * (3.21 - 2.37 * pulse(72.5, 76, 76.1, 77.6))),
    );
    const hood = endTools[0],
      hatch = endTools[1];
    hood.position.set(
      6,
      0.219 + 1.604 * e(73, 74.5) - 1.193 * e(77.8, 79),
      -6 + 6 * e(74.5, 77.8),
    );
    hatch.position.set(
      6,
      0.662 + 1.024 * e(75, 76) - 1.056 * e(77.8, 79),
      -3.47 + 3.47 * e(76, 77.8),
    );
    liftHood(
      hood.position.y + 0.889 + 0.752 * (1 - e(72, 73) + e(79, 80)),
      hood.position.z - 6 * e(80, 82),
    );
    liftHatch(
      hatch.position.y + 0.866 + 0.77 * (1 - e(74, 75) + e(79, 80)),
      hatch.position.z - 3.47 * e(80, 82),
    );
    for (let i = 0; i < 3; i++) {
      const u = t - 8 * i,
        load = ease(u, 0, 1.62),
        travel = ease(u, 5.12, 10.98),
        dest = [7.57, 6.335, -1.605][i];
      const x = -13.25 + 3.25 * load + (dest + 10) * travel;
      blanks[i].visible = u < 3.76;
      blanks[i].position.set(
        x,
        1.061 -
          0.025 * i +
          0.025 * ((i > 0 ? e(2, 3) : 0) + (i > 1 ? e(10, 11) : 0)),
        -6,
      );
      pillows[i].position.set(
        -10 + (dest + 10) * travel,
        -0.485 * (1 - ease(u, 4.61, 5.11) + ease(u, 11, 11.54)),
        -6,
      );
      targets[i].set(x, 1.066, -6);
    }
    if (t < 11) hood.position.x = targets[0].x - 1.57;
    if (t < 27) roofCar.position.x = targets[2].x + 0.605;
    const turn = e(21.2, 22.8),
      z = -6 + 9.21 * e(19.6, 21.5);
    doorTip.position.set(
      targets[1].x,
      1.066 + 0.202 * turn + e(19, 19.6) * 1.5 - e(21.6, 22.8) * 1.5,
      z,
    );
    doorTip.rotation.x = ((turn - 1) * Math.PI) / 2;
    swing.position.set(6.335, doorTip.position.y - 0.099 + 0.099 * turn, z);
    swing.rotation.x = (turn * Math.PI) / 2;
    swing.position.z += 0.15 * turn;
    if (t >= 24) swing.position.z += 1.07 * e(24, 25);
    transfer.position.z = uprights.position.z = swing.position.z;
    uprights.scale.y = swing.position.y;
    hemmers.forEach(
      (h, i) => (h.rotation.x = sides[i] * 1.06 * pulse(23, 23.5, 23.8, 24.4)),
    );
    const outerParent = t < 23.8 ? doorTip : outerHome;
    if (outer.parent !== outerParent) outerParent.attach(outer);
    outer.rotation.set(0, 0, 0);
    if (t < 23.8) outer.position.set(-0.329, -0.638, -0.844);
    else outer.position.set(0, 0, 0);
    sampleDoor.inner.position.z = -0.31 * (1 - e(22.8, 23.1));
    batches.forEach((keys, i) => {
      const attached = t >= installedAt[i];
      if (attached) attachBatch(i, installed);
      keys.forEach((key, k) => {
        const n = parts.get(key)!,
          s = k % 2 ? 1 : -1;
        const support =
          i === 6 ? racks[k % 2] : i === 7 ? endTools[k] : carriers[i];
        const parent = attached ? body : support;
        if (n.parent !== parent) parent.attach(n);
        n.position.copy(homes.get(key)!);
        if (!attached && (i === 2 || i === 3 || i === 6)) {
          n.position.y += Y;
          n.position.z -= i === 6 ? s * 0.84 : (i === 2 ? -1 : 1) * 0.83;
        }
        n.rotation.set(0, 0, 0);
        const idx = ids.indexOf(key);
        if (idx >= 0 && idx !== 1) n.visible = t >= idx * 8 + 3.76;
        const moving =
          t >= [24, 28, 41, 41.5, 47.6, 53.5, 72.5, k === 0 ? 73 : 75][i];
        n.userData.state = attached
          ? "ATTACHED"
          : moving
            ? "POSITIONING"
            : "STORED";
        n.userData.handler = attached ? null : carriers.indexOf(support);
        if (idx >= 0 && idx !== 1 && t < idx * 8 + 11)
          n.userData.state = t < idx * 8 + 3.76 ? "BLANK" : "EXTRACTING";
      });
    });
    outer.visible = t >= 11.76;
    doors.forEach(
      (d, i) =>
        (d.pivot.rotation.y =
          sides[i % 2] * 0.61 * pulse(76.9, 77.6, 78.2, 79.3)),
    );
    parts.get("HoodShell")!.rotation.z = 0.854 * pulse(84, 85, 86, 87);
    parts.get("TailgateShell")!.rotation.z = -0.4 * pulse(81, 82, 82.25, 83);
    weld.update(t, installed);
    previous.set(-2.47, 1.7, 1.06);
    datums.forEach(([, x, y, z], i) =>
      previous.lerp(
        hand.set(x, Y + y, z + 0.328),
        e(84 + i * 1.05, 84.92 + i * 1.05),
      ),
    );
    previous.lerp(hand.set(-2.49, 2.38, 1.15), e(90.4, 91.9));
    sensor.position.x = previous.x;
    probe.position.set(0, previous.y, previous.z);
    shaft.position.set(0, previous.y, (1.38 + previous.z) / 2);
    shaft.scale.z = 1.38 - previous.z;
    const checks = measurements(t, id, check.threshold);
    body.userData.inspection = checks;
    body.userData.stage = stageAt(t);
    [
      [-12, -4.38, 0],
      [4.27, 3, 18],
    ].forEach(([x, z, a], i) => {
      const u = t - a;
      const reach =
        u >= 0 && u < (i ? 8 : 24)
          ? ease(u % 8, 0, 0.6) - ease(u % 8, 1.1, 1.75)
          : 0;
      people[i].pose(
        t,
        reach ? "OperateTool" : "Wait",
        x - 0.18,
        z + 0.716,
        null,
        0.52 * reach,
        reach,
        hand.set(x + 0.065, 1.106, z + 0.319),
      );
    });
    const motion = path.journey(t, 84.55, 87.48, 89.68, 93.25);
    const contact = pulse(87.49, 88.04, 89.12, 89.67),
      tap = pulse(93.25, 93.75, 94.12, 94.67);
    hand.set(10.36, 1.384, 1.105);
    if (tap) hand.set(9.94, 1.22, 2.654);
    people[2].pose(
      t,
      contact
        ? "Inspect"
        : tap
          ? "OperateTool"
          : motion.stride
            ? motion.back
              ? "Return"
              : "Walk"
            : "LookAtTarget",
      motion.pos.x,
      motion.pos.z,
      motion,
      0.55 * (contact + tap),
      contact + tap,
      hand,
    );
    if (debug)
      panel.textContent = [
        id,
        stageAt(t),
        installed.size + " / 27 attached",
        ...weld.records.keys(),
        ...checks.map(
          (c) =>
            c.id + " " + c.deviation + " mm " + (c.pass ? "PASS" : "CHECK"),
        ),
      ].join("\n");
    return checks;
  }
  return { update, body, parts, installed, weld, check, doors, metal, people };
}
