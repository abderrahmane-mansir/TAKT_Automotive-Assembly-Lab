import * as T from "three";
import {
  V,
  group,
  box,
  steel,
  ink,
  gold,
  bake,
  sides,
  type Part,
} from "./parts";
import { robot } from "./robot";
import { ease } from "./simulation";

// Rasterise the closed shell once in its installation frame. Each texel holds
// the first surface seen from +Z, -Z and above. Retain coordinates on hinges.
function visibility(body: Part, metal: T.Material) {
  const w = 256,
    h = 96,
    data = new Uint8Array(w * h * 4);
  body.updateWorldMatrix(true, true);
  const inv = body.matrixWorld.clone().invert(),
    p = V();
  body.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material !== metal) return;
    const g = (o.geometry = o.geometry.clone()),
      attr = g.attributes.position;
    const m = inv.clone().multiply(o.matrixWorld);
    const pos = new T.BufferAttribute(new Float32Array(attr.count * 3), 3);
    for (let i = 0; i < attr.count; i++) {
      p.fromBufferAttribute(attr, i).applyMatrix4(m);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    g.setAttribute("panelPoint", pos);
    const a = V(),
      b = V(),
      c = V();
    function project(out: T.Vector3, i: number, top: boolean) {
      out.fromBufferAttribute(pos, g.index ? g.index.getX(i) : i);
      out.set(
        (out.x / 5 + 0.5) * w - 0.5,
        (top ? out.z / 2 + 0.5 : out.y / 2) * h - 0.5,
        top ? out.y / 2 : out.z,
      );
    }
    for (const top of [false, true])
      for (let i = 0; i < (g.index?.count ?? pos.count); i += 3) {
        project(a, i, top);
        project(b, i + 1, top);
        project(c, i + 2, top);
        const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))),
          x1 = Math.min(w - 1, Math.max(a.x, b.x, c.x));
        const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))),
          y1 = Math.min(h - 1, Math.max(a.y, b.y, c.y));
        b.sub(a);
        c.sub(a);
        const det = b.x * c.y - b.y * c.x;
        if (Math.abs(det) < 1e-7) continue;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const u = ((x - a.x) * c.y - (y - a.y) * c.x) / det,
              v = ((y - a.y) * b.x - (x - a.x) * b.y) / det;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const d = (a.z + u * b.z + v * c.z) * 255,
              k = 4 * (y * w + x);
            if (top) data[k + 2] = Math.max(data[k + 2], d);
            else {
              data[k] = Math.max(data[k], d);
              data[k + 1] = Math.max(data[k + 1], -d);
            }
          }
      }
  });
  const tex = new T.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}
