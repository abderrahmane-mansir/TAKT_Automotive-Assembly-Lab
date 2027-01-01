import * as T from "three";

// Tile edge in metres, normal strength, metalness and perceptual roughness.
const library = {
  ConcreteFloor: ["floor", 5, 0.34, 0.035, 0.78],
  PaintedConcrete: ["floor", 5, 0.18, 0.08, 0.65],
  IndustrialEpoxy: ["floor", 6, 0.135, 0.19, 0.49],
  BrushedAluminium: ["brushed", 0.32, 0.14, 0.87, 0.34],
  MachinedSteel: ["brushed", 0.18, 0.08, 0.86, 0.39],
  GalvanizedSteel: ["grain", 0.38, 0.13, 0.72, 0.57],
  PaintedSteelYellow: ["coat", 0.34, 0.13, 0.22, 0.52],
  PaintedSteelGraphite: ["coat", 0.46, 0.18, 0.32, 0.56],
  PerforatedMetal: ["perforation", 0.16, 0.46, 0.35, 0.55],
  DiamondPlateSteel: ["plate", 0.36, 0.82, 0.69, 0.5],
  IndustrialRubber: ["grain", 0.24, 0.22, 0.01, 0.86],
  AutomotiveTire: ["grain", 0.13, 0.24, 0.01, 0.84],
  AutomotivePaint: ["coat", 0.3, 0.024, 0.68, 0.26],
  AutomotiveGlass: ["coat", 0.4, 0.003, 0.09, 0.095],
  BlackPlastic: ["grain", 0.18, 0.07, 0.015, 0.51],
  TexturedPlastic: ["grain", 0.23, 0.21, 0.025, 0.72],
  SeatFabric: ["twill", 0.156, 0.39, 0, 0.9],
  SeatLeather: ["grain", 0.2, 0.28, 0.01, 0.62],
  WorkwearFabric: ["twill", 0.16, 0.4, 0, 0.92],
  SafetyHelmet: ["coat", 0.22, 0.061, 0.03, 0.38],
  Copper: ["brushed", 0.21, 0.07, 0.87, 0.31],
  CableInsulation: ["grain", 0.12, 0.08, 0, 0.69],
  WindowRubber: ["grain", 0.14, 0.07, 0.02, 0.72],
} as const;
type Surface = keyof typeof library;
const maps = new Map<string, T.Texture>();
const scales = new WeakMap<T.Material, number>();
const instances = new Map<string, T.MeshStandardMaterial>();
export async function surfaces(
  renderer: T.WebGLRenderer,
  progress: (n: number) => void,
  economical = false,
) {
  const loader = new T.TextureLoader();
  const keys = [
    ...new Set([
      "floor",
      ...Object.values(library).flatMap(([type]) => [
        type + "_arm",
        type + "_n",
      ]),
    ]),
  ].filter(
    (key) =>
      !economical ||
      [
        "floor",
        "grain_n",
        "brushed_n",
        "twill_n",
        "plate_n",
        "perforation_n",
      ].includes(key),
  );
  let count = 0;
  await Promise.all(
    keys.map(async (key) => {
      try {
        const t = await loader.loadAsync(
          import.meta.env.BASE_URL + "assets/textures/" + key + ".webp",
        );
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.anisotropy = Math.min(
          economical ? 1 : 8,
          renderer.capabilities.getMaxAnisotropy(),
        );
        t.colorSpace = key === "floor" ? T.SRGBColorSpace : T.NoColorSpace;
        maps.set(key, t);
      } catch {
        console.warn("Missing surface map", key);
      }
      progress(++count / keys.length);
    }),
  );
}
export function surface<TM extends T.MeshStandardMaterial>(
  mat: TM,
  name: Surface,
) {
  const [type, scale, normal, metal, rough] = library[name];
  const arm = maps.get(type + "_arm");
  mat.name = name;
  mat.normalMap = maps.get(type + "_n") ?? null;
  mat.normalScale.setScalar(normal);
  mat.roughness = rough;
  mat.metalness = metal;
  mat.roughnessMap = arm ?? null;
  mat.aoMap = arm ?? null;
  mat.aoMapIntensity = 0.65;
  if (type === "floor") mat.map = maps.get("floor") ?? null;
  scales.set(mat, scale);
  return mat;
}
export function pbr(name: Surface, color: number) {
  const key = name + color;
  if (!instances.has(key))
    instances.set(
      key,
      surface(new T.MeshStandardMaterial({ color, side: T.DoubleSide }), name),
    );
  return instances.get(key)!;
}
// Rigid parts have already been transformed to assembly coordinates and triangulated.
// Project a whole triangle onto its dominant plane so material scale survives batching.
export function project(g: T.BufferGeometry, mat: T.Material) {
  const scale = scales.get(mat);
  if (!scale) return;
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i));
    for (let j = i; j < i + 3; j++) {
      uv[j * 2] = (x > Math.max(y, z) ? p.getZ(j) : p.getX(j)) / scale;
      uv[j * 2 + 1] = (y > Math.max(x, z) ? p.getZ(j) : p.getY(j)) / scale;
    }
  }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
}
export function disposeSurfaces() {
  maps.forEach((t) => t.dispose());
  maps.clear();
  instances.clear();
}
