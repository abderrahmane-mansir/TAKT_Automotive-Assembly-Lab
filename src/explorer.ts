import { photography } from "./cyclorama";
import { lighting } from "./vehicle";
import * as T from "three";
import { colors, type Car } from "./vehicle";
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
<div id="inspectTitle"><small>Vehicle Explorer</small><button id="leave">Exit  ×</button></div>
<select id="studioView" aria-label="Studio view"><option>Front three-quarter</option><option>Interior</option><option>Engine compartment</option><option>Wheel and brakes</option><option>Exploded view</option><option>Rear three-quarter</option><option>Side profile</option><option>Front fascia</option><option>Driver</option><option>Front passenger</option><option>Rear seats</option><option>Underbody</option><option>Isolated engine</option></select>
<select id="milestone" aria-label="Manufacturing history"><option>01 / Floor structure</option><option>02 / Body in white</option><option>03 / Protective coating</option><option>04 / Painted shell</option><option>05 / Interior assembly</option><option>06 / Powertrain</option><option>07 / Final assembly</option><option selected>08 / Completed vehicle</option></select>
<div id="finishes" role="group" aria-label="Paint finish"></div><small id="paintName"></small>
<div class="pair"><button id="turn">Turntable</button><button id="lamps">Headlights</button></div>
<div class="pair"><button id="signal">Indicators</button><button id="stoplights">Brake lights</button><button id="dome">Cabin</button></div>
<label>Explode<input type="range" min="0" max="100" value="0" id="explode"></label>
<select aria-label="Select component" id="part"></select>
<output id="identity"></output><div id="spec"></div><button id="structure">View bare shell</button>
<div id="actions"></div>
<div class="pair"><button id="openAll">Open doors</button><button id="closeAll">Close all</button></div>
<div class="pair"><button id="bonnet">Hood</button><button id="boot">Tailgate</button></div>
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
  renderer: T.WebGLRenderer,
) {
  const canvas = renderer.domElement;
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

  const booth = photography(scene, renderer, root);
  const cabin = new T.PointLight(0xffdfb4, 0, 2);
  cabin.position.set(-0.16, 1.33, 0);
  root.add(cabin);
  let turning = false,
    blink = false,
    elapsed = 0;
  const seats = new Map<string, number>();
  const history = $<HTMLSelectElement>("#milestone");
  const preset = $<HTMLSelectElement>("#studioView");
  $("#turn").onclick = () => {
    $("#turn").setAttribute("aria-pressed", String((turning = !turning)));
  };

  function toggle(id: string, change: (on: boolean) => void) {
    const button = $("#" + id);
    button.onclick = () => {
      const on = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(on));
      change(on);
    };
  }
  toggle("lamps", (v) => (lighting.beam.emissiveIntensity = v ? 6 : 0.09));
  toggle("signal", (v) => {
    blink = v;
    lighting.turn.emissiveIntensity = v ? 4 : 0;
  });
  toggle(
    "stoplights",
    (v) => (lighting.brake.emissiveIntensity = v ? 4 : 0.24),
  );
  toggle("dome", (v) => (cabin.intensity = v ? 0.48 : 0));
  let finish = "Midnight";
  function paint() {
    const n = history.selectedIndex;
    car.paint.color.set(
      n <= 1
        ? 0xbcc4cd
        : n === 2
          ? 0x687381
          : colors[finish as keyof typeof colors],
    );
    car.paint.roughness = n < 4 ? 0.52 : 0.26;
    car.paint.clearcoat = n < 3 ? 0 : 0.95;
    $("#paintName").textContent =
      n < 3
        ? history.value
        : $('#finishes button[title^="' + finish + '"]')?.title || finish;
    for (const b of document.querySelectorAll<HTMLButtonElement>(
      "#finishes button",
    ))
      b.setAttribute("aria-pressed", String(b.title.startsWith(finish)));
  }
  for (const [i, [name, value]] of Object.entries(colors).entries()) {
    const b = document.createElement("button");
    b.title = [
      "Silver / Metallic",
      "Midnight Blue",
      "Pearl White",
      "Graphite Black",
      "Deep Burgundy",
      "Industrial Titanium",
    ][i];
    b.setAttribute("aria-label", b.title);
    b.style.setProperty("--swatch", "#" + new T.Color(value).getHexString());
    b.onclick = () => {
      highlight(false);
      finish = name;
      paint();
    };
    $("#finishes").append(b);
  }
  function stage(n: number) {
    if (held) return;
    history.selectedIndex = n;
    const shell = n < 4;
    if (bare !== shell) structure(shell);
    highlight(false);
    for (const child of root.children) child.visible = child !== car.skid;
    for (const part of parts.values()) part.node.visible = true;
    car.trim.visible = n >= 4;
    car.mechanical.visible = n >= 5;
    parts.get("SHIFT")!.node.visible = n >= 5;
    car.glass.frontGlass.visible = car.glass.rearGlass.visible = n >= 6;
    for (const w of car.wheels) {
      w.suspension.visible = n >= 5;
      w.tire.visible = n >= 6;
    }
    for (const d of car.doors) d.node.visible = n !== 4 && n !== 5;
    for (const k of ["BF", "BR"]) parts.get(k)!.node.visible = n >= 6;
    if (n === 0 || preset.selectedIndex === 12)
      for (const child of root.children)
        child.visible =
          child === (n === 0 ? parts.get("PAN")!.node : car.mechanical);
    parts.get("EX")!.node.visible = preset.selectedIndex !== 12;
    paint();
  }
  history.onchange = () => {
    if (held) return;
    const n = history.selectedIndex;
    preset.selectedIndex = 0;
    preset.dispatchEvent(new Event("change"));
    stage(n);
  };
  preset.onchange = () => {
    if (held) return;
    const n = preset.selectedIndex;
    turning = false;
    $("#turn").setAttribute("aria-pressed", "false");
    root.rotation.y = 0;
    stage(7);
    seats.clear();
    vehicle = new VehicleEntity(root.name, "Connected");
    phases.fill(3);
    spin.fill(0);
    $("#closeAll").click();
    if (n === 1 || n === 10) $("#openAll").click();
    booth.underbody(n === 11);
    hood = n === 2 ? 1 : 0;
    detail = n > 0 && n < 4;
    explosion = n === 4 ? 0.85 : 0;
    $<HTMLInputElement>("#explode").value = String(explosion * 100);
    offset.fill(0);
    if (n === 3) offset[1] = 1;
    pose();
    choose(
      [
        "FR",
        "SFR",
        "ICE",
        "AXFR",
        "FR",
        "TG",
        "FR",
        "BF",
        "IP",
        "IP",
        "SRR",
        "PAN",
        "ICE",
      ][n],
    );
    highlight(false);
    frame();
  };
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

  const pointer = document.createElement("div");
  pointer.id = "leader";
  pointer.hidden = true;
  document.body.append(pointer);
  const mark = V();
  const outline = new T.Box3();
  function showLeader() {
    pointer.hidden = !active || !explosion || !restore.size;
    if (pointer.hidden) return;
    const node = parts.get(key)!.node;
    node.updateWorldMatrix(true, true);
    outline.setFromObject(node).getCenter(mark);
    cam.updateMatrixWorld();
    mark.project(cam);
    pointer.hidden =
      Math.abs(mark.x) > 0.9 || Math.abs(mark.y) > 0.86 || Math.abs(mark.z) > 1;
    pointer.style.left = 50 + 50 * mark.x + "%";
    pointer.style.top = 50 - 50 * mark.y + "%";
    pointer.classList.toggle("left", mark.x > 0.07);
    pointer.textContent = parts.get(key)!.name;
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
    const views = [
      [5.2, 2.05, 4.8, 0, 0.86, 0, 32],
      [0.02, 1.38, 1.41, 0.28, 0.925, -0.29, 53],
      [3.11, 2.33, 0.95, 1.5, 0.89, 0, 41],
      [2.03, 0.88, 2.38, 1.315, 0.454, 0.88, 35],
      [7.8, 4.79, 7.65, 0, 1.35, 0, 38],
      [-5.1, 2.05, 4.95, 0, 0.83, 0, 31],
      [0, 1.15, 7.48, 0, 0.85, 0, 30],
      [4.09, 1.12, 0, 1.99, 0.687, 0, 43],
      [0.006, 1.234, -0.37, 0.75, 0.94, -0.16, 57],
      [0.008, 1.226, 0.362, 0.75, 0.938, 0.15, 57],
      [-0.59, 1.24, 1.24, -0.61, 0.866, -0.215, 51],
      [1.59, -4.4, 1.44, 0, 0.2, 0, 47],
      [3.47, 1.63, 1.24, 1.49, 0.59, 0, 37],
    ];
    const n = preset.selectedIndex;
    if (n >= 0) {
      const [ex, ey, ez, x, y, z, fov] = views[n];
      aim.set(x, y, z);
      eye.set(ex, ey, ez).sub(aim);
      cam.fov = fov;
      cam.updateProjectionMatrix();
    } else if (detail) {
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
    if (n === 8 || n === 9) {
      eye.add(aim);
      flying = true;
      return;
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
    for (const [id, offset] of seats) parts.get(id)!.node.position.x += offset;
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
          : key === "SHIFT" && history.selectedIndex < 5
            ? "Awaiting transmission"
          : bare
            ? "Body in white"
            : "Installed";
    const description = door
      ? "Side access / stamped steel / closures / glass and latch"
      : /^(W|AX)/.test(key)
        ? "Road contact and braking / alloy and rubber / wheel fit / suspension"
        : /^S(F|R)/.test(key)
          ? "Occupant support / fabric and steel / trim / floor rails"
          : key === "EX"
            ? "Exhaust and shielding / steel / marriage / chassis"
            : key === "GB"
              ? "Torque conversion / cast alloy / marriage / engine"
              : key === "ICE"
                ? "Drive torque / cast alloy / marriage / front axle"
                : key === "SHIFT" ? "Gear selection / leather and steel / powertrain / transmission" : key === "IP" || key === "CON"
                  ? "Driver controls / polymer / trim / steering column"
                  : /glass|windscreen|windshield/i.test(parts.get(key)!.name)
                    ? "Visibility / safety glass / glazing / seals"
                    : key === "HD"
                      ? "Engine access / coated steel / closures / engine and fenders"
                      : key === "TG"
                        ? "Cargo access / coated steel / closures / rear glass"
                        : key === "PAN"
                          ? "Cabin support / steel / framing / seat rails"
                          : "Body protection / coated metal / body shop / adjacent panels";
    const inspection =
      cycle.phase === "held" || cycle.phase === "repair"
        ? "On hold"
        : cycle.events.some((e) => e.eventType === "INSPECTION_COMPLETED")
          ? "Line passed"
          : "Pending";
    $("#spec").replaceChildren(
      ...[...description.split(" / "), inspection].map((v, i) => {
        const row = document.createElement("div");
        row.textContent =
          ["Purpose", "Material", "Station", "Related", "Inspection"][i] +
          "  /  " +
          v;
        return row;
      }),
    );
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
  $("#structure").onclick = () => {
    history.selectedIndex = bare ? 7 : 1;
    history.dispatchEvent(new Event("change"));
  };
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
    } else if (/^S[FR][LR]$/.test(key)) {
      actions.innerHTML = range(
        "Seat travel",
        "travel",
        ((seats.get(key) ?? 0) + 0.05) / 0.1,
      );
      slide("travel", (v) => seats.set(key, 0.1 * v - 0.05));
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
    preset.selectedIndex = -1;
    frame();
  };
  $("#homeCar").onclick = () => {
    detail = false;
    if (preset.selectedIndex === 12) stage(7);
    preset.selectedIndex = 0;
    booth.underbody(false);
    stage(history.selectedIndex);
    frame();
  };
  slide("explode", (v) => {
    preset.selectedIndex = -1;
    explosion = v;
    detail = false;
    frame();
  });
  function enter(film = false) {
    if (active || (main.hidden && !film)) return;
    d.controls.minDistance = 0.23;
    d.controls.maxPolarAngle = Math.PI - 0.08;
    mode = d.mode;
    playing = cycle.running;
    active = true;
    cycle.running = false;
    main.hidden = true;
    ui.hidden = film;
    document.body.classList.add("inspecting");
    before.eye.copy(cam.position);
    before.aim.copy(d.controls.target);
    before.fov = cam.fov;
    car.paint.color.set(
      colors[$<HTMLSelectElement>("#paint").value as keyof typeof colors],
    );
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
    booth.open();
    finish = $<HTMLSelectElement>("#paint").value;
    stage(7);
    cam.fov = 37;
    cam.updateProjectionMatrix();
    detail = false;
    pose();
    choose("FR");
    highlight(false);
    frame();
  }
  function leave() {
    if (!active) return;
    d.controls.minDistance = 1.25;
    d.controls.maxPolarAngle = 1.49;
    turning = blink = false;
    seats.clear();
    cabin.intensity = 0;
    lighting.beam.emissiveIntensity = 0.09;
    lighting.brake.emissiveIntensity = 0.24;
    lighting.turn.emissiveIntensity = 0;
    booth.underbody(false);
    for (const b of ui.querySelectorAll("button[aria-pressed]"))
      b.setAttribute("aria-pressed", "false");

    root.rotation.y = 0;
    preset.selectedIndex = 0;
    $("#turn").setAttribute("aria-pressed", "false");
    held = undefined;
    stage(7);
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
    pointer.hidden = true;
    flying = false;
    host.add(root);
    car.skid.visible = true;
    plant.visible = true;
    booth.close();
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
  $("#explore").onclick = () => enter();
  window.addEventListener(
    "keydown",
    (e) => {
      if (!$("#film").hidden) return;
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
      return blink || turning || flying || !!held;
    },
    get vehicle() {
      return vehicle;
    },
    car,
    enter,
    leave,
    update(dt: number) {
      elapsed += dt;
      if (blink)
        lighting.turn.emissiveIntensity = elapsed % 0.82 < 0.41 ? 5 : 0;
      if (turning) root.rotation.y += dt * 0.23;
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
      showLeader();
    },
    dispose() {
      booth.dispose();
      glow.forEach((m) => m.dispose());
    },
  };
}
