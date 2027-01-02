import { pattern } from "./assets";
import { surface, pbr } from "./surfaces";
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
export const colors = {
  Silver: 0x99a5b6,
  Midnight: 0x193754,
  Pearl: 0xe6e4dc,
  Graphite: 0x181c20,
  Deep: 0x661428,
  Industrial: 0x817a6f,
};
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
  // Keep panel boundaries intact and thin out the interior tessellation on Performance.
  if (quality === 0) {
    if (n > 14) n = Math.ceil(n * 0.63);
    if (m > 10) m = Math.ceil(m * 0.63);
  }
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
// Common longitudinal rails for the independent closures and wing skins.
const endX = 1.907;
const width = (x: number) =>
  0.899 +
  0.034 * Math.exp(-(((Math.abs(x) - 1.32) / 0.53) ** 2)) -
  0.032 * ease(Math.abs(x), 1.51, 1.95);
const belt = (x: number) =>
  1.005 -
  0.036 * x -
  0.121 * ease(x, 1.16, 2.28) -
  0.109 * ease(-x, 1.52, 2.28);
const bottom = (x: number) => {
  const d = Math.abs(Math.abs(x) - 1.325);
  return d < 0.386
    ? 0.337 + Math.sqrt(0.386 ** 2 - d * d)
    : 0.184 + 0.041 * ease(Math.abs(x), 1.67, 1.91);
};
export const roof = (x: number) =>
  1.509 -
  0.062 * (x + 0.51) ** 2 -
  0.374 * ease(x, 0.02, 1.12) -
  0.32 * ease(-x, 1.05, 1.95);
