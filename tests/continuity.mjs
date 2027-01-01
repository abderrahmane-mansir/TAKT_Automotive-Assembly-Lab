import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", console.error);
  await page.goto("http://localhost:5173/?department=assembly");
  await page.waitForSelector("[data-ready]", { timeout: 120000 });
  const frames = new Map();
  const snap = async (t, i, name) => {
    const data = await page.evaluate(
      ([t, i]) => {
        const { cars, cycle, director, renderer, scene, run, hall } = lab;
        cycle.seek(t);
        cars.update(cycle, 0x16487c);
        run(cycle);
        if (i < 0) director.mode = "Follow";
        else director.focus(i);
        director.frame(t);
        hall.update(director.camera, false);
        renderer.render(scene, director.camera);
        return renderer.domElement.toDataURL("image/jpeg", 0.91).split(",")[1];
      },
      [t, i],
    );
    const buf = Buffer.from(data, "base64");
    if (name) fs.writeFileSync("docs/shots/0311-" + name + ".jpg", buf);
    return buf;
  };
  for (const [i, t] of [
    [3, 63],
    [2, 38],
    [4, 85],
    [0, 62],
    [3, 59],
    [2, 31],
    [4, 83],
    [3, 66],
    [2, 42],
    [2, 34],
    [2, 36],
    [2, 29],
    [3, 56],
    [3, 61],
    [3, 69],
    [4, 89],
    [1, 5],
    [1, 11],
    [2, 46],
  ])
    await snap(t, i, t);
  if (process.argv.includes("--clips")) {
    const { spawnSync } = await import("node:child_process");
    const folder = "docs/clips/";
    fs.mkdirSync(folder, { recursive: true });
    const ff =
      process.env.FFMPEG ||
      process.env.LOCALAPPDATA + "/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe";
    await page.evaluate(() => lab.renderer.setSize(512, 320, false));
    async function movie(name, samples, fps) {
      const images = [];
      for (const [t, i] of samples) {
        const key = i + "-" + t;
        if (!frames.has(key)) frames.set(key, await snap(t, i));
        images.push(frames.get(key));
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
          "5",
          folder + name + ".webm",
        ],
        { input: Buffer.concat(images) },
      );
      console.log(
        name,
        images.length,
        result.status,
        result.stderr?.toString(),
      );
      if (result.status) throw Error("ffmpeg");
    }
    function range(a, b, i) {
      return Array.from({ length: 2 * (b - a) + 1 }, (_, j) => [a + j / 2, i]);
    }
    await movie("wheel-installation", range(54, 72, 3), 3);
    await movie("door-handling", range(29, 49, 2), 3);
    await movie("worker-inspection", range(78, 90, 4), 3);
    await movie(
      "vehicle-entry-and-exit",
      [...range(0, 8, 1), ...range(89, 96, 4)],
      3,
    );
    await movie(
      "complete-production-loop",
      Array.from({ length: 97 }, (_, t) => [
        t,
        t < 16
          ? 1
          : t >= 29 && t < 49
            ? 2
            : t >= 54 && t < 73
              ? 3
              : t >= 78
                ? 4
                : -1,
      ]),
      5,
    );
  }
} finally {
  await browser.close();
}
