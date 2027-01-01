import type { Object3D } from "three";
import type { Cycle } from "./simulation";
import { welds } from "./structurePlan";
export interface MachineSample {
  synthetic?: {
    temperature: number;
    vibration: number;
    current: number;
    risk: number;
    anomaly: number;
    alarm: boolean;
  };
  machineId: string;
  vehicleId: string;
  operationId: string;
  componentId: string;
  simulationTime: number;
  jointPosition: number[];
  jointVelocity: number[];
  operatingState: string;
  cycleDuration: number;
  inspectionOutcome: "pending" | "pass" | "hold";
  defectCode: string | null;
  utilization: number;
}
export function signals(root: Object3D, cycle: Cycle) {
  const machines: MachineSample[] = [];
  const samplers: ((dt: number) => void)[] = [];
  root.traverse((n) => {
    const joints = n.userData.axes as (() => number[]) | undefined;
    if (!joints || !cycle.structural) return;
    const id = n.name,
      paint = id.startsWith("Coat"),
      targets = welds.filter((w) => id === "BIW " + w.robot);
    const values = joints().slice();
    const sample: MachineSample = {
      machineId: id,
      vehicleId: "",
      operationId: "",
      componentId: "",
      simulationTime: 0,
      jointPosition: values,
      jointVelocity: values.map(() => 0),
      operatingState: "idle",
      cycleDuration: cycle.end,
      inspectionOutcome: "pending",
      defectCode: null,
      utilization: 0,
    };
    machines.push(sample);
    samplers.push((dt) => {
      const t = cycle.time;
      const active = targets.find((w) => t >= w.time && t < w.time + 2);
      const spraying = paint && cycle.structural && t >= 115 && t < 139;
      const pos = joints();
      for (let i = 0; i < pos.length; i++) {
        sample.jointVelocity[i] =
          dt > 0 && dt <= 0.3 ? (pos[i] - sample.jointPosition[i]) / dt : 0;
        sample.jointPosition[i] = pos[i];
      }
      sample.simulationTime = t;
      sample.vehicleId = "TAKT-V" + String(cycle.unit).padStart(5, "0");
      sample.componentId = active?.b ?? (spraying ? "BIW" : "");
      sample.operationId =
        active?.id ??
        (spraying
          ? ["Primer", "Base", "Clear"][Math.floor((t - 115) / 8)]
          : "");
      sample.operatingState = n.userData.operation;
      if (active && sample.operatingState === "idle")
        sample.operatingState = t - active.time < 1 ? "approach" : "retract";
      if (spraying && sample.operatingState === "idle")
        sample.operatingState = "turn";
      sample.inspectionOutcome =
        cycle.phase === "held" ? "hold" : t >= cycle.gate ? "pass" : "pending";
      sample.defectCode =
        cycle.phase === "held" || cycle.phase === "repair"
          ? "WFR-TORQUE"
          : null;
      const busy = paint
        ? Math.max(0, Math.min(24, t - 115))
        : targets.reduce((s, w) => s + Math.max(0, Math.min(t - w.time, 2)), 0);
      sample.utilization = t ? busy / t : 0;
    });
  });
  let previous = -1;
  return {
    machines,
    update() {
      const dt = cycle.time - previous;
      previous = cycle.time;
      for (const sample of samplers) sample(cycle.running ? dt : 0);
    },
  };
}
