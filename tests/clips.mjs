import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  await p.goto("http://localhost:5173/docs/clips/wheel-installation.webm", {
    waitUntil: "domcontentloaded",
  });
  const data = await p.evaluate(
    async (names) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1120;
      canvas.height = 875;
      const ctx = canvas.getContext("2d");
      for (const [i, name] of names.entries()) {
        const v = document.createElement("video");
        v.src = "/docs/clips/" + name;
        await new Promise((r, f) => {
          v.onloadedmetadata = r;
          v.onerror = f;
        });
        for (let j = 0; j < 4; j++) {
          await new Promise((r) => {
            v.onseeked = r;
            v.currentTime = (v.duration * (j + 0.5)) / 4;
          });
          ctx.drawImage(v, 280 * j, 175 * i, 280, 175);
        }
      }
      return canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
    },
    fs
      .readdirSync("docs/clips")
      .filter((f) => f.endsWith(".webm"))
      .sort(),
  );
  fs.writeFileSync(
    "docs/shots/0311-filmstrip.jpg",
    Buffer.from(data, "base64"),
  );
} finally {
  await browser.close();
}
