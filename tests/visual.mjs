import { chromium } from "playwright";
import fs from "node:fs";
const stage = process.argv[2] || "after";
const dir = "docs/visual/" + stage;
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => console.error(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 400));
  });
  await p.goto("http://localhost:5173/");
  await p.waitForFunction(
    () =>
      document.body.dataset.ready ||
      document.querySelector("#stage").textContent.includes("retry"),
    null,
    { timeout: 150000 },
  );
  if (!(await p.evaluate(() => !!window.lab)))
    throw Error(await p.locator("#stage").textContent);
  const shots = [
    ["press", [-5.4, 5.6, 0.6], [-10, 1.51, -5.55], 38, 2.11],
    ["front", [5.25, 2.15, 4.75], [0, 0.85, 0], 28],
    ["interior", [-0.93, 1.53, 1.93], [0.32, 0.912, -0.23], 40],
    ["wheel", [1.96, 0.76, 2.48], [1.325, 0.435, 0.89], 33],
    ["engine", [3.05, 2.15, 1.05], [1.56, 0.9, 0], 41],
    ["worker", [35.45, 1.88, 1.16], [34.22, 1.56, 2.96], 35, 150.24],
    ["factory", [14, 16, 27], [0, 1, 0], 39, 59],
    ["weld", [-0.5, 3.1, 3.22], [-1.49, 2.08, 0.56], 40, 61.51],
    ["exploded", [7.7, 4.69, 7.3], [0, 1.35, 0], 34],
  ];
  for (const shot of shots) {
    if (process.argv.length > 3 && !process.argv.includes(shot[0])) continue;
    const data = await p.evaluate(async ([name, eye, at, fov, t]) => {
      const { renderer: r, scene, bench, director: d, cycle, line } = lab;
      if (!t) {
        if (!bench.active) bench.enter();
        await bench.ready;
        const view = document.querySelector("#studioView");
        view.selectedIndex = [
          "front",
          "interior",
          "engine",
          "wheel",
          "exploded",
        ].indexOf(name);
        view.dispatchEvent(new Event("change"));
        bench.update(1);
        if (name === "wheel") bench.car.wheels[1].tire.visible = false;
        else bench.car.wheels[1].tire.visible = true;
      } else {
        if (bench.active) bench.leave();
        cycle.seek(t);
        d.mode = "Orbit";
        d.station = name === "factory" ? 0 : 4;
        d.target.set(...at);
        d.camera.position.set(...eye);
        d.controls.target.copy(d.target);
        lab.refresh();
        await new Promise(requestAnimationFrame);
      }
      const cam = d.camera;
      cam.position.set(...eye);
      cam.lookAt(...at);
      cam.near = 0.025;
      cam.fov = fov;
      cam.updateProjectionMatrix();
      r.render(scene, cam);
      return r.domElement.toDataURL("image/jpeg", 0.94).split(",")[1];
    }, shot);
    fs.writeFileSync(dir + "/" + shot[0] + ".jpg", Buffer.from(data, "base64"));
    console.log(shot[0]);
  }
} finally {
  await b.close();
}
