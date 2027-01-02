import { project, surface } from "./surfaces";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const query = new URLSearchParams(location.search);
const levels = ["low", "medium", "high"];
const selected = query.get("quality") || localStorage.getItem("quality");
export const quality = query.has("record")
  ? 2
  : levels.indexOf(selected ?? "") >= 0
    ? levels.indexOf(selected!)
    : 1;
export const sides = [-1, 1],
  gold = 0xf5b400,
  steel = 0x8b939e,
  alu = 0xcdd3da,
  dark = 0x242a31,
  ink = 0x101318;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Part = T.Object3D;
type Finish = number | T.Material;
export const finishes = {
  automotive: () =>
    new T.MeshPhysicalMaterial({
      color: 0xb9c7d3,
      metalness: 0.69,
      roughness: 0.3,
      clearcoat: 0.92,
      clearcoatRoughness: 0.11,
      side: T.DoubleSide,
    }),
  glass: new T.MeshPhysicalMaterial({
    color: 0x203347,
    metalness: 0.18,
    roughness: 0.115,
    clearcoat: 0.64,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
  }),
  rubber: standard(0x111419, 0.02, 0.81),
  copper: standard(0xbb683e, 0.89, 0.23),
  primer: standard(0xbec3c9, 0.09, 0.57),
  electrocoat: standard(0x4d5963, 0.32, 0.39),
  concrete: standard(0x404956, 0.08, 0.69),
  fabric: standard(0x273a4c, 0, 0.91),
  brushed: standard(alu, 0.78, 0.35),
  machined: standard(steel, 0.85, 0.28),
  structure: standard(dark, 0.48, 0.49),
  polymer: standard(ink, 0.02, 0.65),
  yellow: standard(gold, 0.21, 0.34),
  marking: standard(0xffc239, 0.04, 0.58),
};

const materials = new Map<number, T.MeshStandardMaterial>(),
  shapes = new Map<string, T.BufferGeometry>();
export function standard(color: number, metalness = 0.65, roughness = 0.35) {
  return new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
}
export const light = (color: number) =>
  new T.MeshBasicMaterial({ color, toneMapped: false, side: T.DoubleSide });
export const strip = light(0xe2f6ff),
  green = light(0x35e6a1),
  red = light(0xff4545);
for (const m of [
  finishes.brushed,
  finishes.machined,
  finishes.structure,
  finishes.polymer,
  finishes.fabric,
  finishes.copper,
])
  materials.set(m.color.getHex(), m);
function finish(c: Finish) {
  if (typeof c !== "number") return c;
  if (!materials.has(c))
    materials.set(
      c,
      c === gold
        ? new T.MeshPhysicalMaterial({
            color: 0xea9a09,
            roughness: 0.49,
            metalness: 0.12,
            clearcoat: quality ? 0.22 : 0,
          })
        : standard(
            c,
            [
              ink,
              0x214671,
              0x273a4c,
              0x19232e,
              0xe5a178,
              0xb66f48,
              0x80462e,
            ].includes(c)
              ? 0.06
              : 0.68,
            [ink, 0x273a4c, 0x19232e].includes(c) ? 0.77 : 0.34,
          ),
    );
  const m = materials.get(c)!;
  if (
    [
      0x273a4c, 0x19232e, 0x57473d, 0x766152, 0x524339, 0x403831, 0x454e57,
    ].includes(c)
  ) {
    m.roughness = 0.92;
    m.metalness = 0;
  }
  return m;
}
function shape(key: string, make: () => T.BufferGeometry) {
  if (!shapes.has(key)) shapes.set(key, make());
  return shapes.get(key)!;
}
export function place<A extends Part>(p: Part, m: A, x = 0, y = 0, z = 0) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export const group = (p: Part, x = 0, y = 0, z = 0) =>
  place(p, new T.Group(), x, y, z);
