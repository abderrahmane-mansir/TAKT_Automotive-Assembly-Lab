# Structural department in V0.3.2A

The earlier route created a finished vehicle before the first operation. Its shared body mesh, installed equipment, finish interpolation and welding timeline prevented a progressive build. The entry point now selects one department at startup. The original route remains available with `?department=assembly`. Its colour pass lives in `finish.ts`. Structural production never invokes that pass.

- `vehicle.ts` shares panel dimensions and closure pivots. Structural builders route frame geometry into separate part roots and omit glazing and equipment. The component explorer has a separate equipped reference in this mode.
- `structurePlan.ts` owns ordered batches, prerequisite sets, movement windows, clamp curves, target data and simulated readings. `shop.ts` projects a time onto the scene. It rebuilds the installed set in dependency order, reparents persistent parts and restores local poses, workers, hinges, tools and records. A seek requires no event history.
- `bodyTools.ts` builds mechanisms and repeatable fixture details. `welding.ts` drives the shared robot models. See [contact validation](WELDING_SYSTEM.md).
- Cycle, camera and UI share station intervals. The body shop stops at dispatch. Selection reloads a fresh department. No equipped object is attached to the bare carrier at the boundary.

## Previous downstream design

# TAKT V0.3.1.1

Cycle owns 96 seconds of simulated operation, station replay bounds, faults and history. The camera observes time. Selecting the cinematic preset changes playback speed, while orbit and framing leave manufacturing state unchanged. The flow module defines route, guarded joint transitions and lift trajectories. The operations module projects them onto one persistent vehicle and three workers. Equipment builds reusable tools and covered end bays. The existing line module schedules the original robot models and inspection arch.

The explorer borrows this same root. It explicitly previews the assembled specification. Leaving projects the current manufacturing time again, including height, hinged panels and equipment-owned wheels. Tests compare world transforms across the whole scene. The earlier rigid proxy, end clipping planes, bay-specific carriers and threshold additions are retired. The earlier notes below describe the starting implementation.

[Lifecycle](COMPONENT_LIFECYCLE.md) | [Workers](WORKER_SYSTEM.md) | [Review](V0.3.1.1_REVIEW.md)

# TAKT 0.3.1 architecture

The V0.2 audit and original design are preserved in [the earlier review](V0.2_REVIEW.md). At the start of this milestone the implementation used a single conveyor, one rigid mesh group per finish and procedural vehicles controlled by bay position. The running [baseline](shots/v02-baseline.jpg) is the comparison point.

## Data flow

1. The Cycle in `simulation.ts` owns elapsed production time, speed, pause, the release counter, synthetic inspection events, hold and rework. It alone commits release history. CSV filters that history.
2. `manufacturing.ts` computes a deterministic VehicleAssemblyState from the bay, time and unit counter. It contains no Three.js dependencies. Logical IDs follow the unit between carriers. DoorState records owner, corner, stage, opening, glass travel, handle and support state. The current four-bay demonstration reuses scene objects and maps new IDs to them at rollover.
3. `line.ts` projects these states onto the carriers. `robot.ts` retains the original tapered housings, bolt instances, flexible-looking link-mounted hoses, joint hierarchy and inverse kinematics. Arm motion is evaluated from simulation time. The wheel-fit curve is shared by the wheel and tool paths.
4. `director.ts` observes the clock and chooses a presentation view. `factory.ts` culls secondary departments, omits obstructing walls and controls roof visibility according to camera and user preference. No camera or visibility test changes manufacturing state.
5. `explorer.ts` pauses the clock, keeps the current inspection vehicle ID, hides the plant and reparents the detailed vehicle into an inspection setting. Controls manipulate temporary component states. No inspection slider records production events. Exit restores local component poses, the carrier parent, presentation camera and the previous playback state.

## Coordinates and geometry

X follows travel, Y points up and +Z faces the default side view. Units approximate metres. The warehouse configuration sets shell dimensions and six auxiliary cell positions. Equipment and utility offsets are authored for the default footprint. Changing dimensions substantially requires checking the transport routes.

The vehicle registry maps 25 user-facing assembly keys to Three.js nodes, rest positions and displacement vectors. Exterior panels sample longitudinal sections. The door skins and movable window frames use the same profiles as the adjacent pillars. Glass lowers by keeping the portion of the surface above the belt. Door supports use a shared local datum and Object3D.attach for handoff. The stationary caliper and suspension are siblings of the rotating disc. Wheels and fasteners share the wheel's rotation.

`parts.ts` provides material and shape caches, label textures and rigid subassembly batching. `studio.ts` owns PMREM, lighting, shadows, color management and disposal. A cached rigid representation is used for distant views of the terminal vehicle. The detailed terminal model remains available for inspection. Shared wheel geometry, distance-dependent details, department visibility, reduced DPR under load and hidden-tab suspension help control cost. Geometry is built at startup. Streaming and virtualized departments remain future work.

## Extension boundaries

VehicleEntity and DoorState are reusable without a renderer. ProductionCarrier, WorkerTask, QualityCheck and ReworkOrder describe future inputs. Their presence does not implement workforce scheduling, dedicated machine tests or a rework queue. The existing cycle still schedules a compressed demonstration. A future scheduler can consume per-component completion events and enforce routing beyond the current bay-order rules.
