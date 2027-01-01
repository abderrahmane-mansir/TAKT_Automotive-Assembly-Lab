import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 500));
  });
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]", { timeout: 60000 });
  console.log(
    await p.evaluate(() => {
      const gl = lab.renderer.getContext();
      return gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  for (const [name, t, i] of [
    ["overview", 1],
    ["body", 7, 1],
    ["weld", 10.99],
    ["robot", 14],
    ["paint", 18.5],
    ["wheel", 23.7],
    ["inspection", 27],
    ["vehicle", 31],
    ["clean", 31],
    ["mobile", 18, 2],
  ]) {
    if (name === "mobile") await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(
      async ([t, i, name]) => {
        lab.cycle.seek(t);
        if (i) lab.director.focus(i);
        else lab.director.mode = "Tour";
        document.querySelector("main").hidden = name === "clean";
        lab.refresh();
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      },
      [t, i, name],
    );
    console.log(
      name,
      await p.evaluate(() => {
        const { render, memory } = lab.renderer.info;
        return [
          render.calls,
          render.triangles,
          memory.geometries,
          memory.textures,
        ];
      }),
    );
    await p.screenshot({ path: "docs/shots/" + name + ".jpg", quality: 91 });
  }
} finally {
  await b.close();
}
