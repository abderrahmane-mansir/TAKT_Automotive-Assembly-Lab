# Architecture

## Audit

The prototype used `main.js` for all rendering, modeling, interaction and logging, with an esbuild-generated `app.js` and inline CSS. It reused primitives but rendered many individual meshes. The same tool appeared at every station. A six-point hull, solid disc arches, whole-car scaling at the ends, an orthographic camera and frame-driven rework made staging difficult to read. [Original browser capture](shots/baseline.jpg).

## Runtime

| Module | Responsibility |
| --- | --- |
| main.ts | Startup stages, frame scheduling, display resolution, visibility, diagnostics and teardown |
| studio.ts | WebGL renderer, ACES, sRGB, PMREM room, lights, shadows and floor |
| parts.ts | Material presets, primitives, cached decals and rigid batch compilation |
| vehicle.ts | Parametric skin, chassis, hoist, glazing, fit-out, wheels and paint shader |
| robot.ts | Link geometry, instanced bolts, tool poses, sparks and spray |
| line.ts | Station placement, conveyor, fixtures, trays, tower state and vehicle carriers |
| simulation.ts | Clock, reach solver, event records and CSV |
| director.ts | Authored perspective shots and OrbitControls |
| ui.ts / style.css | Overlay, keyboard, station navigation and synthetic controls |

One scene unit is approximately one metre. X follows conveyor travel, Y is vertical and +Z faces the main camera. Bays are spaced 6.2 m apart. The four visible vehicles and a fifth incoming carrier are reused. Clipping planes delimit the illustrated line ends. Each carrier advances one pitch from 32 to 35 seconds. At rollover the staged roles match the preceding outgoing states.

The clock advances only during playback. Each frame derives the vehicle, fixture, camera and tool transforms from cycle time. The frame delta is capped at 250 ms to avoid skipping operations after stalls. Page visibility changes reset the delta baseline. Motion may slow under heavy load. An idle paused scene only redraws on interaction or resize.

The wrist offset is subtracted from the tool goal before solving yaw and a planar two-link chain. The cosine is clamped and maximum bend limited. A compensating wrist quaternion restores tool orientation. Tool roll is local. The debug spheres illustrate maximum reach and do not model obstacles.

Rigid shapes are baked by material. Per-vertex colors, metalness and roughness preserve finish differences within a draw. Glass, paint, lights and labels retain dedicated materials. Skids use the same timing as the carriers. Tool sparks are instanced, attached to the tip and evaluated analytically.

## Synthetic data boundary

Cycle holds the nominal time, speed, unit sequence and inspection phase. Events carry a session-local ID, wall timestamp, nominal simulation time, unit ID, station, type, status and synthetic metadata. Records are generated at inspection, hold, repair and release transitions. Seeking changes the clock without logging. A completed boundary during playback increments the unit ID. Scrubbing near the end can expedite a synthetic release. CSV filters for released units and preserves initial torque after rework. The log is in memory and grows with completed units. No network writes occur.
