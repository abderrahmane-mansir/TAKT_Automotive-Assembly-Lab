import { pattern } from "./assets";
import * as T from "three";
import {
  group,
  box,
  cyl,
  bake,
  steel,
  ink,
  gold,
  alu,
  sides,
  V,
  mesh,
  type Part,
} from "./parts";
import { ease } from "./simulation";
export type Task =
  | "Idle"
  | "LookAtTarget"
  | "Walk"
  | "Approach"
  | "Reach"
  | "Grip"
  | "Carry"
  | "Push"
  | "Pull"
  | "OperateTool"
  | "Inspect"
  | "Release"
  | "Return"
  | "Wait";
const navy = 0x273a4c,
  pants = 0x19232e;
const up = V(0, 1),
  ball = new T.SphereGeometry(1, 14, 10);
function oval(
  p: Part,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  mesh(p, ball, c, x, y, z).scale.set(w, h, d);
}
function link(p: Part, len: number, r: number, cloth: number, cuff: boolean) {
  const n = group(p);
  mesh(
    n,
    pattern(
      cloth === navy ? (cuff ? "Cuff" : "Sleeve") : cuff ? "Shin" : "Thigh",
    ),
    cloth,
  );
  oval(n, cloth, 0, 0, 0, r, r, r);
  if (cuff) {
    cyl(n, alu, 0, 0.074, 0, r * 1.06, 0.031, "y", 12);
    cyl(n, ink, 0, 0.022, 0, r * 1.05, 0.033, "y", 12);
  }
  bake(n);
  return n;
}
// Two links in the plane selected by the elbow or knee pole.
function limb(p: Part, leg: boolean) {
  const a = leg ? 0.435 : 0.335,
    b = leg ? 0.421 : 0.329,
    upper = link(p, a, leg ? 0.083 : 0.061, leg ? pants : navy, false),
    lower = link(p, b, leg ? 0.066 : 0.048, leg ? pants : navy, true),
    axis = V(),
    side = V(),
    joint = V();
  function aim(n: Part, start: T.Vector3, end: T.Vector3) {
    n.position.copy(start);
    axis.subVectors(end, start);
    n.scale.y = axis.length() / (n === upper ? a : b);
    n.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  return (start: T.Vector3, end: T.Vector3, s: number) => {
    axis.subVectors(end, start);
    if (!leg && axis.lengthSq() > (a + b) ** 2) {
      axis.setLength(a + b - 0.001);
      end.copy(start).add(axis);
    }
    const length = Math.max(0.03, axis.length()),
      along = (a * a - b * b + length * length) / (2 * length);
    axis.normalize();
    side.set(s * (leg ? 0.08 : 0.67), leg ? 0 : -1, leg ? -1 : 0.44);
    side.addScaledVector(axis, -axis.dot(side)).normalize();
    joint
      .copy(start)
      .addScaledVector(axis, along)
      .addScaledVector(side, Math.sqrt(Math.max(0, a * a - along * along)));
    aim(upper, joint, start);
    aim(lower, end, joint);
  };
}
export function worker(parent: Part, index: number) {
  const root = group(parent),
    body = group(root),
    coat = group(body),
    head = group(body, 0, 0.614, 0);
  const skin = [0xb66f48, 0xe5a178, 0x80462e][index],
    helmet = [gold, 0xf7f8fe, 0xff6a15][index];
  root.name = ["Wheel assist", "Closures", "Metrology"][index];
  box(coat, pants, 0, 0.025, 0, 0.339, 0.195, 0.231, 0.065);
  mesh(coat, pattern("Jacket"), navy);
  box(coat, ink, 0, 0.108, 0, 0.361, 0.062, 0.239, 0.025);
  box(coat, steel, 0, 0.108, -0.121, 0.073, 0.048, 0.013);
  cyl(coat, alu, 0, 0.225, 0, 0.188, 0.033, "y", 16, 0.195).scale.z = 0.68;
  box(coat, ink, 0, 0.346, -0.132, 0.009, 0.32, 0.014);
  for (const s of sides) {
    box(coat, pants, s * 0.098, 0.362, -0.123, 0.123, 0.115, 0.023, 0.009);
    box(coat, navy, s * 0.098, 0.405, -0.138, 0.125, 0.027, 0.014);
    for (const k of sides)
      box(coat, alu, s * 0.127, 0.464, k * 0.105, 0.044, 0.137, 0.021);
  }
  box(coat, alu, 0.1, 0.365, -0.14, 0.069, 0.077, 0.008);
  box(coat, 0x0786af, 0.1, 0.386, -0.146, 0.063, 0.021, 0.005);
  cyl(coat, skin, 0, 0.534, 0, 0.069, 0.134);
  oval(coat, navy, 0, 0.478, 0, 0.212, 0.063, 0.123);
  cyl(coat, pants, 0, 0.532, 0, 0.098, 0.052);
  box(coat, navy, 0, 0.37, 0.122, 0.276, 0.147, 0.031, 0.014);
  box(coat, alu, 0, 0.407, 0.14, 0.203, 0.018, 0.009);
  for (const s of sides) {
    oval(coat, navy, s * 0.184, 0.424, 0, 0.08, 0.084, 0.117);
    box(coat, alu, s * 0.118, 0.319, -0.12, 0.117, 0.014, 0.009);
  }
  for (const s of sides) {
    box(coat, alu, 0.126 * s, 0.235, -0.102, 0.102, 0.025, 0.021);
    box(coat, steel, 0.126 * s, 0.235, 0.102, 0.102, 0.025, 0.021);
  }
  box(coat, 0xe8eef1, 0.104, 0.359, -0.153, 0.069, 0.08, 0.007);
  box(coat, navy, 0.104, 0.38, -0.16, 0.056, 0.014, 0.006);
  bake(coat);
  mesh(head, pattern("Face"), skin);
  oval(head, 0x774233, 0, -0.029, -0.107, 0.031, 0.004, 0.006);
  oval(head, skin, 0, 0.009, -0.112, 0.021, 0.028, 0.024);
  oval(head, ink, 0, 0.073, 0.032, 0.113, 0.121, 0.101);
  box(head, 0x203344, 0, 0.048, -0.095, 0.207, 0.047, 0.072, 0.021);
  box(head, steel, 0, 0.056, -0.13, 0.166, 0.006, 0.004);
  for (const s of sides) {
    oval(head, skin, s * 0.105, 0.018, 0, 0.017, 0.036, 0.023);
    box(head, ink, s * 0.105, 0.05, -0.02, 0.013, 0.024, 0.117);
    if (index === 0) oval(head, gold, s * 0.117, 0.032, 0, 0.033, 0.064, 0.052);
  }
  oval(head, helmet, 0, 0.132, 0, 0.133, 0.107, 0.135);
  cyl(head, helmet, 0, 0.119, -0.024, 0.145, 0.021);
  box(head, helmet, 0, 0.226, 0, 0.056, 0.029, 0.151, 0.014);
  for (const s of sides) {
    box(head, helmet, s * 0.052, 0.212, 0, 0.013, 0.022, 0.145, 0.006);
    box(head, alu, s * 0.113, 0.15, 0, 0.012, 0.016, 0.118);
  }
  head.scale.set(0.88, 0.95, 0.91);
  bake(head);
  const limbs = sides.map((s) => {
    const arm = limb(root, false),
      leg = limb(root, true),
      hand = group(root),
      shoe = group(root);
    oval(hand, 0x454e57, 0, 0, 0, 0.046, 0.056, 0.059);
    oval(hand, ink, -s * 0.033, 0.021, -0.026, 0.023, 0.032, 0.034);
    for (let digit = 0; digit < 4; digit++) {
      const x = (digit - 1.5) * 0.018;
      oval(
        hand,
        ink,
        x,
        -0.041,
        -0.017,
        0.011,
        0.027 - Math.abs(x) * 0.2,
        0.018,
      );
    }
    box(hand, helmet, 0, 0.02, 0.043, 0.049, 0.036, 0.012);
    if (index === 2 && s === 1) {
      box(hand, ink, 0, 0, -0.066, 0.089, 0.126, 0.096, 0.016);
      box(hand, gold, 0, 0.031, -0.1, 0.096, 0.052, 0.094, 0.014);
      cyl(hand, alu, 0, 0.014, -0.17, 0.014, 0.091, "z");
    }
    mesh(shoe, pattern("Boot"), ink);
    for (let j = 0; j < 6; j++)
      box(shoe, ink, 0, -0.099, 0.064 - j * 0.04, 0.127, 0.012, 0.027);
    for (let j = 0; j < 3; j++)
      box(
        shoe,
        steel,
        0,
        0.012 + j * 0.012,
        -0.101 + j * 0.011,
        0.088,
        0.006,
        0.009,
      );
    box(shoe, 0x38342c, 0, -0.082, -0.043, 0.153, 0.033, 0.278, 0.013);
    box(shoe, gold, 0, -0.023, -0.14, 0.12, 0.014, 0.021);
    bake(shoe);
    for (let j = 0; j < 4; j++)
      oval(
        hand,
        ink,
        s * (j - 1.5) * 0.019,
        -0.027,
        -0.042,
        0.012,
        0.036,
        0.025,
      );
    bake(hand);
    return { s, arm, leg, hand, shoe, hip: V(), shoulder: V(), target: V() };
  });
  return {
    root,
    limbs,
    pose(
      t: number,
      task: Task,
      x: number,
      z: number,
      walk: number,
      stride: number,
      yaw: number,
      lean: number,
      reach: number,
      right: T.Vector3,
      left?: T.Vector3,
    ) {
      root.userData.task = task;
      const gait = walk / 0.32,
        breath = Math.sin(t * 1.67 + index * 2);
      root.position.set(x, 0.31, z);
      root.rotation.y = yaw;
      body.position.set(0, 0.938 + 0.004 * breath - 0.039 * lean, 0.028 * lean);
      body.rotation.x = -0.57 * lean;
      body.rotation.y = 0.062 * Math.sin(gait * Math.PI);
      head.rotation.x = -0.12 - 0.18 * reach + 0.045 * breath;
      head.rotation.y =
        0.08 * Math.sin(0.86 * t + index) * (1 - reach) +
        reach *
          T.MathUtils.clamp(
            Math.atan2(x - right.x, Math.max(0.1, z - right.z)) - yaw,
            -0.65,
            0.65,
          );
      body.updateMatrix();
      root.updateWorldMatrix(true, false);
      for (const { s, arm, leg, hand, shoe, hip, shoulder, target } of limbs) {
        const phase = (((gait + (s > 0 ? 1 : 0)) % 2) + 2) % 2,
          swing = phase > 1 ? Math.sin(Math.PI * (phase - 1)) : 0;
        shoe.position.set(
          0.119 * s,
          0.099 + 0.061 * swing * stride,
          (0.32 * (phase - 2 * ease(phase, 1, 2)) - 0.16) *
            Math.min(1, Math.abs(gait)),
        );
        hip.set(0.095 * s, 0, 0).applyMatrix4(body.matrix);
        shoulder.set(0.218 * s, 0.447, 0).applyMatrix4(body.matrix);
        leg(hip, shoe.position, s);
        hand.position.set(
          0.247 * s,
          0.755,
          -0.114 + 0.094 * s * Math.sin(gait * Math.PI),
        );
        const handle = s > 0 ? right : left;
        if (handle && reach) {
          target.copy(handle);
          parent.localToWorld(target);
          root.worldToLocal(target);
          hand.position.lerp(target, reach);
        }
        arm(shoulder, hand.position, s);
      }
    },
  };
}
