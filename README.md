# TAKT 2.0 - Automotive Assembly Intelligence

A 192-second interactive production line and a modular Vehicle Explorer by Abderrahmane MANSIR. The application runs locally in a WebGL 2 browser. All telemetry and fault scenarios are simulated.

## Run

Use Node 22.18+ or 24+ and npm. Run `npm ci` then `npm run dev`. Open the URL Vite prints. Run `npm run build` to produce a static site in `dist/` and `npm run preview` to test it over HTTP. Keep models.json and the assets folder with the build. Python is optional for rebuilding art or retraining models.

- **Full Line** opens by default. Drag the timeline or use Settings to jump to a station. The old assembly link opens Full Line. Choose Performance, Balanced or Ultra in Settings. Changing quality reloads the page.
- **Vehicle Explorer** pauses production. Use the studio presets, drag to orbit, pick a component or select it from the menu. The mechanical view separates the right front wheel. Exit returns to the line.
- **Intelligence** overlays the factory. Choose Spot welding in Settings, select BIW 0 in the scene or menu and inject degradation. Watch synthetic vibration and temperature rise. Review the model outputs, then use Maintenance to suspend line progress and simulate a three-second service. The diagnostic clock can run while playback is paused.
- **Showcase** plays one 45-second edit. Space toggles playback, E toggles Explorer, S toggles Showcase, F toggles fullscreen, and Escape exits a presentation. V follows the body, R resets the camera and H hides the interface.
- For fixed-step recording, start the production preview on localhost port 4173, install Playwright Chromium with `npx playwright install chromium`, set FFMPEG to a VP9-capable executable if needed, then run `npm run record`. This renders 1,350 frames at 1920 x 1080 and 30 fps. The encoder refuses to overwrite TAKT-showcase.webm.

## Hosting and continuous playback

Run `npm run build` and serve the contents of `dist/` together over HTTP or HTTPS. All runtime assets are local. The site works at the root or under a subdirectory. Use `npm run preview` for local testing.

- `?loop` repeats the 192-second line. The Continuous playback setting also repeats the live Showcase. Deliberately injected inspection holds still require rework.
- `?showcase&loop&quality=high&presentation` runs the live Showcase continuously in Ultra at display resolution. Live frame rate depends on the GPU.
- Run `npm run record` against the preview, then rebuild to include the completed `TAKT-showcase.webm`. Opening `video.html` buffers the entire film before playing it on repeat. The interactive line downloads no film data until the viewer opens the film. Keep all the generated .bin files under assets/.
- The film player supports Space to pause and F for fullscreen. It requests a screen wake lock on compatible secure origins. The WebM can also play locally without a server.

## Visual inspection

[Open the comparison sheet](docs/visual/comparison.jpg) for matched V1 and V2 views. The [press](docs/visual/after/press.jpg) is an additional clearance view. See the [asset credits and reproduction commands](ASSET_CREDITS.md).

- In Settings, select Press and scrub the first 24 seconds. The side guards stop short of the roller bed. The press operator cycles the controls as each blank feeds.
- Follow the inspector at 85-95 seconds and trim operator at 144-155. The two walking routes use obstacle checks, steps based on distance, planted feet and timed turns. Wheel delivery starts at 158 seconds.
- Press E to open the studio. Try the inspection views, paint swatches and light switches. Select a component for its controls. The history selector reconfigures the same vehicle assembly for eight milestones. Picking a component in the exploded view shows its label.
- Enable Presentation in Settings to keep the display's full pixel ratio during motion. Add `?perf` to the page address for frame statistics. Run `node tests/measure.mjs` on the development server for a short synchronized renderer sample.
- Run `node tests/visual.mjs after` and `node tests/sheet.mjs before after` to refresh the current views and comparison. The baseline files were captured from V1 before the visual work. The script uses fixed camera positions and a 1440 x 900 viewport.

## Rendering sample

