# Resistance spot welding

The body shop reuses the articulated industrial robots with a C-yoke, fixed lower electrode, sliding upper electrode, copper tips, actuator and cable. Two arms service the floor fixture and two face the central fixture from opposite sides. Each target specifies a persistent spot ID, a robot, two structural parts, body-local coordinates in metres and a scheduled start. Side determines the outward yaw. The jaws close vertically on paired modeled flange pads.

| Start (s) | Paired tasks |
| --- | --- |
| 31 | Floor pan to front and rear longitudinal members |
| 33 | Front and rear cross member joints |
| 45 | Left and right rockers to floor |
| 47.5 | B pillars to rockers |
| 61 | Roof panel to body sides |
| 64 | Roof panel to bows |

Each two-second task approaches for 0.53 s, aligns until 0.75 s, closes by 0.95 s and pulses until 1.18 s. The jaws open by 1.39 s. Retraction and transition finish the window. Seek to 62 s in the welding camera to inspect contact.

At setup the controller solves each contact and checks the world tool centre against its authored target. An unreachable pose raises an error. The pulse requires a registered target, both parts, a fully engaged stationary fixture, closed electrodes and a target error below 2 mm. The floor and framing windows hold the carrier stationary. Release checks completion and tool clearance. Seeking reconstructs the map by spot ID, including completed operations whose contact poses were checked at startup.

The 12 spots teach sequencing. Their pads, tool paths and brief effects are approximations. The controller does not solve forces, thermal behavior, electrical current, swept collisions or weld integrity. Completion records indicate simulation progress only.
