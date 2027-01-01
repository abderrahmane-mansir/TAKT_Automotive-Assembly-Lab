import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import fs from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const scene = new T.Scene();
// Cross sections from bottom to top. Radii, contour offset and roll model the tailoring.
function loft(name, rows, color, fold = 0) {
  const g = new T.BufferGeometry(),
    p = [],
    idx = [],
    N = 32;
  rows.forEach(([y, w, d, z = 0], i) => {
    for (let j = 0; j < N; j++) {
      const a = (2 * Math.PI * j) / N,
        s = Math.sin(a),
        c = Math.cos(a),
        u = fold * Math.sin(5 * a + i * 0.67) * Math.cos(2 * a - i);
      p.push(
        s * (w + u),
        y + fold * 0.6 * Math.sin(2 * a + i),
        z + c * (d + u),
      );
      const k = i * N + j,
        l = i * N + ((j + 1) % N);
      if (i) idx.push(k - N, l - N, k, l - N, l, k);
    }
  });
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const obj = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ color, roughness: 0.87, side: T.DoubleSide }),
  );
  obj.name = name;
  scene.add(obj);
}
loft(
  "Jacket",
  [
    [0.11, 0.14, 0.102],
    [0.14, 0.178, 0.124],
    [0.171, 0.184, 0.133],
    [0.19, 0.169, 0.122],
    [0.207, 0.182, 0.128],
    [0.26, 0.19, 0.125],
    [0.33, 0.199, 0.139, -0.007],
    [0.398, 0.21, 0.143, -0.005],
    [0.448, 0.225, 0.13],
    [0.474, 0.213, 0.125],
    [0.505, 0.151, 0.106],
    [0.528, 0.09, 0.085],
  ],
  0x214671,
  0.004,
);
loft(
  "Face",
  [
    [-0.094, 0.008, 0.018, -0.056],
    [-0.08, 0.048, 0.052, -0.04],
    [-0.055, 0.076, 0.078, -0.023],
    [-0.023, 0.087, 0.096, -0.01],
    [0.008, 0.096, 0.102, -0.008],
    [0.041, 0.103, 0.11],
    [0.063, 0.104, 0.105],
    [0.089, 0.107, 0.11, -0.006],
    [0.128, 0.102, 0.102],
    [0.166, 0.078, 0.09],
    [0.19, 0.005, 0.009],
  ],
  0xbc7447,
);
loft(
  "Boot",
  [
    [-0.083, 0.069, 0.131, -0.047],
    [-0.066, 0.076, 0.14, -0.048],
    [-0.037, 0.075, 0.139, -0.044],
    [-0.019, 0.071, 0.13, -0.04],
    [0.002, 0.07, 0.095, -0.012],
    [0.034, 0.067, 0.078],
    [0.067, 0.064, 0.073],
    [0.084, 0.061, 0.072],
  ],
  0x292e34,
  0.002,
);
for (const [name, L, r, col] of [
  ["Sleeve", 0.335, 0.066, 0x214671],
  ["Cuff", 0.329, 0.05, 0x214671],
  ["Thigh", 0.435, 0.087, 0x172c47],
  ["Shin", 0.421, 0.07, 0x172c47],
]) {
  const widths =
    name === "Sleeve" || name === "Thigh"
      ? [0.79, 1, 1.03, 0.94, 1, 1.11, 1.17, 1.13, 1]
      : [1, 1.1, 1.04, 1.19, 1.09, 1.2, 1.15, 1.09, 0.97];
  loft(
    name,
    widths.map((w, i) => [(L * i) / 8, w * r, w * r * 1.04]),
    col,
    0.004,
  );
}
const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
fs.writeFileSync("public/assets/characters/crew.glb", Buffer.from(glb));
