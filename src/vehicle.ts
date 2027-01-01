import { finishes } from "./parts";
import * as T from "three";
import {
  V,
  group,
  box,
  cyl,
  mesh,
  bake,
  quality,
  gold,
  alu,
  steel,
  ink,
  dark,
  standard,
  sides,
  tube,
  strip,
  red,
  type Part,
} from "./parts";
import { ease } from "./simulation";
export const colors = { Silver: 0x99a5b6, Midnight: 0x12283f, Pearl: 0xe6e4dc };
const glazing = finishes.glass,
  rubber = finishes.rubber;
const mix = T.MathUtils.lerp;
// Parametric panels with independent normals at stamped creases.
function panel(
  p: Part,
  c: T.Material | number,
  n: number,
  m: number,
  sample: (u: number, v: number) => number[],
) {
  const points: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      points.push(...sample(i / n, j / m));
      const a = i * (m + 1) + j,
        b = a + m + 1;
      if (i < n && j < m) indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  mesh(p, g, c);
}
const width = (x: number) =>
  0.897 +
  0.016 * Math.cos(4.6 * (x - 1.34)) -
  0.117 * ease(Math.abs(x), 1.79, 2.24);
const belt = (x: number) =>
  0.965 - 0.043 * x - 0.098 * ease(x, 1.24, 2.24) - 0.086 * ease(-x, 1.75, 2.2);
const bottom = (x: number) => {
  const d = Math.abs(Math.abs(x) - 1.325);
  return d < 0.386
    ? 0.337 + Math.sqrt(0.386 ** 2 - d * d)
    : 0.174 + 0.08 * ease(Math.abs(x), 1.68, 2.18);
};
export const roof = (x: number) =>
  1.478 -
  0.055 * (x + 0.45) ** 2 -
  0.374 * ease(x, 0.02, 1.12) -
  0.32 * ease(-x, 1.05, 1.95);
const rim = (x: number) => 0.65 + 0.108 * Math.max(0, 1.4 - roof(x));

import { positions, doorStages, DoorState } from "./manufacturing";

