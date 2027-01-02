import { intervals } from "./structurePlan.ts";
import { guard, windows } from "./flow.ts";
export const duration = 96;
export const bay = (i: number) => (i - 1.5) * 6.2;
export function ease(t: number, a: number, b: number) {
  const v = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return v * v * (3 - 2 * v);
}
export function solve(
  horizontal: number,
  height: number,
  a: number,
  b: number,
  limit = 2.77,
) {
  const cosine = (horizontal ** 2 + height ** 2 - a * a - b * b) / (2 * a * b);
  const bend = Math.min(limit, Math.acos(Math.max(-1, Math.min(1, cosine))));
  const shoulder =
    Math.atan2(height, horizontal) -
    Math.PI / 2 +
    Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
  return { shoulder, bend, reachable: Math.abs(cosine) <= 1 && bend < limit };
}
export interface ProductionEvent {
  eventId: string;
  timestamp: number;
  simulationTime: number;
  vehicleId: string;
  stationId: string;
  eventType:
    | "DEFECT_DETECTED"
    | "REWORK_STARTED"
    | "REWORK_COMPLETED"
    | "INSPECTION_COMPLETED"
    | "VEHICLE_EXITED";
  status: string;
  metadata: { synthetic: true; initialTorqueNm: number };
}
export class Cycle {
  structural = false;
  get end() {
    return this.structural ? 192 : duration;
  }
  get gate() {
    return this.structural ? 184 : 90;
  }
  loop = 0;
  repeat = false;
  time = 0;
  running = true;
  speed = 1;
  unit = 1;
  phase: "normal" | "armed" | "held" | "repair" | "reworked" = "normal";
  remaining = 0;
  events: ProductionEvent[] = [];
  get locked() {
    return this.phase === "held" || this.phase === "repair";
  }
  private record(eventType: ProductionEvent["eventType"], status: string) {
    const eventId = this.unit + "-" + eventType;
    if (
      this.events.at(-1)?.eventId === eventId ||
      (this.structural && this.events.some((ev) => ev.eventId === eventId))
    )
      return;
    this.events.push({
      eventId,
      timestamp: Date.now(),
      simulationTime: (this.unit - 1) * duration + this.time,
      vehicleId: "TAKT-V" + String(this.unit).padStart(5, "0"),
      stationId: "04",
      eventType,
      status,
      metadata: {
        synthetic: true,
        initialTorqueNm: this.phase === "normal" ? 108 + (this.unit % 5) : 82,
      },
    });
  }
  seek(time: number) {
    if (this.locked) return;
    this.running = false;
    this.time = Math.max(
      this.phase === "reworked" ? this.gate : 0,
      Math.min(this.phase === "armed" ? this.gate : this.end, time),
    );
  }
  inject() {
    if (this.phase !== "normal") return;
    this.phase = "armed";
    this.loop = 0;
    this.time = this.gate - 3;
    this.running = true;
  }
  repair() {
    if (this.phase !== "held") return;
    this.phase = "repair";
    this.remaining = 1.6;
    this.running = true;
    this.record("REWORK_STARTED", "retesting");
  }
  advance(seconds: number) {
    if (!this.running || this.phase === "held") return;
    const dt = seconds * this.speed;
    if (this.phase === "repair") {
      this.remaining -= dt;
      if (this.remaining <= 0) {
        this.phase = "reworked";
        this.record("REWORK_COMPLETED", "pass");
      }
      return;
    }
    this.time += dt;
    if (this.structural && this.phase === "armed" && this.time >= this.gate) {
      this.time = this.gate;
      this.phase = "held";
      this.running = false;
      this.record("DEFECT_DETECTED", "hold");
      return;
    }
    if (this.structural) {
      if (this.loop) {
        const [a, b] = intervals[this.loop];
        if (this.time >= b) this.time = a + ((this.time - a) % (b - a));
      } else if (this.time >= this.end) {
        const carry = this.time % this.end;
        this.time = this.end;
        this.record("INSPECTION_COMPLETED", "pass");
        this.record("VEHICLE_EXITED", "pass");
        // Repeat this unit as a demonstration. Preserve inspection holds
        // and the original event history across replays.
        if (this.repeat && this.phase === "normal") this.time = carry;
        else this.running = false;
      }
      return;
    }
    if (this.loop && this.time >= windows[this.loop][1]) {
      const [a, b] = windows[this.loop];
      this.time = a + ((this.time - a) % (b - a));
    }
    guard(this.time);
    if (this.phase === "armed" && this.time >= 90) {
      this.time = 90;
      this.phase = "held";
      this.running = false;
      this.record("DEFECT_DETECTED", "hold");
      return;
    }
    if (this.time >= duration) {
      const next = this.time - duration;
      this.time = duration;
      this.record("INSPECTION_COMPLETED", "pass");
      this.record("VEHICLE_EXITED", "pass");
      this.unit++;
      this.phase = "normal";
      this.time = next;
    }
  }
  csv() {
    return [
      "simulated_cycle,nominal_seconds,initial_torque_nm,rework,release_status",
      ...this.events
        .filter((e) => e.eventType === "VEHICLE_EXITED")
        .map((e) =>
          [
            Number(e.vehicleId.slice(6)),
            this.end,
            e.metadata.initialTorqueNm,
            e.metadata.initialTorqueNm === 82 ? "yes" : "no",
            e.status,
          ].join(","),
        ),
    ].join("\n");
  }
}
