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
export const colors = { Silver: 0x99a5b6, Midnight: 0x16487c, Pearl: 0xe6e4dc };
const glazing = standard(0x0c1926, 0.48, 0.115),
  rubber = standard(0x101115, 0.02, 0.78);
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
const roof = (x: number) =>
  1.478 -
  0.055 * (x + 0.45) ** 2 -
  0.374 * ease(x, 0.02, 1.12) -
  0.32 * ease(-x, 1.05, 1.95);
const rim = (x: number) => 0.65 + 0.108 * Math.max(0, 1.4 - roof(x));
function shell(p: Part, glass: Part, trim: Part, paint: T.Material) {
  const steps = quality ? 160 : 80;
  for (const s of sides) {
    const flank = (x: number, v: number) => [
      x,
      mix(bottom(x), belt(x), v),
      s *
        (width(x) -
          0.046 * (1 - v) ** 3 +
          0.009 * Math.sin(v * 6) -
          0.033 * v ** 12),
    ];
    for (const [a, b] of [
      [-2.16, -1.07],
      [-1.07, -0.23],
      [-0.23, 0.89],
      [0.89, 2.16],
    ]) {
      panel(p, paint, Math.ceil(((b - a) * steps) / 4), 9, (u, v) =>
        flank(mix(a, b, u), v),
      );
      if (a > -2)
        tube(
          p,
          ink,
          0.006,
          Array.from({ length: 10 }, (_, i) => flank(a, i / 9)),
        );
    }
    for (const x of [-1.325, 1.325]) {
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
    const side = (x: number, v: number) => [
      x,
      mix(belt(x), roof(x) - 0.04, v),
      s * mix(width(x) - 0.033, rim(x), v ** 1.32),
    ];
    for (const [a, b, mat] of [
      [-1.78, -1.41, paint],
      [-1.41, -0.32, glazing],
      [-0.32, -0.21, ink],
      [-0.21, 0.86, glazing],
      [0.86, 0.99, paint],
    ] as const) {
      panel(mat === glazing ? glass : p, mat, 20, 6, (u, v) => {
        const shift = (x: number) =>
          x < -1 ? x + 0.42 * v : x > 0 ? x - 0.84 * v : x + 0.024 * v;
        return side(mix(shift(a), shift(b), u), v);
      });
    }
    tube(
      p,
      ink,
      0.018,
      [-1.78, -1.3, -0.5, 0.25, 0.99].map((x) => side(x, 0)),
    );
    tube(
      p,
      paint,
      0.035,
      [0.99, 0.78, 0.57, 0.36, 0.15].map((x, i) => side(x, i / 4)),
    );
    tube(
      p,
      paint,
      0.026,
      [-1.36, -1, -0.45, 0.15].map((x) => side(x, 1)),
    );
    box(trim, ink, 0, 0.19, s * 0.861, 1.88, 0.068, 0.082, 0.028);
    box(trim, steel, 0, 0.226, s * 0.897, 1.83, 0.017, 0.014);
    for (const x of [-0.92, -0.09])
      box(
        trim,
        alu,
        x,
        belt(x) - 0.089,
        s * (width(x) - 0.008),
        0.167,
        0.029,
        0.036,
        0.013,
      );
    box(trim, ink, 0.697, 1, s * 0.891, 0.085, 0.06, 0.19, 0.026);
    box(trim, paint, 0.693, 1.046, s * 0.998, 0.154, 0.1, 0.206, 0.048);
    box(trim, glazing, 0.617, 1.049, s * 0.998, 0.014, 0.07, 0.155, 0.007);
    for (const k of sides) {
      const lamp = (u: number, v: number) => {
        const X = 2.171 - 0.304 * ease(u, 0.53, 1);
        const Z = u < 0.53 ? 0.275 + (0.485 * u) / 0.53 : width(X) - 0.019;
        return [k * X, belt(X * k) - 0.108 + 0.078 * v + 0.018 * u, s * Z];
      };
      panel(trim, ink, 40, 2, lamp);
      panel(trim, k > 0 ? strip : red, 40, 1, (u, v) => {
        const [x, y, z] = lamp(u, 0.59 + 0.24 * v);
        return [x + 0.009 * k, y, z + 0.008 * s];
      });
    }
  }
  for (const s of sides) {
    const edge = s > 0 ? 0.99 : -1.78,
      top = s > 0 ? 0.15 : -1.36;
    panel(p, paint, 22, 18, (u, v) => {
      const x = mix(edge, s * 2.16, u),
        w = v * 2 - 1;
      return [
        x,
        belt(x) +
          0.052 * (1 - w ** 4) +
          0.012 * Math.exp(-((Math.abs(w) - 0.72) ** 2) / 0.002),
        w * (width(x) - 0.033),
      ];
    });
    panel(glass, glazing, 15, 22, (u, v) => {
      const x = mix(edge, top, u),
        w = v * 2 - 1;
      return [
        x + s * 0.062 * (1 - w * w) * Math.sin(u * Math.PI),
        mix(belt(x), roof(x) - 0.04, u) + (0.052 + 0.019 * u) * (1 - w ** 4),
        w * mix(width(x) - 0.033, rim(x), u ** 1.32),
      ];
    });
    panel(p, paint, 16, 8, (u, v) => [
      s * 2.16,
      mix(bottom(2.16 * s), belt(2.16 * s), v),
      (2 * u - 1) * (width(2.16 * s) - 0.038),
    ]);
    box(p, paint, s * 2.105, 0.414, 0, 0.165, 0.299, 1.55, 0.079);
    box(trim, ink, s * 2.16, 0.3, 0, 0.099, 0.111, 1.58, 0.044);
    for (const k of sides) {
      const X = s * 1.325;
      cyl(trim, steel, X, 0.337, k * 0.795, 0.154, 0.026, "z");
      cyl(trim, dark, X, 0.337, k * 0.816, 0.062, 0.04, "z");
      box(
        trim,
        0x983a20,
        X + 0.119,
        0.358,
        k * 0.822,
        0.063,
        0.126,
        0.038,
        0.016,
      );
    }
  }
  panel(p, paint, 26, 16, (u, v) => {
    const x = mix(-1.36, 0.15, u),
      w = v * 2 - 1;
    return [x, roof(x) - 0.04 + 0.071 * (1 - w ** 4), w * rim(x)];
  });
  box(trim, ink, -1.39, 1.39, 0, 0.19, 0.044, 1.344, 0.021);
  box(trim, ink, 2.181, 0.465, 0, 0.043, 0.257, 1.026, 0.021);
  for (let i = 0; i < 6; i++)
    box(trim, dark, 2.206, 0.357 + i * 0.038, 0, 0.01, 0.012, 0.93);
  for (const s of sides) {
    box(trim, ink, 2.185, 0.46, s * 0.657, 0.04, 0.203, 0.141, 0.019);
    box(trim, strip, 2.209, 0.505, s * 0.69, 0.012, 0.118, 0.017);
    box(trim, ink, 2.166, 0.634, s * 0.162, 0.022, 0.076, 0.33);
  }
  box(trim, dark, -2.189, 0.52, 0, 0.028, 0.146, 0.48);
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
    cyl(spoke, steel, 0, 0.042, 0.118, 0.009, 0.014, "z", 6);
  }
  cyl(w, alu, 0, 0, 0.12, 0.026, 0.01, "z");
  bake(w);
  return w;
}
const wheel = makeWheel();
export function vehicle(scene: Part, index: number) {
  const root = group(scene, 0, 0.58),
    base = group(root),
    body = group(root),
    trim = group(root),
    glass = group(root),
    wheels: T.Group[] = [];
  const paint = new T.MeshPhysicalMaterial({
    color: 0xc4cad1,
    roughness: 0.29,
    metalness: 0.65,
    clearcoat: quality === 2 ? 0.88 : 0.48,
    clearcoatRoughness: 0.14,
    side: T.DoubleSide,
  });
  const reveal = { value: -3 },
    finish = { value: new T.Color(colors.Midnight) };
  if (index === 1)
    paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { reveal, finish });
      shader.vertexShader =
        "varying float along;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nalong=position.x;",
        );
      shader.fragmentShader =
        "uniform float reveal;uniform vec3 finish;varying float along;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,finish,1.-smoothstep(reveal-.16,reveal+.16,along));",
        );
    };
  box(base, steel, 0, 0.22, 0, 3.99, 0.074, 1.179, 0.034);
  for (let j = -8; j <= 8; j++)
    box(base, alu, j * 0.23, 0.268, 0, 0.068, 0.047, 1.1);
  for (const s of sides) {
    box(base, dark, 0, -0.076, s * 0.52, 4.56, 0.113, 0.113);
    box(base, steel, 0, 0.207, s * 0.562, 4.09, 0.123, 0.116);
    box(base, alu, 0, 0.289, s * 0.713, 1.85, 0.157, 0.091);
    box(base, steel, s * 1.91, 0.37, 0, 0.139, 0.261, 1.25, 0.035);
    for (const k of sides) {
      box(base, alu, s * 0.788, 0.019, k * 0.521, 0.144, 0.277, 0.147);
      cyl(base, steel, s * 1.325, 0.411, k * 0.503, 0.12, 0.312);
      const w = wheel.clone();
      root.add(w);
      w.position.set(s * 1.325, 0.337, k * 0.804);
      if (k < 0) w.rotation.y = Math.PI;
      wheels.push(w);
      box(trim, ink, s * 0.439, 0.504, k * 0.365, 0.468, 0.187, 0.416, 0.066);
      box(
        trim,
        dark,
        s * 0.439 - 0.215,
        0.76,
        k * 0.365,
        0.14,
        0.538,
        0.423,
        0.066,
      ).rotation.z = 0.19;
      box(
        trim,
        ink,
        s * 0.439 - 0.265,
        1.071,
        k * 0.365,
        0.134,
        0.185,
        0.259,
        0.055,
      );
    }
    box(base, steel, s * 1.72, -0.046, 0, 0.126, 0.059, 1.374);
  }
  box(trim, dark, 0.762, 0.802, 0, 0.32, 0.212, 1.54, 0.076);
  mesh(
    trim,
    new T.TorusGeometry(0.158, 0.018, 6, 24),
    ink,
    0.49,
    0.868,
    0.391,
  ).rotation.y = 1.36;
  shell(body, glass, trim, paint);
  [base, body, glass, trim].forEach(bake);
  const lift = group(root);
  if (index === 0) {
    for (const s of sides) {
      box(lift, dark, -0.49, 1.684, s * 0.616, 1.722, 0.103, 0.086);
      for (const k of sides) {
        cyl(lift, steel, -0.49 + k * 0.51, 1.56, s * 0.616, 0.034, 0.17);
        cyl(lift, ink, -0.49 + k * 0.51, 1.476, s * 0.616, 0.076, 0.067);
        cyl(lift, steel, -0.49 + k * 0.51, 3.468, s * 0.616, 0.014, 3.57);
      }
    }
    for (const k of sides)
      box(lift, gold, -0.49 + k * 0.51, 1.719, 0, 0.093, 0.103, 1.499);
    bake(lift);
  }
  const limits = [new T.Plane(V(1), 12.4), new T.Plane(V(-1), 12.4)];
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.material.clippingPlanes = limits;
  });
  return (t: number, travel: number, color: number) => {
    root.position.x = (index - 1.5 + travel) * 6.2;
    root.visible = index >= 0 || travel > 0;
    body.visible = index >= 0 && (index !== 0 || t >= 5);
    body.position.y = index === 0 ? 3.8 * (1 - ease(t, 5, 8)) : 0;
    lift.visible = index === 0 && t >= 5 && t < 8.84;
    lift.position.y = body.position.y + 4 * ease(t, 8, 8.84);
    finish.value.set(color);
    if (index >= 2) paint.color.set(color);
    reveal.value = mix(-2.4, 2.4, ease(t, 16, 20.8));
    const fit = index >= 3 ? 1 : ease(t, 20.2, 22.7);
    glass.visible = trim.visible = index >= 2 && fit > 0;
    glass.position.y = 0.54 * (1 - fit);
    trim.position.y = 0.175 * (1 - fit);
    wheels.forEach((w) => {
      const u = index >= 3 ? 1 : wheelFit(t, w.position.x);
      w.visible = index >= 2 && (index >= 3 || t >= 14);
      w.position.y =
        0.337 - (index === 2 ? 0.72 * (1 - ease(t, 14, 16.92)) : 0);
      w.position.z = Math.sign(w.position.z) * (0.804 + 0.79 * (1 - u));
    });
  };
}
export const wheelFit = (t: number, x: number) =>
  ease(t, x < 0 ? 20 : 22, x < 0 ? 23 : 25);
