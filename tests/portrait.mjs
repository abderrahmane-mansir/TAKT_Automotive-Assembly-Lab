import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(120000);
  await p.goto("http://localhost:5173/?department=assembly");
  await p.waitForSelector("[data-ready]");
  await p.keyboard.press("0");
  await p.waitForFunction(() => lab.director.station === 0);
  const clipping = await p.evaluate(() => {
    const { camera, controls } = lab.director;
    return camera.far - camera.position.distanceTo(controls.target);
  });
  assert.ok(clipping > 22);
  await p.screenshot({ path: "docs/shots/0311-layout-360.jpg", quality: 91 });
  console.log("Portrait far plane margin", clipping);
  await p.keyboard.press("e");
  await p.waitForFunction(() => lab.bench.active && !lab.bench.moving);
  const coords = await p.evaluate(() => {
    const root = lab.bench.car.root;
    const v = root.position.clone().set(1.52, 0.88, 0);
    root.localToWorld(v);
    v.project(lab.director.camera);
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
  });
  await p.mouse.click(...coords);
  assert.equal(await p.locator("#part").inputValue(), "HD");
  console.log("Picked hood on canvas");
  await p.click("#bonnet");
  await p.click("#structure");
  assert.ok(
    await p.evaluate(
      () =>
        !lab.bench.car.mechanical.visible &&
        lab.bench.car.registry.parts.get("HD").node.rotation.z > 1,
    ),
  );
  await p.click("#structure");
  assert.ok(await p.evaluate(() => lab.bench.car.mechanical.visible));
  console.log("Bare and equipped compartments verified");
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1120, height: 700 });
  await p.keyboard.press("0");
  await p.click("#settings");
  await p.click("#roof");
  await p.waitForFunction(() => lab.hall.roof.visible);
  await p.screenshot({ path: "docs/shots/0311-roof.jpg", quality: 91 });
  console.log("roof", await p.evaluate(() => lab.renderer.info.render));
} finally {
  await browser.close();
}
