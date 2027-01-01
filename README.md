# TAKT 1.0 - Automotive Assembly Intelligence

A 192-second interactive production line and a modular Vehicle Explorer by Abderrahmane MANSIR. The application runs locally in a WebGL 2 browser. All telemetry and fault scenarios are simulated.

## Run

Use Node 22.18+ or 24+ and npm. Run `npm ci` then `npm run dev`. Open the URL Vite prints. Run `npm run build` to produce a static site in `dist/` and `npm run preview` to test it over HTTP. Keep models.json and the assets folder with the build. Python is only required to retrain.

- **Full Line** opens by default. Drag the timeline or use Settings to jump to a station. The old assembly link opens Full Line. Choose Performance, Balanced or Ultra in Settings. Changing quality reloads the page.
- **Vehicle Explorer** pauses production. Use the studio presets, drag to orbit, pick a component or select it from the menu. The mechanical view separates the right front wheel. Exit returns to the line.
- **Intelligence** overlays the factory. Choose Spot welding in Settings, select BIW 0 in the scene or menu and inject degradation. Watch synthetic vibration and temperature rise. Review the model outputs, then use Maintenance to suspend line progress and simulate a three-second service. The diagnostic clock can run while playback is paused.
- **Showcase** plays one 40-second edit. Space toggles playback, E toggles Explorer, S toggles Showcase, F toggles fullscreen, and Escape exits a presentation. V follows the body, R resets the camera and H hides the interface.
- For fixed-step recording, start the production preview on localhost port 4173, install Playwright Chromium with `npx playwright install chromium`, set FFMPEG to a VP9-capable executable if needed, then run `npm run record`. This renders 1,200 frames at 1920 x 1080 and 30 fps. The encoder refuses to overwrite TAKT-showcase.webm.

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
