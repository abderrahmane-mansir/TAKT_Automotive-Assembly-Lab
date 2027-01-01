# TAKT · Automotive Assembly Intelligence

**V0.4 | Industrial realism and rendering**

Press **S** or click **Showcase** for the 38-second cut. Click or press Escape to return. The default line runs for 3:12, continuing through immersion, robotic finishing, fit, tests and dispatch. The separate Assembly option retains the earlier training route. Performance uses adaptive resolution. Balanced adds antialiasing and shadows. Ultra adds higher resolution shadows, contact shading and a cinematic display pass where floating-point targets are available. Use `?perf` for renderer measurements and `?paths` for pedestrian routes and equipment boundaries. The integrated line exposes typed robot samples through `window.taktMachines`. Utilization is the scheduled fraction of elapsed simulation time. Velocities are sampled during playback.

The worker controller animates original GLB garment and anatomical meshes with procedural joint poses. Run `node workwear.mjs` to regenerate the asset. Spray visibility uses three body-local depth projections. Handling and coating remain visual approximations.

For deterministic 1080p30 capture run the production preview on port 4173 and run `npm run record` with Playwright Chromium and FFmpeg available. Set FFMPEG to the encoder path if needed. The script writes TAKT-showcase.webm in the project root.

An independent interactive automotive manufacturing study by Abderrahmane MANSIR. The warehouse, compact combustion vehicle and production data are illustrative. No automaker affiliation, proprietary plant layout, industrial validation or AI predictions are implied.

![Cutaway plant](docs/032a/01-factory-overview.jpg)

## Start

Use Node 22.18+ or Node 24+ with npm and a WebGL 2 browser. The development machine used Node 26.13.1.

```sh
npm install
npm run dev
```

Open the address printed by Vite. Run a type-checked build and preview with the following commands.

```sh
npm run build
npm run preview
```

Serve the contents of `dist/` on any static HTTP host, including the Three.js license. The build uses relative paths. All visual assets are generated locally.

## Build the body

The first 96 seconds cover body construction. Press **V** to follow the body or use the camera menu to pause on a specific operation. Press **Space** to resume. Try the roof pickup at 54 s, weld at 62 s and initial door fit at 78 s. Press **0** for the overview. Use **1-4** then **L** to replay pressing, framing, roofing or closure fit and inspection. The same carrier continues into treatment. Restart to reset material stocks.

**E** opens an equipped reference vehicle in isolation. Leaving it restores the bare body. The department selector reloads the page and starts a separate study. The default line has its own integrated assembly stations.

[Review and recordings](docs/V0.3.2A_REVIEW.md) | [Body sequence](docs/BODY_IN_WHITE.md) | [Joining](docs/WELDING_SYSTEM.md)

## Downstream assembly study

Select the assembly department or append `?department=assembly` to the URL for the following walkthrough.

A single equipped vehicle moves through a 96-second study. Press **V** for follow at 1x. **C** enters the accelerated tour at 2x. Use **Space** to resume if reduced motion paused the scene. For an operation replay, press the station number, then **L**. Drag to orbit without changing time. Select **V** to leave replay and follow the same unit. The tools menu also provides these controls.

| Keys | Operation | Seconds |
| --- | --- | --- |
| 1 then L | Inbound gate and transfer | 0-16 |
| 2 then L | Remove and reinstall front right door | 29-49 |
| 3 then L | Four assisted wheel installations | 54-73 |
| 4 then L | Human panel check and hood cycle | 78-90 |

[Review footage and findings](docs/V0.3.1.1_REVIEW.md) | [Audit](docs/V0.3.1.1_AUDIT.md) | [Workers](docs/WORKER_SYSTEM.md) | [Ownership](docs/COMPONENT_LIFECYCLE.md)

## Owner walkthrough

1. Press **0** to frame the cutaway. Use the tools menu to show the roof or cut it away. Drag to orbit and scroll or pinch to zoom. Keys **1–4** focus the existing four production stations.
2. Press **E** or select **Components**. The production carrier moves into an equipped technical preview. It temporarily seats staged wheels and returns the door to its hinge. Production pauses. Click a visible part or use the selector for hidden parts. **Detail view** reframes the selection. **Whole car** returns to the overall view.
3. Open all four doors, then close them. Select one door, lower the window, pull the handle and try **Support & detach**. Watch the same part move onto a stand. Return it with **Return & attach**. The stage selector previews individual door states.
4. Open **Hood**, select **Detail view** and switch between bare and equipped configurations. Open **Tailgate** to see the cargo floor. Select a wheel, separate it from the hub and turn the rotation slider. The caliper stays fixed.
5. Drag **Explode** to separate assemblies along authored axes. Exit with **E**, **Escape** or **Exit**. Inspection edits are temporary and do not change production records.

![Exploded vehicle](docs/shots/031-exploded.jpg)

## Playback

| Input | Action |
| --- | --- |
| Space | Pause or resume |
| C | Toggle cinematic tour |
| H | Hide or restore the factory interface |
| F | Fullscreen if supported |
| R | Reset current station camera |
| Timeline | Pause and seek within the 96-second study |
| Speed | 0.25x, 0.5x, 1x, 2x or 4x |

Reduced-motion preference starts the simulation paused. For a clean tour enable cinematic playback, then use F and H. Double-click the clean view to restore the overlay.

The tools menu includes paint finish, quality, synthetic fault injection and CSV export. Quality changes reload the scene and clear session history. A simulated fastening failure holds the unit at inspection until **Rework & retest**. Export includes released cycles and initial fastening readings. The visual gate represents surface inspection.

## Verification

- Run `npm test` for Node tests. With Chromium installed and Vite on port 5173, run `node tests/structure.mjs` for structural checks and stills. Add `--clips` with FFMPEG configured to regenerate the four sampled videos, then run `node tests/bodyClips.mjs` for a contact sheet.
- Install the Chromium runtime with `npx playwright install chromium` if necessary. With the development server listening on port 5173, run `npm run test:browser` for component, reach, layout and production checks. Run `npm run qa` to capture the corrective milestone or `npm run qa -- --clips` to include sampled WebM sequences with FFMPEG configured and `node tests/portrait.mjs` to verify depth, picking and bare-shell visibility.
- With the production preview listening on port 4173, run `node tests/preview.mjs` for quality preset and missing-WebGL checks.
- Append `?debug` or `?perf` to the dev URL for robot diagnostics or rendering statistics.

## Scope

The separate training route starts pre-equipped. The integrated route compresses handling, coating and inspection into representative operations. Earlier review documents describe historical snapshots.

[Owner review](docs/V0.3.1.1_REVIEW.md) · [Master checklist](docs/V0.3_MASTER_PLAN.md) · [Architecture](docs/ARCHITECTURE.md) · [Process](docs/MANUFACTURING.md) · [Assumptions](docs/ASSUMPTIONS.md) · [Performance](docs/PERFORMANCE.md) · [Known issues](docs/KNOWN_ISSUES.md) · [Credits](ASSET_CREDITS.md)
