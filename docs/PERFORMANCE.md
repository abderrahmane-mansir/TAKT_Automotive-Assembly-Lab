# V0.3.2A comparison

Windows headless Chromium, WebGL 2 via ANGLE SwiftShader, 960 x 600, medium, DPR 1. Paused factory overview using the same framing and two animation callbacks per sample. The previous version used the equipped route. Structural production activates only the new department. The table reports renderer counters and elapsed time between samples.

| Study | Time (s) | Calls | Triangles | Geometries | Textures | Two callbacks (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| V0.3.1.1 baseline | 11 | 536 | 454510 | 290 | 27 | 2003.5 |
| V0.3.2A body shop | 11 | 446 | 235464 | 248 | 14 | 2492.8 |
| Body shop | 59 | 460 | 241696 | 248 | 14 | 2245.5 |
| Body shop | 92 | 460 | 241696 | 248 | 14 | 2420.7 |
| Body shop repeat | 11 | 446 | 235464 | 248 | 14 | 2239.1 |

The earlier route reaches 291 geometries after warmup. The new 11 s sample saves 90 calls and 219046 triangles. Approximate wall time per callback was 1002 ms before and 1120-1246 ms in the two new 11 s samples. This includes scheduling and scene updates. Concurrent browser checks competed for CPU during capture. These figures cannot establish a speedup or predict hardware GPU performance.

A second run after the rack metadata correction returned identical renderer counters. Two callbacks took 1735.9, 1726.9, 1689.3 and 1706.8 ms at 11, 59, 92 and 11 s respectively. The spread across runs illustrates sensitivity to host load.

Repeated hardware, rollers and static fixtures use shared or batched geometry. Independent moving parts retain their own transforms. The inactive department stays off screen. The hidden equipped reference still has a CPU allocation. Reproduce with `node tests/structure.mjs` and compare downstream with `node tests/playback.mjs`.

# V0.3.1.1 measurements

Chromium on Windows used ANGLE SwiftShader in headless Playwright. The overview sample at 960 by 600 used medium quality and DPR 1. Both passes sought 0, 11, 16, 18, 21, 25, 31, 34, 35 and 11 seconds, with two animation callbacks per sample. These times depict different production states after the timeline change.

| Measure | V0.3.1 | V0.3.1.1 |
| --- | ---: | ---: |
| Calls at 11 s | 259 | 536 |
| Triangles at 11 s | 496,906 | 454,510 |
| Last geometry count | 220 | 291 |
| Last texture count | 15 | 27 |
| Coarse JS heap reading | 72.2 MB | 56.8 MB |
| Average time between requested poses | 3.20 s | 1.96 s |

Heap readings are rounded browser values and exclude GPU allocations. Counts vary with frustum, material warmup and recently visited poses. They cannot establish a leak rate. Three repeated seek passes during the initial browser review held at 309 geometries and 33 textures.

In the 800 by 600 overview, 12 intervals at adaptive DPR ending at 0.70 averaged 1,260.82 ms or **0.79 FPS** in the corrective build versus the previous 1,147.71 ms or **0.87 FPS**. This playback sample preceded final jaw and hood articulation. A separate cold playback check on the final build with tests/playback.mjs took 1,900.67 ms per frame (0.53 FPS, 527 calls, 452,582 triangles at final DPR 0.70). This included first-time setup for newly visible geometry. The 960 by 600 counts above include those refinements. Frame time varied with host load. The animation cap stretches simulated time on a slow renderer. There is no confirmed student-laptop GPU rate.

Keeping one articulated root reduced triangle count at the comparison pose. Independent worker links, tools and storage raised draw calls substantially. The renderer still batches rigid objects, instances bolts and rollers, shares shapes, culls distant departments and suppresses small detail. Further work should profile draw submission, distant workforce updates and shadow passes on a physical GPU. Vite reports a bundle above 500 kB.

# V0.3.1 rendering measurements

## Environment

The development runs used Chromium through Playwright on Windows with ANGLE Vulkan SwiftShader, a software renderer. The measurements do not establish hardware-accelerated performance on a laptop, mobile device or discrete GPU. See the [earlier V0.2 run](V0.2_PERFORMANCE.md) for historical context.

The following samples use the medium preset, paused at repeatable review poses, with a 1120 × 700 viewport at DPR 1. The mobile explorer was 390 × 844. Counts come directly from Three.js renderer.info during the milestone capture pass.

| Shot | Draw calls | Triangles |
| --- | ---: | ---: |
| Factory cutaway at 11 s | 259 | 496,906 |
| Body fixture | 176 | 347,524 |
| Inspection bay interior | 378 | 433,512 |
| Equipped explorer | 201 | 173,356 |
| Open doors | 201 | 173,356 |
| Bare engine bay | 54 | 59,564 |
| Wheel detail | 200 | 173,354 |
| Exploded assemblies | 202 | 173,358 |
| All doors supported | 209 | 176,620 |
| Portrait explorer | 200 | 173,354 |

The first warehouse overview used 410 draws and 548,170 triangles. Caching the terminal carrier at distance and omitting small decals, bolt instances and tread detail from distant views reduced this load. The detailed inspection bay still exceeds the earlier 300-draw target. Full vehicle articulation is retained there.

## Timing and limits

A 12-interval playback sample in the 800 × 600 fixed overview averaged **1,147.71 ms per frame**, approximately **0.87 FPS**, with final adaptive DPR 0.70, 251 calls and 443,170 triangles. An earlier sample under different load took 1,962.33 ms per frame. Throughput varied considerably. The simulation limits time jumps to 250 ms per update, so very slow machines stretch the nominal 35-second cycle. The hardware 30/60 FPS objectives remain unverified.

Three repeated sampled passes through times 1, 7, 11, 18, 24, 31 and 34 reported 341 geometries and 23 textures each. This is evidence of stable renderer counters in that specific playback path. It is not a long-duration memory profile. The session event log grows with completed units.

Timing and shot counts preceded the final roof detailing and camera depth precision correction. The roof is hidden in the timed overview. The final separate roof-on check recorded 264 calls and 509,686 triangles, above the earlier triangle budget. The final production bundle reported 667.97 kB JS (176.75 kB gzip), 7.12 kB CSS (2.53 kB gzip) and 3.36 kB HTML (1.33 kB gzip). Vite warns about the uncompressed chunk. These are build estimates. No model or texture downloads are needed.

## Reproduce

With the dev server on port 5173, run `node tests/browser.mjs` for the viewport, cycle and timing checks, `npm run qa` for pose captures, and `node tests/portrait.mjs` for portrait depth, pointer selection, compartment states and the roof. The development URL accepts `?perf` for live counters. The production preview strips debug access.

Low disables shadows and MSAA and reduces mesh detail. Medium uses a 2048² shadow map. High uses 4096² shadows and additional detail. Initial DPR caps are 0.8, 1.25 and 1.75 respectively. The runtime lowers resolution toward 0.7 during sustained slow playback. Hidden tabs suspend the render loop.

The next useful benchmark is a sustained, repeatable camera trace with hardware acceleration confirmed on the owner's actual laptop. Measure frame-time percentiles, memory and input responsiveness before changing geometry fidelity.
