import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 960, height: 600 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  await p.goto("http://localhost:5173/");
  await p.waitForFunction(
    () =>
      document.body.dataset.ready ||
      document.querySelector("#stage").textContent.includes("retry"),
    null,
    { timeout: 120000 },
  );
  console.log(await p.locator("#stage").textContent());
  const poses = [
    [0, 59, "01-factory-overview"],
    [1, 3, "02-stamping-press"],
    [2, 7.1, "03-metal-panel"],
    [3, 28, "04-floor-pan"],
    [4, 42.6, "05-side-structures"],
    [5, 54, "06-roof-pickup"],
    [6, 57, "07-roof-installation"],
    [7, 62, "08-welding-contact"],
    [11, 23.45, "09-door-shell"],
    [8, 75, "10-closure-installation"],
    [8, 78, "11-empty-interior"],
    [9, 92, "12-completed-body-in-white"],
    [9, 89, "13-geometry-inspection"],
  ];
  const dir = "docs/032a/";
  fs.mkdirSync(dir, { recursive: true });
  async function capture(i, t, name) {
    const data = await p.evaluate(
      ([i, t]) => {
        const { director: d, cell, cycle: c, renderer: r, scene, hall } = lab;
        c.seek(t);
        cell.update(t);
        d.focus(i === 0 ? 0 : i < 3 ? 1 : i < 5 ? 2 : i < 8 ? 3 : 4);
        d.preset = i;
        d.frame(t);
        hall.update(d.camera, false);
        r.render(scene, d.camera);
        return r.domElement.toDataURL("image/jpeg", 0.91).split(",")[1];
      },
      [i, t],
    );
    const buf = Buffer.from(data, "base64");
    if (name) fs.writeFileSync(dir + name + ".jpg", buf);
    return buf;
  }
  const check = await p.evaluate(() => {
    const { cell, cycle, scene, renderer, director, bench } = lab;
    const { body, parts } = cell;
    const original = [...parts.values()].map((n) => n.uuid);
    const v = body.position.clone();
    let previous = [],
      max = 0,
      changes = 0;
    const check = (b, err) => {
      if (!b) throw Error(err);
    };
    for (let i = 0; i <= 1920; i++) {
      const t = i / 20;
      cell.update(t);
      previous = [...parts.values()].map((n, k) => {
        check(
          original[k] === n.uuid &&
            n.parent.children.filter((o) => o === n).length === 1,
          "identity",
        );
        const point = n.getWorldPosition(v.clone());
        if (i) {
          const d = point.distanceTo(previous[k].point);
          max = Math.max(max, d);
          check(d < 0.24, "jump " + n.name + " " + t + " " + d);
          if (n.parent !== previous[k].parent) {
            changes++;
            check(d < 0.009, "attachment drift " + n.name + " " + t + " " + d);
          }
        }
        return { point, parent: n.parent };
      });
    }
    check(changes === 27, "handoff count " + changes);
    for (const n of parts.values())
      check(n.parent === body && n.visible, "not installed " + n.name);
    const forbidden = [
      "WS",
      "ICE",
      "IP",
      "SFR",
      "SFL",
      "SRL",
      "SRR",
      "WFR",
      "WFL",
      "WRL",
      "WRR",
      "BF",
      "BR",
    ];
    body.traverse((n) => {
      check(!forbidden.includes(n.name), "forbidden " + n.name);
      if (n.isMesh) check(!n.material.transparent, "glazing");
    });
    check(
      parts.get("FrontLeftDoorShell").userData.storage[2] < 0 &&
        parts.get("FrontRightDoorShell").userData.storage[2] > 0,
      "door banks",
    );
    check(
      parts.get("TailgateShell").userData.storage[2] === -3.47,
      "hatch rack",
    );
    const results = JSON.stringify(cell.update(96));
    cell.update(4);
    check(cell.weld.records.size === 0, "rewind");
    check(
      JSON.stringify(cell.update(96)) === results &&
        cell.weld.records.size === 12,
      "records",
    );
    cycle.seek(58);
    cell.update(58);
    bench.enter();
    bench.leave();
    check(
      cycle.time === 58 && parts.get("RoofPanel").parent !== body,
      "explorer isolation",
    );
    return { max, changes };
  });
  console.log(check);
  for (const [width, height] of [
    [1440, 500],
    [1280, 540],
    [360, 800],
    [960, 600],
  ]) {
    await p.setViewportSize({ width, height });
    const bounds = await p.locator("footer input").boundingBox();
    assert.ok(
      bounds.width > 15 &&
        bounds.x >= 0 &&
        bounds.y >= 0 &&
        bounds.x + bounds.width <= width &&
        bounds.y + bounds.height <= height,
      JSON.stringify(bounds),
    );
  }
  console.log(
    "overview",
    await p.evaluate(async () => {
      const { director, renderer, cycle, refresh } = lab;
      director.focus(0);
      const out = [];
      for (const t of [11, 59, 92, 11]) {
        cycle.seek(t);
        refresh();
        const start = performance.now();
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const { memory, render } = renderer.info;
        out.push([
          t,
          render.calls,
          render.triangles,
          memory.geometries,
          memory.textures,
          performance.now() - start,
        ]);
      }
      return out;
    }),
  );
  for (const [i, t, name] of poses) {
    await capture(i, t, name);
    console.log(name);
  }
  if (process.argv.includes("--clips")) {
    const { spawnSync } = await import("node:child_process");
    const ff =
      process.env.FFMPEG ||
      process.env.LOCALAPPDATA + "/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe";
    await p.evaluate(() => lab.renderer.setSize(480, 300, false));
    const cache = new Map();
    async function movie(name, start, end, step, view, fps) {
      const data = [];
      for (let j = 0; j <= (end - start) / step; j++) {
        const t = start + step * j,
          i = view(t),
          k = i + "/" + t;
        if (!cache.has(k)) cache.set(k, await capture(i, t));
        data.push(cache.get(k));
      }
      const result = spawnSync(
        ff,
        [
          "-y",
          "-loglevel",
          "error",
          "-f",
          "image2pipe",
          "-framerate",
          String(fps),
          "-vcodec",
          "mjpeg",
          "-i",
          "pipe:0",
          "-c:v",
          "libvpx-vp9",
          "-b:v",
          "1M",
          "-speed",
          "6",
          dir + name + ".webm",
        ],
        { input: Buffer.concat(data) },
      );
      console.log(name, data.length, result.status, result.stderr?.toString());
      assert.equal(result.status, 0);
    }
    await movie("roof-handling", 52, 61, 0.5, (t) => (t < 55 ? 5 : 6), 2);
    await movie("spot-welding", 61, 63, 0.125, () => 7, 4);
    await movie("door-installation", 72, 79, 0.5, () => 8, 2);
    await movie(
      "structural-sequence",
      0,
      96,
      1,
      (t) =>
        t < 1
          ? 0
          : t < 24
            ? t >= 19
              ? 11
              : t % 8 > 5
                ? 2
                : 1
            : t < 36
              ? 3
              : t < 40
                ? 10
                : t < 52
                  ? 4
                  : t < 55
                    ? 5
                    : t < 61
                      ? 6
                      : t < 68
                        ? 7
                        : t < 72
                          ? 10
                          : t < 80
                            ? 8
                            : t < 84
                              ? 10
                              : 9,
      1,
    );
  }
} finally {
  await browser.close();
}