export interface Component {
  key: string;
  name: string;
  node: T.Group;
  direction: T.Vector3;
  home: T.Vector3;
}
export class Registry {
  parts = new Map<string, Component>();
  add(parent: Part, key: string, name: string, direction = V(), origin = V()) {
    const node = group(parent);
    node.name = key;
    node.position.copy(origin);
    node.userData.key = key;
    this.parts.set(key, { key, name, node, direction, home: origin });
    return node;
  }
}
const flank = (x: number, v: number, s: number) => [
  x,
  mix(bottom(x), belt(x), v),
  s *
    (width(x) -
      0.046 * (1 - v) ** 3 +
      0.013 * Math.sin(v * 4.9) +
      0.011 * Math.exp(-((v - 0.79) ** 2) / 0.004) -
      0.009 * Math.exp(-((v - 0.26) ** 2) / 0.002) -
      0.033 * v ** 12),
];
const side = (x: number, v: number, s: number) => [
  x,
  mix(belt(x), roof(x) - 0.04, v),
  s * mix(width(x) - 0.033, rim(x), v ** 1.32),
];
const curve = (fn: (t: number) => number[], n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n));
export function door(
  parent: Part,
  registry: Registry,
  i: number,
  paint: T.Material,
  equipped: boolean,
) {
  const key = positions[i],
    s = i % 2 ? 1 : -1,
    front = i < 2;
  const a = front ? -0.225 : -0.924,
    b = front ? 0.882 : -0.235;
  const x = (a + b) / 2,
    dx = b - a;
  const node = registry.add(
    parent,
    key,
    (front ? "Front " : "Rear ") + (s > 0 ? "right" : "left") + " door",
    V(front ? 0.34 : -0.31, 0.22, s * 1.08),
  );
  const pivot = group(node, b, 0, s * 0.858);
  pivot.name = "HingePivot";
  const local = group(pivot, -b, 0, -s * 0.858);
  const inner = group(local),
    regulator = group(local),
    electric = group(local),
    shell = group(local),
    equipment = group(local),
    pane = group(local),
    handle = group(local),
    latch = group(local);
  const frame = (u: number, v: number) =>
    side(
      mix(a + (front ? 0.024 : 0) * v, b - (front ? 0.78 : -0.018) * v, u),
      v,
      s,
    );
  panel(shell, paint, 30, 26, (u, v) => flank(mix(a, b, u), v, s));
  // Fold the skin back to the inner panel around the full perimeter.
  for (const k of [0, 1]) {
    panel(shell, paint, 15, 1, (u, v) => {
      const f = flank(mix(a, b, u), k, s);
      f[2] = mix(f[2], s * 0.787, v);
      return f;
    });
    panel(shell, paint, 16, 1, (u, v) => {
      const f = flank(k ? b : a, u, s);
      f[2] = mix(f[2], s * 0.787, v);
      return f;
    });
    tube(
      shell,
      ink,
      0.005,
      curve((u) => flank(k ? b : a, u, s)),
    );
    tube(
      shell,
      paint,
      0.023,
      curve((v) => frame(k, v)),
    );
  }
  tube(
    shell,
    paint,
    0.021,
    curve((u) => frame(u, 1)),
  );
  tube(
    shell,
    ink,
    0.015,
    curve((u) => frame(u, 0)),
  );
  panel(inner, paint, 14, 6, (u, v) => [
    mix(a, b, u),
    mix(0.188, belt(mix(a, b, u)) - 0.018, v),
    s * 0.792,
  ]);
  box(shell, steel, x, 0.475, s * 0.822, dx - 0.043, 0.072, 0.038);
  for (const y of [0.371, 0.782])
    cyl(shell, alu, b - 0.029, y, s * 0.808, 0.022, 0.115);
  if (equipped) {
    panel(pane, glazing, 18, 8, frame);
    box(equipment, dark, x, 0.594, s * 0.766, dx - 0.028, 0.637, 0.063, 0.03);
    box(
      equipment,
      0x493b31,
      x,
      0.75,
      s * 0.724,
      dx - 0.076,
      0.215,
      0.054,
      0.024,
    );
    box(equipment, ink, x, 0.591, s * 0.696, dx * 0.71, 0.073, 0.116, 0.034);
    box(
      equipment,
      steel,
      x + 0.078,
      0.781,
      s * 0.691,
      0.164,
      0.035,
      0.038,
      0.014,
    );
    box(equipment, ink, x, 0.371, s * 0.727, dx - 0.09, 0.126, 0.044, 0.02);
    cyl(equipment, ink, b - 0.177, 0.439, s * 0.695, 0.093, 0.033, "z");
    cyl(equipment, steel, b - 0.177, 0.439, s * 0.676, 0.069, 0.009, "z");
    for (const k of sides) {
      box(
        regulator,
        alu,
        x + 0.138 * k,
        0.637,
        s * 0.772,
        0.026,
        0.44,
        0.026,
      ).rotation.z = k * 0.42;
      tube(
        equipment,
        ink,
        0.012,
        curve((v) => frame(k > 0 ? 1 : 0, v)),
      );
    }
    tube(electric, 0xc56d21, 0.014, [
      [b, 0.431, s * 0.77],
      [x, 0.377, s * 0.77],
      [a + 0.078, 0.664, s * 0.77],
    ]);
    cyl(regulator, steel, x, 0.537, s * 0.77, 0.069, 0.039, "z");
    tube(
      equipment,
      ink,
      0.012,
      curve((u) => frame(u, 1)),
    );
    const hx = a + 0.163;
    box(
      handle,
      alu,
      hx,
      belt(hx) - 0.098,
      s * (width(hx) + 0.007),
      0.166,
      0.031,
      0.039,
      0.014,
    );
    box(latch, alu, a, 0.741, s * 0.823, 0.021, 0.067, 0.051, 0.006);
    if (front) {
      box(equipment, ink, 0.697, 1, s * 0.891, 0.098, 0.065, 0.196, 0.026);
      mesh(
        equipment,
        new T.SphereGeometry(1, 20, 12),
        paint,
        0.693,
        1.046,
        s * 0.998,
      ).scale.set(0.092, 0.064, 0.124);
      box(equipment, strip, 0.773, 1.04, s * 1.012, 0.012, 0.01, 0.132, 0.004);
      box(
        equipment,
        glazing,
        0.617,
        1.049,
        s * 0.998,
        0.014,
        0.07,
        0.155,
        0.007,
      );
    }
  }
  [inner, regulator, electric, shell, equipment, handle, latch].forEach(bake);
  const glassMesh = pane.children[0] as T.Mesh | undefined;
  let previous = -1;
  const support = group(parent);
  box(support, dark, 0, 0.046, 0, 0.564, 0.086, 0.453, 0.02);
  cyl(support, steel, 0, 0.304, 0.19 * s, 0.037, 0.566);
  box(support, gold, 0, 0.176, 0, 0.512, 0.048, 0.261);
  for (const y of [0.336, 0.523])
    cyl(support, ink, 0, y, s * 0.078, 0.081, 0.142, "z");
  bake(support);
  support.visible = false;
  const socket = group(parent);
  function move(state: DoorState, production = false) {
    // Keep the same node and world matrix at handoff. Carrier and jamb share a datum.
    socket.position.set(0, 0, s * state.transfer * 1.37);
    if (state.detached && node.parent !== socket) socket.attach(node);
    if (state.detached) node.position.set(0, 0, 0);
    if (!state.detached && node.parent !== parent) {
      parent.attach(node);
      node.position.set(0, 0, 0);
    }

    support.visible = !production && state.detached;
    const progress = doorStages.indexOf(state.stage);
    inner.visible = progress >= 1;
    shell.visible = progress >= 2;
    regulator.visible = progress >= 9;
    electric.visible = progress >= 10;
    equipment.visible = progress >= 12;
    handle.visible = latch.visible = progress >= 9;
    support.position.set(x, 0, s * (0.91 + state.transfer * 1.37));
    pivot.rotation.y = s * state.open * 1.09;
    // Only the part above the belt is visible as the glass enters its pocket.
    if (glassMesh && previous !== state.window) {
      const g = glassMesh.geometry,
        attr = g.attributes.position;
      for (let u = 0; u <= 18; u++)
        for (let v = 0; v <= 8; v++) {
          const [x, y, z] = frame(u / 18, ((1 - state.window) * v) / 8);
          attr.setXYZ(u * 9 + v, x, y, z);
        }
      attr.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
      g.computeBoundingBox();
      previous = state.window;
    }
    pane.visible = progress >= 11 && state.window < 0.998;
    handle.position.z = s * state.handle * 0.042;
    latch.position.x = state.latched ? -0.012 : 0.012;
  }
  return {
    node,
    pivot,
    inner,
    shell,
    pane,
    support,
    socket,
    move,
    equipment,
    handle,
    latch,
    regulator,
    electric,
  };
}
export function frame(
  root: Part,
  paint: T.Material,
  split?: (key: string) => Part,
) {
  const part = (name: string) => (split ? split(name) : root);
  let p = root;
  const steps = quality ? 160 : 80;
  for (const s of sides) {
    const sideName = s < 0 ? "Left" : "Right";
    const flankPart = part(sideName + "BodySide"),
      fender = part("Front" + sideName + "Fender");
    for (const [a, b] of [
      [-2.16, -0.935],
      [0.893, 2.16],
    ])
      panel(
        a < 0 ? flankPart : fender,
        paint,
        Math.ceil(((b - a) * steps) / 4),
        12,
        (u, v) => flank(mix(a, b, u), v, s),
      );
    p = flankPart;
    panel(p, paint, 15, 6, (u, v) =>
      side(mix(-1.78 + 0.42 * v, -0.931, u), v, s),
    );
    p = part(sideName + "APillar");
    panel(p, paint, 6, 7, (u, v) =>
      side(mix(0.891 - 0.78 * v, 0.99 - 0.84 * v, u), v, s),
    );
    for (const x of [-0.929, -0.23, 0.887]) {
      p = part(sideName + (x < -0.5 ? "C" : x < 0 ? "B" : "A") + "Pillar");
      box(p, paint, x, 0.579, s * 0.754, 0.065, 0.724, 0.119, 0.026);
      box(p, ink, x, 0.612, s * 0.804, 0.029, 0.701, 0.032);
    }
    tube(
      part(sideName + "BPillar"),
      split ? paint : ink,
      0.043,
      curve((v) => side(-0.23 + 0.024 * v, v, s)),
    );
    tube(
      p,
      paint,
      0.037,
      curve((v) => side(0.99 - 0.84 * v, v, s)),
    );
    tube(
      part(sideName + "CPillar"),
      paint,
      0.039,
      curve((v) => side(-1.78 + 0.42 * v, v, s)),
    );
    tube(
      flankPart,
      paint,
      0.029,
      curve((v) => side(mix(-1.36, 0.15, v), 1, s)),
    );
    p = part(sideName + "Rocker");
    box(p, paint, 0, 0.204, s * 0.811, 1.88, 0.084, 0.126, 0.038);
    box(p, ink, 0, 0.186, s * 0.872, 1.879, 0.049, 0.041, 0.018);
    box(p, steel, 0, 0.216, s * 0.891, 1.83, 0.016, 0.014);
    for (const x of [-1.325, 1.325]) {
      p = x < 0 ? flankPart : fender;
      panel(p, ink, 32, 2, (u, v) => [
        x + 0.38 * Math.cos(Math.PI * u) * v,
        0.337 + 0.38 * Math.sin(Math.PI * u) * v,
        s * 0.647,
      ]);
      const lip = (u: number, r: number) => {
        const a = u * Math.PI,
          X = x + r * Math.cos(a);
        return [X, 0.337 + r * Math.sin(a), s * (width(X) + 0.005)];
      };
      panel(p, paint, 32, 3, (u, v) => lip(u, 0.38 + 0.034 * v));
      panel(p, dark, 32, 1, (u, v) => {
        const [X, Y, Z] = lip(u, 0.38);
        return [X, Y, Z - s * 0.235 * v];
      });
      for (const k of sides)
        box(p, dark, x + k * 0.386, 0.265, s * 0.775, 0.018, 0.16, 0.231);
    }
  }
  p = part("RoofPanel");
  panel(p, paint, 26, 16, (u, v) => {
    const x = mix(-1.36, 0.15, u),
      w = v * 2 - 1;
    return [x, roof(x) - 0.04 + 0.071 * (1 - w ** 4), w * rim(x)];
  });
  box(part("Firewall"), paint, 0.937, 0.565, 0, 0.059, 0.626, 1.336, 0.028);
  p = part("RearBodyStructure");
  box(p, paint, -1.61, 0.34, 0, 0.993, 0.071, 1.28, 0.032);
  box(p, paint, -2.119, 0.438, 0, 0.078, 0.252, 1.49, 0.032);
  for (const s of sides) {
    box(
      part("FrontLongitudinalMembers"),
      paint,
      1.554,
      0.68,
      s * 0.611,
      1.205,
      0.115,
      0.089,
      0.036,
    );
    box(p, paint, -2.086, 0.729, s * 0.669, 0.117, 0.55, 0.186, 0.041);
    box(p, paint, -1.948, 0.991, s * 0.724, 0.361, 0.073, 0.113, 0.033);
  }
  if (split) {
    const face = part("FrontCrossMember");
    for (const k of sides) {
      box(face, paint, 2.085, 0.591, k * 0.704, 0.136, 0.401, 0.124, 0.027);
      box(face, paint, 2.108, 0.753, k * 0.474, 0.082, 0.068, 0.485, 0.021);
      box(face, paint, 2.115, 0.558, k * 0.271, 0.072, 0.414, 0.061, 0.021);
    }
    box(face, paint, 2.094, 0.725, 0, 0.089, 0.052, 1.385);
    return;
  }
  panel(part("FrontCrossMember"), paint, 16, 8, (u, v) => [
    2.16,
    mix(bottom(2.16), belt(2.16), v),
    (2 * u - 1) *
      (width(2.16) -
        0.046 * (1 - v) ** 3 +
        0.009 * Math.sin(v * 6) -
        0.033 * v ** 12),
  ]);
}
export function closures(
  parent: Part,
  registry: Registry,
  paint: T.Material,
  equipped: boolean,
) {
  const frontGlass = equipped
    ? registry.add(parent, "WS", "Windshield", V(0.41, 1.18, 0))
    : new T.Group();
  const rearGlass = equipped ? group(parent) : new T.Group();
  for (const s of sides) {
    const edge = s > 0 ? 0.99 : -1.78,
      top = s > 0 ? 0.15 : -1.36;
    const cover = registry.add(
      parent,
      s > 0 ? "HD" : "TG",
      s > 0 ? "Hood" : "Tailgate",
      V(s * 1.14, 0.72, 0),
      V(s > 0 ? edge : top, s > 0 ? 0.934 : 1.391, 0),
    );
    const local = group(cover, -cover.position.x, -cover.position.y);
    const panelRoot = group(local);
    if (s < 0 && equipped) local.add(rearGlass);
    panel(panelRoot, paint, 34, 38, (u, v) => {
      const x = mix(edge, s * 2.156, u),
        w = v * 2 - 1;
      return [
        x,
        belt(x) +
          0.048 * (1 - w ** 4) +
          0.021 * Math.sin(u * Math.PI) * (1 - w * w) +
          0.012 * Math.exp(-((Math.abs(w) - 0.72) ** 2) / 0.002),
        w * (width(x) - 0.04),
      ];
    });
    for (const k of sides) {
      const line = curve((u) => {
        const x = mix(edge, s * 2.15, u);
        return [x, belt(x), k * (width(x) - 0.033)];
      });
      tube(panelRoot, ink, 0.007, line);
      tube(
        panelRoot,
        paint,
        0.022,
        line.map(([x, y, z]) => [x, y - 0.017, z - k * 0.053]),
      );
      box(
        panelRoot,
        steel,
        s > 0 ? 1.033 : -1.398,
        s > 0 ? 0.91 : 1.381,
        k * 0.491,
        0.149,
        0.04,
        0.065,
        0.017,
      );
      if (s > 0)
        tube(panelRoot, paint, 0.028, [
          [1.08, 0.909, k * 0.516],
          [1.56, 0.864, k * 0.354],
          [2.07, 0.778, k * 0.061],
        ]);
      else
        tube(
          panelRoot,
          paint,
          0.029,
          curve((v) => side(-1.78 + 0.42 * v, v, k)),
        );
    }
    if (s < 0) {
      box(panelRoot, paint, -2.124, 0.769, 0, 0.091, 0.455, 1.193, 0.042);
      box(panelRoot, ink, -1.396, 1.391, 0, 0.174, 0.041, 1.319, 0.018);
      box(panelRoot, steel, -2.175, 0.796, 0, 0.236, 0.026, 0.031, 0.011);
      box(panelRoot, dark, -2.176, 0.666, 0, 0.018, 0.108, 0.465);
    } else {
      box(panelRoot, steel, 2.056, 0.769, 0, 0.081, 0.073, 0.067);
      box(panelRoot, ink, 2.108, 0.721, 0, 0.068, 0.069, 0.112);
    }
    bake(panelRoot);
    if (equipped) {
      const glass = s > 0 ? frontGlass : rearGlass;
      const glassPoint = (u: number, v: number) => {
        const x = mix(edge, top, u),
          w = v * 2 - 1;
        return [
          x + s * 0.062 * (1 - w * w) * Math.sin(u * Math.PI),
          mix(belt(x), roof(x) - 0.04, u) + (0.052 + 0.019 * u) * (1 - w ** 4),
          w * mix(width(x) - 0.033, rim(x), u ** 1.32),
        ];
      };
      panel(glass, glazing, 16, 22, glassPoint);
      for (const a of [0, 1]) {
        tube(
          glass,
          ink,
          0.017,
          curve((v) => glassPoint(a, v), 18),
        );
        tube(
          glass,
          ink,
          0.018,
          curve((u) => glassPoint(u, a), 16),
        );
      }
    }
  }
  return { frontGlass, rearGlass };
}

