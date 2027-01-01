import { ease } from "./simulation.ts";
export const positions = ["FL", "FR", "RL", "RR"] as const;
export type Position = (typeof positions)[number];
export const doorStages = [
  "Unmanufactured",
  "InnerPanelReady",
  "ShellAssembled",
  "TemporarilyInstalled",
  "AlignmentChecked",
  "SurfaceTreated",
  "Painted",
  "Removed",
  "OnDoorCarrier",
  "MechanicallyEquipped",
  "ElectricallyEquipped",
  "Glazed",
  "Trimmed",
  "FunctionallyTested",
  "Reinstalled",
  "Connected",
  "FinalChecked",
] as const;
export type DoorStage = (typeof doorStages)[number];
export type WheelStage =
  "Transport" | "Aligned" | "Installed" | "Fastened" | "Inspected";
export const vehicleId = (n: number) => "TAKT-V" + String(n).padStart(5, "0");
export interface ProductionCarrier {
  id: string;
  department: string;
  componentId: string;
}
export interface WorkerTask {
  operator: string;
  station: string;
  componentId: string;
  interlocked: boolean;
}
export interface QualityCheck {
  vehicleId: string;
  componentId: string;
  test: string;
  result: "pending" | "pass" | "fail";
  synthetic: true;
}
export interface ReworkOrder {
  issue: QualityCheck;
  state: "held" | "assigned" | "retest" | "released";
}
export class DoorState {
  readonly id: string;
  open = 0;
  window = 0;
  handle = 0;
  transfer = 0;
  readonly owner: string;
  readonly corner: Position;
  stage: DoorStage;
  serviceStand = false;
  constructor(
    owner: string,
    corner: Position,
    stage: DoorStage = "Unmanufactured",
  ) {
    this.id = owner + "-" + corner;
    this.owner = owner;
    this.corner = corner;
    this.stage = stage;
  }
  get detached() {
    return (
      this.serviceStand ||
      [
        "Removed",
        "OnDoorCarrier",
        "MechanicallyEquipped",
        "ElectricallyEquipped",
        "Glazed",
        "Trimmed",
        "FunctionallyTested",
      ].includes(this.stage)
    );
  }
  get latched() {
    return (
      doorStages.indexOf(this.stage) >= 14 &&
      !this.detached &&
      this.open === 0 &&
      this.handle === 0
    );
  }
  advance(next: DoorStage, vehicle = this.owner) {
    if (
      vehicle !== this.owner ||
      doorStages.indexOf(next) !== doorStages.indexOf(this.stage) + 1
    )
      throw Error("Invalid door handoff");
    this.stage = next;
  }
}
export class VehicleEntity {
  readonly doors: DoorState[];
  readonly id: string;
  constructor(id: string, stage: DoorStage) {
    this.id = id;
    this.doors = positions.map((p) => new DoorState(id, p, stage));
  }
}
