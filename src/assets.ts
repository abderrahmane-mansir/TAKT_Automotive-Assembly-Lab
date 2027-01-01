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
export async function uniform() {
  const gltf = await model("characters/crew.glb");
  gltf.scene.traverse((n) => {
    if (n instanceof T.Mesh) wardrobe.set(n.name, n.geometry);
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