const rim = (x: number) => 0.681 + 0.108 * Math.max(0, 1.4 - roof(x));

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
const flank = (x: number, v: number, s: number) => {
  const y = mix(bottom(x), belt(x), v);
  const contour =
    0.016 * Math.exp(-(((y - belt(x) + 0.132) / 0.061) ** 2)) -
    0.018 * Math.exp(-(((y - 0.344 - 0.028 * x) / 0.073) ** 2));
  const z =
    width(x) -
    0.045 * (1 - v) ** 3 +
    0.012 * Math.sin(Math.PI * v) +
    contour * Math.sqrt(Math.max(0, Math.sin(Math.PI * v))) -
    0.045 * v ** 7;
  return [x, y, s * z];
};
function crown(w: number, k: number) {
  return belt(k * endX) + 0.045 * (1 - w ** 4) - 0.01 * (1 - w * w);
}
function brow(w: number) {
  return 2.205 - 0.098 * w * w - 0.2 * w ** 8;
}
function facePoint(k: number, w: number, v: number, lift = 0) {
  const x =
    brow(w) +
    (0.018 * Math.sin(v * Math.PI) - 0.036 * (1 - v) ** 5) * (1 - w ** 4);
  const [_, y, z] = flank(k * endX, v, 1);
  return [
    k * (x + lift * (1 - 0.76 * w ** 6)),
    y + v * (crown(w, k) - belt(k * endX)),
    w * (z + lift * w ** 4),
  ];
}
const side = (x: number, v: number, s: number) => [
  x,
  mix(
    mix(belt(x), roof(x) - 0.04, v),
    mix(belt(0.99), roof(0.15) - 0.04, v),
    ease(x + 0.78 * v, 0.01, 0.88),
  ),
  s * mix(width(x) - 0.045, rim(x), v ** 1.32),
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
    exterior = group(local),
    pane = group(local),
    handle = group(local),
    latch = group(local);
  const frame = (u: number, v: number) => {
    const point = side(
      mix(a + (front ? 0.024 : 0) * v, b - (front ? 0.78 : -0.018) * v, u),
      v,
      s,
    );
    point[1] -= 0.029 * v;
    point[2] += s * 0.01 * v;
    return point;
  };
  // Seat the glass within the weatherstrip, clear of the sloping front post.
  function glassPoint(u: number, height: number) {
    const v = mix(0.047, 0.944, height);
    const span = frame(1, v)[0] - frame(0, v)[0];
    return frame(mix(0.026 / span, 1 - (front ? 0.058 : 0.026) / span, u), v);
  }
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
    panel(pane, glazing, 18, 8, glassPoint);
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
        shell,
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
      shell,
      ink,
      0.012,
      curve((u) => frame(u, 1)),
    );
    const hx = a + 0.163;
    const grip = flank(hx, 1 - 0.115 / (belt(hx) - bottom(hx)), s);
    box(handle, ink, hx, grip[1], grip[2], 0.206, 0.039, 0.012, 0.006);
    for (const q of [0, 1]) {
      const t = (q === 0 && front) || (q === 1 && !front);
      panel(exterior, ink, 3, 24, (u, v) => {
        const point = frame(
          q + (q === 0 ? 1 : -1) * u * (t ? 0.052 : 0.019),
          v,
        );
        point[2] += s * 0.019;
        return point;
      });
    }
    tube(
      exterior,
      steel,
      0.006,
      curve((u) => {
        const a = frame(u, 0);
        a[2] += s * 0.016;
        return a;
      }),
    );
    for (let j = 0; j < 4; j++)
      box(
        equipment,
        steel,
        x + j * 0.026,
        0.632,
        s * 0.688,
        0.019,
        0.011,
        0.036,
        0.003,
      );
    cyl(
      equipment,
      pbr("PerforatedMetal", 0x24292c),
      b - 0.177,
      0.439,
      s * 0.667,
      0.068,
      0.007,
      "z",
      32,
    );

    box(
      handle,
      alu,
      hx,
      grip[1],
      grip[2] + s * 0.009,
      0.166,
      0.021,
      0.019,
      0.004,
    );
    box(latch, alu, a, 0.741, s * 0.823, 0.021, 0.067, 0.051, 0.006);
    if (front) {
      box(exterior, ink, 0.697, 1, s * 0.891, 0.098, 0.065, 0.196, 0.026);
      const mirror = (u: number, v: number) => {
        const a = 2 * Math.PI * u,
          b = Math.PI * 0.5 * v;
        return [
          0.615 + 0.148 * Math.sin(b) + 0.021 * Math.cos(a),
          1.05 + 0.064 * Math.sin(a) * Math.cos(b),
          s * (1.002 + 0.139 * Math.cos(a) * Math.cos(b)),
        ];
      };
      panel(exterior, paint, 40, 12, mirror);
      const glass = pbr("MachinedSteel", 0xd5d9df);
      panel(exterior, glass, 40, 4, (u, v) => {
        const [x, y, z] = mirror(u, 0);
        return [mix(x, 0.616, v), mix(y, 1.05, v), mix(z, s * 1.002, v)];
      });
      tube(
        exterior,
        ink,
        0.009,
        curve((u) => mirror(u, 0), 40),
        40,
      );
      tube(
        exterior,
        strip,
        0.005,
        curve((v) => mirror(0.548 + 0.44 * v, 0.32), 24),
        24,
      );
    }
  }
  [inner, regulator, electric, shell, equipment, handle, latch].forEach(bake);
  bake(exterior);
  exterior.name = "Outer trim";
  equipment.add(exterior);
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
      const columns = attr.count / 9 - 1;
      for (let u = 0; u <= columns; u++)
        for (let v = 0; v <= 8; v++) {
          const [x, y, z] = glassPoint(
            u / columns,
            ((1 - state.window) * v) / 8,
          );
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
    glassPoint,
    exterior,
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
      [-endX, -0.935],
      [0.893, endX],
    ])
      panel(
        a < 0 ? flankPart : fender,
        paint,
        Math.ceil(((b - a) * steps) / 2),
        28,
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
      const upper = side(x, 0, s);
      tube(p, split ? paint : ink, 0.036, [
        [x, 0.878, s * 0.754],
        [x, 0.933, s * 0.792],
        upper,
      ]);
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
    box(p, ink, 0, 0.204, s * 0.851, 1.91, 0.099, 0.133, 0.011);
    box(p, ink, 0, 0.186, s * 0.872, 1.879, 0.049, 0.041, 0.018);
    box(p, steel, 0, 0.216, s * 0.918, 1.83, 0.009, 0.006);
    for (const x of [-1.325, 1.325]) {
      p = x < 0 ? flankPart : fender;
      panel(p, ink, 16, 3, (u, v) => [
        x - 0.384 + 0.768 * u,
        0.695 + 0.062 * v,
        s * 0.659,
      ]);
      const lip = (u: number, r: number) => {
        const a = u * Math.PI,
          X = x + r * Math.cos(a);
        return [X, 0.337 + r * Math.sin(a), s * (width(X) + 0.005)];
      };
      panel(p, ink, 52, 6, (u, v) => {
        const [X, Y, Z] = lip(u, 0.376 + 0.042 * v);
        return [X, Y, Z + s * (0.012 * Math.sin(Math.PI * v) + 0.007)];
      });
      panel(p, paint, 52, 4, (u, v) => {
        const [X, Y, Z] = lip(u, 0.418 + 0.034 * v);
        return [X, Y, Z + s * (0.007 - 0.016 * v)];
      });
      if (x < 0 && s > 0)
        tube(
          p,
          ink,
          0.003,
          curve((u) => {
            const X = -1.467 + 0.084 * Math.cos(2 * Math.PI * u);
            return flank(X, 0.71 + 0.22 * Math.sin(2 * Math.PI * u), s);
          }, 40),
          40,
        );
      panel(p, ink, 48, 2, (u, v) => {
        const [X, Y, Z] = lip(u, 0.375);
        return [X, Y, s * (0.53 + 0.402 * v)];
      });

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
  box(p, paint, -1.823, 0.34, 0, 0.554, 0.071, 1.28, 0.032);
  box(p, paint, -1.313, 0.418, 0, 0.498, 0.051, 0.804, 0.02);
  box(p, paint, -1.998, 0.438, 0, 0.078, 0.252, 1.49, 0.032);
  for (const s of sides) {
    box(
      part("FrontLongitudinalMembers"),
      paint,
      1.554,
      0.729,
      s * 0.592,
      1.002,
      0.115,
      0.089,
      0.036,
    );
    box(p, paint, -1.937, 0.729, s * 0.669, 0.117, 0.55, 0.186, 0.041);
    box(p, paint, -1.78, 0.939, s * 0.724, 0.361, 0.073, 0.113, 0.033);
  }
  if (split) {
    const face = part("FrontCrossMember");
    for (const k of sides) {
      box(face, paint, 1.947, 0.591, k * 0.704, 0.136, 0.401, 0.124, 0.027);
      box(face, paint, 2.003, 0.753, k * 0.474, 0.082, 0.068, 0.485, 0.021);
      box(face, paint, 2.115, 0.558, k * 0.271, 0.072, 0.414, 0.061, 0.021);
    }
    box(face, paint, 1.967, 0.725, 0, 0.089, 0.052, 1.385);
    return;
  }
  box(part("FrontCrossMember"), dark, 2.017, 0.505, 0, 0.081, 0.228, 1.32);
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
      V(s > 0 ? edge : top, s > 0 ? belt(edge) : roof(top) - 0.04, 0),
    );
    const local = group(cover, -cover.position.x, -cover.position.y);
    const panelRoot = group(local);
    if (s < 0 && equipped) local.add(rearGlass);
    const deck = (u: number, w: number) => {
      const sideX = mix(edge, s * endX, u);
      const t = Math.sin(Math.PI * u);
      const y =
        belt(sideX) +
        (0.045 - 0.01 * u) * (1 - w ** 4) +
        t *
          (0.014 * (1 - w * w) +
            0.012 * Math.exp(-(((Math.abs(w) - 0.67) / 0.05) ** 2))) +
        0.01 * u * (w * w - w ** 4);
      return [mix(edge, s * brow(w), u), y, w * (width(sideX) - 0.045)];
    };
    panel(panelRoot, paint, 46, 72, (u, v) => deck(u, 2 * v - 1));
    tube(
      panelRoot,
      ink,
      0.004,
      curve((v) => deck(1, v * 2 - 1), 64),
      64,
    );
    panel(panelRoot, ink, 64, 1, (u, v) => {
      const [x, y, z] = deck(1, 2 * u - 1);
      return [x - s * 0.004 * v, y - 0.024 * v, z];
    });
    for (const k of sides) {
      const line = curve((u) => deck(u, k), 28);
      tube(panelRoot, ink, 0.004, line, 28);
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
        s > 0 ? 0.91 : 1.244,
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
      tube(
        panelRoot,
        ink,
        0.013,
        curve((v) => {
          const w = 2 * v - 1;
          return [-1.351, roof(top) - 0.069 + 0.071 * (1 - w ** 4), w * 0.653];
        }, 24),
        24,
      );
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
          // Leave the edge bead inside the opening. Both end seals have
          // thickness even when the glass is at its final bonded position.
          x +
            s *
              (0.021 * (2 * u - 1) +
                0.062 * (1 - w * w) * Math.sin(u * Math.PI)),
          (s > 0
            ? mix(belt(edge), roof(top) - 0.04, u)
            : mix(belt(x), roof(x) - 0.04, u)) +
            (0.052 + 0.019 * u) * (1 - w ** 4),
          w *
            (mix(width(x) - 0.045, rim(x), u ** 1.32) -
              (s > 0 ? 0.023 : 0.055)),
        ];
      };
      panel(glass, glazing, 24, 40, glassPoint);
      if (s > 0) {
        // The mirror is bonded to the inside of the windshield.
        tube(glass, ink, 0.011, [
          [0.265, 1.461, 0],
          [0.233, 1.363, 0],
          [0.143, 1.32, 0],
        ]);
        box(glass, dark, 0.131, 1.32, 0, 0.043, 0.075, 0.244, 0.014);
        box(glass, steel, 0.108, 1.32, 0, 0.005, 0.064, 0.227, 0.002);
      } else {
        for (let j = 1; j < 14; j++)
          tube(
            glass,
            0x452f23,
            0.00085,
            curve((v) => glassPoint(0.1 + j * 0.057, 0.06 + 0.88 * v)),
            12,
          );
        tube(glass, ink, 0.011, [
          [-1.782, 1.115, 0],
          [-1.769, 1.131, -0.13],
          [-1.76, 1.137, -0.37],
        ]);
        tube(glass, ink, 0.009, [
          [-1.761, 1.135, -0.52],
          [-1.76, 1.137, -0.135],
        ]);
      }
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