Playwright Chromium identified ANGLE Vulkan SwiftShader (Subzero), a CPU implementation. Both samples used 1440 x 900 with Presentation enabled. On Balanced, the development page reached its first synchronized frame after 25.05 s. Eighteen local art resources, including fifteen WebP maps, transferred 6,222,140 bytes of encoded payload. Performance reached that frame after 10.14 s and loaded eight art resources (2,882,738 bytes), including six maps. Payload figures exclude scripts and model predictions. Run `node tests/measure.mjs --performance` to test the lighter preset.

| View | FPS | ms/frame | Draw calls | Triangles | Resident textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced, factory overview | 0.12 | 8246.7 | 602 | 864,352 | 27 |
| Balanced, studio | 0.11 | 9391.1 | 220 | 445,650 | 31 |
| Performance, factory overview | 0.77 | 1299.0 | 337 | 252,381 | 18 |
| Performance, studio | 0.83 | 1204.7 | 204 | 254,942 | 20 |

Each timing covers six frames after one warm-up, with a pixel readback per frame. Counts use Three.js renderer statistics for the last draw. Reflections and shadows can involve additional passes. Software playback was too slow for live inspection at this resolution. Hardware GPU performance remains unmeasured. Use a hardware-accelerated WebGL 2 browser for interactive viewing.

## Synthetic telemetry and evaluation

Use Python 3.11 in a virtual environment. From the project root run

```sh
python -m pip install -r ml/requirements.txt
python ml/train.py
npm run test:ml
```

Seed 731 generates 300 independent chronological robot runs with noise, transient spikes and variable wear. One sample represents one synthetic minute. A positive label means simulated failure within the next 10 minutes. Samples at or after failure and right-censored horizons are excluded. Runs 0-179 train the models, 180-239 select F1 thresholds, and 240-299 provide the untouched test set. The Isolation Forest fits negative training rows. Both forests use the same 11 raw features, including five-sample trailing changes. No future failure time or machine ID enters either model.

| Test on 4,745 samples | Precision | Recall | F1 | PR-AUC (AP) | False alarm rate | TN / FP / FN / TP |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Vibration threshold | .615 | .697 | .653 | .701 | 2.95% | 4314 / 131 / 91 / 209 |
| Isolation Forest | .404 | .480 | .439 | .387 | 4.77% | 4233 / 212 / 156 / 144 |
| Random forest risk | .715 | .677 | .695 | .713 | 1.82% | 4364 / 81 / 97 / 203 |

See [full metrics](ml/metrics.json). The anomaly model scores unusual samples and performs worse than the vibration baseline for future failure. The classifier improves F1 modestly. These scores have no demonstrated real-world predictive validity.

Training writes compact tree arrays and feature order to `public/models.json`. Browser traversal rounds input to float32 like scikit-learn. The parity test checks both outputs against 101 held-out Python vectors within 1e-10. `window.taktMachines` exposes joint motion, utilization, cycle and operation data. Synthetic readings use these inputs and an accelerated wear scenario. Sensor contributors are threshold-based inspection hints. The risk is an uncalibrated model estimate. Maintenance requires human input.

## Checks and limitations

Run `npm test` for unit tests. With Chromium installed and the dev server at localhost port 5173, run `npm run test:browser` and `node tests/timeline.mjs`. The tests exercise door ownership, seat envelopes, operator routes, coating paths, quality holds, Explorer restoration, fault recovery and responsive layout.

The simulation follows one vehicle. KPI counts come from its inspection and exit events, scheduled machine operation intervals and accumulated service time. Seeking alone does not dispatch a vehicle. Replays retain session events. Worker rigs, fastening, electrical connections, liquid and tool contacts are authored approximations. Sampled geometry checks do not certify continuous collision clearance. Explorer uses a separate equipped instance of the same modular design so production can remain paused. Ultra and reflective studio rendering benefit from a dedicated GPU.

The vehicle, equipment and workwear meshes are project assets. Studio Small 09 by Sergej Majboroda is a CC0 Poly Haven environment. Three.js and its addons are MIT licensed. See [asset credits](ASSET_CREDITS.md) and [license](THREE-LICENSE.txt).
