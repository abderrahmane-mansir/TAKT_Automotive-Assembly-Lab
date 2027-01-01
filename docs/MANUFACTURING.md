# Manufacturing in V0.3.2A

Start with the [body shop](BODY_IN_WHITE.md) and its [spot weld sequence](WELDING_SYSTEM.md). Three formed panels feed the same build. Other structures arrive as supplied parts or subassemblies. The unit leaves without glass, trim, electronics, drivetrain, lamps or wheels. Initial panel checks are independent of downstream final inspection.

The following earlier route is a separate equipped demonstration. Its welding arms now remain parked and the legacy colour change is isolated. No process currently connects dispatch to this route.

﻿# Manufacturing sequence · 0.3.1.1

## Building layout

A graphite cutaway encloses the main four-station conveyor. Forming and treatment spaces sit against the window wall. Door carriers occupy the rear parallel aisle. Mechanical preparation and wheel racks face the main aisle. A separate lift at the right marks a service area. Fencing, a partition around treatment, utility ducts, an elevated access route and marked crossings illustrate spatial separation.

The peripheral lines are architectural studies. They establish locations for the next milestones. No parts are currently routed by those secondary lines.

## Current route

See [the owner review](V0.3.1.1_REVIEW.md) and [component transitions](COMPONENT_LIFECYCLE.md) for the current 96-second route. A single equipped training module replaces the four simultaneous bay projections. The following cycle is retained as historical context.

## Superseded demonstration cycle

| Area | Visible activity | State dependency |
| --- | --- | --- |
| Body | Floor structure, fixture and lowered shell followed by the retained robot sequence | No powertrain, seats, glass or tires |
| Paint | Closed body with a directional finish boundary | Downstream of body assembly |
| Assembly | Mechanical groups rise, wheel manipulators approach and trim seats into place | Wheels can be staged separately. Hub engagement requires the mechanical group |
| Inspection | Completed vehicle and retained moving surface gate | A synthetic fastening failure holds release until retest |
| Transfer | Carriers advance between 32 and 35 seconds | A released cycle advances the carrier identifiers |

The stations show successive units simultaneously. The vehicle number at a bay depends on the release counter and bay offset. For example, the car in assembly becomes the inspection unit on the next boundary. The same vehicle number and corner suffix identify each door and wheel.

## Inspection workbench

The workbench temporarily reuses the terminal carrier's actual vehicle. A door is parented either to its body or to a service socket. Reparenting at the common datum keeps the world pose intact. The stand moves laterally and returns to the datum before reattachment. The latch and handle indicators demonstrate the release interaction. A window is clipped parametrically at the belt line as it lowers.

The 17 door states can be sampled individually. Some states describe checks with the same physical configuration. A state selection is a visual preview and makes no quality assertion. A separate forward-only state transition method rejects identity mismatches and skipped lifecycle steps.

Wheel inspection illustrates transport, alignment, seating, fastener seating and an inspection state. The rotation control drives the hub, rim and disc. No measured torque is inferred. The brake caliper remains attached to the suspension. Technical separation and exploded views do not create release records.
