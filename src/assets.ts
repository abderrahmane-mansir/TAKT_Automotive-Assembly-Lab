import * as T from "three";

import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
const cache = new Map<string, Promise<GLTF>>();
export function model(path: string) {
  let result = cache.get(path);
  if (!result) {
    result = Promise.all([
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/libs/meshopt_decoder.module.js"),
    ]).then(([{ GLTFLoader }, { MeshoptDecoder }]) =>
      new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync(import.meta.env.BASE_URL + "assets/" + path),
    );
    cache.set(path, result);
  }
  return result;
}
const wardrobe = new Map<string, T.BufferGeometry>();
export async function uniform(low = false) {
  const files = await Promise.all([
    model("characters/crew.glb"),
    model("vehicles/modules-" + (low ? "lite" : "full") + ".glb"),
  ]);
  for (const gltf of files)
    gltf.scene.traverse((n) => {
      if (!(n instanceof T.Mesh)) return;
      const g = n.geometry as T.BufferGeometry;
      n.updateWorldMatrix(true, false);
      // Decode quantized glTF attributes before transforming, then merge with full-precision parts.
      for (const name of ["position", "normal"]) {
        const a = g.getAttribute(name),
          values = new Float32Array(a.count * 3);
        for (let i = 0; i < a.count; i++)
          new T.Vector3().fromBufferAttribute(a, i).toArray(values, i * 3);
        g.setAttribute(name, new T.BufferAttribute(values, 3));
      }
      wardrobe.set(n.name, g.applyMatrix4(n.matrixWorld));
    });
}
export function pattern(name: string) {
  return wardrobe.get(name)!;
}
export function disposeAssets() {
  wardrobe.forEach((g) => g.dispose());
  wardrobe.clear();
  cache.clear();
}
