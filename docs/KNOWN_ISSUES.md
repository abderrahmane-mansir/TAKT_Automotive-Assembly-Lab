# V0.3.2A limitations

- One build runs per replay. Resetting or rewinding restores stock. Continuous off-camera replenishment and an interdepartmental queue remain unmodeled.
- Tooling hides a blank-to-panel substitution. Die changes, drawing strain, hem deformation, weld strength and dimensional variation are illustrative. One front door has a live hemming operation. The other three arrive as supplied shells.
- Handling paths and contact pads are authored. Small support gaps, intersections at rack entry and occlusion from free camera angles remain possible. There is no collision solver or full human reach model. The probe and terminal gestures can show wrist offsets and sliding steps.
- The synthetic dimensional threshold changes the report. It does not initiate rework. The two studies reload independently. Pretreatment and subsequent equipment installation remain pending.
- Software WebGL is slow. The recordings sample deterministic poses and cannot establish real-time performance.

The historical downstream notes below describe V0.3.1.1. In V0.3.2A the equipped welders are parked.

# 0.3.1.1 limitations

- The line trains on a pre-equipped vehicle. Welding and colour change on a glazed, equipped car illustrate timing only. This would be an inappropriate sequence for actual production. Parallel supply departments are static apart from the local transfer fixtures.
- The wheel lift intakes mask the below-deck route. The floor has no modeled pit. The four original grip arms remain parked during assisted fitting. The QC hood is powered by a scripted hinge and struts. No powered actuator control logic or force model is simulated.
- A single door shares a socket datum with the stationary vehicle during transfer. Tool contacts, lift support, panel clearances, leg motion and probe contact remain approximate. Arm links can stretch, shoes can slide and unrestricted orbit can reveal penetrations or block the view. No industrial safety assessment is implied.
- The explorer previews an equipped configuration even during transfer. It restores the live assembly on exit. Station replay deliberately seeks to its initial state. The fault button deliberately jumps to the inspection demonstration. Results per corner are transient. The CSV retains the existing release summary.
- The UI speed multiplier applies to simulated time. On slow hardware the frame delta cap slows the apparent speed. The software renderer is below interactive rates. GPU performance and long-duration memory behavior remain unverified. No independent worker update throttling is implemented.
- Upstream stamping, liquid treatment, deposited paint, full marriage, door routing and dedicated test cells remain outside this corrective milestone.

## Geometry and controls


- Some component preview stages share geometry.
- The latch is a small mechanical tab and an engagement indicator. Window geometry below the belt is omitted. Clearances around seals, the liftgate opening, hood edges and door trim are approximate. The handoff starts from a closed pose. Free combinations of exploded parts and hinges can intersect.
- The cutaway hides obstructing exterior walls. Internal machinery, structural steel and the open roof can still intersect unrestricted orbit views. Detail framing depends on camera aspect ratio. A narrow screen can require scrolling within the inspector.
- Renderer resource counts are not a memory leak proof. No sustained physical-device GPU benchmark is available. SwiftShader is slow. Quality changes reload the application and clear session history.
