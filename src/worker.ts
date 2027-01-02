import { crewHead } from "./head";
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
    coat = group(body);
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
    box(coat, pants, s * 0.098, 0.362, -0.134, 0.123, 0.115, 0.023, 0.009);
    box(coat, navy, s * 0.098, 0.405, -0.148, 0.125, 0.027, 0.014);

  }
  cyl(coat, skin, 0, 0.566, -0.004, 0.064, 0.132,'y',28,.054).scale.z=1.06;
  oval(coat,skin,0,.609,-.008,.054,.053,.057);
  oval(coat, navy, 0, 0.478, 0, 0.212, 0.063, 0.123);
  cyl(coat, pants, 0, 0.528, 0, 0.097, 0.046, "y",28,.079);
  box(coat, navy, 0, 0.37, 0.122, 0.276, 0.147, 0.031, 0.014);
  box(coat, alu, 0, 0.407, 0.14, 0.203, 0.018, 0.009);
  for (const s of sides) {
    oval(coat, navy, s * 0.184, 0.424, 0, 0.08, 0.084, 0.117);
    box(coat, alu, s * 0.105, 0.319, -0.146, 0.117, 0.014, 0.009);
  }
  for (const s of sides) {
    box(coat, alu, 0.126 * s, 0.235, -0.102, 0.102, 0.025, 0.021);
    box(coat, steel, 0.126 * s, 0.235, 0.102, 0.102, 0.025, 0.021);
  }
  box(coat, 0xe8eef1, 0.104, 0.359, -0.153, 0.069, 0.08, 0.007);
  box(coat, navy, 0.104, 0.38, -0.16, 0.056, 0.014, 0.006);
  bake(coat);
  const head = crewHead(body,skin,helmet);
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
        trip = motion && 'foot' in motion ? motion : null,
        sway = trip ? trip.swing*trip.lift*stride : Math.sin(gait * Math.PI) * stride,
        breath = Math.sin(t * 1.67 + index * 2);
      root.position.set(x, 0.31, z);
      root.rotation.y = yaw;
      body.position.set(
        -.025*sway+.004*breath,
        .943 + .002*breath-.045*lean-stride*(.018+.008*Math.cos(2*Math.PI*gait)),
        .017*lean,
      );
      body.rotation.x = -.42*lean-.038*stride;
      body.rotation.y = -.075*Math.cos(gait*Math.PI)*stride*(trip?.swing??1)*(Math.floor(gait)%2===0?1:-1) + .012 * breath;
      body.rotation.z = 0.022 * sway;
      head.rotation.x = -.058-.12*reach+.012*breath+.018*stride;
      head.rotation.y =
        0.08 * Math.sin(0.86 * t + index) * (1 - reach) + yaw*.52 - body.rotation.y*.75 +
        reach *
          T.MathUtils.clamp(
            Math.atan2(x - right.x, Math.max(0.1, z - right.z)) - yaw,
            -0.65,
            0.65,
          );
      for (const {s,shoe} of limbs){
        shoe.position.set(.105*s,.105,0);
        if(trip)trip.foot(s,shoe.position);
        else if(stride){
          shoe.position.z=.16*s*stride*Math.cos(Math.PI*gait);
          shoe.position.y+=.045*stride*Math.max(0,s*Math.sin(Math.PI*gait));
        }
        shoe.rotation.x=trip?.swing===s?trip.roll:0;
        shoe.rotation.y=-yaw-s*.055;
        // Lower the pelvis at full extension instead of dragging the planted foot.
        const dx=shoe.position.x-.095*s-body.position.x,dz=shoe.position.z-body.position.z;
        body.position.y=Math.min(body.position.y,shoe.position.y+Math.sqrt(Math.max(0,.852**2-dx*dx-dz*dz)));
      }
      body.updateMatrix();
      root.updateWorldMatrix(true,false);
      for (const { s, arm, leg, hand, shoe, hip, shoulder, target } of limbs) {
        hip.set(0.095 * s, 0, 0).applyMatrix4(body.matrix);
        shoulder.set(0.218 * s, 0.447, 0).applyMatrix4(body.matrix);
        leg(hip, shoe.position, s);
        hand.position.set(
          0.247 * s,
          body.position.y-.162+.01*stride,
          -0.095 -
            0.57 * shoe.position.z * stride +
            0.011 * breath,
        );
        const handle = s > 0 ? right : left;
        if (handle && reach) {
          target.copy(handle);
          parent.localToWorld(target);
          root.worldToLocal(target);
          hand.position.lerp(target, reach);
        }
        hand.rotation.x=handle && index!==2 ? reach*.82 : 0;
        arm(shoulder, hand.position, s);
      }
    },
  };
}
