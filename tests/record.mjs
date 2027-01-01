// Run against the production preview. Each encoded frame advances exactly 1/30 s.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
const local =
  process.env.LOCALAPPDATA + "/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto("http://localhost:4173/?record");
  await p.waitForSelector("[data-ready]", { timeout: 120000 });
  const ff = spawn(
    process.env.FFMPEG || (existsSync(local) ? local : "ffmpeg"),
    [
      "-n",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      "30",
      "-vcodec",
      "mjpeg",
      "-i",
      "pipe:0",
      "-c:v",
      "libvpx-vp9",
      "-pix_fmt",
      "yuv420p",
      "-b:v",
      "9M",
      "-speed",
      "4",
      "TAKT-showcase.webm",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const exit = once(ff, "close");
  try {
    for (let i = 0; i < 1140; i++) {
      await p.evaluate((i) => window.renderFrame(i), i);
      const data = await p.screenshot({ type: "jpeg", quality: 96 });
      if (ff.exitCode !== null) throw Error("Encoder stopped");
      if (!ff.stdin.write(data)) await once(ff.stdin, "drain");
    }
  } finally {
    ff.stdin.end();
  }
  if ((await exit)[0]) throw Error("Recording failed");
} finally {
  await b.close();
}
