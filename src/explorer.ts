import * as T from "three";
import { type Car } from "./vehicle";
import {
  DoorState,
  VehicleEntity,
  positions,
  doorStages,
  type DoorStage,
} from "./manufacturing";
import { V, group, box, mesh, steel, ink } from "./parts";
import { type Director } from "./director";
import { type Cycle } from "./simulation";
import { $ } from "./ui";
const form = `
<div id="inspectTitle"><small>Component explorer</small><button id="leave">Exit  ×</button></div>
<select aria-label="Select component" id="part"></select>
<output id="identity"></output><button id="structure">View bare shell</button>
<div id="actions"></div>
<div class="pair"><button id="openAll">Open doors</button><button id="closeAll">Close all</button></div>
<div class="pair"><button id="bonnet">Hood</button><button id="boot">Tailgate</button></div>
<label>Explode<input type="range" min="0" max="100" value="0" id="explode"></label>
<div class="pair"><button id="focusPart">Detail view</button><button id="homeCar">Whole car</button></div>`;
const range = (name: string, id: string, value: number) =>
  "<label>" +
  name +
  '<input type="range" id="' +
  id +
  '" min="0" max="100" value="' +
  Math.round(value * 100) +
  '"></label>';
export function explorer(
  scene: T.Scene,
  plant: T.Group,
  car: Car,
  cycle: Cycle,
  d: Director,
  canvas: HTMLCanvasElement,
) {
  const ui = document.createElement("aside");
  ui.id = "bench";
  ui.hidden = true;
  ui.innerHTML = form;
  document.body.append(ui);
  const select = $<HTMLSelectElement>("#part"),
    actions = $("#actions"),
    main = $("main"),
    cam = d.camera;
  const root = car.root,
    parts = car.registry.parts,
    host = root.parent!;
  let active = false,
    playing = false,
    vehicle = new VehicleEntity("", "Connected"),
    key = "FR",
    explosion = 0,
    hood = 0,
    hatch = 0,
    detail = false;
  let bare = false;
  const savedPaint = car.paint.color.clone();
  const spin = [0, 0, 0, 0],
    offset = [0, 0, 0, 0];
  let held: { door: DoorState; direction: number; end: DoorStage } | undefined;
  const restore = new Map<T.Mesh, T.Material>();
  const glow = new Map<T.Material, T.Material>();
  const wheelPhases = [
    "Transport",
    "Aligned",
    "Installed",
    "Fastened",
    "Inspected",
  ];
  const phases = [3, 3, 3, 3];
  let mode = d.mode;
  const before = { eye: V(), aim: V(), fov: 36 };
  const backdrop = group(scene);
  backdrop.visible = false;
  const deck = mesh(
    backdrop,
    new T.CylinderGeometry(3.96, 4, 0.084, 96),
    new T.MeshStandardMaterial({
      color: 0x242a31,
      metalness: 0.2,
      roughness: 0.84,
    }),
    0,
    0.043,
  );
  deck.receiveShadow = true;
  for (const r of [3.41, 3.48])
    mesh(
      backdrop,
      new T.TorusGeometry(r, 0.006, 4, 96),
      steel,
      0,
      0.089,
    ).rotation.x = Math.PI / 2;
  for (const [value, part] of parts) select.add(new Option(part.name, value));
  const closer = (el: T.Object3D | null): string | undefined =>
    el ? el.userData.key || closer(el.parent) : undefined;
  function highlight(selected: boolean) {
    restore.forEach((mat, m) => (m.material = mat));
    restore.clear();
    if (!selected) return;
    parts.get(key)!.node.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        !(o.material instanceof T.MeshStandardMaterial)
      )
        return;
      const source = o.material;
      if (!glow.has(source)) {
        const m = source.clone();
        m.onBeforeCompile = (shader, renderer) => {
          source.onBeforeCompile(shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            "outgoingLight += vec3(1.0,0.54,0.02)*(0.028+0.78*pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0));\n#include <opaque_fragment>",
          );
        };
        m.customProgramCacheKey = () =>
          "selected-" + source.customProgramCacheKey();
        glow.set(source, m);
      }
      restore.set(o, source);
      o.material = glow.get(source);
    });
  }
  const aim = V(),
    eye = V();
  let flying = false;
  function frame() {
    const ratio = cam.aspect,
      portrait = ratio < 1.1;
    const part = parts.get(key)!;
    const side = key.endsWith("L") ? -1 : 1;
    const wheel = /^(W|AX)/.test(key);
    const rear = key === "TG" || key === "BR";
    const engine = key === "HD" || key === "ICE";
    root.updateWorldMatrix(true, true);
    if (detail) {
      new T.Box3().setFromObject(part.node).getCenter(aim);
      if (engine) aim.set(1.52, 0.9, 0);
      if (wheel) {
        aim.copy(
          car.wheels[
            positions.findIndex((p) => key.endsWith(p))
          ].suspension.getWorldPosition(V()),
        );
        aim.z += side * 0.24;
      }
      if (rear) aim.set(-1.62, 1.07, 0);
      eye.set(
        engine ? 2.56 : rear ? -4.22 : wheel ? 1.58 : 1.49,
        engine ? 2.72 : rear ? 1.19 : wheel ? 0.53 : 1.23,
        side * (engine ? 1.84 : rear ? 1.71 : wheel ? 1.84 : 2.89),
      );
    } else {
      aim.set(0, 0.818 + 0.49 * explosion + 0.26 * hatch, 0);
      eye
        .set(3.96, 2.36, 5.853)
        .multiplyScalar(1 + explosion * 0.58 + 0.096 * hatch);
    }
    if (portrait) {
      eye.multiplyScalar(Math.max(1, 1.04 / ratio));
      aim.y -= eye.length() * 0.081;
    } else {
      eye.multiplyScalar(Math.max(1, 1.54 / ratio));
      aim.addScaledVector(
        V(eye.z, 0, -eye.x).normalize(),
        eye.length() * 0.104,
      );
    }
    eye.add(aim);
    flying = true;
  }
  function pose() {
    for (const part of parts.values())
      part.node.position
        .copy(part.home)
        .addScaledVector(
          part.direction,
          vehicle.doors.some((d) => d.detached && d.corner === part.key)
            ? 0
            : explosion,
        );
    car.doors.forEach((door, i) => door.move(vehicle.doors[i]));
    car.openHood(hood * 1.144);
    parts.get("TG")!.node.rotation.z = -hatch * 1.72;
    car.wheels.forEach((w, i) => {
      w.tire.position.z += w.s * offset[i] * 0.91;
      w.bolts.position.z = w.s * (phases[i] < 3 ? 0.075 : 0);
      w.spinning.rotation.z = spin[i] * Math.PI * 2;
      w.disc.rotation.z = spin[i] * Math.PI * 2;
    });
  }
  function status() {
    const door = vehicle.doors.find((o) => o.corner === key);
    const w = car.wheels.findIndex((o) => o.tire.name === key);
    const state = door
      ? door.serviceStand
        ? "Service stand"
        : door.stage.replace(/([a-z])([A-Z])/g, "$1 $2") +
          " · " +
          (door.latched ? "Latched" : "Released")
      : w >= 0
        ? wheelPhases[phases[w]]
        : (key === "HD" && hood) || (key === "TG" && hatch)
          ? "Open"
          : bare
            ? "Body in white"
            : "Installed";
    $("#identity").textContent =
      vehicle.id +
      "-" +
      key +
      "  /  " +
      state +
      (key === "WFR" && cycle.phase === "held" ? " · Hold" : "");
  }
  function slide(id: string, fn: (v: number) => void) {
    const input = $<HTMLInputElement>("#" + id);
    input.oninput = () => {
      fn(+input.value / 100);
      pose();
      status();
    };
  }
  function structure(value: boolean) {
    if (held) return;
    bare = value;
    resetSpread();
    if (bare) savedPaint.copy(car.paint.color);
    car.paint.color.copy(savedPaint);
    if (bare) car.paint.color.set(0xc4cad1);
    vehicle = new VehicleEntity(
      root.name,
      bare ? "TemporarilyInstalled" : "Connected",
    );
    car.mechanical.visible = car.trim.visible = !bare;
    car.glass.frontGlass.visible = car.glass.rearGlass.visible = !bare;
    for (const w of car.wheels) w.tire.visible = w.suspension.visible = !bare;
    for (const option of select.options)
      option.disabled =
        bare &&
        !["BIW", "PAN", "TG", "HD", "FL", "FR", "RL", "RR"].includes(
          option.value,
        );
    $("#structure").textContent = bare
      ? "View equipped vehicle"
      : "View bare shell";
    if (select.selectedOptions[0]?.disabled) key = "HD";
    pose();
    edit();
    frame();
  }
  $("#structure").onclick = () => structure(!bare);
  function edit() {
    select.value = key;
    highlight(true);
    status();
    actions.innerHTML = "";
    const door = vehicle.doors.find((o) => o.corner === key);
    if (door) {
      actions.innerHTML =
        '<select id="lifecycle" aria-label="Preview door manufacturing stage">' +
        doorStages
          .map(
            (s, i) =>
              '<option value="' +
              s +
              '">' +
              (i + 1) +
              " / " +
              s.replace(/([a-z])([A-Z])/g, "$1 $2") +
              "</option>",
          )
          .join("") +
        "</select>" +
        range("Hinge", "hinge", door.open) +
        range("Window", "windowLift", door.window) +
        range("Handle", "handle", door.handle) +
        '<button id="handoff">' +
        (door.detached ? "Return & attach" : "Support & detach") +
        "</button>";
      slide("hinge", (v) => (door.open = v));
      slide("windowLift", (v) => (door.window = v));
      slide("handle", (v) => (door.handle = v));
      $<HTMLInputElement>("#hinge").disabled = door.detached;
      const life = $<HTMLSelectElement>("#lifecycle");
      life.value = door.serviceStand ? "OnDoorCarrier" : door.stage;
      life.disabled = !!held || bare;
      const step = doorStages.indexOf(door.stage);
      $<HTMLInputElement>("#windowLift").disabled = step < 11;
      $<HTMLInputElement>("#handle").disabled = step < 9;
      $<HTMLInputElement>("#hinge").disabled =
        door.detached || step < 3 || !!held;
      $<HTMLButtonElement>("#handoff").disabled = step < 6 || !!held;
      life.onchange = () => {
        const end = life.value as DoorStage,
          next = new DoorState(vehicle.id, door.corner, end);
        const wasDetached = door.detached;
        door.serviceStand = false;
        resetSpread();
        door.window = door.handle = door.open = 0;
        if (next.detached !== wasDetached) {
          if (next.detached) door.stage = "Removed";
          held = { door, direction: next.detached ? 1 : -1, end };
          if (!next.detached) door.stage = "Removed";
        } else door.stage = end;
        pose();
        edit();
      };
      $("#handoff").onclick = () => {
        if (held) return;
        resetSpread();
        door.handle = 0;
        pose();
        const direction = door.detached ? -1 : 1;
        if (direction > 0 && !door.open) door.serviceStand = true;
        held = {
          door,
          direction,
          end: direction > 0 ? door.stage : "Connected",
        };
        pose();
        edit();
      };
    } else if (key === "HD" || key === "TG") {
      actions.innerHTML = range(
        "Opening",
        "hinge",
        key === "HD" ? hood : hatch,
      );
      slide("hinge", (v) => {
        if (key === "HD") hood = v;
        else hatch = v;
      });
    } else if (/^(W|AX)/.test(key)) {
      const i = positions.findIndex((p) => key.endsWith(p));
      actions.innerHTML =
        '<select id="wheelPhase" aria-label="Wheel stage preview">' +
        wheelPhases.map((s) => "<option>" + s + "</option>").join("") +
        "</select>" +
        range("Rotation", "spin", spin[i]) +
        range("Separate", "separate", offset[i]);
      const phase = $<HTMLSelectElement>("#wheelPhase");
      phase.selectedIndex = phases[i];
      phase.onchange = () => {
        phases[i] = phase.selectedIndex;
        offset[i] = [1, 0.33, 0, 0, 0][phases[i]];
        $<HTMLInputElement>("#separate").value = String(offset[i] * 100);
        pose();
        status();
      };
      slide("spin", (v) => (spin[i] = v));
      slide("separate", (v) => {
        offset[i] = v;
        phase.selectedIndex = phases[i] = v > 0.42 ? 0 : v > 0 ? 1 : 2;
      });
    }
  }
  function resetSpread() {
    explosion = 0;
    $<HTMLInputElement>("#explode").value = "0";
  }
  function choose(k: string) {
    key = k;
    edit();
    if (detail) frame();
  }
  select.onchange = () => choose(select.value);
  $("#openAll").onclick = () => {
    for (const door of vehicle.doors)
      if (!door.detached && doorStages.indexOf(door.stage) >= 3) door.open = 1;
    pose();
    edit();
  };
  $("#closeAll").onclick = () => {
    hood = hatch = 0;
    for (const door of vehicle.doors) {
      door.open = door.handle = door.window = 0;
    }
    pose();
    edit();
  };
  $("#bonnet").onclick = () => {
    hood = hood ? 0 : 1;
    pose();
    choose("HD");
  };
  $("#boot").onclick = () => {
    hatch = hatch ? 0 : 1;
    pose();
    choose("TG");
    frame();
  };
  $("#focusPart").onclick = () => {
    detail = true;
    frame();
  };
  $("#homeCar").onclick = () => {
    detail = false;
    frame();
  };
  slide("explode", (v) => {
    explosion = v;
    detail = false;
    frame();
  });
  function enter() {
    if (active) return;
    mode = d.mode;
    playing = cycle.running;
    active = true;
    cycle.running = false;
    main.hidden = true;
    ui.hidden = false;
    document.body.classList.add("inspecting");
    before.eye.copy(cam.position);
    before.aim.copy(d.controls.target);
    before.fov = cam.fov;
    vehicle = new VehicleEntity(root.name, "Connected");
    plant.visible = false;
    root.traverse((o) => {
      if (o.userData.fine) o.visible = true;
    });
    for (const w of car.wheels) root.attach(w.tire);
    scene.add(root);
    root.position.set(0, 0.088, 0);
    root.visible = true;
    car.skid.visible = false;
    backdrop.visible = true;
    cam.fov = 37;
    cam.updateProjectionMatrix();
    detail = false;
    pose();
    choose("FR");
    frame();
  }
  function leave() {
    if (!active) return;
    held = undefined;
    if (bare) structure(false);
    hood = hatch = 0;
    spin.fill(0);
    offset.fill(0);
    phases.fill(3);
    resetSpread();
    vehicle = new VehicleEntity(root.name, "Connected");
    pose();
    highlight(false);
    active = false;
    flying = false;
    host.add(root);
    car.skid.visible = true;
    plant.visible = true;
    backdrop.visible = false;
    cam.position.copy(before.eye);
    d.controls.target.copy(before.aim);
    cam.fov = before.fov;
    cam.lookAt(before.aim);
    cam.updateProjectionMatrix();
    d.mode = mode;
    cycle.running = playing;
    ui.hidden = true;
    main.hidden = false;
    document.body.classList.remove("inspecting");
  }
  $("#leave").onclick = leave;
  $("#explore").onclick = enter;
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && active) leave();
      else if (
        e.key.toLowerCase() === "e" &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !(e.target instanceof HTMLSelectElement)
      )
        active ? leave() : enter();
    },
    true,
  );
  const start = new T.Vector2(),
    ray = new T.Raycaster();
  canvas.addEventListener("pointerdown", (e) => {
    flying = false;
    start.set(e.clientX, e.clientY);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!active || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 5)
      return;
    ray.setFromCamera(
      new T.Vector2(
        (2 * e.clientX) / innerWidth - 1,
        1 - (2 * e.clientY) / innerHeight,
      ),
      cam,
    );
    for (const hit of ray.intersectObject(root)) {
      let parent: T.Object3D | null = hit.object;
      while (parent && parent.visible) parent = parent.parent;
      const k = closer(hit.object);
      if (!parent && k) {
        choose(k);
        break;
      }
    }
  });
  window.addEventListener("resize", () => {
    if (active) frame();
  });
  return {
    get active() {
      return active;
    },
    get moving() {
      return flying || !!held;
    },
    get vehicle() {
      return vehicle;
    },
    car,
    enter,
    leave,
    update(dt: number) {
      if (held) {
        const { door, direction } = held;
        if (direction > 0 && !door.detached) {
          door.open = Math.max(0, door.open - 2 * dt);
          if (!door.open) door.serviceStand = true;
          pose();
          return;
        }
        door.transfer = T.MathUtils.clamp(
          door.transfer + direction * dt * 1.28,
          0,
          1,
        );
        if (door.transfer === (direction > 0 ? 1 : 0)) {
          door.stage = held.end;
          if (direction < 0) door.serviceStand = false;
          held = undefined;
          edit();
        }
        pose();
      }
      if (flying) {
        const u = matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 1
          : 1 - Math.exp(-dt * 11);
        cam.position.lerp(eye, u);
        d.controls.target.lerp(aim, u);
        cam.lookAt(d.controls.target);
        if (cam.position.distanceTo(eye) < 0.002) {
          cam.position.copy(eye);
          d.controls.target.copy(aim);
          cam.lookAt(aim);
          flying = false;
        }
      }
    },
    dispose() {
      glow.forEach((m) => m.dispose());
    },
  };
}
