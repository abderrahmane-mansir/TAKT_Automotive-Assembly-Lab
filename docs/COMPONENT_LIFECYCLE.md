# Component lifecycle · V0.3.1.1

The unit enters as a pre-equipped demonstration module on a skid. Its structure, hinged panels, hubs, engine, trim and glazing have already been assembled upstream. The only supplied production parts in this study are the four complete wheels. The front right door also makes a round trip. Other stock is illustrative.

## Identity and location

The 25 registry nodes in src/vehicle.ts keep their UUIDs across the route. Each node carries userData with a vehicle-scoped ID, type, station, status, logical parent, handler, installation datum, storage origin, pickup, progress and verification. Inbound components use their home datum. The FR hinge lies inside the door node. Wheel pickup follows the moving tray. Local transforms are in metres. The logical parent describes custody. In particular the door socket stays under the body in scene coordinates while its motion follows the sling or receiving rack during the stationary dwell.

src/flow.ts reconstructs Joint transitions from milestones on each sample. These small records are disposable. Scene nodes retain identity. Reserve requires storage. Grip excludes a second holder. Collection transfers custody. Transfer requires support. Installation requires positioning and an available destination. Release cannot abandon an unsupported load. Approval requires an installed and released part. The guard checks verification, ownership and tool clearance at departures. These are deterministic schedule assertions. They do not provide a physics feedback loop or reschedule delayed tasks.

| Interval in seconds | FR door |
| --- | --- |
| 29–34 | Reach, actuate handle, hinge outward and receive the sling |
| 34–38 | Support, detach at 35 and translate onto the saddle |
| 38–40 | Rest on saddle, reserve for return |
| 40–43.5 | Collect, position at jamb, attach and release |
| 44–49 | Close, cycle hinge and glass, check and withdraw |

Front wheel timing follows below. Rear tools lag one second. Wheel motion uses the suspension datum and scalar travel along Z, with a short vertical pickup. The caliper and disc stay on the suspension.

| Seconds | Wheel |
| --- | --- |
| 47–51 | Concealed lift delivers the existing wheel |
| 54–59 | Reserve, approach and close side jaws |
| 59–64 | Take load, lower empty platform, approach and seat |
| 64–67 | Advance five sockets, seat fasteners, record synthetic torque and retract |
| 67–72 | Open, withdraw, verify and reset |

Object3D.attach changes parent at coincident datums. Explicit pose reconstruction also handles a seek directly into a transfer. The explorer deliberately reparents the car and previews the completed configuration. On exit, production projection restores the complete transform and ownership. Debug with ?debug on the development server. Inspect lab.cars.results for the current synthetic readings. A seek rebuilds the map by key. Only Cycle commits session releases and fault events. Per-corner readings are not archived in CSV.

## Boundaries

At 96 seconds the shuttered outbound module is pooled behind the inbound shutter with wheels below the lift faces. Station replay, fault injection, scrubbing and the technical viewer deliberately reset the presentation. A wheel lift opening is represented by a dark marked intake, without a modeled pit or supply conveyor. Window travel updates the exposed pane. No production installation uses a scale reveal or fade.

