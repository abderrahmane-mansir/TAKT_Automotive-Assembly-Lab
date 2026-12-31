# Performance report

## Measurements

Development server, Playwright 1.66.1 headless Chromium, Windows, ANGLE Vulkan SwiftShader (software rendering), medium preset. The table uses Three.js renderer.info at paused deterministic samples, DPR 1. Desktop captures were 1366 × 768 and the mobile capture was 390 × 844.

| View | Draw calls | Triangles |
| --- | ---: | ---: |
| Overview | 237 | 322,750 |
| Body fixture | 138 | 240,692 |
| Welding | 126 | 215,108 |
| Joint detail | 136 | 235,974 |
| Paint | 164 | 268,614 |
| Wheel | 175 | 303,662 |
| Inspection | 156 | 267,496 |
| Finished vehicle | 200 | 324,186 |
| Portrait paint | 148 | 243,298 |

All sampled shots met the 300-call and 500,000-triangle budgets. The early 960 × 540 overview had 620 calls. Rigid batching, instanced sparks and cached labels lowered submission count. Shot framing and geometry also changed between passes.

At 800 × 600, the running fixed overview averaged **937.65 ms per animation frame**, about **1.07 FPS**, across 12 animation intervals ending at adaptive DPR 0.70. This short software sample falls well below interactive rates. It cannot establish integrated or discrete GPU performance. No hardware-accelerated result was available. Playback caps stalls, so the tour takes longer than 35 wall-clock seconds at such low throughput.

Three repeated passes through times 1, 7, 11, 18, 24, 31 and 34 seconds reported 163 geometries and 19 textures after each pass. This checks renderer resource counts only. It excludes JS heap growth, driver allocations and long-duration thermal behavior. Event storage grows with released units.

The Vite production build reported 639.85 kB JS (165.12 kB gzip), 4.82 kB CSS (1.91 kB gzip) and 3.23 kB HTML (1.29 kB gzip). Vite flags the uncompressed JS chunk. Geometry and textures are generated locally, with no model or image requests. Gzip sizes are build estimates, not a network trace.

## Presets and reproduction

Low caps DPR at 0.8, disables real-time shadows and MSAA and reduces tube, cylinder, surface and spark detail. Medium caps DPR at 1.25 and uses 2048² shadows. High caps DPR at 1.75, uses 4096² shadows, enhanced clearcoat and extra hoses and fasteners. Slow running samples lower the cap toward 0.7. The page stops scheduling frames when hidden.

Run the browser and screenshot scripts listed in the [README](../README.md). Append `?perf` during playback for interval-average FPS, frame time, draw calls, triangles, geometries, textures, quality and resolution. Repeat with hardware acceleration verified on a physical laptop and phone. Capture sustained frame-time distributions and heap snapshots over at least ten uninterrupted loops before claiming the 30/60 FPS goals.
