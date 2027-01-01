import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { quality, mesh, standard, place, box, light } from "./parts";
export async function studio() {
  const renderer = new T.WebGLRenderer({
    antialias: quality > 0,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = quality > 0;
  renderer.shadowMap.type = T.PCFShadowMap;
  document.body.prepend(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.045, 280);
  scene.background = new T.Color(0x080a0d);
  scene.fog = new T.FogExp2(0x080a0d, 0.007);
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  for (const z of [-3, 3]) box(env, light(0xffffff), 0, 4, z, 10, 0.2, 0.55);
  if (quality > 0) {
    const { HDRLoader } = await import("three/addons/loaders/HDRLoader.js");
    const texture = await new HDRLoader().loadAsync(
      import.meta.env.BASE_URL + "assets/environment/studio.hdr",
    );
    texture.mapping = T.EquirectangularReflectionMapping;
    // Let the photographed softboxes show through the enclosing room.
    for (const o of env.children)
      if (o instanceof T.Mesh && o.material.side === T.BackSide)
        o.visible = false;
    env.background = texture;
    env.backgroundIntensity = 0.44;
  }
  const card = light(0xffffff);
  card.color.multiplyScalar(6);
  for (const z of [-2, 0, 2]) box(env, card, 0, 2.55, z, 6, 0.045, 0.092);
  const target = pmrem.fromScene(env, 0.018);
  if (env.background instanceof T.Texture) env.background.dispose();
  scene.environment = target.texture;
  scene.environmentIntensity = 0.54;
  env.dispose();
  pmrem.dispose();
  const sun = place(scene, new T.DirectionalLight(0xfff4e1, 2.15), 5, 14, 8);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality === 2 ? 2048 : 1024);
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    bottom: -7,
    top: 7,
    near: 0.5,
    far: 39,
  });
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 2;
  place(scene, new T.DirectionalLight(0xc3daff, 2.6), -4, 5, -7);
  place(scene, new T.HemisphereLight(0xe9f3ff, 0x6d7281, 0.73));
  const floor = new T.ShaderMaterial({
    vertexShader:
      "varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}",
    fragmentShader: `varying vec3 wp;
 void main(){
 vec2 p=wp.xz;
 float wash=exp(-dot(p*vec2(.054,.14),p*vec2(.054,.14)));
 float streak=exp(-pow(abs(p.y-3.)*.94,2.))*(1.-smoothstep(11.,13.,abs(p.x)));
 vec3 col=vec3(.00243,.003,.004)+vec3(.022,.027,.036)*wash+vec3(.021,.026,.036)*streak;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  });
  mesh(scene, new T.PlaneGeometry(220, 220), floor, 0, -0.01).rotation.x =
    -Math.PI / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#000");
  g.addColorStop(0.62, "#000c");
  g.addColorStop(1, "#0000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const ao = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  for (let i = -12; i <= 12; i += 3)
    mesh(scene, new T.PlaneGeometry(8, 8.5), ao, i, -0.005).rotation.x =
      -Math.PI / 2;
  function dispose() {
    const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh || o instanceof T.Line) {
        resources.add(o.geometry);
        for (const m of [o.material].flat()) {
          resources.add(m);
          if (m.map) resources.add(m.map);
          if ("normalMap" in m && m.normalMap instanceof T.Texture)
            resources.add(m.normalMap);
        }
      }
    });
    resources.forEach((o) => o.dispose());
    target.dispose();
    sun.shadow.dispose();
    renderer.dispose();
  }
  return { scene, camera, renderer, dispose, sun };
}