function fascia(parent: Part, r: Registry, paint: T.Material) {
  for (const k of sides) {
    const trim = r.add(
      parent,
      k > 0 ? "BF" : "BR",
      k > 0 ? "Front bumper" : "Rear bumper",
      V(k * 1.01, -0.038, 0),
    );
    panel(trim, paint, 56, 12, (u, v) => {
      const w = u * 2 - 1;
      return [
        k * (2.19 - 0.142 * w ** 6 + 0.017 * Math.sin(v * Math.PI)),
        0.26 + 0.37 * v + 0.028 * w * w,
        0.807 * w,
      ];
    });
    for (const s of sides) {
      tube(trim, alu, 0.009, [
        [k * 2.048, 0.32, s * 0.78],
        [k * 2.185, 0.31, s * 0.55],
        [k * 2.192, 0.313, s * 0.28],
      ]);
      for (let j = 0; j < 3; j++) {
        const z = s * (0.42 + j * 0.105),
          y = belt(k * 2.171) - 0.062;
        cyl(trim, steel, k * 2.187, y, z, 0.036, 0.044, "x");
        cyl(trim, ink, k * 2.21, y, z, 0.03, 0.014, "x");
        cyl(trim, k > 0 ? strip : red, k * 2.222, y, z, 0.019, 0.014, "x");
      }
    }
    if (k < 0) {
      box(trim, ink, -2.163, 0.739, 0, 0.064, 0.121, 1.4, 0.023);
      box(trim, red, -2.201, 0.77, 0, 0.015, 0.022, 1.45, 0.007);
    }
    box(trim, paint, k * 2.094, 0.414, 0, 0.154, 0.299, 1.55, 0.033);
    box(trim, ink, k * 2.16, 0.3, 0, 0.099, 0.111, 1.58, 0.044);
    for (const s of sides) {
      const lamp = (u: number, v: number) => {
        const X = 2.171 - 0.304 * ease(u, 0.53, 1);
        const Z = u < 0.53 ? 0.275 + (0.485 * u) / 0.53 : width(X) - 0.019;
        return [k * X, belt(X * k) - 0.108 + 0.078 * v + 0.018 * u, s * Z];
      };
      panel(trim, ink, 40, 2, lamp);
      for (let j = 0; j < 6; j++) {
        const [x, y, z] = lamp(0.061 + j * 0.079, 0.32);
        cyl(trim, steel, x + k * 0.011, y, z, 0.021, 0.019, "x", 16);
        cyl(
          trim,
          k > 0 ? alu : red,
          x + k * 0.022,
          y,
          z,
          0.015,
          0.007,
          "x",
          16,
        );
      }
      panel(trim, k > 0 ? strip : red, 40, 1, (u, v) => {
        const [x, y, z] = lamp(u, 0.59 + 0.24 * v);
        return [x + 0.009 * k, y, z + 0.008 * s];
      });
    }
    if (k > 0) {
      box(trim, ink, 2.201, 0.465, 0, 0.043, 0.257, 1.026, 0.021);
      for (let j = -11; j <= 11; j++)
        box(
          trim,
          dark,
          2.226,
          0.462,
          j * 0.04,
          0.013,
          0.204,
          0.009,
        ).rotation.x = 0.29;
      for (let i = 0; i < 6; i++)
        box(trim, dark, 2.23, 0.357 + i * 0.038, 0, 0.01, 0.012, 0.93);
      for (const s of sides) {
        box(trim, ink, 2.185, 0.46, s * 0.657, 0.04, 0.203, 0.141, 0.019);
        box(trim, strip, 2.209, 0.505, s * 0.69, 0.012, 0.118, 0.017);
        box(trim, ink, 2.166, 0.634, s * 0.162, 0.022, 0.076, 0.33);
      }
    }
    bake(trim);
  }
}
function engine(p: Part) {
  box(p, steel, 1.54, 0.474, -0.052, 0.568, 0.439, 0.688, 0.048);
  box(p, ink, 1.537, 0.706, -0.046, 0.525, 0.109, 0.647, 0.048);
  box(p, dark, 1.584, 0.762, -0.036, 0.329, 0.027, 0.453, 0.012);
  for (let i = 0; i < 4; i++) {
    box(p, alu, 1.634, 0.783, -0.192 + i * 0.094, 0.177, 0.014, 0.017);
    tube(p, steel, 0.025, [
      [1.792, 0.697, -0.206 + i * 0.113],
      [1.853, 0.556, -0.206 + i * 0.113],
      [1.713, 0.368, -0.143 + i * 0.067],
    ]);
  }
  cyl(p, gold, 1.405, 0.763, -0.219, 0.045, 0.034);
  cyl(p, alu, 1.552, 0.433, 0.346, 0.187, 0.316, "z");
  for (let j = 0; j < 5; j++)
    cyl(p, dark, 1.552, 0.433, 0.27 + 0.038 * j, 0.192, 0.014, "z");
  box(p, ink, 1.214, 0.643, 0.444, 0.301, 0.239, 0.261, 0.017);
  for (const k of sides)
    cyl(p, k > 0 ? red : steel, 1.218, 0.779, 0.444 + k * 0.081, 0.026, 0.043);
  box(p, dark, 1.208, 0.641, -0.448, 0.298, 0.202, 0.21, 0.039);
  box(p, ink, 1.192, 0.708, -0.198, 0.241, 0.123, 0.199, 0.017);
  box(p, steel, 1.969, 0.507, 0, 0.081, 0.421, 1.07, 0.03);
  for (let j = -12; j <= 12; j++)
    box(p, ink, 1.919, 0.504, j * 0.04, 0.016, 0.376, 0.023);
  cyl(p, 0xd9d4bc, 1.743, 0.61, 0.49, 0.092, 0.159);
  cyl(p, 0x2c84bc, 1.743, 0.711, 0.49, 0.058, 0.048);
  tube(p, ink, 0.047, [
    [1.22, 0.72, -0.434],
    [1.426, 0.761, -0.419],
    [1.673, 0.701, -0.415],
    [1.736, 0.619, -0.317],
  ]);
  tube(p, ink, 0.022, [
    [1.907, 0.661, 0.402],
    [1.774, 0.677, 0.361],
    [1.54, 0.687, 0.269],
  ]);
  tube(p, 0x9b4226, 0.012, [
    [1.218, 0.78, 0.525],
    [1.069, 0.765, 0.493],
    [1.055, 0.755, -0.221],
    [1.129, 0.747, -0.244],
  ]);
  for (const k of sides) cyl(p, steel, 1.37, 0.69, k * 0.585, 0.091, 0.076);
  bake(p);
}
function cabin(r: Registry, parent: Part) {
  const dash = r.add(parent, "IP", "Instrument panel", V(0.09, 0.85, 1.32));
  box(dash, dark, 0.776, 0.777, 0, 0.336, 0.211, 1.486, 0.071);
  box(dash, ink, 0.592, 0.791, 0, 0.066, 0.09, 1.355, 0.028);
  box(dash, steel, 0.548, 0.78, 0, 0.014, 0.02, 1.247);
  box(dash, ink, 0.626, 0.91, 0, 0.066, 0.196, 0.34, 0.018);
  box(dash, 0x325a74, 0.588, 0.914, 0, 0.012, 0.16, 0.311);
  for (const k of sides) {
    cyl(dash, ink, 0.56, 0.867, -0.371 + k * 0.069, 0.064, 0.073, "x");
    cyl(dash, steel, 0.517, 0.867, -0.371 + k * 0.069, 0.056, 0.015, "x");
    box(dash, ink, 0.548, 0.816, k * 0.59, 0.062, 0.113, 0.134, 0.021);
    for (let j = 0; j < 4; j++)
      box(dash, steel, 0.514, 0.782 + j * 0.02, k * 0.59, 0.013, 0.009, 0.109);
  }
  const helm = group(dash, 0.433, 0.844, -0.371);
  helm.rotation.z = -0.35;
  mesh(helm, new T.TorusGeometry(0.158, 0.018, 8, 32), ink).rotation.y =
    Math.PI / 2;
  cyl(helm, ink, 0.061, 0, 0, 0.068, 0.215, "x");
  box(helm, steel, 0, 0, 0, 0.025, 0.035, 0.309, 0.012);
  box(helm, dark, -0.038, 0, 0, 0.038, 0.101, 0.13, 0.018);
  box(dash, ink, 0.117, 0.391, 0, 0.927, 0.252, 0.212, 0.044);
  cyl(dash, steel, 0.296, 0.565, 0, 0.023, 0.122);
  cyl(dash, ink, 0.296, 0.638, 0, 0.041, 0.062);
  for (let j = -1; j <= 1; j++) {
    box(
      dash,
      alu,
      0.69,
      0.46,
      -0.39 + j * 0.095,
      0.047,
      0.106,
      0.064,
      0.012,
    ).rotation.z = 0.34;
    cyl(dash, ink, 0.561, 0.884, -0.37 + j * 0.102, 0.047, 0.034, "x");
    cyl(dash, strip, 0.542, 0.884, -0.37 + j * 0.102, 0.034, 0.006, "x");
  }
  bake(dash);
  for (const i of [0, 1, 2, 3]) {
    const k = i % 2 ? 1 : -1,
      x = i < 2 ? 0.068 : -0.662;
    const seat = r.add(
      parent,
      "S" + positions[i],
      (i < 2 ? "Front " : "Rear ") + (k > 0 ? "right" : "left") + " seat",
      V(i < 2 ? 0.21 : -0.31, 1.37, k * 0.52),
    );
    const p = group(seat, x, 0, k * 0.378);
    for (const j of sides) {
      box(p, steel, 0, 0.339, j * 0.171, 0.481, 0.058, 0.036);
      box(p, 0x57473d, 0, 0.514, j * 0.187, 0.487, 0.189, 0.101, 0.048);
      box(
        p,
        0x57473d,
        -0.192,
        0.773,
        j * 0.19,
        0.17,
        0.546,
        0.119,
        0.056,
      ).rotation.z = 0.174;
      cyl(p, alu, -0.243, 1.059, j * 0.068, 0.009, 0.13);
    }
    box(p, ink, 0, 0.414, 0, 0.483, 0.115, 0.443, 0.046);
    box(p, 0x766152, 0, 0.529, 0, 0.464, 0.114, 0.321, 0.049);
    box(p, 0x766152, -0.202, 0.766, 0, 0.156, 0.536, 0.331, 0.066).rotation.z =
      0.174;
    for (let j = 0; j < 5; j++)
      box(
        p,
        0x483a32,
        -0.09 - j * 0.011,
        0.653 + j * 0.066,
        0,
        0.016,
        0.006,
        0.285,
      );
    box(p, 0x524339, -0.244, 1.149, 0, 0.135, 0.148, 0.255, 0.029);
    box(p, red, 0.072, 0.537, -k * 0.249, 0.068, 0.029, 0.045);
    for (const side of sides) {
      const bolster = mesh(
        p,
        new T.SphereGeometry(1, 14, 12),
        0x403831,
        -0.131,
        0.82,
        0.183 * side,
      );
      bolster.scale.set(0.086, 0.265, 0.052);
      bolster.rotation.z = 0.22;
    }
    for (const side of sides) {
      box(p, ink, 0, 0.372, side * 0.172, 0.44, 0.025, 0.051);
      cyl(p, steel, -0.166, 0.483, side * 0.224, 0.044, 0.023, "z");
      for (const end of sides)
        cyl(p, alu, end * 0.203, 0.37, side * 0.172, 0.014, 0.019);
      box(p, 0x998575, 0.012, 0.588, 0.15 * side, 0.392, 0.003, 0.004);
    }
    box(p, ink, 0.072, 0.47, -k * 0.249, 0.062, 0.109, 0.043, 0.007);
    bake(seat);
  }
}
function makeWheel() {
  const w = new T.Group();
  const profile = [
    [0.225, -0.106],
    [0.291, -0.106],
    [0.326, -0.081],
    [0.335, -0.064],
    [0.335, 0.065],
    [0.326, 0.085],
    [0.29, 0.109],
    [0.224, 0.109],
    [0.224, -0.106],
  ];
  mesh(
    w,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      quality ? 48 : 24,
    ),
    rubber,
  ).rotation.x = Math.PI / 2;
  for (const z of [-0.044, 0, 0.044])
    mesh(w, new T.TorusGeometry(0.335, 0.003, 4, 40), ink, 0, 0, z);
  mesh(w, new T.TorusGeometry(0.218, 0.012, 6, 40), alu, 0, 0, 0.11);
  cyl(w, dark, 0, 0, 0.045, 0.064, 0.138, "z");
  for (let i = 0; i < 5; i++) {
    const spoke = group(w);
    spoke.rotation.z = (i * 2 * Math.PI) / 5;
    for (const k of sides)
      box(
        spoke,
        alu,
        k * 0.026,
        0.134,
        0.105,
        0.023,
        0.176,
        0.021,
        0.007,
      ).rotation.z = -k * 0.24;
  }
  cyl(w, alu, 0, 0, 0.12, 0.026, 0.01, "z");

  const treadBand = new T.Group();
  treadBand.userData.fine = true;
  for (let j = 0; j < (quality ? 56 : 32); j++) {
    const tread = group(treadBand);
    tread.rotation.z = (j * 2 * Math.PI) / (quality ? 56 : 32);
    for (const k of sides)
      box(tread, ink, 0, 0.335, k * 0.04, 0.012, 0.004, 0.058).rotation.y =
        k * 0.36;
  }
  for (const radius of [0.246, 0.295])
    mesh(w, new T.TorusGeometry(radius, 0.003, 4, 48), ink, 0, 0, 0.104);
  cyl(w, ink, 0, 0.192, 0.122, 0.008, 0.047, "z", 8);
  cyl(w, steel, 0, 0.192, 0.146, 0.009, 0.012, "z", 8);
  mesh(w, new T.TorusGeometry(0.058, 0.006, 5, 30), alu, 0, 0, 0.115);
  for (let j = 0; j < 5; j++) {
    const q = group(w);
    q.rotation.z = j * Math.PI * 0.4;
    cyl(q, ink, 0, 0.042, 0.122, 0.014, 0.008, "z", 10);
  }
  cyl(w, ink, 0.139, 0.146, 0.115, 0.008, 0.038, "z");
  for (const r of [0.236, 0.27, 0.294])
    mesh(w, new T.TorusGeometry(r, 0.002, 5, 48), rubber, 0, 0, 0.109);
  bake(w);
  bake(treadBand);
  w.add(treadBand);
  return w;
}
const wheel = makeWheel();

