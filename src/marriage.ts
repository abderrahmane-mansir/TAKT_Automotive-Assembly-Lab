import {
  box,
  cyl,
  group,
  bake,
  dark,
  gold,
  ink,
  steel,
  sides,
  type Part,
} from "./parts";
import { ease } from "./simulation";
import type { Car } from "./vehicle";

// All times belong to the same cycle as trim and wheel fitment. Frame Y is
// measured from the tire contact plane, including on the marriage pallet.
const travel = (t: number, a: number, b: number, c: number, d: number) =>
  ease(t, a, b) - ease(t, c, d);
export const bodyLift = (t: number) =>
  0.89 * travel(t, 153.58, 154.42, 157, 157.72);
const seatTime = 156.54;
const deckY = (t: number) =>
  -1.12 + 2.64 * travel(t, 155.16, seatTime, 156.73, 157.92);

export function marriage(
  hall: Part,
  stock: Part,
  body: Part,
  skid: Part,
  ref: Car,
) {
  const module = ref.mechanical.clone();
  const axles = ref.wheels.map((w) => w.suspension.clone());
  const parts = [...module.children, ...axles].map((part) => {
    const home = part.position.clone();
    stock.add(part);
    Object.assign(part.userData, {
      vehicle: body.name,
      id: body.name + "-" + part.name,
      home,
      operation: [155.16, seatTime],
    });
    return { part, home };
  });
  const deck = group(hall);
  deck.name = "Marriage pallet";
  box(deck, ink, 0, -0.081, 0, 4.46, 0.095, 1.19, 0.024);
  for (const s of sides) {
    box(deck, gold, 0, -0.145, s * 0.475, 4.36, 0.085, 0.13);
    for (const x of [-1.325, 1.325]) {
      box(deck, steel, x, 0.082, s * 0.497, 0.071, 0.23, 0.074, 0.01);
      box(deck, dark, x, 0.21, s * 0.497, 0.078, 0.027, 0.075, 0.006);
    }
    box(deck, steel, 1.48, 0.108, -0.085 + s * 0.066, 0.19, 0.283, 0.043, 0.01);
    box(deck, dark, 1.48, 0.251, -0.085 + s * 0.066, 0.19, 0.006, 0.058);
    box(deck, steel, -0.93, 0.029, s * 0.139, 0.315, 0.138, 0.1);
  }
  bake(deck);
  const jacks = sides.map((s) =>
    cyl(hall, steel, 34 + s * 1.25, 0, 0, 0.127, 1),
  );
  const rails = sides.map((s) => {
    const bridge = box(hall, steel, 34, 0.375, s * 0.505, 1, 0.176, 0.18);
    bridge.name = "Retractable skid rail";
    const runway = box(hall, dark, 34, 0.55, s * 0.804, 4.8, 0.157, 0.302);
    runway.name = "Wheel runway";
    return { bridge, runway };
  });
  const hoists = sides.flatMap((s) =>
    [-0.61, 0.61].map((dx) => {
      const arm = group(hall);
      arm.name = "Sill support";
      box(arm, gold, 0, -0.067, 0, 0.158, 0.084, 0.39, 0.009);
      box(arm, ink, 0, -0.0125, -s * 0.106, 0.13, 0.025, 0.11, 0.006);
      bake(arm);
      const post = box(hall, steel, 34 + dx, 0, s * 1.12, 0.104, 1, 0.104);
      post.name = "Sill jack";
      return { arm, post, s, dx };
    }),
  );
  return {
    deck,
    hoists,
    rails,
    rotors: axles.map((n) => n.getObjectByName("Hub rotor")!),
    update(t: number) {
      const rise = bodyLift(t);
      const attached = t >= seatTime;
      const y = deckY(t);
      deck.position.set(34, y, 0);
      for (const jack of jacks) {
        jack.scale.y = y + 1.52;
        jack.position.y = (y - 0.18 - 1.7) / 2;
      }
      for (const { part, home } of parts) {
        const mount = attached ? body : stock;
        if (part.parent !== mount) mount.add(part);
        part.position.copy(home);
        if (!attached) {
          part.position.x += 34;
          part.position.y += y;
        }
        part.userData.state = attached
          ? "ATTACHED"
          : t < 155.16
            ? "STAGED"
            : "TRANSFER";
      }
      // Support the sills before unloading the skid. It returns upstream
      // while the rails telescope behind it, opening the lift well.
      if (t >= 144) skid.position.set(34 - 6.7 * ease(t, 153.84, 155.12), 0, 0);
      for (const { bridge, runway } of rails) {
        bridge.scale.x = Math.max(
          0.005,
          Math.min(4.8, skid.position.x + 2.41 - 31.6),
        );
        if (t < 144) bridge.scale.x = 4.8;
        bridge.position.x = 31.6 + bridge.scale.x / 2;
        runway.position.y = -0.24 + 0.79 * ease(t, 157.78, 158.78);
      }
      for (const { arm, post, s, dx } of hoists) {
        const engage = travel(t, 153.16, 153.48, 163.59, 164);
        const h =
          0.13 +
          0.618 * travel(t, 152.65, 153.14, 164, 164.38) +
          0.037 * travel(t, 153.48, 153.58, 163.45, 163.59) +
          rise;
        arm.position.set(34 + dx, h, s * (1.28 - 0.3 * engage));
        post.scale.y = h - 0.108;
        post.position.y = post.scale.y / 2;
      }
    },
  };
}