export function coating(
  scene: Part,
  body: Part,
  metal: T.MeshStandardMaterial,
) {
  const uniforms = {
    depths: { value: visibility(body, metal) },
    bath: { value: -5 },
    tone: { value: new T.Color() },
    sweep: { value: new T.Vector4() },
    layer: { value: -1 },
  };
  metal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader =
      "attribute vec3 panelPoint; varying vec3 panel;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npanel=panelPoint;",
      );
    s.fragmentShader =
      "uniform sampler2D depths; uniform vec4 sweep;uniform float bath,layer;uniform vec3 tone; varying vec3 panel;\n" +
      s.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
 vec3 p=panel;
 float coatMask=0.; float wet=smoothstep(p.y-.035,p.y+.035,bath);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.098,.124),wet);
 if(layer>=0.){
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float u=p.x*.2+.5;
 vec2 side=texture2D(depths,vec2(u,p.y*.5)).rg;
 float top=texture2D(depths,vec2(u,.5+p.z*.5)).b*2.;
 float visibleSide=step((p.z>0.?side.x:side.y)-.035,abs(p.z))*smoothstep(.06,.35,abs(n.z))*step(.48,abs(p.z));
 float visibleTop=step(top-.038,p.y)*smoothstep(.07,.4,abs(n.y))*step(.68,p.y);
 vec4 band=vec4(abs(p.y-.46),abs(p.y-1.045),abs(abs(p.z)-.57),abs(abs(p.z)-.19));
 float dz=1.21-abs(p.z),dy=1.79-.51*smoothstep(.63,1.43,abs(p.x+.45))-p.y;
 visibleSide*=1.-smoothstep(.54,.82,dz);visibleTop*=1.-smoothstep(.58,.85,dy);
 band.xy=abs(vec2(p.y-.46,p.y-1.045)+dz*.09);
 vec4 coverage=(1.-smoothstep(vec4(.28,.36,.22,.22),vec4(.42,.51,.36,.36),band))*vec4(visibleSide,visibleSide,visibleTop,visibleTop);
 vec4 advance=smoothstep(vec4(-.15),vec4(.15),sweep-p.x*vec4(1.,-1.,1.,-1.));
 vec4 hit=advance*coverage;
 float fresh=max(max(hit.x,hit.y),max(hit.z,hit.w));
 float prev=max(max(coverage.x,coverage.y),max(coverage.z,coverage.w));
 float primer=layer<1.?fresh:prev;
 float base=layer<1.?0.:layer<2.?fresh:prev;
 float gloss=layer<2.?0.:layer<3.?fresh:prev;
 diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.51,.545,.56),primer),tone,base);
 coatMask=gloss;roughnessFactor=mix(mix(roughnessFactor,.56,primer),.17,gloss);diffuseColor.rgb*=1.+.021*base*sin(4571.*p.x+3297.*p.z);
 }`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=coatMask;\n#endif",
    );
  };
  const arms = sides.map((side) => {
    const rail = group(scene, 27),
      fixed = group(scene, 27);
    for (const z of [2.87, 3.39])
      box(fixed, steel, 0, 0.15, side * z, 6.6, 0.25, 0.108);
    box(fixed, ink, 0, 0.04, side * 3.13, 6.7, 0.08, 1.18);
    bake(fixed);
    box(rail, gold, 0, 0.19, side * 3.13, 1.19, 0.08, 1.18);
    const move = robot(
      rail,
      {
        x: 0,
        z: 3.13 * side,
        tool: "paint",
        id: "Coat " + side,
        side,
        upper: 2.08,
        fore: 1.96,
      },
      false,
    );
    return {
      rail,
      move,
      side,
      job: { point: V(), angle: 0, fire: false, close: 0, tilt: 0 },
    };
  });
  const y = [0.46, 1.045, 1.79, 1.79],
    z = [1.21, 1.21, 0.57, 0.19];
  function update(t: number, color: number) {
    uniforms.tone.value.set(color);
    uniforms.bath.value = -0.43 + 2.04 * ease(t, 102, 105);
    const q = Math.max(0, Math.min(3, (t - 115) / 8)),
      layer = t < 115 ? -1 : Math.floor(q),
      phase = (q - Math.floor(q)) * 4;
    uniforms.layer.value = layer;
    for (let i = 0; i < 4; i++)
      uniforms.sweep.value.setComponent(
        i,
        -2.52 + 5.04 * ease(phase, i + 0.09, i + 0.86),
      );
    const pass = Math.floor(phase),
      fraction = phase - pass;
    const row = fraction < 0.09 ? (pass + 3) % 4 : pass,
      u = fraction < 0.09 ? fraction + 1 : fraction;
    const f =
        t >= 139
          ? ease(1 + (t - 139) * 0.5, 0.86, 1.09)
          : phase < 0.09 && t <= 115.18
            ? 1
            : ease(u, 0.86, 1.09),
      next = (row + 1) % 4;
    const x =
      (row % 2 ? -1 : 1) *
      (u >= 1 ? 2.52 : uniforms.sweep.value.getComponent(row));
    const reach = ease(t, 113, 115) - ease(t, 139, 141);
    const a = (row < 2 ? 1 : 0) + (Number(next < 2) - Number(row < 2)) * f;
    const crown = 0.51 * ease(Math.abs(x + 0.45), 0.63, 1.43);
    for (const { side, move, job, rail } of arms) {
      rail.position.x = 27 + T.MathUtils.lerp(-2.52, x, reach);
      job.tilt = side * a * 1.48 * reach;
      job.fire = t >= 115 && t < 139 && u > 0.09 && u < 0.86;
      job.point.set(
        0,
        T.MathUtils.lerp(
          2.25,
          0.63 + T.MathUtils.lerp(y[row], y[next], f) - crown * (1 - a),
          reach,
        ),
        side *
          T.MathUtils.lerp(1.56, T.MathUtils.lerp(z[row], z[next], f), reach),
      );
      if (!move(0, job)) throw Error("Paint reach " + t);
    }
  }
  return { update, arms, uniforms };
}
