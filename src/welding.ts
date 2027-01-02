import { robot } from "./robot";
import { V, group, box, bake, type Part } from "./parts";
import { ease } from "./simulation";
import {
  validContact,
  welds,
  weldState,
  positionsAt,
  release,
} from "./structurePlan";
export const bases = [
  [-5.79, -2.32],
  [-8.21, -2.32],
  [-3.65, -2],
  [1.65, 2],
];
export function weldCell(
  scene: Part,
  parts: Map<string, Part>,
  debug: boolean,
) {
  const guns = bases.map(([x, z], i) =>
    robot(
      scene,
      {
        x,
        z,
        id: "BIW " + i,
        tool: "weld",
        side: i % 2 ? 1 : -1,
        upper: i < 2 ? 1.67 : 2.19,
        fore: i < 2 ? 1.65 : 2.14,
        limit: 2.96,
      },
      debug,
    ),
  );
  const tasks = guns.map((_, i) => welds.filter((w) => w.robot === i));
  const floorSpots = welds.slice(0, 4);
  const records = new Map<string, string>(),
    done = new Set<string>();
  for (const w of welds) {
    // Paired sheet overlaps around the target, 18 mm total including visual thickness.
    for (const [i, name] of [w.a, w.b].entries()) {
      const flange = group(
        parts.get(name)!,
        w.x,
        w.y + (i ? 0.004 : -0.006),
        w.z,
      );
      // Keep the side roof flange inboard of the door seal.
      const edge = w.b === "RoofPanel" && Math.abs(w.z) > 0.6;
      box(
        flange,
        0xb2bfcb,
        0,
        0,
        edge ? -Math.sign(w.z) * 0.05 : 0,
        0.162,
        0.01,
        edge ? 0.115 : 0.169,
      );
      bake(flange);
    }
  }
  const origin = V(),
    goal = V();
  const certificates = welds.map((w) => {
    const tcp = scene.getObjectByName("TCP BIW " + w.robot);
    const point = V((w.robot < 2 ? -7 : -1) + w.x, 0.63 + w.y, w.z);
    const reachable = guns[w.robot](0, {
      point,
      close: 1,
      fire: false,
      angle: w.z < 0 ? Math.PI / 2 : -Math.PI / 2,
    });
    const distance = tcp
      ? tcp.getWorldPosition(V()).distanceTo(point)
      : Infinity;
    if (!reachable || distance > 0.002)
      throw Error("Unreachable contact " + w.id);
    return { target: w, point, distance };
  });
  return {
    records,
    certificates,
    update(t: number, installed: Set<string>) {
      done.clear();
      records.clear();
      for (const { target: w, distance } of certificates)
        if (t >= w.time + 2) {
          const locks = positionsAt(w.time + 1);
          if (
            !validContact(
              w,
              installed,
              (w.robot < 2 ? locks.floor : locks.frame) === 1,
              1,
              distance,
            )
          )
            throw Error("Weld dependency " + w.id);
          done.add(w.id);
          records.set(w.id, "COMPLETE");
        }
      guns.forEach((gun, i) => {
        const list = tasks[i];
        const w = list.find((w) => w.time + 2 > t) ?? list[list.length - 1];
        const u = t - w.time,
          state = weldState(u),
          [x, z] = bases[i];
        const reach = ease(u, 0, 0.73) - ease(u, 1.39, 1.94);
        const close = ease(u, 0.75, 0.95) - ease(u, 1.18, 1.39);
        origin.set((i < 2 ? -7 : -1) + w.x, 0.63 + w.y, w.z);
        goal
          .set(
            x + (i < 2 ? (i ? -0.52 : 0.52) : i === 2 ? 0.55 : -0.55),
            2.59,
            z * 0.79,
          )
          .lerp(origin, reach);
        goal.y += 0.29 * Math.sin(Math.PI * reach);
        const held = i < 2 ? positionsAt(t).floor : positionsAt(t).frame;
        const fire =
          state === "WELD" &&
          validContact(
            w,
            installed,
            held === 1,
            close,
            goal.distanceTo(origin),
          );
        const ok = gun(0, {
          point: goal,
          close,
          fire,
          angle: w.z < 0 ? Math.PI / 2 : -Math.PI / 2,
        });
        if (!ok || (state === "WELD" && !fire))
          throw Error("Invalid weld pose " + w.id + " at " + t);
        if (u >= 0 && u < 2) records.set(w.id, state);
      });
      if (t >= 35)
        release(floorSpots, done, t >= 36 && positionsAt(t).floor > 0);
      if (t >= 67) release(welds, done, t >= 68 && positionsAt(t).frame > 0);
    },
  };
}
