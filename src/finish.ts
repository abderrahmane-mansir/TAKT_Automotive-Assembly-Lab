import { Color, type MeshPhysicalMaterial } from "three";
import { ease } from "./simulation";
const primer = new Color(0xb6c1ca);
export function downstreamFinish(
  material: MeshPhysicalMaterial,
  color: number,
  t: number,
) {
  material.color.set(color).lerp(primer, 1 - ease(t, 22, 28));
}
