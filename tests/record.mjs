// Run against the production preview. Each encoded frame advances exactly 1/30 s.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  renameSync,
  writeFileSync,
  mkdirSync,
  readFileSync,
} from "node:fs";
const local =
  process.env.LOCALAPPDATA + "/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe";
const output = "TAKT-showcase.webm";
const partial = ".qa/recording-" + Date.now() + ".webm";
if (existsSync(output)) throw Error(output + " already exists");
mkdirSync(".qa", { recursive: true });
const cache = process.env.TAKT_FRAMES;
if (cache) mkdirSync(cache, { recursive: true });
const b = await chromium.launch({
  channel: "chromium",
  args: [
    "--enable-gpu",
    "--disable-background-timer-throttling",
    ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []),
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  await p.goto("http://localhost:4173/?record");
  await p.waitForSelector("[data-ready]", { timeout: 120000 });
  await p.evaluate(async () => {
    await document.fonts.ready;
    document.querySelector("#loading").hidden = true;
  });
  await p.addStyleTag({ content: "#loading{display:none!important}" });
  console.log("Starting 1080p capture");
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
      "12M",
      "-row-mt",
      "1",
      "-tile-columns",
      "2",
      "-threads",
      "4",
      "-crf",
      "18",
      "-g",
      "60",
      "-speed",
      "4",
      partial,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  ff.stdin.on("error", (e) => errors.push(e.message));
  const exit = once(ff, "close");
  try {
    for (let i = 0; i < 1350; i++) {
      const filename =
        cache && cache + "/" + String(i).padStart(4, "0") + ".jpg";
      let data;
      if (filename && existsSync(filename)) data = readFileSync(filename);
      else {
        await p.evaluate((i) => {
          window.renderFrame(i);
          if (
            document
              .querySelector("canvas")
              .getContext("webgl2")
              .isContextLost()
          )
            throw Error("Lost WebGL context");
        }, i);
        const image = await cdp.send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 97,
        });
        data = Buffer.from(image.data, "base64");
        if (errors.length) throw Error(errors.join(", "));
        if (filename) writeFileSync(filename, data);
      }
      if (i % 90 === 0) console.log(i + "/1350", new Date().toISOString());
      if (ff.exitCode !== null) throw Error("Encoder stopped");
      if (!ff.stdin.write(data)) await once(ff.stdin, "drain");
    }
  } finally {
    ff.stdin.end();
  }
  if ((await exit)[0]) throw Error("Recording failed");
  if (errors.length) throw Error(errors.join(", "));
  renameSync(partial, output);
  console.log("Saved", output);
} finally {
  await b.close();
}
