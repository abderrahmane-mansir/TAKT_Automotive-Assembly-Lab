import {
  group,
  box,
  cyl,
  label,
  bake,
  gold,
  ink,
  steel,
  alu,
  dark,
  strip,
  green,
  red,
  sides,
  type Part,
} from "./parts";
import { ease, bay } from "./simulation";
import { wheelPath } from "./flow";
export function equipment(parent: Part) {
  const shell = group(parent);
  for (const i of [1, 2, 3]) {
    const deck = group(shell, bay(i));
    box(deck, dark, 0, 0.265, 2.29, 4.64, 0.09, 2.38);
    for (const s of sides) {
      box(deck, gold, s * 2.25, 0.311, 2.3, 0.042, 0.005, 2.32);
      for (let j = 0; j < 10; j++)
        box(deck, steel, s * 2.12, 0.311, 1.32 + j * 0.21, 0.09, 0.006, 0.024);
    }
    box(deck, gold, 0, 0.312, 3.42, 4.48, 0.006, 0.037);
    for (let k = -5; k <= 5; k++)
      box(deck, ink, k * 0.39, 0.312, 2.32, 0.009, 0.004, 2.1);
    box(deck, ink, 0, 0.147, 3.42, 4.64, 0.237, 0.113);
    label(
      deck,
      ["D02   /   FR", "W03   /   LIFT", "Q04   /   GAP"][i - 1],
      0,
      0.165,
      3.482,
      1.08,
      0.224,
    );
  }
  const gates = sides.map((s) => {
    const tunnel = group(shell, s * 15.61);
    for (const k of sides) {
      box(tunnel, dark, 0, 1.47, k * 1.48, 5.9, 2.94, 0.13);
      box(tunnel, gold, -s * 2.95, 1.47, k * 1.48, 0.17, 2.94, 0.19);
      for (let i = -4; i <= 4; i++)
        box(tunnel, steel, i * 0.61, 1.45, k * 1.55, 0.036, 2.9, 0.032);
      box(tunnel, steel, 0, 0.38, k * 0.52, 6.55, 0.13, 0.18);
    }
    box(tunnel, ink, 0, 2.94, 0, 5.9, 0.14, 3.13);
    box(tunnel, ink, s * 2.95, 1.48, 0, 0.13, 3, 3);
    box(tunnel, ink, 0, 0.12, 0, 6, 0.23, 3);
    label(
      tunnel,
      s < 0 ? "INBOUND   01" : "DISPATCH   04",
      0,
      2.14,
      1.58,
      2.5,
      0.52,
    );
    const gate = group(parent, s * 12.57);
    for (let n = 0; n < 18; n++)
      box(
        gate,
        n === 0 ? gold : steel,
        0,
        0.079 + n * 0.161,
        0,
        0.074,
        0.156,
        2.93,
      );
    bake(gate);
    return (t: number) =>
      (gate.position.y =
        -3.02 *
        (s < 0
          ? ease(t, 0, 1) - ease(t, 7, 8)
          : ease(t, 89, 90) - ease(t, 95, 96)));
  });
  // Door hoist, rail and receiving saddle
  const rack = group(shell, bay(1));
  box(rack, dark, 0.47, 3.13, 2, 0.096, 0.14, 2.42);
  for (const z of [1, 2.96]) cyl(rack, steel, 0.47, 3.87, z, 0.024, 1.4);
  box(rack, gold, 0.47, 4.56, 1.96, 0.098, 0.087, 2.21);
  const cradle = group(rack, 0.44, 0, 2.34);
  cradle.rotation.y = 0.49;
  for (const s of sides) {
    box(cradle, steel, s * 0.29, 0.49, 0, 0.046, 0.55, 0.073);
    box(cradle, dark, s * 0.29, 0.244, 0, 0.123, 0.058, 0.434);
    box(cradle, gold, s * 0.29, 0.75, 0, 0.11, 0.056, 0.18);
  }
  box(cradle, steel, 0, 0.409, 0, 0.64, 0.06, 0.06);
  const sling = group(parent, bay(1) + 0.43);
  box(sling, gold, 0, 3, 0, 0.31, 0.19, 0.36, 0.025);
  cyl(sling, steel, 0, 2.16, 0.14, 0.036, 1.57);
  box(sling, gold, 0, 1.47, 0.14, 0.096, 0.64, 0.102, 0.016);
  box(sling, dark, 0, 1.25, 0.14, 0.57, 0.068, 0.08);
  for (const s of sides) {
    cyl(sling, ink, 0.192 * s, 1.25, 0.066, 0.069, 0.139, "z");
    cyl(sling, steel, 0.192 * s, 1.25, 0.128, 0.031, 0.152, "z");
  }
  bake(sling);
  const console = group(shell, bay(3) + 0.19, 0, 2.02);
  box(console, dark, 0, 0.72, 0, 0.13, 1, 0.13);
  box(console, steel, 0, 0.254, 0, 0.43, 0.063, 0.44);
  box(console, ink, 0, 1.49, 0, 0.53, 0.47, 0.084, 0.02);
  label(console, "QC   /   GAP", 0, 1.594, 0.045, 0.452, 0.113);
  for (let i = 0; i < 5; i++)
    box(
      console,
      i === 2 ? green : steel,
      -0.09,
      1.35 + i * 0.032,
      0.045,
      0.2,
      0.012,
      0.012,
    );
  box(console, steel, 0, 1.22, 0.041, 0.51, 0.063, 0.237);
  for (let i = 0; i < 4; i++)
    cyl(
      console,
      i ? green : red,
      -0.167 + i * 0.103,
      1.269,
      0.093,
      0.025,
      0.045,
    );
  box(console, gold, 0.22, 1.32, 0.082, 0.099, 0.08, 0.124);
  // supermarkets on the aisle
  for (const [i, name] of [
    "GLASS",
    "SEATS",
    "DASH",
    "LIGHTS",
    "HARNESS",
    "BUMPER",
  ].entries()) {
    const cart = group(shell, -11 + i * 2.21, 0, 4.92);
    box(cart, steel, 0, 0.212, 0, 1.93, 0.088, 0.812);
    for (const s of sides) {
      for (const k of sides)
        cyl(cart, ink, s * 0.83, 0.099, k * 0.29, 0.093, 0.052, "z");
      box(cart, dark, s * 0.912, 0.64, -0.324, 0.055, 0.881, 0.055);
    }
    box(cart, gold, 0, 1.08, -0.324, 1.89, 0.051, 0.051);
    label(cart, name, 0, 0.258, 0.42, 0.66, 0.165);
    for (let j = 0; j < 3; j++) {
      const z = -0.19 + 0.171 * j;
      if (i === 0)
        box(cart, 0x52748b, 0, 0.73, z, 1.52, 0.91, 0.032, 0.015).rotation.x =
          -0.16;
      if (i === 1) {
        box(cart, ink, 0.578 * (j - 1), 0.445, 0, 0.502, 0.309, 0.635, 0.074);
        box(
          cart,
          0x945b39,
          0.578 * (j - 1),
          0.831,
          -0.162,
          0.483,
          0.82,
          0.207,
          0.086,
        ).rotation.x = -0.14;
        box(
          cart,
          ink,
          0.578 * (j - 1),
          1.288,
          -0.22,
          0.316,
          0.216,
          0.14,
          0.053,
        );
      }
      if (i === 2 || i === 5) {
        box(
          cart,
          i === 2 ? ink : 0x16487c,
          0,
          0.392 + j * 0.271,
          0,
          1.65,
          0.222,
          0.48,
          0.067,
        );
        box(
          cart,
          dark,
          0,
          0.398 + j * 0.271,
          0.242,
          0.697,
          0.126,
          0.048,
          0.015,
        );
      }
      if (i === 3 || i === 4) {
        box(
          cart,
          0x225da1,
          0.59 * (j - 1),
          0.419,
          0,
          0.554,
          0.308,
          0.62,
          0.026,
        );
        for (let k = 0; k < 4; k++)
          box(
            cart,
            i === 3 ? alu : 0xb77535,
            0.59 * (j - 1),
            0.574,
            -0.223 + k * 0.14,
            0.421,
            0.121,
            0.092,
            0.028,
          );
      }
    }
  }
  for (let k = 0; k < 5; k++)
    cyl(shell, alu, -6 + k * 0.49, 0.262, 6.04, 0.227, 0.398);
  bake(shell);
  return { sling, update: (t: number) => gates.forEach((g) => g(t)) };
}
export function lift(parent: Part, i: number) {
  const s = i % 2 ? 1 : -1,
    front = i < 2,
    x = wheelPath(0, front).x;
  const base = group(parent, x, 0, s * 1.964),
    tool = group(parent, x),
    driver = group(tool),
    fork = group(tool);
  box(base, gold, 0, 0, 0, 0.72, 0.061, 0.317);
  for (const k of sides) {
    box(base, steel, 0.207 * k, -0.46, 0, 0.058, 0.92, 0.064);
    cyl(base, ink, k * 0.159, 0.023, 0, 0.042, 0.241, "z");
  }
  bake(base);
  const well = group(parent, x, 0, s * 1.964);
  box(well, ink, 0, 0.316, 0, 0.84, 0.012, 0.43);
  for (const k of sides) {
    box(well, gold, 0, 0.324, k * 0.218, 0.89, 0.012, 0.023);
    box(well, gold, k * 0.432, 0.324, 0, 0.023, 0.012, 0.45);
  }
  bake(well);
  box(fork, gold, 0, 0.33, 0.144 * s, 0.096, 0.745, 0.114, 0.014);
  cyl(fork, steel, 0, 1.42, 0.144 * s, 0.029, 1.69);
  box(fork, gold, 0, 2.26, 0.144 * s, 0.274, 0.144, 0.285, 0.027);
  box(fork, dark, 0, 0.056, 0.146 * s, 0.843, 0.073, 0.089);
  const jaws = sides.map((k) => {
    const jaw = group(tool);
    box(jaw, gold, k * 0.381, 0.005, 0.093 * s, 0.051, 0.34, 0.2, 0.011);
    cyl(jaw, ink, k * 0.343, 0, -0.017 * s, 0.041, 0.065, "z");
    bake(jaw);
    return jaw;
  });
  box(fork, steel, -0.407, 0.302, 0.143 * s, 0.061, 0.427, 0.062);
  cyl(fork, ink, -0.407, 0.398, 0.222 * s, 0.022, 0.169, "z");
  bake(fork);
  cyl(driver, dark, 0, 0, 0.219 * s, 0.116, 0.226, "z");
  cyl(driver, gold, 0, 0, 0.131 * s, 0.121, 0.066, "z");
  for (let j = 0; j < 5; j++)
    cyl(
      driver,
      alu,
      0.042 * Math.cos(j * 1.257),
      0.042 * Math.sin(j * 1.257),
      0.063 * s,
      0.014,
      0.139,
      "z",
      8,
    );
  bake(driver);
  const rail = group(parent, x);
  box(rail, steel, 0, 3.29, s * 1.93, 0.093, 0.128, 2.08);
  for (const z of [1.04, 2.86]) cyl(rail, steel, 0, 3.93, z * s, 0.029, 1.25);
  box(rail, gold, 0, 4.55, 1.95 * s, 0.079, 0.083, 2.1);
  bake(rail);
  return {
    base,
    tool,
    update(t: number) {
      const p = wheelPath(t, front);
      base.position.y = p.tray;
      tool.position.set(
        x,
        Math.max(0.862, p.y) - 0.055 * ease(p.u, 70, 72),
        s * p.tool,
      );
      jaws.forEach(
        (jaw, n) =>
          (jaw.position.x =
            sides[n] * 0.053 * (1 - ease(p.u, 58.6, 59) + ease(p.u, 66.8, 67))),
      );
      driver.position.z =
        0.146 * s * (1 - ease(p.u, 64, 65) + ease(p.u, 66, 67));
      return p;
    },
  };
}
