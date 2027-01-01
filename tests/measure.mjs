import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const low = process.argv.includes("--performance");
  if (low)
    await page.addInitScript(() => localStorage.setItem("quality", "low"));
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url());
  });
  await page.goto("http://localhost:5173/?presentation");
  await page.waitForSelector("[data-ready]", { timeout: 180000 });
  const result = await page.evaluate(async () => {
    const { renderer, scene, cycle, director, bench, line } = window.lab,
      gl = renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = gl.getParameter(
      ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER,
    );
    const files = performance
      .getEntriesByType("resource")
      .filter((e) => e.name.includes("/assets/") && !e.name.includes("/src/"));
    const pixel = new Uint8Array(4);
    function sync() {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
    sync();
    const ready = Math.round(performance.now());
    const out = {
      renderer: name,
      readyMs: ready,
      assets: files.length,
      bytes: files.reduce((a, b) => a + b.encodedBodySize, 0),
      maps: files.filter((f) => f.name.endsWith(".webp")).length,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      results: [],
    };
    for (const mode of ["Overview", "Studio"]) {
      if (mode === "Studio") {
        bench.enter();
        bench.update(1);
      }
      const draw = (i) => {
        if (bench.active) bench.car.root.rotation.y = i * 0.01;
        else line.update(59 + i * 0.036, 0x12283f);
        renderer.render(scene, director.camera);
        sync();
      };
      draw(0);
      const start = performance.now(),
        count = 6;
      for (let i = 1; i <= count; i++) draw(i);
      const ms = (performance.now() - start) / count;
      const { calls, triangles } = renderer.info.render;
      out.results.push({
        mode,
        ms: +ms.toFixed(1),
        fps: +(1000 / ms).toFixed(2),
        calls,
        triangles,
        textures: renderer.info.memory.textures,
      });
    }
    return out;
  });
  console.log(JSON.stringify(result, null, 2));
  assert.equal(result.maps, low ? 6 : 15);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
