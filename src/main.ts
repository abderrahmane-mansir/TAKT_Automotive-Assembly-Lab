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
  const { scene, renderer, camera, dispose } = studio();
  const params = new URLSearchParams(location.search);
  const dev = import.meta.env.DEV;
  const cycle = new Cycle(),
    director = new Director(camera, renderer.domElement);
  await stage(2, "Assembling machinery…");
  const structural = params.get("department") !== "assembly";
  cycle.structural = director.structural = structural;
  const plant = group(scene),
    hall = warehouse(plant, undefined, structural);
  const cell = structural ? shop(plant, dev && params.has("debug")) : null;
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
  monitor.hidden = !(dev && params.has("perf"));
  let ratio = Math.min(devicePixelRatio, [0.8, 1.25, 1.75][quality]),
    last = 0,
    frames = 0,
    start = 0,
    dirty = true;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    dirty = true;
  }
  resize();
  window.onresize = resize;
  director.controls.addEventListener("change", () => (dirty = true));
  for (const event of ["click", "input", "keydown", "pointerdown"])
    window.addEventListener(event, () => (dirty = true));
  let raf = 0;
  function draw(now: number) {
    if (document.hidden) return;
    raf = requestAnimationFrame(draw);
    if (!cycle.running) start = frames = 0;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    if (!dirty && !cycle.running && !bench.moving) return;
    dirty = false;
    if (bench.active) bench.update(dt);
    else {
      cycle.advance(dt);
      cars.update(cycle, ui.color());
      run(cycle);
      director.frame(cycle.time);
      ui.update();

      for (const part of fine)
        part.visible =
          camera.position.distanceToSquared(director.controls.target) < 324;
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
    renderer.render(scene, camera);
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
          ["low", "medium", "high"][quality] + "  DPR " + ratio.toFixed(2),
        ].join("\n");
      if (cycle.running && ms > 42 && ratio > 0.7) {
        ratio = Math.max(0.7, ratio - 0.15);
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
    if (!document.hidden) raf = requestAnimationFrame(draw);
  };
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      cancelAnimationFrame(raf);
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
        refresh: () => (dirty = true),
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
