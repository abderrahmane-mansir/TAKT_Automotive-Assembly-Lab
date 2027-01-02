// Package the finished film separately from the WebGL app. Normal visits
// never download video bytes. Each static asset stays below 16 MiB.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const source = "TAKT-showcase.webm";
if (existsSync(source)) {
  const bytes = readFileSync(source);
  const chunks = [];
  const limit = 12 * 1024 * 1024;
  for (let offset = 0; offset < bytes.length; offset += limit) {
    const data = bytes.subarray(offset, offset + limit);
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 16);
    const path = "assets/takt-" + hash + ".bin";
    writeFileSync("dist/" + path, data);
    chunks.push([path, data.length]);
  }
  const player = readFileSync("scripts/video.html", "utf8");
  writeFileSync(
    "dist/video.html",
    player.replace("/*CHUNKS*/", JSON.stringify(chunks).slice(1, -1)),
  );
  const index = readFileSync("dist/index.html", "utf8");
  const linked = index.replace('id="videoPlayer" hidden', 'id="videoPlayer"');
  if (linked === index) throw Error("Missing film link in the site build");
  writeFileSync("dist/index.html", linked);
}
