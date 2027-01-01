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
import { machinery, carriers } from "./line";
import { Cycle } from "./simulation";
import { quality } from "./parts";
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
  await uniform();
  const post =
    quality === 2 && renderer.extensions.has("EXT_color_buffer_float")
      ? grade(renderer, camera)
      : null;
  const params = new URLSearchParams(location.search);
  const dev = import.meta.env.DEV;
  const cycle = new Cycle(),
    director = new Director(camera, renderer.domElement);
  await stage(2, "Assembling machinery…");
  const structural = params.get("department") !== "assembly";
  cycle.structural = director.structural = structural;
  const plant = group(scene),
    hall = warehouse(plant, undefined, structural);
  const structure = group(plant);
  serviceBay(hall.root, 0, -9.35);
  const cell = structural ? shop(structure, dev && params.has("debug")) : null;
  const run = cell
    ? (c: Cycle) => cell.update(c.time)
    : machinery(plant, dev && params.has("debug"));
  if (structural) director.mode = "Tour";
  await stage(3, "Preparing vehicle…");
  const reference = group(plant);
  reference.visible = false;
  const cars = structural
    ? { terminal: vehicle(reference), update: () => {} }
    : carriers(plant, dev && params.has("debug"));
  if (structural) {
    cars.terminal.root.name = "TAKT-V00001";
    cars.terminal.paint.color.set(0x16487c);
  }
  const line = cell ? production(plant, cell, cars.terminal) : null;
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
    cycle.seek(structural ? 59 : 62);
    director.focus(innerWidth < 650 ? 1 : 0);
  }
  const monitor = $("body > pre");
  monitor.hidden = !params.has("perf");
  const record = structural && params.has("record"),
    film = $("#film");
  let reel = -1;
  const cap = record ? 1 : Math.min(devicePixelRatio, quality === 2 ? 2 : 1.25);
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
    if (!line) {
      if (active) location.assign("?showcase");
      return;
    }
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
      }
    },
    true,
  );
  film.onclick = () => show(false);
  if (params.has("showcase") || record) show(true);
  function draw(now: number, fixed?: number) {
    if (document.hidden && !record) return;
    if (!record && fixed === undefined) raf = requestAnimationFrame(draw);
    if (!cycle.running && reel < 0) start = frames = 0;
    const dt = last ? Math.max(0, Math.min(0.25, (now - last) / 1000)) : 0;
    last = now;
    if (
      !dirty &&
      !cycle.running &&
      !bench.moving &&
      (reel < 0 || reel >= 38) &&
      fixed === undefined
    )
      return;
    dirty = false;
    if (bench.active) bench.update(dt);
    else {
      if (reel >= 0) {
        reel = fixed ?? Math.min(38, reel + dt);
        const cut = cutAt(reel);
        director.station = cut.view === 0 ? 0 : 4;
        cycle.time = cut.time;
        film.classList.toggle("credits", reel >= 35);
        compose(director, cycle.time, cut.view, cut.u);
      } else {
        cycle.advance(dt);
        if (
          line &&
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
      if (line) {
        line.update(cycle.time, ui.color());
        structure.visible = director.target.x < 25 || director.mode === "Orbit";

        line.hall.visible =
          director.target.x > 5 ||
          director.mode === "Orbit" ||
          director.station === 0;
        hall.root.visible = structure.visible;
      } else {
        cars.update(cycle, ui.color());
        run(cycle);
      }
      telemetry.update();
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
    if (post) post.draw(scene);
    else renderer.render(scene, camera);
    if (!start) start = now;
    frames++;
    if (now - start > 1600) {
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
      if (
        !record &&
        quality !== 2 &&
        (cycle.running || reel >= 0) &&
        ((ms > 42 && ratio > 0.67) || (ms < 22 && ratio < cap))
      ) {
        ratio = Math.min(cap, Math.max(0.67, ratio + (ms > 42 ? -0.14 : 0.07)));
        resize();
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
        run,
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
