type Forest = number[][][];
export interface Models {
  risk: Forest;
  anomaly: Forest;
  samples: number;
  horizon: number;
  cuts: { risk: number; anomaly: number };
}
function correction(n: number) {
  return n <= 1
    ? 0
    : n === 2
      ? 1
      : 2 * (Math.log(n - 1) + 0.5772156649015329 - (n - 1) / n);
}
export function predict(m: Models, features: number[]) {
  const x = Float32Array.from(features);
  function mean(forest: Forest, isolation = false) {
    let total = 0;
    for (const tree of forest) {
      let node = tree[0],
        depth = 0;
      while (node.length > 1) {
        node = tree[x[node[2]] <= node[3] ? node[0] : node[1]];
        depth++;
      }
      total += isolation ? depth + correction(node[0]) : node[0];
    }
    return total / forest.length;
  }
  return {
    risk: mean(m.risk),
    anomaly: 2 ** (-mean(m.anomaly, true) / correction(m.samples)),
  };
}
