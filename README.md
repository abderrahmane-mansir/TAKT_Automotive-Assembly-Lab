# TAKT — Automotive Assembly Intelligence

An independent interactive manufacturing simulation by Abderrahmane MANSIR, a master's student in Information Systems and Artificial Intelligence in Morocco. Version 0.2 explores how an automotive body progresses through four workstations. All designs and readings are illustrative. There is no manufacturer affiliation, industrial validation, predictive model or live factory connection.

![The four stations](docs/shots/overview.jpg)

## Run locally

Use Node 22.18+ or Node 24+ with npm and a WebGL 2 browser. Development was tested with Node 26.13.1. Run these commands from the repository root.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. For a type-checked production build and local preview, run the following.

```sh
npm run build
npm run preview
```

To deploy, serve the contents of `dist/` on a static HTTP host, retaining the assets folder and Three.js license. Relative asset URLs allow subdirectory hosting. No keys, API, paid assets or runtime network services are required.

## Explore

| Input | Action |
| --- | --- |
| Space | Pause or play |
| 0 / 1–4 | Frame the line or select a station |
| C | Toggle the automatic tour |
| H | Hide or restore the interface |
| F | Toggle fullscreen where supported |
| R | Reset to the current station framing |
| Escape | Close tools or restore controls |
| Drag / wheel / pinch | Orbit or zoom |
| Double-click the clean view | Restore controls |
| Timeline | Pause and seek within the 35-second cycle |
| Speed | Cycle through 1×, 2× and 0.5× |

For presentation, start the tour, press F and then H. With reduced motion enabled the application starts paused in a fixed view. Press C to opt into the tour.

The sliders icon opens simulation tools. Choose a paint finish, adjust quality or export synthetic completed cycles. Export before changing quality, which reloads the scene and clears the session. Injecting a fault jumps to the inspection sequence. The unit stops on a simulated 82 N·m fastening result. Choose **Rework & retest** to release it after retesting. The moving arch illustrates surface inspection. It does not sense torque.

## Development

TypeScript and Three.js implement the scene without a UI framework. The renderer, geometry library, station equipment, vehicles, kinematics, camera, manufacturing clock and interface are separate modules. See [architecture](docs/ARCHITECTURE.md).

- `npm test` runs simulation and kinematics tests.
- For browser QA, install Chromium with `npx playwright install chromium` if missing. Run the dev server on port 5173 in another terminal. Use `node tests/reach.mjs`, `node tests/browser.mjs` and `npm run qa`. Browser checks and screenshot capture write to `docs/shots/`.
- In development, append `?perf` for live renderer counters or `?debug` for axes, target markers, bounds and approximate reach envelopes.

## Scope and review

The line uses staged assemblies, simplified tooling and a fixed nominal cadence. It omits detailed process physics, collision certification, paint curing and many manufacturing steps. Performance on physical GPUs remains to be tested.

[Design review](docs/V0.2_REVIEW.md) · [Performance](docs/PERFORMANCE.md) · [Known issues](docs/KNOWN_ISSUES.md) · [Roadmap](docs/V0.3_ROADMAP.md) · [Credits](ASSET_CREDITS.md) · [Changes](CHANGELOG.md)
