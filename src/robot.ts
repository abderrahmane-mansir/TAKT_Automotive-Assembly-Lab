import * as T from "three";
import {
  V,
  group,
  box,
  cyl,
  mesh,
  bake,
  quality,
  alu,
  steel,
  ink,
  dark,
  gold,
  sides,
  tube,
  strip,
  label,
  place,
  light,
  type Part,
} from "./parts";
import { ease, solve } from "./simulation";
import { wheelPath } from "./flow";
type Tool = "weld" | "paint" | "grip" | "inspect";
interface Spec {
  x: number;
  z: number;
  rotation?: number;
  upper?: number;
  fore?: number;
  radius?: number;
  tool: Tool;
  color?: number;
  id: string;
  limit?: number;
  speed?: number;
  side: number;
}
function link(parent: Part, L: number, r: number, color: number, id: string) {
  const p = group(parent);
  // Cast tapered housing and inset service covers
  const path = new T.Shape();
  path.moveTo(-r * 0.79, 0);
  path.lineTo(-r * 0.67, L * 0.67);
  path.lineTo(-r * 0.46, L);
  path.lineTo(r * 0.46, L);
  path.lineTo(r * 0.72, L * 0.29);
  path.lineTo(r * 0.79, 0);
  path.closePath();
  mesh(
    p,
    new T.ExtrudeGeometry(path, {
      depth: r,
      bevelThickness: 0.036,
      bevelSize: 0.032,
      bevelSegments: 2,
    }),
    color,
    0,
    0,
    -r / 2,
  );
  const bolts = new T.InstancedMesh(
    new T.CylinderGeometry(0.017, 0.017, 0.019, 6).rotateX(Math.PI / 2),
    standardBolt,
    16,
  );
  for (const k of sides) {
    box(
      p,
      dark,
      0,
      L * 0.49,
      k * (r * 0.5 + 0.036),
      r * 0.97,
      L * 0.489,
      0.027,
      0.013,
    );
    box(
      p,
      color,
      0,
      L * 0.49,
      k * (r * 0.5 + 0.052),
      r * 0.91,
      L * 0.477,
      0.021,
      0.01,
    );
    for (const [rad, offset, mat] of [
      [1, 0.56, color],
      [0.91, 0.63, ink],
      [0.82, 0.69, color],
      [0.61, 0.74, dark],
      [0.49, 0.77, steel],
      [0.36, 0.795, ink],
    ]) {
      cyl(p, mat, 0, 0, k * r * offset, r * rad, r * 0.085, "z");
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      bolts.setMatrixAt(
        (k > 0 ? 8 : 0) + i,
        new T.Matrix4().makeTranslation(
          Math.cos(a) * r * 0.715,
          Math.sin(a) * r * 0.715,
          k * r * 0.798,
        ),
      );
    }
    tube(p, ink, 0.032, [
      [-r * 0.63, 0, k * r * 0.83],
      [-r * 1.25, 0.18, k * r * 0.82],
      [-r * 1.16, L * 0.52, k * r * 0.49],
      [-r * 0.88, L * 0.85, k * r * 0.59],
      [-r * 0.41, L, k * r * 0.73],
    ]);
    box(p, dark, -r * 1.12, L * 0.55, k * r * 0.49, 0.112, 0.083, 0.104, 0.018);
    if (quality === 2)
      tube(p, dark, 0.019, [
        [-r * 0.62, 0.08, k * r * 0.89],
        [-r * 1.39, 0.23, k * r * 0.87],
        [-r * 1.26, L * 0.52, k * r * 0.54],
        [-r * 0.54, L, k * r * 0.81],
      ]);
  }
  cyl(p, color, 0, 0, 0, r, 0.99 * r, "z");
  cyl(p, dark, r * 0.73, L * 0.32, 0, r * 0.33, L * 0.41);
  cyl(p, steel, r * 0.73, L * 0.5, 0, r * 0.34, 0.035);

  for (const k of sides) {
    const tag = label(
      p,
      id || "AX 3",
      0,
      L * 0.5,
      k * (r * 0.5 + 0.069),
      0.225,
      0.069,
    );
    if (k < 0) tag.rotation.y = Math.PI;
    for (let j = 0; j < 4; j++)
      box(
        p,
        ink,
        0,
        L * 0.315 + j * 0.037,
        k * (r * 0.5 + 0.066),
        0.126,
        0.016,
        0.012,
      );
    box(p, dark, 0, L * 0.71, k * (r * 0.5 + 0.062), 0.144, 0.084, 0.016);
    for (const j of [-1, 0, 1])
      box(
        p,
        gold,
        j * 0.035,
        L * 0.71,
        k * (r * 0.5 + 0.074),
        0.019,
        0.064,
        0.006,
      ).rotation.z = -0.33;
  }

  bake(p);
  p.add(bolts);
  bolts.userData.fine = true;
  for (const child of p.children)
    if (child instanceof T.Mesh && child.material.map)
      child.userData.fine = true;
  return p;
}
const standardBolt = new T.MeshStandardMaterial({
  color: alu,
  metalness: 0.8,
  roughness: 0.28,
});
export function robot(
  scene: Part,
  {
    x,
    z,
    rotation = 0,
    upper = 1.62,
    fore = 1.57,
    radius = 0.32,
    tool,
    color = gold,
    id,
    limit = 2.83,
    speed = 1,
    side,
  }: Spec,
  debug: boolean,
) {
  const base = group(scene, x, 0.22, z),
    sign = Math.sign(z);
  base.rotation.y = rotation;
  box(base, steel, 0, 0.077, 0, 0.986, 0.154, 0.944, 0.046);
  for (const i of sides)
    for (const j of sides) {
      cyl(base, dark, i * 0.388, 0.186, j * 0.369, 0.049, 0.082, "y", 6);
      box(
        base,
        dark,
        i * 0.237,
        0.242,
        j * 0.238,
        0.108,
        0.263,
        0.126,
      ).rotation.z = i * 0.66;
    }
  cyl(base, ink, 0, 0.224, 0, 0.421, 0.156);
  cyl(base, color, 0, 0.384, 0, 0.394, 0.197, "y", 32, 0.339);
  cyl(base, steel, 0, 0.504, 0, 0.342, 0.052);
  cyl(base, ink, 0, 0.548, 0, 0.355, 0.052);
  bake(base);
  const turret = group(base, 0, 0.972);
  cyl(turret, color, 0, -0.329, 0, 0.358, 0.149);
  box(turret, color, 0, -0.196, 0, 0.601, 0.416, 0.536, 0.089);
  box(turret, dark, -0.323, -0.126, 0, 0.259, 0.303, 0.45, 0.052);
  tube(turret, ink, 0.054, [
    [-0.31, -0.335, 0],
    [-0.548, -0.18, 0],
    [-0.491, 0.234, 0],
    [-0.217, 0.233, 0.091],
  ]);
  bake(turret);
  const shoulder = link(turret, upper, radius, color, id),
    pivot = group(shoulder, 0, upper);
  const elbow = link(pivot, fore, radius * 0.76, color, "");
  // The strain-relief loop flexes with the elbow without rebuilding tube vertices.
  const loop = group(pivot, 0, 0, radius * 0.93);
  tube(loop, ink, 0.024, [
    [-radius * 0.55, -0.32, 0],
    [-radius * 1.1, 0.06, 0.04],
    [-radius * 0.45, 0.285, 0.03],
    [0.11, 0.215, 0],
  ]);
  const wrist = group(elbow, 0, fore);
  cyl(wrist, color, 0, 0, 0, 0.17, 0.294, "z");
  for (const k of sides) cyl(wrist, dark, 0, 0, k * 0.151, 0.126, 0.023, "z");
  cyl(wrist, ink, 0, -0.19, 0, 0.118, 0.136);
  cyl(wrist, alu, 0, -0.274, 0, 0.133, 0.044);
  bake(wrist);
  const spindle = group(wrist);
  // Tool changer with a keyed bolt circle and twin air feeds.
  cyl(spindle, steel, 0, -0.266, 0, 0.133, 0.029);
  cyl(spindle, ink, 0, -0.295, 0, 0.122, 0.029);
  for (let i = 0; i < 8; i++)
    cyl(
      spindle,
      alu,
      0.108 * Math.cos((i * Math.PI) / 4),
      -0.315,
      0.108 * Math.sin((i * Math.PI) / 4),
      0.009,
      0.014,
      "y",
      6,
    );
  for (const k of sides) {
    cyl(spindle, 0xb67937, 0.064 * k, -0.226, 0.104, 0.021, 0.076, "z", 6);
    tube(spindle, k > 0 ? 0x27547a : ink, 0.011, [
      [0.064 * k, -0.226, 0.137],
      [0.065 * k, -0.293, 0.168],
      [0.056 * k, -0.37, 0.138],
      [0.056 * k, -0.373, 0.067],
    ]);
  }
  if (tool === "weld") {
    box(spindle, dark, 0, -0.385, 0, 0.159, 0.191, 0.156, 0.026);
    tube(spindle, steel, 0.039, [
      [0, -0.353, 0],
      [0.186, -0.4, 0],
      [0.192, -0.628, 0],
      [0.194, -0.62, 0],
    ]);
    cyl(spindle, 0xc77946, 0, -0.535, 0, 0.036, 0.178);
  } else if (tool === "paint") {
    cyl(spindle, steel, 0, -0.428, 0, 0.061, 0.275, "y", 20, 0.12);
    cyl(spindle, ink, 0, -0.573, 0, 0.078, 0.045);
  } else if (tool === "grip") {
    cyl(spindle, dark, 0, -0.38, 0, 0.122, 0.187);
    for (const k of sides) {
      box(spindle, steel, k * 0.154, -0.483, 0, 0.313, 0.069, 0.107, 0.018);
      box(spindle, color, k * 0.265, -0.566, 0, 0.084, 0.177, 0.14, 0.022);
      box(spindle, ink, k * 0.265, -0.655, 0, 0.081, 0.031, 0.13);
    }
  } else {
    box(spindle, dark, 0, -0.401, 0, 0.241, 0.212, 0.164, 0.032);
    cyl(spindle, strip, 0, -0.512, 0, 0.054, 0.02);
  }
  bake(spindle);
  // Opposing lower jaw and sliding copper electrode for structural work.
  const ram = group(spindle),
    jaw = group(spindle);
  if (tool === "weld") {
    tube(jaw, steel, 0.027, [
      [0.19, -0.57, 0],
      [0.23, -0.69, 0],
      [0.2, -0.77, 0],
      [0, -0.77, 0],
    ]);
    cyl(jaw, 0xd78047, 0, -0.731, 0, 0.019, 0.089);
    tube(jaw, ink, 0.016, [
      [0, -0.31, 0.08],
      [0.23, -0.4, 0.09],
      [0.24, -0.65, 0.06],
      [0.18, -0.76, 0],
    ]);
    cyl(ram, 0xd78047, 0, -0.63, 0, 0.022, 0.072);
    bake(jaw);
    bake(ram);
  }
  const tip = group(spindle, 0, -0.67);
  const sparks = group(tip);
  let rays: T.InstancedMesh | undefined;
  const ray = new T.Object3D();
  let flash: T.PointLight | undefined;
  if (tool === "weld") {
    const orange = light(0xffac39);
    mesh(sparks, new T.SphereGeometry(0.037, 8, 6), strip);
    rays = new T.InstancedMesh(
      new T.BoxGeometry(0.009, 0.084, 0.009),
      orange,
      quality ? 22 : 8,
    );
    rays.frustumCulled = false;
    sparks.add(rays);
    for (let i = 0; i < rays.count; i++)
      rays.setColorAt(i, new T.Color(i % 3 ? 0xffffff : 0xffe7af));
    flash = place(tip, new T.PointLight(0xffb056, 0, 1.4), 0, 0.08);
  }
  const mist =
    tool === "paint"
      ? mesh(
          spindle,
          new T.ConeGeometry(0.31, 0.508, 16),
          new T.MeshBasicMaterial({
            color: 0xcceaff,
            transparent: true,
            opacity: 0.108,
            depthWrite: false,
          }),
          0,
          -0.843,
        )
      : null;
  const goal = V(),
    offset = V(),
    marker = group(scene);
  if (import.meta.env.DEV || id.startsWith("BIW")) {
    tip.name = "TCP " + id;
    marker.name = "Target " + id;
  }
  if (debug) {
    for (const joint of [turret, shoulder, elbow, wrist, tip])
      joint.add(new T.AxesHelper(0.48));
    marker.add(new T.AxesHelper(0.34));
    base.add(new T.BoxHelper(base, 0x00ffaa));
    mesh(
      base,
      new T.SphereGeometry(upper + fore, 16, 10),
      new T.MeshBasicMaterial({
        wireframe: true,
        color: 0x49aaff,
        transparent: true,
        opacity: 0.1,
      }),
      0,
      0.972,
    );
  }
  const center = x - side * (tool === "grip" ? 2.61 : 1.97);
  base.name = id;
  const angles = [0, 0, 0, 0];
  base.userData.axes = () => {
    angles[0] = turret.rotation.y;
    angles[1] = shoulder.rotation.z;
    angles[2] = elbow.rotation.z;
    angles[3] = spindle.rotation.y;
    return angles;
  };
  const axisX = V(1, 0, 0);
  const inverse = new T.Quaternion(),
    orientation = new T.Quaternion().setFromAxisAngle(
      V(1, 0, 0),
      tool === "grip" ? (sign * Math.PI) / 2 : 0,
    );
  return (
    time: number,
    job?: {
      point: T.Vector3;
      close: number;
      fire: boolean;
      angle: number;
      tilt?: number;
    },
  ) => {
    const t =
        (tool === "weld"
          ? 0
          : tool === "paint"
            ? time - 7
            : tool === "inspect"
              ? time - 59
              : tool === "grip"
                ? 0
                : time) - (side < 0 ? 0.16 : 0),
      weld = tool === "weld",
      grip = tool === "grip";
    const start = weld ? 8.31 : grip ? 17 : tool === "paint" ? 14 : 19;
    const end = weld ? 13 : grip ? 25.3 : tool === "paint" ? 21 : 22.8;
    const reach =
      ease(t, start, start + (weld ? 1 : 1.55) / speed) -
      ease(t, end, end + 1.83 / speed);
    const pass = ease(t, 9.45, 10.6) + ease(t, 11.1, 12.24);
    const targetX = weld
      ? side * (0.59 - 0.2 * pass) - 0.45
      : grip
        ? side * 1.325
        : tool === "paint"
          ? side * 1.19 -
            0.85 +
            1.7 * ease(t, side < 0 ? 16 : 18.4, side < 0 ? 18.4 : 20.8)
          : side * 0.84;
    const targetY = weld
      ? 2.042 - 0.055 * (targetX + 0.45) ** 2
      : grip
        ? 0.917
        : tool === "paint"
          ? 2.43 - 0.42 * ease(Math.abs(targetX + 0.32), 0.7, 1.73)
          : 2.38;
    const targetZ = grip
      ? sign * wheelPath(time, targetX > 0).tool
      : weld
        ? -0.65
        : tool === "paint"
          ? -0.2 + 0.14 * side
          : -0.49;
    const lift = weld ? 0.132 * Math.sin(Math.PI * pass) ** 2 : 0;
    goal.set(
      T.MathUtils.lerp(
        x - side * (grip ? 0.42 : 0.87),
        center + targetX,
        reach,
      ),
      T.MathUtils.lerp(2.12, targetY + lift, reach),
      T.MathUtils.lerp(z - sign * (grip ? 0.28 : 0.92), targetZ, reach),
    );
    if (job) {
      goal.copy(job.point);
      if (job.tilt !== undefined) orientation.setFromAxisAngle(axisX, job.tilt);
    }
    marker.position.copy(goal);
    offset
      .set(0, 0.67, 0)
      .applyQuaternion(orientation)
      .add(goal)
      .sub(base.position);
    const yaw = -Math.atan2(offset.z, offset.x) - rotation;
    const {
      shoulder: angle,
      bend,
      reachable,
    } = solve(
      Math.hypot(offset.x, offset.z),
      offset.y - 0.972,
      upper,
      fore,
      limit,
    );
    base.userData.operation = !reachable
      ? "unreachable"
      : job?.fire
        ? "operate"
        : job?.close
          ? "clamp"
          : reach
            ? "positioning"
            : "idle";
    if (!reachable) {
      if (mist) mist.visible = false;
      sparks.visible = false;
      return false;
    }
    const delta = yaw - turret.rotation.y;
    turret.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta));
    shoulder.rotation.z = angle;
    elbow.rotation.z = -bend;
    loop.rotation.z = -bend * 0.43;
    loop.scale.y = 0.93 + 0.16 * Math.sin(bend);
    elbow.getWorldQuaternion(inverse);
    wrist.quaternion.copy(inverse.invert()).multiply(orientation);
    spindle.rotation.y = job ? job.angle : grip ? 0 : reach * 0.46;
    ram.position.y = job?.close !== undefined ? 0.066 * (1 - job.close) : 0;
    if (mist)
      mist.visible = job
        ? job.fire
        : reachable &&
          t > (side < 0 ? 15.8 : 18.25) &&
          t < (side < 0 ? 18.45 : 20.95);
    if (flash) {
      const age = job
        ? job.fire
          ? 0.09
          : 1
        : Math.min(
            Math.abs(t - 9.36),
            Math.abs(t - 10.98),
            Math.abs(t - 12.68),
          );
      sparks.visible = reachable && age < 0.176 && (!job || job.close === 1);
      flash.intensity = sparks.visible ? 2.8 * (1 - age / 0.176) : 0;
      if (sparks.visible && rays) {
        for (let i = 0; i < rays.count; i++) {
          const m = ray;
          const a = i * 2.4,
            d = (age * 4 + i * 0.17) % 1;
          m.position.set(
            0.58 * d * Math.cos(a),
            d * (0.86 - 0.67 * d),
            0.58 * d * Math.sin(a),
          );
          m.rotation.set(Math.sin(a), 0, -Math.cos(a));
          m.scale.y = 1 - d;
          m.updateMatrix();
          rays.setMatrixAt(i, m.matrix);
        }
        rays.instanceMatrix.needsUpdate = true;
      }
    }
    return reachable;
  };
}