function runningGear(r: Registry, parent: Part, i: number) {
  const s = i % 2 ? 1 : -1,
    x = i < 2 ? 1.325 : -1.325;
  const key = positions[i];
  const mount = V(x, 0.337, s * 0.804);
  const suspension = r.add(
    parent,
    "AX" + key,
    "Suspension · " + key,
    V(0, 0.024, s * 0.51),
    mount,
  );
  const stationary = group(suspension);
  cyl(stationary, dark, 0, 0, -s * 0.191, 0.094, 0.258, "z");
  cyl(stationary, steel, 0, 0.128, -s * 0.289, 0.043, 0.386);
  box(stationary, dark, 0, -0.036, -s * 0.318, 0.099, 0.074, 0.419);
  for (let j = 0; j < 6; j++)
    mesh(
      stationary,
      new T.TorusGeometry(0.061, 0.009, 4, 16),
      steel,
      0,
      0.109 + j * 0.03,
      -s * 0.289,
    ).rotation.x = Math.PI / 2;
  box(stationary, 0xbe4321, 0.137, 0.01, s * 0.015, 0.065, 0.173, 0.068, 0.024);
  box(stationary, 0x752812, 0.139, 0.01, s * 0.052, 0.043, 0.109, 0.014, 0.006);
  const disc = group(suspension);
  cyl(disc, alu, 0, 0, 0, 0.168, 0.023, "z", 48);
  cyl(disc, steel, 0, 0, s * 0.017, 0.077, 0.045, "z");
  for (let j = 0; j < 26; j++)
    cyl(
      disc,
      dark,
      0.139 * Math.cos(j * 0.242),
      0.139 * Math.sin(j * 0.242),
      s * 0.012,
      0.005,
      0.003,
      "z",
      5,
    );
  for (const radius of [0.089, 0.119, 0.154, 0.161])
    mesh(
      disc,
      new T.TorusGeometry(radius, 0.0012, 4, 48),
      steel,
      0,
      0,
      s * 0.0118,
    );
  for (const sign of sides) {
    const strut = box(
      stationary,
      steel,
      sign * 0.104,
      -0.065,
      -s * 0.34,
      0.041,
      0.046,
      0.36,
    );
    strut.rotation.y = -sign * s * 0.46;
    cyl(stationary, ink, sign * 0.18, -0.065, -s * 0.495, 0.042, 0.063, "x");
  }
  bake(stationary);
  bake(disc);
  const tire = r.add(
    parent,
    "W" + key,
    "Wheel · " + key,
    V(0, 0, s * 1.31),
    mount,
  );
  const spinning = group(tire);
  const bolts = group(spinning);
  for (let j = 0; j < 5; j++) {
    const q = group(bolts);
    q.rotation.z = j * Math.PI * 0.4;
    cyl(q, alu, 0, 0.042, s * 0.128, 0.009, 0.014, "z", 6);
  }
  bake(bolts);
  const outer = wheel.clone();
  spinning.add(outer);
  if (s < 0) outer.rotation.y = Math.PI;
  return { s, tire, disc, bolts, spinning, stationary, suspension };
}
export function vehicle(scene: Part) {
  const root = group(scene, 0, 0.58),
    registry = new Registry();
  const skid = group(root),
    base = registry.add(root, "PAN", "Floor pan & frame");
  const body = group(root),
    trim = group(root),
    mechanical = group(root);
  const skin = registry.add(body, "BIW", "Body structure");
  const equipped = true;
  const paint = new T.MeshPhysicalMaterial({
    color: 0xc4cad1,
    roughness: 0.29,
    metalness: 0.65,
    clearcoat: quality === 2 ? 0.88 : 0.48,
    clearcoatRoughness: 0.14,
    side: T.DoubleSide,
  });
  box(base, steel, -0.53, 0.22, 0, 2.93, 0.074, 1.179, 0.034);
  for (let j = -8; j <= 4; j++)
    box(base, alu, j * 0.23, 0.268, 0, 0.068, 0.047, 1.1);
  for (const s of sides) {
    box(skid, dark, 0, -0.076, s * 0.52, 4.56, 0.113, 0.113);
    box(base, steel, 0, 0.207, s * 0.562, 4.09, 0.123, 0.116);
    box(base, alu, 0, 0.289, s * 0.713, 1.85, 0.157, 0.091);
    box(base, steel, s * 1.91, 0.37, 0, 0.139, 0.261, 1.25, 0.035);
    for (const k of sides) {
      box(skid, alu, s * 0.788, 0.019, k * 0.521, 0.144, 0.277, 0.147);
      cyl(
        base,
        steel,
        s * 1.325,
        0.411,
        k * 0.543,
        0.103,
        0.312,
        "y",
        20,
        0.079,
      );
      cyl(base, dark, s * 1.325, 0.572, k * 0.543, 0.066, 0.022);
      cyl(base, alu, s * 1.325, 0.59, k * 0.543, 0.032, 0.021, "y", 6);
    }
    box(skid, steel, s * 1.72, -0.046, 0, 0.126, 0.059, 1.374);
  }
  bake(skid);
  bake(base);
  frame(skin, paint);
  bake(skin);
  const doors = positions.map((_, i) =>
    door(body, registry, i, paint, equipped),
  );
  const glass = closures(body, registry, paint, equipped);
  const wheels = equipped
    ? positions.map((_, i) => runningGear(registry, root, i))
    : [];
  if (equipped) {
    engine(
      registry.add(
        mechanical,
        "ICE",
        "Engine & transmission",
        V(0.19, 1.94, 0),
      ),
    );
    cabin(registry, trim);
    fascia(trim, registry, paint);
    box(trim, ink, -0.027, 0.313, 0, 1.83, 0.032, 1.564);
    for (const k of sides) {
      box(trim, dark, 0, 0.305, k * 0.733, 1.844, 0.111, 0.113, 0.019);
      box(trim, ink, -1.416, 0.523, k * 0.533, 0.674, 0.378, 0.205, 0.066);
    }
    box(trim, ink, -1.532, 0.389, 0, 1.101, 0.038, 1.246);
  }
  const assists = sides.map((s) => {
    const mount = group(body, 1.16, 0.672, s * 0.661);
    cyl(mount, ink, 0, 0.134, 0, 0.021, 0.268);
    const piston = cyl(mount, alu, 0, 0.268, 0, 0.011, 0.39);
    return { mount, piston };
  });
  function openHood(angle: number) {
    registry.parts.get("HD")!.node.rotation.z = angle;
    const dx = 0.99 + 0.483 * Math.cos(angle) - 1.16,
      dy = 0.934 + 0.483 * Math.sin(angle) - 0.672;
    for (const { mount, piston } of assists) {
      mount.rotation.z = -Math.atan2(dx, dy);
      piston.position.y = Math.hypot(dx, dy) - 0.195;
    }
  }
  return {
    openHood,
    root,
    registry,
    skid,
    paint,
    doors,
    wheels,
    glass,
    trim,
    mechanical,
  };
}
export type Car = ReturnType<typeof vehicle>;
