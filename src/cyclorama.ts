import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { group, box, light, place, quality } from "./parts";

// The sweep and the reflection receiver share the same radial falloff.
export function photography(scene: T.Scene, r: T.WebGLRenderer, car: T.Group) {
  const original = scene.environment,
    intensity = scene.environmentIntensity;
  const plantLights = scene.children.filter(
    (n) => n instanceof T.Light || n instanceof T.Mesh,
  );
  const rig = group(scene);
  rig.visible = false;
  let env: T.WebGLRenderTarget | undefined;
  function softboxes() {
    const booth = new T.Scene();
    booth.background = new T.Color(0.078, 0.091, 0.115);
    for (const [x, y, z, width, height, depth, ev] of [
      [0, 3.7, 0, 5, 0.03, 1.65, 1.65],
      [0, 3.4, 1.7, 7, 0.04, 0.16, 5],
      [0, 3.5, -1.9, 8, 0.03, 0.22, 7],
      [-1, 1.65, -4, 6, 0.62, 0.04, 3],
      [0, 1.75, 4, 7, 0.35, 0.04, 3.9],
      [4, 1.9, 0, 0.02, 1.35, 2.4, 2.15],
      [-4, 2.1, 0, 0.01, 1.52, 4, 3.5],
      [0, -0.1, 0, 10, 0.01, 10, 0.11],
      [0, 0.5, 4, 8, 0.46, 0.04, 0.012],
      [0, 0.5, -4, 8, 0.46, 0.04, 0.012],
    ]) {
      const m = light(0xf0f6ff);
      m.color.multiplyScalar(ev);
      box(booth, m, x, y, z, width, height, depth);
    }
    const generator = new T.PMREMGenerator(r);
    env = generator.fromScene(booth, 0.025);
    booth.children.forEach((o) => {
      if (o instanceof T.Mesh) o.material.dispose();
    });
    generator.dispose();
  }
  const floor = new Reflector(new T.PlaneGeometry(34, 34), {
    textureWidth: quality === 2 ? 1024 : 512,
    textureHeight: quality === 2 ? 768 : 384,
    multisample: 0,
    color: 0x1a2025,
  });
  floor.position.y = 0.084;
  floor.rotation.x = -Math.PI / 2;
  if (quality) rig.add(floor);
  const sweep = new T.LatheGeometry(
    Array.from({ length: 25 }, (_, i) => {
      const a = (Math.PI / 2) * Math.min(i / 23, 1);
      return new T.Vector2(
        6 + 3 * Math.sin(a),
        0.085 + (i === 24 ? 18 : 3 * (1 - Math.cos(a))),
      );
    }),
    96,
  );
  const shader = (wall: boolean) =>
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: !wall,
      depthWrite: wall,
      uniforms: { spin: { value: 0 } },
      vertexShader:
        "varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
      fragmentShader: `varying vec3 p;
 uniform float spin;
 void main(){
 ${wall ? "if(dot(p.xz,cameraPosition.xz-p.xz)>0.) discard;" : ""}
 float radius=length(p.xz);
 float back=exp(-.052*dot(p.xz-vec2(-3.,-4.),p.xz-vec2(-3.,-4.)));
 float pool=exp(-.068*radius*radius);
 vec3 c=vec3(.024,.032,.046)+vec3(.064,.079,.103)*back+vec3(.064,.07,.079)*pool;
 c*=exp(-.34*max(0.,p.y-.085));
 float s=sin(spin),k=cos(spin);
 vec2 q=abs(mat2(k,s,-s,k)*p.xz);
 float a=pow(q.x/2.12,5.)+pow(q.y/.91,5.);
 vec2 foot=(q-vec2(1.325,.805))/vec2(.29,.178);
 float shadow=(1.-.95*exp(-a))*(1.-.98*exp(-dot(foot,foot)))*(1.-.78*exp(-.21*dot(foot,foot)));
 c*=shadow;
 float grain=fract(sin(dot(floor(p.xz*350.),vec2(71.4,19.1)))*4371.);
 gl_FragColor=vec4(c*(.965+.07*grain),${wall ? "1." : "1.-.085*shadow*(1.-smoothstep(3.,5.9,radius))"});
 #include <colorspace_fragment>
 }`,
    });
  const mat = shader(false),
    deck = new T.Mesh(new T.CircleGeometry(6.012, 96), mat);
  deck.position.y = 0.085;
  deck.rotation.x = -Math.PI / 2;
  deck.renderOrder = -2;
  deck.onBeforeRender = () => {
    mat.uniforms.spin.value = car.rotation.y;
  };
  rig.add(deck, new T.Mesh(sweep, shader(true)));
  place(rig, new T.DirectionalLight(0xfff4e6, 1.6), 4, 7, 2);
  place(rig, new T.DirectionalLight(0xc0ddff, 2.05), -4, 3, -6);
  place(rig, new T.HemisphereLight(0xfff9ef, 0x566581, 0.43));
  return {
    rig,
    open() {
      if (!env) softboxes();
      scene.environment = env!.texture;
      scene.environmentIntensity = 1.23;
      plantLights.forEach((n) => (n.visible = false));
      rig.visible = true;
    },
    close() {
      scene.environment = original;
      scene.environmentIntensity = intensity;
      plantLights.forEach((n) => (n.visible = true));
      rig.visible = false;
    },
    underbody(active: boolean) {
      floor.visible = deck.visible = !active;
    },
    dispose() {
      floor.dispose();
      env?.dispose();
    },
  };
}
