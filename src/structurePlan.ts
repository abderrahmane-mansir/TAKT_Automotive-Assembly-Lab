import { ease } from "./simulation.ts";
export const phases = [
  "RAW_PANELS",
  "FLOOR_PAN_POSITIONED",
  "FLOOR_REINFORCED",
  "BODY_SIDES_POSITIONED",
  "BODY_FRAMED",
  "ROOF_POSITIONED",
  "BODY_WELDED",
  "CLOSURES_MANUFACTURED",
  "CLOSURES_INSTALLED",
  "GEOMETRY_INSPECTED",
  "BODY_IN_WHITE_COMPLETE",
  "READY_FOR_PRETREATMENT",
];
export const intervals = [
  [0, 96],
  [0, 24],
  [24, 50],
  [50, 68],
  [68, 96],
];
export const stageAt = (t: number) =>
  phases[
    [27, 35, 45, 50, 60, 67, 68, 80, 91, 92, 96].filter((a) => t >= a).length
  ];
export const bodyX = (t: number) =>
  -12 +
  5 * ease(t, 24, 27) +
  6 * ease(t, 36, 40) +
  7 * ease(t, 68, 72) +
  5 * ease(t, 80, 84) +
  2 * ease(t, 92, 96);
export const positionsAt = (t: number) => ({
  floor: ease(t, 27, 28) - ease(t, 35, 36),
  frame: ease(t, 44, 45) - ease(t, 67, 68),
  datum: ease(t, 40, 41) - ease(t, 67, 68),
  scan: ease(t, 84, 91),
});
export const batches = [
  ["FloorPan"],
  [
    "FrontLongitudinalMembers",
    "RearLongitudinalMembers",
    "FrontCrossMember",
    "RearCrossMember",
    "Firewall",
    "RearBodyStructure",
  ],
  ...["Left", "Right"].map((s) => [
    s + "Rocker",
    s + "BodySide",
    s + "APillar",
    s + "BPillar",
    s + "CPillar",
    "Front" + s + "Fender",
  ]),
  ["RoofCrossMembers"],
  ["RoofPanel"],
  [
    "FrontLeftDoorShell",
    "FrontRightDoorShell",
    "RearLeftDoorShell",
    "RearRightDoorShell",
  ],
  ["HoodShell", "TailgateShell"],
];
export const installedAt = [27, 31, 43.5, 44, 52, 60, 76, 79];
export const required = batches.flat();
export function dependencies(i: number) {
  return batches.slice(0, i === 3 ? 2 : i).flat();
}
export function attachBatch(i: number, parts: Set<string>) {
  if (
    !batches[i] ||
    dependencies(i).some((k) => !parts.has(k)) ||
    batches[i].some((k) => parts.has(k))
  )
    throw Error("Invalid assembly order");
  batches[i].forEach((k) => parts.add(k));
}
export const welds = [
  [31, 0, "FloorPan", "FrontLongitudinalMembers", 0.83, 0.253, -0.56],
  [33, 0, "FrontLongitudinalMembers", "FrontCrossMember", 1.99, 0.36, -0.56],
  [31, 1, "FloorPan", "RearLongitudinalMembers", -0.87, 0.253, -0.56],
  [33, 1, "RearBodyStructure", "RearCrossMember", -1.94, 0.34, -0.56],
  ...["Left", "Right"].flatMap((s, i) => {
    const z = i ? 1 : -1;
    return [
      [45, 2 + i, "FloorPan", s + "Rocker", 0.48, 0.25, z * 0.754],
      [47.5, 2 + i, s + "BPillar", s + "Rocker", -0.23, 0.254, z * 0.81],
      [61, 2 + i, s + "BodySide", "RoofPanel", -0.41, 1.44, z * 0.647],
      [64, 2 + i, "RoofCrossMembers", "RoofPanel", -0.82, 1.447, z * 0.51],
    ];
  }),
].map(([time, robot, a, b, x, y, z], i) => ({
  id: "SP-" + String(i + 1).padStart(2, "0"),
  time: +time,
  robot: +robot,
  a: String(a),
  b: String(b),
  x: +x,
  y: +y,
  z: +z,
}));
export type Weld = (typeof welds)[number];
export const weldState = (u: number) =>
  u < 0
    ? "WAIT"
    : u < 0.53
      ? "APPROACH"
      : u < 0.75
        ? "ALIGN"
        : u < 0.95
          ? "CLOSE_ELECTRODES"
          : u < 1.18
            ? "WELD"
            : u < 1.39
              ? "OPEN_ELECTRODES"
              : u < 1.91
                ? "RETRACT"
                : u < 2
                  ? "MOVE_TO_NEXT"
                  : "DONE";
export function validContact(
  w: Weld,
  parts: Set<string>,
  stationary: boolean,
  closed: number,
  distance: number,
) {
  return (
    welds.includes(w) &&
    parts.has(w.a) &&
    parts.has(w.b) &&
    stationary &&
    closed === 1 &&
    distance < 0.002
  );
}
export function release(needed: Weld[], done: Set<string>, engaged: boolean) {
  if (engaged || needed.some((w) => !done.has(w.id)))
    throw Error("Fixture interlock");
}
export const datums = [
  ["Rear datum", -1.94, 0.354, 0.55, 1260],
  ["Roof line", -0.83, 1.47, 0.53, 1480],
  ["B pillar", -0.23, 0.95, 0.835, 1608],
  ["Door aperture", 0.53, 0.96, 0.852, 1094],
  ["Hood gap", 1.38, 0.87, 0.866, 3.4],
  ["Front datum", 2.05, 0.56, 0.625, 1150],
] as const;
export function measurements(t: number, vehicle: string, tolerance = 0.65) {
  return datums.flatMap(([id, x, y, z, nominal], i) => {
    if (t < 85 + i * 1.05) return [];
    const deviation = [0.14, -0.18, 0.21, 0.24, -0.11, 0.19][i];
    return [
      {
        vehicle,
        id,
        x,
        y,
        z,
        nominal,
        measured: +(nominal + deviation).toFixed(2),
        deviation,
        tolerance,
        pass: Math.abs(deviation) <= tolerance,
      },
    ];
  });
}
