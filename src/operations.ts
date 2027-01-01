import { walkway } from "./walkway";

import * as T from "three";
import { bay, ease, type Cycle } from "./simulation";
import { doorJob, wheelJob, route } from "./flow";
import { DoorState, vehicleId, positions } from "./manufacturing";
import { vehicle } from "./vehicle";
import { worker, type Task } from "./worker";
import { equipment, lift } from "./equipment";
import { group, V, type Part } from "./parts";
function task(t: number, steps: [number, Task][]) {
  return steps.find(([end]) => t < end)?.[1] ?? "Idle";
}
export function carriers(scene: Part, debug: boolean) {
  const car = vehicle(scene),
    gear = equipment(scene),
    stations = [1, 2, 3].map((i) => group(scene, bay(i))),
    door = worker(stations[0], 1),
    fitter = worker(stations[1], 0),
    qc = worker(stations[2], 2);
  const lane = [
    [-2, -1.05, 2, 1.05],
    [-3, 1, -2.38, 3.8],
    [2.38, 1, 3, 3.8],
  ];
  const carry = walkway(
    [
      [-0.36, 2.54],
      [-0.36, 1.52],
    ],
    [...lane, [0.01, 2.04, 0.87, 2.67]],
    stations[0],
  );
  const testPath = walkway(
    [
      [0.78, 2.51],
      [0.78, 1.486],
    ],
    [...lane, [-0.08, 1.8, 0.46, 2.24]],
    stations[2],
  );
  const fitPath = walkway(
    [
      [0.5, 3.01],
      [0.5, 1.46],
    ],
    [...lane, [0.91, 1.2, 1.69, 3.4]],
    stations[1],
  );
  const rigs = positions.map((_, i) => lift(scene, i));
  let states = positions.map(
    (p) => new DoorState(vehicleId(1), p, "Connected"),
  );
  const right = V(),
    left = V(),
    target = V();
  const panel = document.createElement("pre");
  if (debug) {
    panel.style.cssText =
      "top:80px;left:16px;right:auto;bottom:auto;pointer-events:none";
    document.body.append(panel);
  }
  const guides = group(scene);
  if (debug) {
    const m = new T.MeshBasicMaterial({
      color: 0x55ff99,
      wireframe: true,
      depthTest: false,
    });
    for (const agent of [door, fitter, qc])
      for (const limb of agent.limbs) limb.hand.add(new T.AxesHelper(0.17));
    for (const w of car.wheels) w.suspension.add(new T.AxesHelper(0.3));
    for (const rig of rigs) {
      const marker = new T.Mesh(new T.BoxGeometry(0.72, 0.72, 0.33), m);
      rig.tool.add(marker);
      const path = new T.Line(
        new T.BufferGeometry().setFromPoints([V(0, 0.917, -2), V(0, 0.917, 2)]),
        new T.LineBasicMaterial({ color: 0xffff00 }),
      );
      path.position.x = rig.tool.position.x;
      guides.add(path);
    }
  }
  const results = new Map<string, number>();
  function update(c: Cycle, color: number) {
    const t = c.time,
      id = vehicleId(c.unit),
      x = route(t);
    const e = (a: number, b: number) => ease(t, a, b);
    const span = (a: number, b: number, d: number, f: number) =>
      e(a, b) - e(d, f);
    if (states[0].owner !== id)
      states = positions.map((p) => new DoorState(id, p, "Connected"));
    // A step may lift only while the operator is translating.
    const stride = (...ranges: number[][]) =>
      Math.max(...ranges.map(([a, b]) => Math.sin(Math.PI * e(a, b))));
    car.root.name = id;
    car.root.position.set(x, 0.58, 0);
    car.paint.color.set(color);
    gear.update(t);
    results.clear();
    const station =
      t < 16 ? "Body" : t < 49 ? "Closures" : t < 73 ? "Wheels" : "Final";
    for (const [key, p] of car.registry.parts) {
      const info = p.node.userData;
      info.id = id + "-" + key;
      info.vehicle = id;
      info.type = p.name;
      info.station = station;
      info.anchor = p.home;
      info.parent = "car";
      info.storage = "Inbound module";
      info.pickup = p.home;
      info.progress = 1;
      info.status = "installed";
      info.handler = "";
      info.verified = t >= 89 && !c.locked;
    }
    const j = doorJob(t),
      d = states[1];
    d.open = 0.45 * span(31, 33, 44, 45) + 0.65 * span(45.2, 46, 46.4, 47.4);
    d.handle = span(30.6, 31, 32.7, 33.2) + span(45, 45.2, 46, 46.5);
    d.window = 0.83 * span(44, 45.5, 46, 47.5);
    d.serviceStand = j.parent !== "car";
    d.transfer = 0.86 * span(35.3, 38, 40.3, 43);
    car.doors.forEach((item, i) => item.move(states[i], true));
    Object.assign(car.doors[1].node.userData, j, {
      pickup: "FR hinge",
      storage: "D02 cradle",
      progress: 1 - d.transfer / 0.86,
    });
    if (j.verified) results.set(id + "-FR gap mm", 3.2);
    const sling = gear.sling;
    sling.position.z =
      2.74 - 1.55 * span(32, 34, 43.5, 44.9) + d.transfer * 1.37;
    sling.rotation.y = 0.49 * span(32, 34, 43.5, 44.9);
    const opening = d.open * 1.09,
      handleZ = 0.91 + 0.94 * Math.sin(opening) + d.transfer * 1.37;
    const approach = span(29, 30.6, 47.5, 49),
      grip = span(30, 30.8, 37.9, 38.6) + span(39, 40, 47.4, 48);
    right.set(0.882 - 0.94 * Math.cos(opening), 1.45, handleZ);
    const at = carry(approach);
    door.pose(
      t,
      task(t, [
        [29, "Wait"],
        [30, "Approach"],
        [31, "Reach"],
        [33, "Pull"],
        [35, "Grip"],
        [38, "Carry"],
        [39, "Release"],
        [40, "Grip"],
        [45, "Push"],
        [47.5, "Inspect"],
        [49, "Return"],
      ]),
      at.x,
      at.z + approach * (handleZ - 0.91),
      {
        gait: (1.02 * approach - (handleZ - 0.91)) / 0.4,
        stride: stride(
          [29, 30.6],
          [31, 33],
          [35.3, 38],
          [40.3, 43],
          [44, 45],
          [45.2, 46],
          [46.4, 47.4],
          [47.5, 49],
        ),
        yaw: -0.21 * approach,
      },
      0.46 * grip,
      grip,
      right,
    );
    car.wheels.forEach((w, i) => {
      const rig = rigs[i],
        p = rig.update(t),
        job = wheelJob(t, i < 2),
        installed = job.parent === "car";
      const parent = installed ? car.root : job.handler ? rig.tool : rig.base;
      if (w.tire.parent !== parent) parent.attach(w.tire);
      if (installed)
        w.tire.position.copy(car.registry.parts.get(w.tire.name)!.home);
      else {
        target.set(p.x, p.y, w.s * p.z);
        parent.worldToLocal(target);
        w.tire.position.copy(target);
      }
      w.bolts.position.z = w.s * 0.022 * (1 - ease(p.u, 65, 66));
      const info = w.tire.userData;
      Object.assign(info, job, {
        storage: "Lift " + positions[i],
        pickup: rig.base.position,
        station: installed ? station : "Wheels",
        handler: job.handler ? positions[i] + " assist" : "",
        progress: ease(p.u, 60, 64),
      });
      if (p.u >= 66)
        results.set(
          info.id + " Nm",
          i === 1 && c.phase !== "normal"
            ? 82
            : 108 + ((c.unit + (i === 1 ? 0 : i + 1)) % 5),
        );
    });
    const tcp = rigs[1].tool.position,
      engage = span(55.5, 57, 66.9, 67.8),
      walk = span(54, 56, 68.8, 72),
      inward = (2.502 - tcp.z) * span(56, 57, 70, 71) - 0.32 * walk;
    right.set(0.918, tcp.y + 0.398, tcp.z + 0.222);
    const fp = fitPath(Math.max(0, Math.min(1, (0.33 + inward) / 1.55)));
    fitter.pose(
      t,
      task(t, [
        [54, "Idle"],
        [55, "LookAtTarget"],
        [56, "Approach"],
        [57, "Grip"],
        [59, "Push"],
        [60, "Grip"],
        [64, "Carry"],
        [67, "OperateTool"],
        [68, "Release"],
        [69, "Inspect"],
        [72, "Return"],
      ]),
      fp.x,
      fp.z,
      {
        gait: inward / 0.4,
        stride: stride(
          [54, 56],
          [57, 59],
          [60, 63],
          [63, 64],
          [67, 70],
          [70, 72],
        ),
        yaw: -0.46 * walk,
      },
      0.5 * walk,
      engage,
      right,
    );
    const approachQC = span(81, 82.6, 87, 89),
      hood = span(84, 85, 86, 87);
    car.openHood(hood * 0.91);
    const front = span(83.5, 84.6, 86.8, 87.8),
      measure = span(82, 82.9, 86.6, 87.2),
      record = e(88.6, 89.4) - e(89.7, 90.4);
    right.set(0.89 + 0.68 * front, 1.43, 1.116);
    if (record) right.set(1.02, 1.11, 2.32);
    left.set(0.36, 1.288, 2.14);
    const qp = testPath(approachQC);
    qc.pose(
      t,
      task(t, [
        [78, "Idle"],
        [81, "LookAtTarget"],
        [82.6, "Walk"],
        [84, "OperateTool"],
        [87, "Inspect"],
        [89, "Return"],
        [90, "Release"],
      ]),
      qp.x + 0.6 * front,
      qp.z,
      {
        gait: (1.024 * approachQC + 0.68 * front) / 0.4,
        stride: stride([81, 82.6], [83.5, 84.6], [86.8, 87.8], [87, 89]),
        yaw: 0.23 * record,
      },
      0.38 * (measure + record),
      measure + record,
      right,
      record ? left : undefined,
    );
    if (t >= 83) results.set(id + "-fender mm", 3.1);
    if (t >= 89.6) results.set(id + "-hood mm", 3.6);
    if (c.phase === "reworked") results.set(id + "-WFR retest Nm", 110);
    if (debug) {
      const a = t < 49 ? door : t < 73 ? fitter : qc,
        info = car.registry.parts.get(t < 49 ? "FR" : t < 73 ? "WFR" : "HD")!
          .node.userData;
      panel.textContent = [
        id,
        info.id,
        station + " / " + a.root.name,
        a.root.userData.task,
        info.status + " on " + info.parent,
        "Handler " + (info.handler || "free"),
        "Pick " + (info.storage || "on car"),
        "Target " +
          (t < 49
            ? "-2.218 1.44 .858"
            : t < 73
              ? "4.425 .917 .804"
              : "10.87 1.43 .91"),
        "Install " + info.anchor.toArray().join(" / "),
        "Hand " +
          a.limbs[1].hand
            .getWorldPosition(target)
            .toArray()
            .map((n) => n.toFixed(2))
            .join(" / "),
        ...Array.from(results, ([k, v]) => k + " " + v),
      ].join("\n");
    }
  }
  return { terminal: car, update, results, rigs, door, fitter, qc };
}
