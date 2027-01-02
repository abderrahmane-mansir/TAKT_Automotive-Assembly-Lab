import { V } from "./parts";
import * as T from "three";
import { ease as e } from "./simulation";
type Point = [number, number];
// Validate each pedestrian segment against expanded equipment footprints.
export function walkway(
  points: Point[],
  blocks: number[][],
  parent?: T.Object3D,
) {
  const clear = (a: Point, b: Point) =>
    blocks.every((rect) => {
      let enter = 0,
        exit = 1;
      for (let j = 0; j < 2; j++) {
        const lo = rect[j] - 0.27,
          hi = rect[j + 2] + 0.27,
          d = b[j] - a[j];
        if (!d) {
          if (a[j] < lo || a[j] > hi) return true;
          continue;
        }
        const u = (lo - a[j]) / d,
          v = (hi - a[j]) / d;
        enter = Math.max(enter, Math.min(u, v));
        exit = Math.min(exit, Math.max(u, v));
      }
      return enter > exit;
    });
  const route = [points[0]];
  for (const b of points.slice(1)) {
    const a = route[route.length - 1];
    if (!clear(a, b)) {
      // Visibility graph over inflated corners on this cell's platform.
      const nodes: Point[] = [a, b];
      if (!clear(b, b)) break;
      for (const [x, z, r, d] of blocks)
        for (const X of [x - 0.3, r + 0.3])
          for (const Z of [z - 0.3, d + 0.3]) {
            if (
              X >= Math.min(a[0], b[0]) - 0.55 &&
              X <= Math.max(a[0], b[0]) + 0.55 &&
              Z >= Math.min(a[1], b[1]) - 0.55 &&
              Z <= Math.max(a[1], b[1]) + 0.55 &&
              clear([X, Z], [X, Z])
            )
              nodes.push([X, Z]);
          }
      const distance = nodes.map(() => Infinity),
        prev = nodes.map(() => -1),
        visited = new Set<number>();
      distance[0] = 0;
      while (true) {
        let i = -1;
        for (let k = 0; k < nodes.length; k++)
          if (
            !visited.has(k) &&
            distance[k] < Infinity &&
            (i < 0 || distance[k] < distance[i])
          )
            i = k;
        if (i < 0 || i === 1) break;
        visited.add(i);
        nodes.forEach((p, j) => {
          if (visited.has(j) || !clear(nodes[i], p)) return;
          const cost =
            distance[i] + Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]);
          if (cost < distance[j]) {
            distance[j] = cost;
            prev[j] = i;
          }
        });
      }
      if (prev[1] < 0) break;
      const path: Point[] = [];
      for (let j = prev[1]; j > 0; j = prev[j]) path.unshift(nodes[j]);
      route.push(...path);
    }
    route.push(b);
  }
  if (parent && location.search.includes("paths")) {
    const debug = new T.Group();
    parent.add(debug);
    for (const [x, z, r, d] of blocks) {
      const o = new T.Mesh(
        new T.BoxGeometry(r - x + 0.54, 0.04, d - z + 0.54),
        new T.MeshBasicMaterial({
          color: 0xff5533,
          transparent: true,
          opacity: 0.28,
          depthTest: false,
        }),
      );
      o.position.set((x + r) / 2, 0.35, (z + d) / 2);
      debug.add(o);
    }
    const g = new T.BufferGeometry().setFromPoints(
      route.map(([x, z]) => V(x, 0.4, z)),
    );
    debug.add(
      new T.Line(
        g,
        new T.LineBasicMaterial({ color: 0x44ff88, depthTest: false }),
      ),
      new T.Points(
        g,
        new T.PointsMaterial({ size: 0.13, color: 0xffffff, depthTest: false }),
      ),
    );
  }

  // Round only those corners whose shortcut fits the clear pedestrian corridor.
  const curve = [route[0]];
  for (let i = 1; i < route.length - 1; i++) {
    const c = route[i];
    function trim(p: Point): Point {
      const f = Math.min(
        0.46,
        0.26 / Math.max(0.001, Math.hypot(c[0] - p[0], c[1] - p[1])),
      );
      return [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f];
    }
    const a = trim(route[i - 1]),
      b = trim(route[i + 1]);
    if (!clear(a, b)) {
      curve.push(c);
      continue;
    }
    for (let j = 0; j <= 8; j++) {
      const u = j / 8,
        v = 1 - u;
      curve.push([
        v * v * a[0] + 2 * u * v * c[0] + u * u * b[0],
        v * v * a[1] + 2 * u * v * c[1] + u * u * b[1],
      ]);
    }
  }
  if (route.length > 1) curve.push(route[route.length - 1]);
  const arc = [0];
  for (let i = 1; i < curve.length; i++) {
    arc.push(
      arc[i - 1] +
        Math.hypot(
          curve[i][0] - curve[i - 1][0],
          curve[i][1] - curve[i - 1][1],
        ),
    );
  }
  const length = arc[arc.length - 1],
    p = V();
  function at(distance: number, out: T.Vector3) {
    const d = T.MathUtils.clamp(distance, 0, length);
    let i = 1;
    while (i < arc.length - 1 && d > arc[i]) i++;
    const a = curve[i - 1],
      b = curve[i] ?? a,
      f = (d - arc[i - 1]) / (arc[i] - arc[i - 1] || 1);
    return out.set(
      T.MathUtils.lerp(a[0], b[0], f),
      0,
      T.MathUtils.lerp(a[1], b[1], f),
    );
  }
  const sample = (f:number) => at(f*length,p);
  // The two work platforms start with a short lateral clearance step.
  // Lead with the outside foot, bring the other alongside, then advance.
  // Reverse the same placements to step away without spinning by the cabinet.
  const side = Math.sign(curve[curve.length-1][0]-curve[0][0]) || 1;
  const turn = Math.min(length,Math.abs(curve[curve.length-1][0]-curve[0][0]));
  const advance = Math.max(1,Math.ceil((length-turn)/.335));
  const marks = [0,0];
  if(turn>.1) marks.push(turn*.63,turn*.54);
  for(let j=1;j<=advance;j++)marks.push(turn+(length-turn)*j/advance);
  marks.push(length);
  const steps=marks.length-2;
  const contacts=marks.map(d=>at(d,V()));
  const mid=(i:number)=> {
    i=T.MathUtils.clamp(i,0,steps);
    return (marks[i]+marks[i+1])*.5;
  }
  function journey(t:number,depart:number,arrive:number,leave:number,home:number){
    const back=t>=leave;
    const u=back ? 1-T.MathUtils.clamp((t-leave)/(home-leave),0,1) : T.MathUtils.clamp((t-depart)/(arrive-depart),0,1);
    const gait=u*steps,k=Math.min(steps-1,Math.floor(gait)),f=gait-k;
    const swing=k%2===0?side:-side;
    // Continuous pelvis trajectory through the midpoints of each stance.
    const a=mid(k),b=mid(k+1),m=k?(b-mid(k-1))*.5:0,n=k+1===steps?0:(mid(k+2)-a)*.5;
    const station=T.MathUtils.lerp(a,b,e(f,0,1))+f*(1-f)*((1-f)*m-f*n);
    const pos=at(station,p);
    const stride=length ? e(gait,0,.74)*(1-e(gait,steps-.74,steps)):0;
    const yaw=-side*.34*stride*(1-e(gait,1.3,3.6));
    const lift=Math.sin(Math.PI*e(f,.03,.97));
    function foot(s:number,out:T.Vector3){
      if(s===swing){
        out.copy(contacts[k]).lerp(contacts[k+2],e(f,.055,.945));
        out.y+=.044*lift;
      }else out.copy(contacts[k+1]);
      out.x+=s*.105;
      out.sub(pos).applyAxisAngle(up,-yaw);
      out.y+=.105;
    }
    return {pos,yaw,gait,stride,foot,back,swing,lift,roll:.11*lift*Math.sin(f*2*Math.PI)};
  }
  return Object.assign(sample, { journey });
}
const up = V(0, 1, 0);
export type Journey = ReturnType<ReturnType<typeof walkway>["journey"]>;