export const lighting = {
  beam: new T.MeshStandardMaterial({
    color: 0x8296ab,
    metalness: 0.83,
    roughness: 0.16,
    emissive: 0xe5f5ff,
    emissiveIntensity: 0.09,
    side: T.DoubleSide,
  }),
  brake: new T.MeshStandardMaterial({
    color: 0x810a0a,
    emissive: 0xff0e01,
    emissiveIntensity: 0.24,
    side: T.DoubleSide,
  }),
  turn: new T.MeshStandardMaterial({
    color: 0x36291e,
    emissive: 0xff7400,
    emissiveIntensity: 0,
    side: T.DoubleSide,
  }),
};
function fascia(parent: Part, r: Registry, paint: T.Material) {
  const black = pbr("BlackPlastic", 0x080b10),
    satin = pbr("BrushedAluminium", 0x98a2ad);
  const lens = new T.MeshPhysicalMaterial({
    color: 0x748da3,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    metalness: 0.52,
    roughness: 0.1,
    clearcoat: 1,
    side: T.DoubleSide,
  });
  for (const k of sides) {
    const front = k === 1;
    const p = r.add(
      parent,
      front ? "BF" : "BR",
      front ? "Front bumper" : "Rear bumper",
      V(k * 1.01, -0.038, 0),
    );
    const f = (w: number, v: number, lift = 0) => facePoint(k, w, v, lift);
    const band = (
      m: T.Material | number,
      a: number,
      b: number,
      lo: number,
      hi: number,
      lift: number,
    ) => panel(p, m, 60, 4, (u, v) => f(mix(a, b, u), mix(lo, hi, v), lift));
    panel(p, paint, 86, 26, (u, v) => f(2 * u - 1, v * 0.993));
    band(black, -1, 1, -0.064, 0.064, 0.004);
    band(satin, -0.84, 0.84, -0.037, -0.021, 0.012);
    if (front) {
      const grille = (u: number, v: number, lift: number) =>
        f(
          (2 * u - 1) * (0.58 + 0.104 * (1 - v) - 0.046 * Math.exp(-v * 22)),
          0.084 + 0.438 * v - 0.027 * (2 * u - 1) ** 4,
          lift,
        );
      panel(p, black, 60, 12, (u, v) => grille(u, v, 0.008));
      for (const v of [0, 1])
        tube(
          p,
          satin,
          0.006,
          curve((u) => grille(u, v, 0.017), 48),
          48,
        );
      for (let i = 1; i <= 7; i++)
        panel(p, i === 7 ? satin : dark, 44, 3, (u, v) =>
          grille(u, (i - 0.3 + 0.34 * v) / 8, 0.018 + 0.011 * v),
        );
      for (let i = 1; i < 32; i++)
        panel(p, ink, 2, 6, (u, v) => grille((i + 0.13 * u) / 32, v, 0.017));
      band(black, -0.55, 0.55, 0.66, 0.81, 0.007);
      band(satin, -0.55, 0.55, 0.805, 0.817, 0.013);
      band(strip, -0.55, 0.55, 0.818, 0.829, 0.015);
    } else {
      band(black, -0.99, 0.99, 0.697, 0.856, 0.006);
      band(lighting.brake, -0.93, 0.93, 0.785, 0.812, 0.013);
      band(black, -1, 1, 0.015, 0.216, 0.009);
      band(ink, -0.228, 0.228, 0.575, 0.613, 0.018);
      for (let j = -3; j <= 3; j++)
        box(p, ink, -2.176, 0.282, j * 0.11, 0.074, 0.089, 0.021, 0.005);
    }
    const plateY = front ? 0.446 : 0.563;
    box(p, ink, k * 2.248, plateY, 0, 0.038, 0.132, 0.514, 0.007);
    box(p, 0xc4ccd2, k * 2.269, plateY, 0, 0.006, 0.108, 0.485, 0.003);
    // Debossed diagonal datum bars on the unbranded plate.
    for (let j = -1; j <= 1; j++)
      box(p, ink, 2.274 * k, plateY, j * 0.043, 0.01, 0.069, 0.023).rotation.x =
        0.39;
    for (const s of sides) {
      for (const w of [0.31, 0.77]) {
        const [x, y, z] = f(s * w, front ? 0.585 : 0.35, 0.01);
        cyl(p, black, x, y, z, 0.016, 0.011, "x", 16);
        cyl(p, paint, x + k * 0.006, y, z, 0.012, 0.006, "x", 16);
      }
      if (front) {
        panel(p, black, 12, 16, (u, v) =>
          f(
            s * (0.714 + 0.119 * u + 0.038 * v),
            0.067 + 0.433 * v + 0.02 * u,
            0.009,
          ),
        );
        for (let j = 0; j < 3; j++)
          panel(p, dark, 4, 10, (u, v) =>
            f(
              s * (0.728 + 0.04 * j + 0.031 * v + 0.012 * u),
              0.109 + 0.317 * v,
              0.019,
            ),
          );
        tube(
          p,
          satin,
          0.006,
          curve((v) => f(s * (0.835 + 0.035 * v), 0.07 + 0.43 * v, 0.018)),
        );
      } else band(lighting.brake, s * 0.645, s * 0.875, 0.242, 0.265, 0.01);
      const aperture = (u: number, v: number, depth: number) => {
        const z = 0.39 + 0.598 * u;
        const y =
          0.638 +
          0.177 * u ** 2 +
          0.208 * v -
          0.11 * v * u +
          0.014 * Math.sin(Math.PI * u);
        return f(s * z, y, depth);
      };
      panel(p, black, 36, 8, (u, v) => aperture(u, v, 0.012));
      panel(p, front ? strip : lighting.brake, 44, 3, (u, v) =>
        aperture(u, 0.825 + 0.114 * v, 0.023),
      );
      panel(p, lighting.turn, 28, 2, (u, v) =>
        aperture(0.55 + 0.425 * u, 0.12 + 0.11 * v, 0.029),
      );
      panel(p, lens, 36, 6, (u, v) => aperture(u, v, 0.042));
      for (let j = 0; j < (front ? 3 : 9); j++) {
        const a = 0.049 + j * (front ? 0.17 : 0.094),
          width = front ? 0.119 : 0.046;
        panel(p, front ? satin : lighting.brake, 7, 4, (u, v) =>
          aperture(a + width * u + 0.023 * v, 0.151 + 0.52 * v, 0.021),
        );
        if (front)
          panel(p, lighting.beam, 7, 4, (u, v) =>
            aperture(
              a + 0.012 + 0.096 * u + 0.023 * v,
              0.198 + 0.4 * v,
              0.028 + 0.009 * Math.sin(Math.PI * u),
            ),
          );
      }
      if (!front) {
        const [x, y, z] = f(s * 0.58, 0.135, 0.013);
        cyl(p, steel, x - 0.012, y, z, 0.05, 0.071, "x");
        cyl(p, ink, x - 0.052, y, z, 0.042, 0.006, "x");
      }
    }
    bake(p);
  }
}

