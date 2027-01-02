import * as T from "three";
import {
  box,
  cyl,
  bake,
  group,
  steel,
  gold,
  dark,
  ink,
  sides,
  V,
  type Part,
} from "./parts";
import { ease } from "./simulation";
import { lighting } from "./vehicle";
import type { Car } from "./vehicle";

// All offsets are in the installation frame of the stopped body. Evaluate
// absolute time so a seek can cross pickup, release and handoff in either direction.
export function fitment(
  hall: Part,
  stock: Part,
  body: Part,
  trim: Part,
  tailgate: Part,
  ref: Car,
) {
  const actions: ((time: number) => void)[] = [];
  const origin = V(34, 0.63, 0);
  const take = (name: string) => trim.getObjectByName(name)!;
  function transfer(
    part: Part,
    start: number,
    end: number,
    offset: (t: number, v: T.Vector3) => void,
    parent = body,
  ) {
    const home = part.position.clone(),
      delta = V();
    stock.add(part);
    offset(start, delta);
    Object.assign(part.userData, {
      vehicle: body.name,
      id: body.name + "-" + part.name,
      home,
      pickup: delta.clone().add(origin).add(home),
      operation: [start, end],
    });
    actions.push((t) => {
      const attached = t >= end;
      part.userData.state = attached
        ? "ATTACHED"
        : t < start
          ? "STAGED"
          : "TRANSFER";
      const mount = attached ? parent : stock;
      if (part.parent !== mount) mount.add(part);
      part.position.copy(home);
      if (!attached) {
        offset(t, delta);
        part.position.add(origin).add(delta);
      }
    });
  }
  // Telescoping vertical carriage above a rigid end effector. The shaft
  // terminates on the back of the tool, clear of the load and its opening.
  function carriage(tool: Part, x: number, y: number) {
    bake(tool);
    const stem = box(hall, steel, 0, 0, 0, 0.046, 1, 0.046);
    stem.name = tool.name + " mast";
    const slide = box(hall, dark, 0, 5.02, 0, 0.19, 0.13, 0.21, 0.014);
    return (dx: number, dy: number) => {
      tool.position.copy(origin);
      tool.position.x += dx;
      tool.position.y += dy;
      const base = tool.position.y + y;
      stem.position.set(tool.position.x + x, (base + 4.96) / 2, 0);
      stem.scale.y = 4.96 - base;
      slide.position.x = stem.position.x;
    };
  }

  // A two-sided fork feeds the carpet and headlining through the empty
  // windscreen aperture, above the cowl and below the roof bows.
  const lining = take("Headliner"),
    floor = take("Floor trim");
  const staging = (t: number) => 1.48 * (1 - ease(t, 143, 144));
  const feed = (t: number) => 5 * (1 - ease(t, 144, 145.57));
  const seatTrim = (t: number) => ease(t, 145.57, 146.46);
  transfer(lining, 143, 146.46, (t, v) =>
    v.set(feed(t), staging(t) - 0.104 * (1 - seatTrim(t)), 0),
  );
  transfer(floor, 143, 146.46, (t, v) =>
    v.set(feed(t), staging(t) + 0.79 * (1 - seatTrim(t)), 0),
  );
  const fork = group(hall);
  fork.name = "Trim fork";
  for (const s of sides) {
    box(fork, steel, 0.545, 1.171, s * 0.317, 2.87, 0.034, 0.034);
    for (const x of [-0.71, 0.42]) {
      cyl(fork, dark, x, 1.142, s * 0.317, 0.02, 0.04);
      cyl(fork, ink, x, 1.126, s * 0.317, 0.043, 0.014);
      cyl(fork, dark, x, 1.226, s * 0.317, 0.018, 0.084);
      cyl(fork, ink, x, 1.267, s * 0.317, 0.037, 0.014);
    }
  }
  box(fork, gold, 1.975, 1.171, 0, 0.068, 0.078, 0.705);
  bake(fork);
  const rail = group(hall);
  rail.name = "Trim fork carriage";
  const ram = box(rail, steel, 0, 1.801, 0, 1, 0.068, 0.069);
  const stop = 41.2;
  box(rail, dark, stop, 1.801, 0, 0.38, 0.14, 0.135, 0.02);
  const guide = box(hall, steel, stop, 0, 0, 0.074, 1, 0.074);
  guide.name = "Trim feed guide";
  actions.push((t) => {
    fork.position.copy(origin);
    fork.position.x += feed(t) + 5 * ease(t, 146.04, 147.61);
    // Lift the entire feed, including its ram, before the car leaves.
    const park = staging(t) + 1.48 * ease(t, 147.63, 148.5);
    fork.position.y += park;
    rail.position.y = park;
    guide.position.y = (5.28 + 1.801 + park) / 2;
    guide.scale.y = 5.28 - 1.801 - park;
    const tip = fork.position.x + 1.975;
    ram.position.x = (tip + stop) / 2;
    ram.scale.x = stop - tip;
  });

  // Drop through the empty windshield aperture after the console tool
  // clears. Keep the wheel aft of the cowl and ahead of the roof header.
  const dash = take("IP"),
    fixture = group(hall);
  fixture.name = "Cockpit loader";
  const dx = (t: number) => -0.053 * (1 - ease(t, 149.12, 149.38));
  const dy = (t: number) => 1.6 * (1 - ease(t, 148.31, 149.35));
  transfer(dash, 148.31, 149.38, (t, v) => v.set(dx(t), dy(t), 0));
  box(fixture, gold, 0.75, 1.114, 0, 0.068, 0.046, 0.88, 0.01);
  for (const s of sides) {
    cyl(fixture, steel, 0.75, 1.041, s * 0.35, 0.02, 0.103);
    cyl(fixture, ink, 0.75, 0.975, s * 0.35, 0.046, 0.032);
  }
  const cockpit = carriage(fixture, 0.75, 1.13);
  actions.push((t) =>
    cockpit(
      dx(t) - 0.053 * ease(t, 149.73, 150.29),
      dy(t) + 1.6 * ease(t, 149.47, 150.55),
    ),
  );

  // A short socket on a side arm carries the selector over the passenger
  // cushion once the transmission is bolted in and the body is lowered.
  const selector = take("SHIFT");
  selector.userData.requires = "GB";
  const sideArm = group(hall),
    grip = group(hall);
  sideArm.name = "Selector side arm";
  grip.name = "Selector socket";
  const reach = (t: number) => 1.34 * (1 - ease(t, 158.0, 158.65));
  const height = (t: number) =>
    0.29 * (1 - ease(t, 158.65, 159.15)) + 0.98 * (1 - ease(t, 157.75, 158.02));
  transfer(selector, 157.75, 159.15, (t, v) => v.set(0, height(t), reach(t)));
  cyl(grip, ink, 0, 0.706, 0, 0.03, 0.031);
  cyl(grip, steel, 0, 0.743, 0, 0.017, 0.045);
  box(grip, gold, 0, 0.788, 0, 0.066, 0.052, 0.092, 0.008);
  bake(grip);
  const slide = box(sideArm, steel, 0, 0.788, 0, 0.032, 0.036, 1);
  const stem = box(hall, dark, 34.336, 0, 1.47, 0.059, 1, 0.062);
  box(hall, steel, 34.336, 5.01, 0.735, 0.11, 0.092, 1.62);
  actions.push((t) => {
    const z = reach(t) + 1.34 * ease(t, 159.35, 159.95);
    const y =
      height(t) +
      0.29 * ease(t, 159.18, 159.35) +
      0.98 * ease(t, 159.95, 160.4);
    sideArm.position.set(34.336, 0.63 + y, 0);
    grip.position.copy(sideArm.position);
    grip.position.z = z;
    slide.scale.z = 1.47 - z;
    slide.position.z = (z + 1.47) / 2;
    const base = sideArm.position.y + 0.788;
    stem.scale.y = 4.99 - base;
    stem.position.y = (4.99 + base) / 2;
  });

  // Front and rear skins share parameter order, hence opposite winding.
  const bumpers = ref.paint.clone();
  bumpers.side = T.DoubleSide;
  const lamps = lighting.beam.clone();
  const fascia = [take("BF"), take("BR")];
  for (const [i, part] of fascia.entries()) {
    const s = i === 0 ? 1 : -1;
    part.traverse((o) => {
      if (o instanceof T.Mesh && o.material === ref.paint) o.material = bumpers;
      else if (o instanceof T.Mesh && o.material === lighting.beam)
        o.material = lamps;
    });
    // Lower outside the ends of the vehicle, then seat onto the ends
    // before the body hoists engage the sills.
    const out = (t: number) => s * 1.02 * (1 - ease(t, 152.46, 153.42));
    const up = (t: number) => 1.72 * (1 - ease(t, 151.47, 152.46));
    transfer(part, 151.47, 153.42, (t, v) => v.set(out(t), up(t), 0));
    const tool = group(hall);
    tool.name = part.name + " end clamp";
    box(tool, gold, s * 2.46, 0.516, 0, 0.072, 0.069, 1.04, 0.009);
    for (const k of sides) {
      cyl(tool, steel, s * 2.35, 0.516, k * 0.408, 0.018, 0.18, "x");
      cyl(tool, ink, s * 2.231, 0.516, k * 0.408, 0.052, 0.07, "x");
    }
    const move = carriage(tool, s * 2.46, 0.54);
    actions.push((t) =>
      move(
        out(t) + s * 1.02 * ease(t, 153.46, 153.95),
        up(t) + 1.72 * ease(t, 153.95, 154.62),
      ),
    );
  }

  const front = ref.glass.frontGlass.clone(),
    rear = ref.glass.rearGlass.clone();
  rear.name = "Rear glass";
  for (const s of sides) {
    const pane = s > 0 ? front : rear;
    const parked = (t: number) => 1 - ease(t, 159.0, 160.6);
    const ox = s > 0 ? 1.05 : -0.52;
    transfer(
      pane,
      159.0,
      160.6,
      (t, v) => v.set(ox * parked(t), 1.83 * parked(t), 0),
      s > 0 ? body : tailgate,
    );
    const tool = group(hall);
    tool.name = pane.name + " vacuum frame";
    const tilt = s > 0 ? -0.52 : 0.69;
    const x = s > 0 ? 0.622 : -1.62,
      y = s > 0 ? 1.259 : 1.338;
    const pads = group(tool, x, y, 0);
    pads.rotation.z = tilt;
    for (const k of sides) {
      cyl(pads, ink, 0, 0.016, k * 0.32, 0.058, 0.034);
      cyl(pads, steel, 0, 0.085, k * 0.32, 0.024, 0.11);
    }
    box(pads, gold, 0, 0.154, 0, 0.092, 0.051, 0.79, 0.009);
    const move = carriage(
      tool,
      x - 0.154 * Math.sin(tilt),
      y + 0.154 * Math.cos(tilt),
    );
    actions.push((t) => {
      const f = parked(t) + ease(t, 160.7, 161.75);
      move(ox * f, 1.83 * f);
    });
  }
  return {
    dash,
    fixture,
    selector,
    sideArm,
    grip,
    lining,
    floor,
    front,
    rear,
    fascia,
    update(t: number, color: number) {
      bumpers.color.set(color);
      lamps.emissiveIntensity = t >= 173 && t < 174.5 ? 4 : 0.32;
      for (const action of actions) action(t);
    },
  };
}
