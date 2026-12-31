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
  const run = machinery(scene, dev && params.has("debug"));
  await stage(3, "Preparing vehicle…");
  const cars = carriers(scene);
  renderer.localClippingEnabled = true;

  await stage(4, "Initializing simulation…");
  const ui = interfaceFor(cycle, director, renderer.domElement);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    cycle.seek(11);
    director.focus(innerWidth < 650 ? 1 : 0);
  }
  const monitor = $("pre");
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
    if (!dirty && !cycle.running) return;
    dirty = false;
    cycle.advance(dt);
    cars(cycle.time, ui.color());
    run(cycle);
    director.frame(cycle.time);
    ui.update();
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
