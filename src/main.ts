import { surfaces, disposeSurfaces } from "./surfaces";
import { signals } from "./signals";
import { serviceBay } from "./services";
import { grade } from "./grade";
import { uniform, disposeAssets } from "./assets";
import { production } from "./production";
import { compose, cutAt, liveView } from "./film";
import { shop } from "./shop";
import { vehicle } from "./vehicle";
import { warehouse } from "./factory";
import { group } from "./parts";
import { explorer } from "./explorer";
import { studio } from "./studio";
import { intelligence } from "./intelligence";
import { Cycle, ease } from "./simulation";
import { quality, mapFinishes } from "./parts";
import { Director } from "./director";
import { $, interfaceFor } from "./ui";

async function stage(n: number, title: string) {
  $("#stage").textContent = title;
  $<HTMLProgressElement>("progress").value = n;
  await new Promise(requestAnimationFrame);
}
async function boot() {
  await stage(0, "Preparing renderer…");
  if (!document.createElement("canvas").getContext("webgl2"))
    throw new Error(
      "WebGL 2 is unavailable. Enable hardware acceleration and reopen in a WebGL 2 browser.",
    );
  await stage(1, "Loading materials…");
  const { scene, renderer, camera, dispose, sun } = await studio();
  await Promise.all([
    uniform(quality < 2),
    surfaces(
      renderer,
      (n) => {
        $("#stage").textContent =
          "Finishing surfaces " + Math.round(n * 100) + "%";
      },
      quality === 0,
    ),
  ]);
  mapFinishes();
  const post =
    quality === 2 && renderer.extensions.has("EXT_color_buffer_float")
      ? grade(renderer, camera)
      : null;
  const params = new URLSearchParams(location.search);
  const dev = import.meta.env.DEV;
  const cycle = new Cycle(),
    director = new Director(camera, renderer.domElement);
  await stage(2, "Assembling machinery…");
  if (params.has("department")) {
    const url = new URL(location.href);
    url.searchParams.delete("department");
    history.replaceState(null, "", url);
  }
  cycle.structural = director.structural = true;
  const plant = group(scene),
    hall = warehouse(plant, undefined, true);
  const structure = group(plant);
  serviceBay(hall.root, 0, -9.35);
  const cell = shop(structure, dev && params.has("debug"));
  director.mode = "Tour";
  await stage(3, "Preparing vehicle…");
  const reference = group(plant);
  reference.visible = false;
  const cars = { terminal: vehicle(reference) };
  cars.terminal.root.name = "TAKT-V00001";
  cars.terminal.paint.color.set(0x12283f);
  const line = production(plant, cell, cars.terminal);
  const telemetry = signals(plant, cycle);
  Object.assign(window, { taktMachines: telemetry.machines });
  const fine: import("three").Object3D[] = [];
  plant.traverse((o) => {
    if (o.userData.fine) fine.push(o);
  });
  renderer.localClippingEnabled = true;

  await stage(4, "Initializing simulation…");
  const ui = interfaceFor(cycle, director, renderer.domElement);
  const bench = explorer(
    scene,
    plant,
    cars.terminal,
    cycle,
    director,
    renderer,
  );
  const intel = await intelligence(
    plant,
    telemetry.machines,
    cycle,
    camera,
    renderer.domElement,
  );
  let roof = false;
  $("#roof").onclick = () => {
    roof = !roof;
    $("#roof").textContent = roof ? "Cut away roof" : "Show roof";
    director.focus(0);
    $("#tools").hidden = true;
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    cycle.seek(59);
    director.focus(innerWidth < 650 ? 1 : 0);
  }
  const monitor = $("body > pre");
  monitor.hidden = !params.has("perf");
  const record = params.has("record"),
    film = $("#film");
  const repeat = $<HTMLInputElement>("#repeat");
  cycle.repeat = repeat.checked = params.has("loop") && !record;
  repeat.onchange = () => {
    cycle.repeat = repeat.checked;
  };
  if (cycle.repeat) {
    director.mode = "Tour";
    cycle.time = 0;
    cycle.running = true;
  }
  let reel = -1;
  const present = $<HTMLInputElement>("#presentation");
  present.checked =
    record ||
    params.has("presentation") ||
    localStorage.getItem("presentation") === "on";
  present.onchange = () => {
    localStorage.setItem("presentation", present.checked ? "on" : "off");
    cap = resolutionLimit();
    ratio = cap;
    resize();
  };
  function resolutionLimit() {
    if (record) return 1;
    if (present.checked) return devicePixelRatio;
    return Math.min(devicePixelRatio, quality === 2 ? 2 : 1.25);
  }
  let cap = resolutionLimit();
  let ratio = cap,
    last = 0,
    frames = 0,
    start = 0,
    dirty = true;
  function resize() {
    const w = record ? 1920 : innerWidth,
      h = record ? 1080 : innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(w, h, ratio);
    renderer.domElement.style.width = "100vw";
    renderer.domElement.style.height = "100vh";
    dirty = true;
  }
  resize();
  window.onresize = resize;
  director.controls.addEventListener("change", () => (dirty = true));
  for (const event of ["click", "input", "keydown", "pointerdown"])
    window.addEventListener(event, () => (dirty = true));
  let raf = 0;

  const main = $("main");
  function show(active: boolean) {
    if (bench.active && reel >= 0) bench.leave();
    if (bench.active || cycle.locked) return;
    reel = active ? 0 : -1;
    film.hidden = !active;
    main.hidden = active;
    director.controls.enabled = !active;
    cycle.loop = 0;
    cycle.running = false;
    dirty = true;
    if (active) director.mode = "Tour";
    else director.mode = "Follow";
    $("#tools").hidden = true;
  }
  $("#videoPlayer").onclick = () => location.assign("./video.html");
  $("#show").onclick = () => show(true);
  window.addEventListener(
    "keydown",
    (ev) => {
      if (ev.key.toLowerCase() === "s" && !ev.ctrlKey && !ev.metaKey) {
        ev.preventDefault();
        show(reel < 0);
        return;
      }
      if (reel >= 0) {
        ev.stopImmediatePropagation();
        if (ev.key === "Escape") show(false);
        if (ev.key.toLowerCase() === "f") $("#full").click();
      }
    },
    true,
  );
  film.onclick = () => show(false);
  if (params.has("showcase") || record) show(true);
  function draw(now: number, fixed?: number) {
    if (document.hidden && !record) return;
    if (!record && fixed === undefined) raf = requestAnimationFrame(draw);
    const playing = cycle.running || (reel >= 0 && reel < 45) || bench.moving;
    if (!playing) start = frames = 0;
    const dt = last ? Math.max(0, Math.min(0.25, (now - last) / 1000)) : 0;
    last = now;
    if (
      !dirty &&
      !cycle.running &&
      director.mode !== "Follow" &&
      !bench.moving &&
      (bench.active || !intel.moving) &&
      (reel < 0 || reel >= 45) &&
      fixed === undefined
    )
      return;
    dirty = false;
    if (reel >= 0) {
      reel =
        fixed ?? (cycle.repeat ? (reel + dt) % 45 : Math.min(45, reel + dt));
      film.classList.toggle("credits", reel >= 43);
      if (reel < 38 && bench.active) {
        bench.leave();
        main.hidden = true;
        director.controls.enabled = false;
      }
      if (reel >= 38) {
        if (!bench.active) bench.enter(true);
        cycle.time = cutAt(reel).time;
        intel.update(0, reel);
      }
    }
    if (bench.active) {
      bench.update(dt);
      if (reel >= 38) {
        const u = ease(reel, 38, 43);
        director.controls.target.set(0, 0.83, 0);
        camera.position
          .set(5.68 - 2.68 * u, 1.4 - 0.84 * u, 3.69 + 2.8 * u)
          .multiplyScalar(Math.max(1, 1.49 / camera.aspect))
          .add(director.controls.target);
        camera.fov = 29;
        camera.lookAt(director.controls.target);
        camera.updateProjectionMatrix();
      }
    } else {
      if (reel >= 0) {
        const cut = cutAt(reel);
        director.station = cut.view === 0 ? 0 : 4;
        cycle.time = cut.time;

        compose(director, cycle.time, cut.view, cut.u);
      } else {
        if (!intel.servicing) cycle.advance(dt);
        if (
          cycle.time > 96 &&
          director.mode !== "Orbit" &&
          (director.mode !== "Focus" || director.station !== 0)
        ) {
          director.station = 4;
          compose(
            director,
            cycle.time,
            director.mode === "Follow" ? 10 : liveView(cycle.time),
            0,
          );
        } else director.frame(cycle.time);
        ui.update();
      }
      {
        line.update(cycle.time, ui.color());
        structure.visible = director.target.x < 25 || director.mode === "Orbit";

        line.hall.visible =
          director.target.x > 5 ||
          director.mode === "Orbit" ||
          director.station === 0;
        hall.root.visible = structure.visible;
        line.nearWall.visible = camera.position.z < 7.9;
      }
      telemetry.update();
      intel.update(dt, reel);
      sun.position.x = 5 + director.controls.target.x;
      sun.target.position.x = director.controls.target.x;

      const detail =
        camera.position.distanceToSquared(director.controls.target) <
        (quality === 2 ? 484 : 196);
      for (const part of fine) part.visible = detail;
      hall.update(
        camera,
        roof && director.station === 0 && director.mode !== "Tour",
      );
    }
    // Maintain depth precision over the thin floor markings in distant views.
    const near = Math.max(
      0.045,
      camera.position.distanceTo(director.controls.target) * 0.028,
    );
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    // Bound fill cost immediately on high-DPI displays. Always restore full
    // resolution for inspection, presentation and offline renders.
    const adaptive = playing && !record && !present.checked;
    const pixels = [1000000, 1650000, 3400000][quality];
    const ceiling = adaptive
      ? Math.min(cap, Math.sqrt(pixels / (innerWidth * innerHeight)))
      : cap;
    if (ratio > ceiling || (!adaptive && ratio !== cap)) {
      ratio = ceiling;
      resize();
    }
    if (post) post.draw(scene);
    else renderer.render(scene, camera);
    if (!start) start = now;
    frames++;
    if (now - start > 640 && frames >= 4) {
      const ms = (now - start) / Math.max(1, frames - 1),
        { render, memory } = renderer.info;
      if (!monitor.hidden)
        monitor.textContent = [
          (1000 / ms).toFixed(1) + " FPS  " + ms.toFixed(1) + " ms",
          render.calls + " draws  " + render.triangles + " triangles",
          memory.geometries + " geometries  " + memory.textures + " textures",
          ["Performance", "Balanced", "Ultra"][quality] +
            "  DPR " +
            ratio.toFixed(2),
        ].join("\n");
      if (adaptive && (ms > 32 || ms < 19)) {
        const floor = Math.min(ceiling, quality === 2 ? 0.88 : 0.6);
        const next = Math.min(
          ceiling,
          Math.max(
            floor,
            ms > 32 ? ratio * Math.max(0.65, Math.sqrt(26 / ms)) : ratio + 0.06,
          ),
        );
        if (Math.abs(next - ratio) > 0.01) {
          ratio = next;
          resize();
        }
      }
      start = now;
      frames = 1;
    }
  }
  document.onvisibilitychange = () => {
    cancelAnimationFrame(raf);
    last = start = frames = 0;
    dirty = true;
    if (!record && !document.hidden) raf = requestAnimationFrame(draw);
  };
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      cancelAnimationFrame(raf);
      post?.dispose();
      disposeAssets();
      disposeSurfaces();
      bench.dispose();
      director.controls.dispose();
      dispose();
    }
  });
  if (dev)
    Object.assign(window, {
      lab: {
        cycle,
        director,
        renderer,
        scene,
        intel,
        bench,
        hall,
        cars,
        cell,
        line,
        refresh: () => (dirty = true),
      },
    });
  if (record || dev)
    Object.assign(window, {
      renderFrame: (i: number) => {
        draw(performance.now(), i / 30);
        return cycle.time;
      },
    });
  draw(performance.now());
  last = 0;
  $<HTMLProgressElement>("progress").value = 5;
  $("#loading").style.opacity = "0";
  $("#loading").style.pointerEvents = "none";
  document.body.dataset.ready = "true";
}
boot().catch((e) => {
  console.error(e);
  $("#stage").textContent = e.message + " Please reload to retry.";
  $("progress").hidden = true;
});
