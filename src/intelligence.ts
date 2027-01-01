import * as T from "three";
import type { MachineSample } from "./signals";
import type { Cycle } from "./simulation";
import { predict, type Models } from "./inference";

export async function intelligence(
  plant: T.Group,
  machines: MachineSample[],
  cycle: Cycle,
  camera: T.Camera,
  canvas: HTMLCanvasElement,
) {
  const models: Models = await (await fetch("./models.json")).json();
  const panel = document.createElement("aside");
  panel.id = "health";
  panel.hidden = true;
  document.body.append(panel);
  panel.innerHTML =
    '<small>SYNTHETIC TELEMETRY</small><select aria-label="Machine"></select><button id="injectWear">Inject degradation</button> <button id="service">Maintenance</button><output></output>';

  const menu = panel.querySelector("select")!,
    out = panel.querySelector("output")!,
    inject = panel.querySelectorAll("button")[0],
    service = panel.querySelectorAll("button")[1];
  const toggle = document.getElementById("intel")!;
  let enabled = false,
    down = 0;
  let savedSelection = -1;
  const states = machines.map((sample, i) => {
    const target = plant.getObjectByName(sample.machineId)!;
    menu.add(new Option(sample.machineId, String(i)));
    const box = new T.BoxHelper(target, 0xffaa00);
    box.material.depthTest = false;
    box.material.transparent = true;
    box.renderOrder = 100;
    box.visible = false;
    plant.add(box);
    return {
      target,
      box,
      sample,
      age: 0,
      repair: 0,
      services: 0,
      history: [] as number[][],
      clock: 0,
    };
  });
  menu.selectedIndex = Math.max(
    0,
    machines.findIndex((m) => m.machineId === "BIW 0"),
  );
  const current = () => states[menu.selectedIndex];
  toggle.onclick = () => {
    enabled = !enabled;
    document.getElementById("tools")!.hidden = true;
    toggle.setAttribute("aria-pressed", String(enabled));
  };
  inject.onclick = () => {
    current().age = 0.01;
  };
  service.onclick = () => {
    current().repair = 3;
  };
  const ray = new T.Raycaster();
  canvas.addEventListener("click", (e) => {
    if (!enabled || !plant.visible) return;
    ray.setFromCamera(
      new T.Vector2(
        (2 * e.clientX) / innerWidth - 1,
        1 - (2 * e.clientY) / innerHeight,
      ),
      camera,
    );
    let node: T.Object3D | null = ray.intersectObjects(
      states.map((s) => s.target),
    )[0]?.object;
    while (node) {
      const i = states.findIndex((s) => s.target === node);
      if (i >= 0) {
        menu.selectedIndex = i;
        break;
      }
      node = node.parent;
    }
  });
  const percent = (x: number) => (100 * x).toFixed(1) + "%";
  return {
    states,
    get servicing() {
      return states.some((s) => s.repair > 0);
    },
    get moving() {
      return states.some((s) => s.repair || (s.age && s.age < 8));
    },
    update(dt: number, reel: number) {
      const demo = reel >= 34 && reel < 38;
      panel.hidden =
        reel >= 0
          ? !demo
          : !enabled ||
            !document.getElementById("tools")!.hidden ||
            document.querySelector("main")!.hidden ||
            cycle.phase === "held";
      panel.classList.toggle("demo", demo);
      if (reel < 0)
        down += Math.min(dt, Math.max(...states.map((s) => s.repair)));
      if (demo && savedSelection === -1) savedSelection = menu.selectedIndex;
      else if (!demo && savedSelection !== -1) {
        menu.selectedIndex = savedSelection;
        savedSelection = -1;
      }
      const selection = demo
        ? states.find((s) => s.sample.machineId === "BIW 0")!
        : current();
      if (demo) menu.value = String(states.indexOf(selection));
      for (const [i, state] of states.entries()) {
        const { sample: m, box, target, history } = state;
        const selected = selection === state;
        if (reel < 0) {
          if (state.repair) {
            state.repair = Math.max(0, state.repair - dt);
            if (!state.repair) {
              state.age = 0;
              state.services++;
              history.length = 0;
            }
          } else if (state.age) state.age = Math.min(8, state.age + dt);
        }
        const age =
          reel < 0 ? state.age : demo && selected ? (reel - 34) * 2.7 : 0;
        const wear =
          Math.min(1.5, age * 0.2) *
          (demo ? 1 : state.repair ? state.repair / 3 : 1);
        const velocity = Math.min(2, Math.hypot(...m.jointVelocity));
        const load = 0.36 + 0.38 * m.utilization + 0.1 * velocity;
        const temp = 43 + 14 * load + 28 * wear,
          vib = 0.55 + load + 0.13 * velocity + 4.6 * wear,
          currentA = 5 + 10 * load + 5 * wear;
        if (reel < 0) {
          state.clock += dt;
          if (state.clock >= 0.5 || !history.length) {
            state.clock %= 0.5;
            history.push([temp, vib]);
            if (history.length > 36) history.shift();
          }
        }
        const trail = demo
          ? Array.from({ length: 36 }, (_, i) => {
              const w = Math.min(1.5, Math.max(0, age - (35 - i) * 0.5) * 0.2);
              return [43 + 14 * load + 28 * w, 0.55 + load + 4.6 * w];
            })
          : history;
        const past = trail.at(-6) ?? trail[0] ?? [temp, vib];
        const x = [
          temp,
          vib,
          currentA,
          velocity,
          2800 + 200 * i + m.simulationTime / 3600,
          m.cycleDuration,
          load,
          m.simulationTime * (1 - m.utilization),
          4 + state.services,
          temp - past[0],
          vib - past[1],
        ];
        const { risk, anomaly } = predict(models, x);
        const alarm = anomaly >= models.cuts.anomaly,
          high = risk >= models.cuts.risk;
        Object.assign(m, {
          synthetic: {
            temperature: temp,
            vibration: vib,
            current: currentA,
            risk,
            anomaly,
            alarm,
          },
        });
        box.visible = !panel.hidden && (selected || alarm || high);
        if (box.visible) {
          box.material.color.set(high ? 0xff4935 : alarm ? 0xf5b400 : 0x84cfc5);
          target.updateWorldMatrix(true, true);
          box.update();
        }
        if (!selected || panel.hidden) continue;
        inject.disabled = !!state.age;
        service.disabled = !state.age || !!state.repair;
        const count = (name: string) =>
          cycle.events.filter((e) => e.eventType === name).length;
        const units = count("VEHICLE_EXITED"),
          defects = count("DEFECT_DETECTED"),
          elapsed =
            (cycle.events.find((e) => e.eventType === "VEHICLE_EXITED")
              ?.simulationTime ?? m.simulationTime) + down;
        const curves = ["#d5d9df", "#f5b400"]
          .map(
            (color, j) =>
              '<polyline stroke="' +
              color +
              '" fill="none" points="' +
              trail
                .map((v, k) =>
                  [k * 6, 52 - (j ? v[j] * 6 : (v[j] - 39) * 0.95)].join(","),
                )
                .join(" ") +
              '"/>',
          )
          .join("");
        out.innerHTML =
          "<strong>" +
          (state.repair
            ? "Servicing"
            : alarm
              ? "Anomaly detected"
              : high
                ? "Risk elevated"
                : "Monitoring") +
          "</strong> &middot; " +
          m.operatingState +
          " " +
          m.operationId +
          "<p>Temperature " +
          temp.toFixed(1) +
          " &deg;C<br>Vibration " +
          vib.toFixed(2) +
          " mm/s<br>Motor current " +
          currentA.toFixed(1) +
          ' A</p><svg viewBox="0 0 210 54">' +
          curves +
          "</svg>Temperature / vibration history<p>Anomaly " +
          anomaly.toFixed(3) +
          "<br>Failure risk within " +
          models.horizon +
          " min &nbsp; " +
          percent(risk) +
          "</p>" +
          (alarm || high
            ? "Review " +
              [
                vib > 2 ? "vibration" : "",
                temp > 60 ? "temperature" : "",
                currentA > 16 ? "current" : "",
              ]
                .filter(Boolean)
                .join(" and ") +
              ". Inspect drive and bearings."
            : "Continue monitoring.") +
          "<hr>Throughput " +
          (elapsed ? ((units * 3600) / elapsed).toFixed(1) : "0") +
          " units/h<br>Cycle " +
          (units ? elapsed.toFixed(1) + " s" : "pending") +
          " &middot; Defects " +
          (units || defects
            ? percent(defects / Math.max(units, defects))
            : "pending") +
          "<br>Utilization " +
          percent(
            (m.utilization * m.simulationTime) /
              Math.max(0.01, m.simulationTime + down),
          ) +
          " &middot; Downtime " +
          down.toFixed(1) +
          " s";
      }
    },
  };
}