function underfloor(r: Registry, mechanical: Part) {
  const p = r.add(
    mechanical,
    "EX",
    "Exhaust and underfloor",
    V(0, -0.64, -0.23),
  );
  const stainless = pbr("BrushedAluminium", 0x97897c);
  box(
    p,
    pbr("IndustrialRubber", 0x252730),
    -0.93,
    0.152,
    -0.133,
    0.68,
    0.104,
    0.77,
    0.044,
  );
  for (const x of [-1.13, -0.73])
    box(p, steel, x, 0.094, -0.133, 0.052, 0.014, 0.78);
  for (const s of sides) {
    const guard = group(p, 0.22, 0.158, s * 0.387);
    box(guard, ink, 0, 0, 0, 1.31, 0.042, 0.368, 0.021);
    for (let i = -3; i <= 3; i++) {
      box(guard, dark, i * 0.172, -0.023, 0, 0.017, 0.011, 0.29, 0.005);
      for (const k of sides)
        cyl(guard, steel, i * 0.172, -0.026, k * 0.165, 0.009, 0.016, "y", 6);
    }
    cyl(p, dark, 1.325, 0.315, s * 0.339, 0.024, 0.15, "z");
    tube(p, stainless, 0.032, [
      [-1.69, 0.177, s * 0.275],
      [-1.819, 0.164, s * 0.422],
      [-2.035, 0.187, s * 0.449],
      [-2.084, 0.211, s * 0.456],
    ]);
  }
  cyl(p, dark, -1.325, 0.315, 0, 0.024, 0.828, "z");
  tube(
    p,
    stainless,
    0.033,
    [
      [1.657, 0.219, 0],
      [1.714, 0.177, 0],
      [1.502, 0.145, 0.092],
      [0.02, 0.139, 0.092],
      [-0.343, 0.142, 0.123],
      [-0.785, 0.145, 0.343],
      [-1.23, 0.15, 0.343],
      [-1.589, 0.166, 0.176],
    ],
    32,
  );
  for (const x of [0.091, 0.542, 1.05])
    cyl(p, steel, x, 0.139, 0.092, 0.044, 0.018, "x");
  cyl(p, stainless, 0.331, 0.139, 0.092, 0.067, 0.34, "x");
  box(p, stainless, -1.666, 0.161, 0, 0.353, 0.142, 0.825, 0.065);
  for (const z of [-0.241, 0.241])
    box(p, steel, -1.666, 0.084, z, 0.352, 0.013, 0.044);
  bake(p);
}
function engine(p: Part, gear: Part) {
  const plastic = pbr("TexturedPlastic", 0x181c20),
    alloy = pbr("MachinedSteel", 0x93979c),
    hose = pbr("CableInsulation", 0x16191e);

  box(p, steel, 1.54, 0.474, -0.052, 0.568, 0.439, 0.688, 0.048);

  // A scalloped acoustic shield, raised spine and ribs over the cam carrier.
  const shield = (u: number, w: number) => {
    const roll = Math.pow(Math.abs(w), 8);
    const x = 1.268 + 0.514 * u - 0.037 * w * w * u + 0.035 * (1 - u) * roll;
    return [
      x,
      0.748 +
        0.029 * Math.sin(Math.PI * u) -
        0.043 * roll -
        0.034 * u ** 8 -
        0.029 * (1 - u) ** 6,
      w * (0.316 - 0.044 * u + 0.018 * Math.sin(2 * Math.PI * u)) - 0.043,
    ];
  };
  panel(p, plastic, 28, 38, (u, v) => shield(u, 2 * v - 1));
  for (const sign of sides) {
    panel(p, plastic, 28, 2, (u, v) => {
      const [x, y, z] = shield(u, sign);
      return [x, y - 0.088 * v, z];
    });
    panel(p, plastic, 32, 2, (u, v) => {
      const [x, y, z] = shield((1 + sign) * 0.5, u * 2 - 1);
      return [x, y - 0.088 * v, z];
    });
  }
  for (let i = 0; i < 5; i++)
    panel(p, i === 0 ? alloy : dark, 18, 2, (u, v) => {
      const [x, y, z] = shield(
        0.17 + 0.689 * u,
        -0.233 + i * 0.094 + 0.036 * v,
      );
      return [x, y + 0.004, z];
    });
  for (const k of sides) {
    for (const x of [1.31, 1.714]) {
      cyl(p, ink, x, 0.744, k * 0.22 - 0.039, 0.015, 0.022);
      cyl(p, steel, x, 0.757, k * 0.22 - 0.039, 0.009, 0.007, "y", 6);
    }
    // Bonded rubber engine mounts and retaining studs.
    box(p, alloy, 1.52, 0.594, k * 0.456, 0.098, 0.041, 0.339, 0.009);
    cyl(p, hose, 1.52, 0.618, k * 0.544, 0.051, 0.071);
    cyl(p, alu, 1.52, 0.658, k * 0.544, 0.033, 0.012);
    cyl(p, steel, 1.52, 0.678, k * 0.544, 0.019, 0.031, "y", 6);
  }
  for (let i = 0; i < 4; i++) {
    const z = -0.212 + 0.113 * i;
    tube(p, plastic, 0.045, [
      [1.69, 0.674, z],
      [1.775, 0.682, z],
      [1.843, 0.614, z],
      [1.842, 0.514, z],
    ]);
    cyl(p, alloy, 1.842, 0.535, z, 0.048, 0.017);
    tube(p, steel, 0.025, [
      [1.792, 0.697, -0.206 + i * 0.113],
      [1.853, 0.556, -0.206 + i * 0.113],
      [1.713, 0.368, -0.143 + i * 0.067],
    ]);
  }

  cyl(p, plastic, 1.84, 0.484, -0.042, 0.06, 0.53, "z");
  cyl(p, ink, 1.405, 0.764, -0.219, 0.046, 0.045);
  box(p, gold, 1.405, 0.79, -0.219, 0.013, 0.011, 0.075, 0.004);
  // Air cleaner, coupler bellows, split hose clamps and harness clips.
  for (let j = 0; j < 15; j++) {
    const x = 1.367 + 0.015 * j;
    cyl(
      p,
      j === 0 || j === 14 ? alloy : hose,
      x,
      0.752 - 0.021 * ((x - 1.42) / 0.153) ** 2,
      -0.42,
      0.053,
      j === 0 || j === 14 ? 0.012 : 0.007,
      "x",
      24,
    );
  }
  for (let i = 0; i < 7; i++)
    box(
      p,
      plastic,
      1.081 + i * 0.039,
      0.749,
      -0.486,
      0.013,
      0.019,
      0.137,
      0.004,
    );
  for (let i = 0; i < 3; i++) {
    const y = 0.697 + i * 0.028;
    tube(p, hose, 0.009, [
      [1.424, y, 0.292],
      [1.382, y, 0.37],
      [1.431, y, 0.489],
      [1.605, y - 0.063, 0.511],
      [1.735, 0.578, 0.426],
    ]);
    tube(p, hose, 0.009, [
      [1.346, y, -0.216],
      [1.335, y, -0.302],
      [1.202, y, -0.291],
      [1.048, y, -0.36],
    ]);
  }
  box(p, steel, 1.026, 0.655, 0.193, 0.116, 0.103, 0.101, 0.014);
  box(p, ink, 1.02, 0.612, 0.193, 0.12, 0.174, 0.119, 0.009);
  cyl(p, 0xc1b494, 1.04, 0.755, 0.193, 0.057, 0.128);
  cyl(p, ink, 1.04, 0.829, 0.193, 0.051, 0.021);
  box(p, gold, 1.04, 0.842, 0.193, 0.054, 0.005, 0.014);
  for (const k of sides) {
    box(p, alloy, 1.18, 0.779, 0.444 + k * 0.081, 0.081, 0.013, 0.041, 0.004);
    cyl(p, alu, 1.167, 0.79, 0.444 + k * 0.081, 0.011, 0.015, "y", 6);
    tube(p, hose, 0.009, [
      [1.17, 0.788, 0.444 + k * 0.081],
      [1.101, 0.779, 0.437 + k * 0.084],
      [1.067, 0.69, 0.46 + k * 0.111],
    ]);
  }
  box(p, plastic, 1.223, 0.768, 0.445, 0.075, 0.012, 0.097, 0.004);
  for (let i = -3; i < 4; i++)
    box(p, steel, 1.217 + i * 0.007, 0.776, 0.445, 0.002, 0.002, 0.069);
  for (const k of sides) {
    const fan = group(p, 1.9, 0.49, k * 0.29);
    mesh(fan, new T.TorusGeometry(0.184, 0.011, 6, 40), ink).rotation.y =
      Math.PI / 2;
    cyl(fan, plastic, 0, 0, 0, 0.061, 0.046, "x");
    for (let i = 0; i < 9; i++) {
      const blade = group(fan);
      blade.rotation.x = (i * Math.PI * 2) / 9;
      box(blade, dark, 0, 0.114, 0, 0.012, 0.128, 0.042, 0.005).rotation.y =
        0.39;
    }
  }
  box(p, plastic, 1.974, 0.716, 0, 0.091, 0.067, 1.076, 0.012);
  box(p, alloy, 2.023, 0.743, 0, 0.062, 0.011, 0.14, 0.004);
  tube(p, steel, 0.007, [
    [2.021, 0.741, -0.032],
    [2.021, 0.779, -0.024],
    [2.021, 0.779, 0.024],
    [2.021, 0.741, 0.032],
  ]);
  for (const z of [-0.469, 0.469]) {
    cyl(p, alloy, 1.969, 0.757, z, 0.019, 0.019, "y", 6);
    tube(p, hose, 0.013, [
      [1.969, 0.669, z],
      [1.879, 0.711, z],
      [1.77, 0.649, z * 0.72],
    ]);
  }
  for (const k of sides) {
    tube(p, hose, 0.015, [
      [1.115, 0.505, k * 0.47],
      [1.012, 0.633, k * 0.432],
      [1.05, 0.823, k * 0.428],
      [1.116, 0.786, k * 0.336],
    ]);
    for (let j = 0; j < 4; j++)
      cyl(p, steel, 1.063 + 0.067 * j, 0.735, k * 0.589, 0.011, 0.021, "y", 6);
  }
  // Leave the gasket allowance at the block end face (z = .292).
  cyl(gear, alu, 1.55, 0.455, 0.419, 0.099, 0.25, "z");
  for (let j = 0; j < 5; j++)
    cyl(gear, dark, 1.55, 0.455, 0.319 + 0.043 * j, 0.104, 0.014, "z");
  for (let i = 0; i < 10; i++) {
    const joint = group(gear, 1.55, 0.455, 0.54);
    joint.rotation.z = i * 0.62832;
    cyl(joint, steel, 0, 0.082, 0.019, 0.009, 0.014, "z", 6);
    box(joint, alu, 0, 0.057, 0.013, 0.013, 0.066, 0.009);
  }
  bake(gear);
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
  for (const k of sides) cyl(p, steel, 1.37, 0.69, k * 0.564, 0.074, 0.076);
  bake(p);
  // Fit both castings to the same subframe, between the chassis rails.
  // Preserve the geared interface and the original registration points.
  const bay = new T.Matrix4().makeScale(0.78, 1, 0.66).setPosition(0.293, 0, 0);
  for (const assembly of [p, gear]) {
    for (const child of assembly.children)
      if (child instanceof T.Mesh) child.geometry.applyMatrix4(bay);
  }
}
function cabin(r: Registry, parent: Part) {
  const dash = r.add(parent, "IP", "Instrument panel", V(0.09, 0.85, 1.32));
  box(dash, dark, 0.75, 0.777, 0, 0.284, 0.211, 1.284, 0.071);
  box(dash, ink, 0.592, 0.791, 0, 0.066, 0.09, 1.282, 0.028);
  box(dash, steel, 0.548, 0.78, 0, 0.014, 0.02, 1.247);
  box(dash, ink, 0.626, 0.91, 0, 0.066, 0.196, 0.34, 0.018);
  box(dash, 0x325a74, 0.588, 0.914, 0, 0.012, 0.16, 0.311);
  for (const k of sides) {
    cyl(dash, ink, 0.56, 0.867, -0.371 + k * 0.069, 0.064, 0.073, "x");
    cyl(dash, steel, 0.517, 0.867, -0.371 + k * 0.069, 0.056, 0.015, "x");
    box(dash, ink, 0.548, 0.816, k * 0.548, 0.062, 0.113, 0.134, 0.021);
    for (let j = 0; j < 4; j++)
      box(dash, steel, 0.514, 0.782 + j * 0.02, k * 0.548, 0.013, 0.009, 0.109);
  }
  const helm = group(dash, 0.433, 0.844, -0.371);
  helm.rotation.z = -0.35;
  mesh(helm, new T.TorusGeometry(0.158, 0.018, 8, 32), ink).rotation.y =
    Math.PI / 2;
  cyl(helm, ink, 0.061, 0, 0, 0.068, 0.215, "x");
  box(helm, steel, 0, 0, 0, 0.025, 0.035, 0.309, 0.012);
  box(helm, dark, -0.038, 0, 0, 0.038, 0.101, 0.13, 0.018);
  const consolePod = r.add(
    parent,
    "CON",
    "Centre console",
    V(-0.12, 0.49, 0.38),
  );
  box(consolePod, ink, 0.117, 0.4235, 0, 0.927, 0.187, 0.212, 0.044);
  const lever = r.add(
    parent,
    "SHIFT",
    "Manual gear selector",
    V(0.27, 0.73, 0.18),
  );
  // The bezel is part of the console. Its boot, shaft and knob arrive as a
  // separate selector module once the transmission is on its mounts.
  box(consolePod, steel, 0.336, 0.517, 0, 0.142, 0.007, 0.148, 0.003);
  box(consolePod, ink, 0.336, 0.521, 0, 0.131, 0.004, 0.137, 0.002);
  const boot = pbr("SeatLeather", 0x22252a);
  cyl(lever, boot, 0.336, 0.543, 0, 0.063, 0.04, "y", 16, 0.041);
  cyl(lever, boot, 0.336, 0.577, 0, 0.046, 0.032, "y", 16, 0.021);
  cyl(lever, steel, 0.336, 0.617, 0, 0.014, 0.06);
  cyl(lever, ink, 0.336, 0.661, 0, 0.03, 0.043, "y", 24, 0.035);
  cyl(lever, alu, 0.336, 0.684, 0, 0.032, 0.006);
  cyl(lever, ink, 0.336, 0.688, 0, 0.027, 0.004);
  for (const x of [0.323, 0.336, 0.349])
    box(lever, alu, x, 0.6903, 0, 0.002, 0.001, 0.032);
  box(lever, alu, 0.336, 0.6903, 0, 0.028, 0.001, 0.002);
  bake(lever);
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

  const grain = pbr("TexturedPlastic", 0x191c21);
  box(dash, grain, 0.764, 0.914, 0, 0.275, 0.088, 1.277, 0.041);
  box(dash, grain, 0.873, 0.566, 0, 0.054, 0.46, 1.274, 0.019);
  box(consolePod, grain, -0.081, 0.536, 0, 0.29, 0.073, 0.189, 0.029);
  for (const x of [0.13, 0.213])
    mesh(
      consolePod,
      new T.TorusGeometry(0.036, 0.004, 6, 24),
      steel,
      x,
      0.522,
      0,
    ).rotation.x = Math.PI / 2;
  for (const sign of sides) {
    cyl(helm, grain, 0.082, 0.022, sign * 0.102, 0.009, 0.137, "z");
    cyl(helm, ink, 0.082, 0.022, sign * 0.153, 0.017, 0.061, "z");
    box(helm, grain, -0.022, 0, sign * 0.097, 0.034, 0.051, 0.059, 0.012);
    for (let j = -1; j < 2; j++)
      box(
        helm,
        alu,
        -0.041,
        0.01,
        sign * 0.097 + j * 0.013,
        0.005,
        0.009,
        0.006,
      );
    cyl(dash, steel, 0.562, 0.687, sign * 0.092, 0.024, 0.016, "x");
    box(dash, grain, 0.537, 0.746, sign * 0.377, 0.02, 0.072, 0.289, 0.009);
    for (let i = 0; i < 8; i++)
      box(
        dash,
        steel,
        0.524,
        0.723 + i * 0.006,
        sign * 0.377,
        0.007,
        0.002,
        0.264,
      );
  }
  for (let i = 0; i < 5; i++)
    box(
      dash,
      i === 1 ? strip : steel,
      0.58,
      0.949,
      0.139 - i * 0.04,
      0.003,
      0.006,
      0.023,
    );
  for (let i = 0; i < 6; i++)
    box(
      dash,
      0x81b3c2,
      0.58,
      0.871 + i * 0.008,
      -0.109 + i * 0.027,
      0.003,
      0.016 + i * 0.008,
      0.015,
    );
  bake(dash);
  bake(consolePod);
  const floor = group(parent);
  floor.name = "Floor trim";
  box(floor, ink, -0.027, 0.313, 0, 1.83, 0.032, 1.29, 0.01);
  const lining = group(parent);
  lining.name = "Headliner";
  panel(lining, pbr("SeatFabric", 0x353637), 20, 18, (u, v) => {
    const x = mix(-1.288, 0.117, u),
      w = 2 * v - 1;
    return [x, Math.min(1.382, roof(x) - 0.051) - 0.034 * w ** 4, w * 0.632];
  });
  for (const k of sides) {
    box(
      lining,
      grain,
      0.038,
      1.356,
      k * 0.351,
      0.137,
      0.033,
      0.366,
      0.014,
    ).rotation.z = -0.13;
    box(
      floor,
      pbr("SeatFabric", 0x232325),
      0.546,
      0.338,
      k * 0.386,
      0.433,
      0.013,
      0.468,
      0.006,
    );
    box(floor, ink, -0.296, 0.34, k * 0.393, 0.223, 0.015, 0.458, 0.005);
  }
  box(lining, grain, 0.038, 1.36, 0, 0.129, 0.047, 0.211, 0.017);
  box(lining, strip, 0.038, 1.334, 0, 0.061, 0.005, 0.132, 0.002);
  bake(floor);
  bake(lining);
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
      box(p, steel, 0, 0.349, j * 0.171, 0.481, 0.038, 0.036);
      cyl(p, alu, -0.227, 1.063, j * 0.066, 0.008, 0.113);
      box(p, ink, 0, 0.398, j * 0.158, 0.422, 0.087, 0.051, 0.012);
    }
    const leather = pbr("SeatLeather", 0x533932),
      fabric = pbr("SeatFabric", 0x855f4a);
    const rear = i >= 2;
    for (const key of ["Squab", "Backrest", "Headrest", "Insert"]) {
      const cushion = mesh(
        p,
        pattern(key),
        key === "Insert" ? fabric : leather,
      );
      if (rear && key !== "Headrest") {
        cushion.scale.z = 1.215;
        cushion.position.z = -k * 0.086;
      }
    }
    if (rear)
      box(
        p,
        leather,
        -0.195,
        0.7,
        -k * 0.327,
        0.102,
        0.49,
        0.05,
        0.02,
      ).rotation.z = 0.13;
    const seam = pbr("SeatFabric", 0xd4b07f);
    for (const j of sides) {
      const z = j * 0.139 * (rear ? 1.215 : 1) - (rear ? k * 0.086 : 0);
      tube(p, seam, 0.0021, [
        [-0.083, 0.566, z],
        [-0.109, 0.677, z],
        [-0.141, 0.827, z],
        [-0.161, 0.937, z],
        [-0.169, 0.987, z],
      ]);
      for (let n = 0; n < 26; n++)
        box(
          p,
          0xd7b99e,
          -0.078 - 0.0037 * n,
          0.573 + 0.0155 * n,
          z + j * 0.008,
          0.003,
          0.008,
          0.002,
        );
      tube(p, leather, 0.004, [
        [0.203, 0.566, z],
        [-0.031, 0.566, z],
        [-0.098, 0.55, z],
      ]);
    }
    box(
      p,
      pbr("TexturedPlastic", 0x282526),
      0.018,
      0.417,
      k * 0.206,
      0.36,
      0.097,
      0.037,
      0.015,
    );
    box(p, steel, 0.055, 0.427, k * 0.231, 0.077, 0.018, 0.011, 0.005);
    cyl(p, ink, -0.06, 0.429, k * 0.229, 0.027, 0.021, "z");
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
      quality ? 84 : 44,
    ),
    rubber,
  ).rotation.x = Math.PI / 2;
  for (const z of [-0.044, 0, 0.044])
    mesh(w, new T.TorusGeometry(0.335, 0.003, 4, 40), ink, 0, 0, z);
  mesh(w, new T.TorusGeometry(0.218, 0.012, 6, 40), alu, 0, 0, 0.11);
  cyl(w, dark, 0, 0, 0.045, 0.064, 0.138, "z");
  const alloy = pbr("MachinedSteel", 0x383d44),
    polish = pbr("BrushedAluminium", 0xdce2e8);
  for (let i = 0; i < 5; i++) {
    const hub = group(w);
    hub.rotation.z = (i * 2 * Math.PI) / 5;
    for (const k of sides) {
      const fork = group(hub);
      fork.rotation.z = k * 0.113;
      for (const part of ["Forging", "Mill"])
        mesh(fork, pattern(part), part === "Mill" ? polish : alloy).scale.x = k;
    }
  }
  mesh(
    w,
    new T.CylinderGeometry(0.211, 0.209, 0.197, 64, 1, true),
    alloy,
  ).rotation.x = Math.PI / 2;
  for (const z of [0.093, 0.116])
    mesh(w, new T.TorusGeometry(0.209, 0.004, 6, 64), polish, 0, 0, z);
  cyl(w, alu, 0, 0, 0.12, 0.026, 0.01, "z");

  const treadBand = new T.Group();
  treadBand.userData.fine = true;
  for (let j = 0; j < (quality ? 56 : 32); j++) {
    const tread = group(treadBand);
    tread.rotation.z = (j * 2 * Math.PI) / (quality ? 56 : 32);
    for (const k of sides)
      box(tread, ink, 0, 0.335, k * 0.04, 0.008, 0.004, 0.063).rotation.y =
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
  for (let i = 0; i < 92; i++) {
    const t = group(treadBand);
    t.rotation.z = (2 * Math.PI * i) / 92;
    box(t, rubber, 0, 0.331, 0.068, 0.017, 0.005, 0.028).rotation.y = 0.37;
    box(t, rubber, 0, 0.331, -0.068, 0.017, 0.005, 0.028).rotation.y = -0.37;
    box(t, rubber, 0, 0.261, 0.108, 0.001, 0.024, 0.002);
  }
  // Raised sidewall type, embossed from line segments.
  const words = [
    "11111000100010001000",
    "01110100011111110001",
    "10010101001100010010",
    "11111000100010001000",
  ];
  for (let i = 0; i < words.length; i++)
    for (let j = 0; j < 20; j++)
      if (words[i][j] === "1") {
        const stamp = group(w);
        stamp.rotation.z = 0.29 - (i * 6 + (j % 5)) * 0.024;
        box(
          stamp,
          rubber,
          0,
          0.284 - Math.floor(j / 5) * 0.006,
          0.111,
          0.006,
          0.006,
          0.002,
        );
      }
  bake(w);
  bake(treadBand);
  w.add(treadBand);
  return w;
}
let wheel: T.Group | undefined;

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
  box(stationary, dark, 0, -0.036, -s * 0.259, 0.099, 0.074, 0.259);
  for (let j = 0; j < 6; j++)
    mesh(
      stationary,
      new T.TorusGeometry(0.061, 0.009, 4, 16),
      steel,
      0,
      0.109 + j * 0.03,
      -s * 0.289,
    ).rotation.x = Math.PI / 2;
  const clamp = group(stationary);
  clamp.scale.z = s;
  mesh(clamp, pattern("Caliper"), pbr("PaintedSteelGraphite", 0xa83216));
  mesh(clamp, pattern("Retainer"), pbr("MachinedSteel", 0x292b30));
  tube(stationary, pbr("CableInsulation", 0x161719), 0.008, [
    [0.13, 0.064, -s * 0.03],
    [0.148, 0.125, -s * 0.11],
    [0.109, 0.186, -s * 0.22],
    [0.016, 0.243, -s * 0.29],
  ]);
  for (const h of [0.083, 0.278])
    cyl(stationary, ink, 0, h, -s * 0.289, 0.079, 0.021);
  const disc = group(suspension);
  disc.name = "Hub rotor";
  for (const z of [-0.008, 0.008])
    cyl(disc, pbr("MachinedSteel", 0x9aa0a5), 0, 0, z, 0.173, 0.008, "z", 64);
  for (let i = 0; i < 48; i++) {
    const vent = group(disc);
    vent.rotation.z = (i * Math.PI) / 24;
    box(vent, steel, 0, 0.137, 0, 0.006, 0.068, 0.008);
  }
  for (let j = 0; j < 5; j++) {
    const m = group(disc);
    m.rotation.z = (j * 2 * Math.PI) / 5;
    cyl(m, ink, 0, 0.052, s * 0.039, 0.01, 0.006, "z");
    cyl(m, steel, 0, 0.052, s * 0.048, 0.006, 0.027, "z", 8);
  }
  cyl(disc, dark, 0, 0, s * 0.039, 0.035, 0.021, "z");
  cyl(disc, steel, 0, 0, s * 0.055, 0.021, 0.016, "z", 6);
  for (let i = 0; i < 14; i += quality === 2 ? 1 : 4)
    mesh(
      disc,
      new T.TorusGeometry(0.082 + i * 0.0066, 0.00041, 4, 56),
      dark,
      0,
      0,
      s * 0.012,
    );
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
  const outer = (wheel ??= makeWheel()).clone();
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
  const paint = surface(finishes.automotive(), "AutomotivePaint");
  box(base, steel, -0.53, 0.22, 0, 2.93, 0.074, 1.179, 0.034);
  for (let j = -8; j <= 4; j++)
    box(base, alu, j * 0.23, 0.268, 0, 0.068, 0.047, 1.1);
  for (const s of sides) {
    box(skid, dark, 0, -0.076, s * 0.52, 4.56, 0.113, 0.113);
    box(base, dark, 0, 0.226, s * 0.434, 3.81, 0.094, 0.116);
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
        "Engine and ancillaries",
        V(0.19, 1.94, 0),
      ),
      registry.add(mechanical, "GB", "Transmission", V(0.32, 0.23, 0.98)),
    );
    underfloor(registry, mechanical);
    cabin(registry, trim);
    fascia(trim, registry, paint);
    for (const k of sides) {
      box(trim, dark, 0, 0.305, k * 0.733, 1.844, 0.111, 0.113, 0.019);
      box(trim, ink, -1.416, 0.766, k * 0.533, 0.674, 0.154, 0.205, 0.066);
    }
    box(trim, ink, -1.532, 0.464, 0, 1.101, 0.038, 0.807);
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
