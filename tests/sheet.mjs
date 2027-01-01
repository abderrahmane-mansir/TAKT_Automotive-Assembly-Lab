import { chromium } from "playwright";
import fs from "node:fs";
const b = await chromium.launch();
const modes = process.argv.slice(2);
const w = modes.length === 1 ? 500 : 560;
const p = await b.newPage({
  viewport: {
    width: w * 2 * modes.length,
    height: Math.ceil((w * 0.625 + 33) * 4 + 58),
  },
});
const scenes = [
  "front",
  "interior",
  "wheel",
  "engine",
  "worker",
  "factory",
  "weld",
  "exploded",
];
const titles = [
  "Front three-quarter",
  "Passenger cabin",
  "Hub and brakes",
  "Engine bay",
  "Trim operator",
  "Body shop",
  "Welding cell",
  "Exploded assemblies",
];
await p.setContent(
  "<style>body{margin:0;background:#0e1115;color:#e8eaf1;font:14px Arial}header{font-size:22px;line-height:58px;padding-left:12px}b{color:#ffba00}section{display:grid;grid-template-columns:repeat(" +
    modes.length * 2 +
    ",1fr)}div{padding-left:10px;line-height:33px;background:#191c21}img{display:block;width:100%}</style><header><b>/// TAKT</b> &nbsp; Automotive Assembly Intelligence &nbsp; / &nbsp; Visual review &nbsp; &middot; &nbsp; 1440 x 900</header><section>" +
    scenes
      .flatMap((name, i) =>
        modes.map(
          (m) =>
            "<article><div><b>" +
            (m === "before" ? "V1.0" : "V2.0") +
            "</b> &nbsp; " +
            titles[i] +
            '</div><img src="data:image/jpeg;base64,' +
            fs
              .readFileSync("docs/visual/" + m + "/" + name + ".jpg")
              .toString("base64") +
            '"></article>',
        ),
      )
      .join("") +
    "</section>",
);
await p.screenshot({
  path: "docs/visual/" + (modes.length > 1 ? "comparison" : modes[0]) + ".jpg",
  quality: 94,
});
await b.close();
