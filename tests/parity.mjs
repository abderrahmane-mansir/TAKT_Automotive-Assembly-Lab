import { predict } from "../src/inference.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const read = (p) => JSON.parse(fs.readFileSync(p));
const models = read("public/models.json"),
  vectors = read("ml/parity.json");
for (const [x, a, r] of vectors) {
  const { risk, anomaly } = predict(models, x);
  assert(Math.abs(anomaly - a) < 1e-10 && Math.abs(risk - r) < 1e-10);
}
console.log(vectors.length, "held-out predictions matched");