export function mesh(
  p: Part,
  g: T.BufferGeometry,
  c: Finish,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = place(p, new T.Mesh(g, finish(c)), x, y, z);
  m.castShadow = m.receiveShadow =
    !m.material.transparent && !(m.material instanceof T.MeshBasicMaterial);
  if (quality === 1 && m.castShadow) {
    // Skip shadow draws for small fittings and trim inside larger assemblies.
    if (!g.boundingSphere) g.computeBoundingSphere();
    m.castShadow = g.boundingSphere!.radius > 0.19;
  }
  return m;
}
export function box(
  p: Part,
  c: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return mesh(
    p,
    shape([w, h, d, r].join(), () =>
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    ),
    c,
    x,
    y,
    z,
  );
}
export function cyl(
  p: Part,
  c: Finish,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  axis = "y",
  segments = [12, 16, 24][quality],
  top = r,
) {
  const m = mesh(
    p,
    shape(
      ["c", r, h, segments, top].join(),
      () => new T.CylinderGeometry(top, r, h, segments),
    ),
    c,
    x,
    y,
    z,
  );
  if (axis === "z") m.rotation.x = Math.PI / 2;
  if (axis === "x") m.rotation.z = Math.PI / 2;
  return m;
}
export function tube(p: Part, c: Finish, r: number, pts: number[][], n = 14) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((a) => V(...a))),
      n,
      r,
      [5, 6, 8][quality],
    ),
    c,
  );
}
// Pack metalness and roughness per vertex to batch rigid assemblies.
const coated = new T.MeshPhysicalMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  clearcoat: quality === 2 ? 0.2 : 0,
});
coated.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "attribute vec2 alloy; varying vec2 surface;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nsurface=alloy;",
    );
  shader.fragmentShader =
    "varying vec2 surface;\n" +
    shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor=surface.y;\n#ifdef USE_ROUGHNESSMAP\nroughnessFactor*=texture2D(roughnessMap,vRoughnessMapUv).g*1.18;\n#endif",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor=surface.x;",
      )
      .replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-smoothstep(.42,.65,surface.y);\n#endif",
      );
};
// Bake rigid subassemblies, keeping moving joints and special finishes independent.
export function bake(p: Part) {
  const buckets = new Map<T.Material, T.BufferGeometry[]>();
  p.updateWorldMatrix(true, true);
  const inverse = p.matrixWorld.clone().invert();
  p.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    let mat = o.material as T.Material;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
    if (!("map" in mat && mat.map)) g.deleteAttribute("uv");
    if (
      mat instanceof T.MeshStandardMaterial &&
      (materials.get(mat.color.getHex()) === mat || materials.get(gold) === mat)
    ) {
      const n = g.attributes.position.count,
        colors = new Float32Array(n * 3),
        alloys = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        mat.color.toArray(colors, i * 3);
        alloys[i * 2] = mat.metalness;
        alloys[i * 2 + 1] = mat.roughness;
      }
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      g.setAttribute("alloy", new T.BufferAttribute(alloys, 2));
      mat = coated;
    }
    project(g, mat);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat)!.push(g);
  });
  p.clear();
  buckets.forEach((gs, mat) =>
    mesh(p, gs.length === 1 ? gs[0] : mergeGeometries(gs), mat),
  );
}
export function mapFinishes() {
  surface(finishes.concrete, "IndustrialEpoxy");
  finishes.concrete.color.set(0x89939b);
  surface(finishes.glass, "AutomotiveGlass");
  finishes.glass.opacity = 0.77;
  surface(finishes.rubber, "AutomotiveTire");
  surface(coated, "PaintedSteelGraphite");
}
const decals = new Map<string, T.MeshBasicMaterial>();
export function label(
  p: Part,
  txt: string,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  bg = "#14171c",
  fg = "#f5f7fa",
) {
  const key = [txt, bg, fg].join();
  const cached = decals.get(key);
  if (cached)
    return mesh(p, new T.PlaneGeometry(width, height), cached, x, y, z);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = fg;
  ctx.font = "bold 76px Bahnschrift, 'DIN Alternate', system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, 24, 69, 464);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const decal = new T.MeshBasicMaterial({ map, toneMapped: false });
  decals.set(key, decal);
  return mesh(p, new T.PlaneGeometry(width, height), decal, x, y, z);
}
