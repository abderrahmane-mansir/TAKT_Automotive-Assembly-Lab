import type { Journey } from "./walkway";
import { pbr } from "./surfaces";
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
      cloth === navy ? (cuff ? "Cuff2" : "Sleeve2") : cuff ? "Shin2" : "Thigh2",
    ),
    pbr("WorkwearFabric", cloth),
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
    if (axis.lengthSq() > (a + b) ** 2) {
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
    head = group(body, 0, 0.635, -0.018);
  const skin = [0xb66f48, 0xe5a178, 0x80462e][index],
    helmet = [gold, 0xf7f8fe, 0xff6a15][index];
  root.name = ["Wheel assist", "Closures", "Metrology"][index];
  box(coat, pants, 0, 0.025, 0, 0.339, 0.195, 0.231, 0.065);
  mesh(coat, pattern("Tunic"), pbr("WorkwearFabric", navy));
  box(coat, ink, 0, 0.108, 0, 0.361, 0.062, 0.239, 0.025);
  box(coat, steel, 0, 0.108, -0.121, 0.073, 0.048, 0.013);
  cyl(coat, alu, 0, 0.225, 0, 0.188, 0.033, "y", 16, 0.195).scale.z = 0.68;
  box(coat, ink, 0, 0.346, -0.132, 0.009, 0.32, 0.014);
  for (const s of sides) {
    box(coat, pants, s * 0.098, 0.362, -0.123, 0.123, 0.115, 0.023, 0.009);
    box(coat, navy, s * 0.098, 0.405, -0.138, 0.125, 0.027, 0.014);
    for (const k of sides)
      box(
        coat,
        alu,
        s * 0.121,
        0.452,
        k * 0.102,
        0.038,
        0.061,
        0.009,
      ).rotation.x = -k * 0.36;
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
  const face = new T.MeshStandardMaterial({
    color: skin,
    roughness: 0.74,
    side: T.DoubleSide,
  });
  mesh(head, pattern("Head"), face);
  mesh(head, pattern("Hardhat"), pbr("SafetyHelmet", helmet));
  for (const s of sides) {
    box(
      head,
      ink,
      s * 0.044,
      0.041,
      -0.114,
      0.089,
      0.033,
      0.023,
      0.01,
    ).rotation.y = -s * 0.27;
    box(head, steel, s * 0.043, 0.053, -0.126, 0.057, 0.002, 0.004).rotation.y =
      -s * 0.27;
    box(head, ink, s * 0.082, 0.04, -0.045, 0.008, 0.01, 0.127).rotation.y =
      -s * 0.12;
    box(head, helmet, s * 0.034, 0.201, -0.008, 0.009, 0.009, 0.096, 0.003);
    oval(head, ink, s * 0.085, 0.004, 0.002, 0.023, 0.049, 0.03);
    oval(head, helmet, s * 0.101, 0.004, 0, 0.013, 0.042, 0.024);
  }
  box(head, ink, 0, 0.045, -0.124, 0.054, 0.01, 0.012);
  bake(head);
  const limbs = sides.map((s) => {
    const arm = limb(root, false),
      leg = limb(root, true),
      hand = group(root),
      shoe = group(root);
    oval(hand, ink, 0, 0, 0, 0.048, 0.046, 0.049);
    const glove = mesh(
      hand,
      pattern(s < 0 ? "HandL" : "HandR"),
      pbr("WorkwearFabric", 0x383e41),
      0,
      -0.024,
      -0.008,
    );
    glove.rotation.x = 0.32;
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
      motion: Journey | Pick<Journey, "gait" | "stride" | "yaw"> | null,
      lean: number,
      reach: number,
      right: T.Vector3,
      left?: T.Vector3,
    ) {
      root.userData.task = task;
      const { gait, stride, yaw } = motion ?? { gait: 0, stride: 0, yaw: 0 },
        sway = Math.sin(gait * Math.PI) * stride,
        breath = Math.sin(t * 1.67 + index * 2);
      root.position.set(x, 0.31, z);
      root.rotation.y = yaw;
      body.position.set(
        -0.022 * sway + 0.008 * breath,
        0.931 +
          0.004 * breath -
          0.039 * lean -
          stride * (0.018 + 0.012 * Math.cos(2 * Math.PI * gait)),
        0.028 * lean,
      );
      body.rotation.x = -0.57 * lean;
      body.rotation.y = -0.108 * sway + 0.022 * breath;
      body.rotation.z = 0.022 * sway;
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
        shoe.position.set(0.105 * s, 0.105, 0);
        if (motion && "foot" in motion) motion.foot(s, shoe.position);
        else if (stride) {
          shoe.position.z = 0.16 * s * stride * Math.cos(Math.PI * gait);
          shoe.position.y +=
            0.063 * stride * Math.max(0, s * Math.sin(Math.PI * gait));
        }
        shoe.rotation.x =
          (shoe.position.y - 0.105) * 1.9 * Math.sin(gait * Math.PI * 2);
        hip.set(0.095 * s, 0, 0).applyMatrix4(body.matrix);
        shoulder.set(0.218 * s, 0.447, 0).applyMatrix4(body.matrix);
        leg(hip, shoe.position, s);
        hand.position.set(
          0.247 * s,
          0.766 + 0.026 * stride + 0.009 * breath,
          -0.095 -
            0.148 * s * Math.cos(gait * Math.PI) * stride +
            0.011 * breath,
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
