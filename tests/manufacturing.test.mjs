import test from "node:test";
import assert from "node:assert/strict";
import { vehicleId, VehicleEntity, doorStages } from "../src/manufacturing.ts";
test("doors follow an exclusive lifecycle and reject incorrect owners", () => {
  const car = new VehicleEntity(vehicleId(42), "Unmanufactured");
  assert.equal(new Set(car.doors.map((d) => d.id)).size, 4);
  for (const door of car.doors) {
    assert.throws(() => door.advance("Reinstalled"));
    assert.throws(() => door.advance("InnerPanelReady", "TAKT-V00007"));
    for (const stage of doorStages.slice(1)) {
      door.advance(stage);
      if (stage === "OnDoorCarrier") assert.ok(door.detached);
    }
    assert.equal(door.detached, false);
    assert.equal(door.owner, car.id);
  }
});
