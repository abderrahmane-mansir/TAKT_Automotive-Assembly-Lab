import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const s = new T.Scene(),
  r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
  cam = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 150);
document.body.prepend(r.domElement);
const control = new OrbitControls(cam, r.domElement);
control.maxPolarAngle = 1.48;
control.enablePan = false;
control.minZoom = 0.6;
control.maxZoom = 4;
s.background = new T.Color(0x090e15);
s.environment = new T.PMREMGenerator(r).fromScene(
  new RoomEnvironment(),
).texture;
const sun = new T.DirectionalLight(0xfff6ec, 2.2);
sun.position.set(5, 12, 6);
s.add(sun);
sun.castShadow = true;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
Object.assign(sun.shadow.camera, {
  left: -16,
  right: 16,
  top: 12,
  bottom: -12,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.018;
const ink = 0x202931,
  steel = 0x77838c,
  silver = 0xc5cdd3,
  yellow = 0xffb000,
  glass = 0x142632,
  blue = 0x126fbc,
  white = 0xfafcff;
function put(p, m, x, y, z) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
function group(p, x = 0, y = 0, z = 0) {
  return put(p, new T.Group(), x, y, z);
}
const mats = {},
  geos = {};
function mesh(p, g, c, x, y, z) {
  let m = put(
    p,
    new T.Mesh(
      g,
      c.isMaterial
        ? c
        : (mats[c] ??= new T.MeshStandardMaterial({
            color: c,
            metalness: c === ink ? 0.25 : 0.48,
            roughness: c === glass ? 0.1 : 0.32,
          })),
    ),
    x,
    y,
    z,
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
function box(p, c, x, y, z, a, b, d, f = 0) {
  let key = [a, b, d, f];
  return mesh(
    p,
    (geos[key] ??= f
      ? new RoundedBoxGeometry(a, b, d, 2, f)
      : new T.BoxGeometry(a, b, d)),
    c,
    x,
    y,
    z,
  );
}
function cyl(p, c, x, y, z, a, b, horizontal = false) {
  let key = ["c", a, b];
  let m = mesh(
    p,
    (geos[key] ??= new T.CylinderGeometry(a, a, b, 32)),
    c,
    x,
    y,
    z,
  );
  if (horizontal) m.rotation.x = Math.PI / 2;
  return m;
}
function hull(p, c, rows) {
  let v = [],
    idx = [];
  for (let [x, y, w, h, t] of rows) {
    let n = v.length / 3;
    for (let [z, b] of [
      [-w, 0],
      [-w, h * 0.62],
      [-t, h],
      [t, h],
      [w, h * 0.62],
      [w, 0],
    ])
      v.push(x, y + b, z);
    if (n)
      for (let i = 0; i < 6; i++) {
        let a = n + i,
          b = n + ((i + 1) % 6);
        idx.push(a - 6, a, b, b, b - 6, a - 6);
      }
  }
  let n = v.length / 3 - 6;
  for (let i = 1; i < 5; i++) idx.push(0, i, i + 1, n, n + i + 1, n + i);
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx.reverse());
  g.computeVertexNormals();
  let m = mesh(p, g, c, 0, 0, 0);
  m.material.side = T.DoubleSide;
  return m;
}
const signs = [-1, 1];
function vehicle() {
  let root = group(s),
    body = group(root),
    trim = group(root),
    wheels = [],
    paint = new T.MeshStandardMaterial({
      color: silver,
      metalness: 0.64,
      roughness: 0.23,
    });
  box(root, ink, 0, 0.26, 0, 3.86, 0.16, 1.48, 0.05);
  for (let i = -3; i <= 3; i++)
    box(root, steel, i * 0.48, 0.36, 0, 0.15, 0.1, 1.53);
  for (let k of signs) box(root, silver, 0, 0.38, k * 0.73, 3.94, 0.16, 0.1);
  hull(body, paint, [
    [-2.06, 0.31, 0.78, 0.58, 0.76],
    [-1.88, 0.26, 0.88, 0.78, 0.81],
    [-1.31, 0.25, 0.9, 0.84, 0.84],
    [0.54, 0.25, 0.88, 0.74, 0.84],
    [1.67, 0.25, 0.9, 0.68, 0.79],
    [2.1, 0.32, 0.79, 0.49, 0.71],
  ]);
  hull(body, glass, [
    [-1.8, 1, 0.8, 0.06, 0.73],
    [-1.25, 1, 0.79, 0.52, 0.61],
    [-0.92, 1, 0.79, 0.58, 0.62],
    [0.24, 0.97, 0.8, 0.58, 0.62],
    [1.18, 0.92, 0.78, 0.06, 0.72],
  ]);
  box(body, paint, -0.48, 1.55, 0, 1.62, 0.075, 1.26, 0.037);
  for (let k of signs) {
    box(body, paint, -1.48, 1.29, k * 0.7, 0.16, 0.72, 0.1, 0.04).rotation.z =
      -0.8;
    box(body, ink, -0.42, 1.27, k * 0.73, 0.09, 0.55, 0.07).rotation.x =
      -k * 0.29;
    box(body, paint, 0.72, 1.26, k * 0.71, 0.08, 1.1, 0.07).rotation.z = 0.99;
    box(trim, ink, 0.66, 1.05, k * 0.91, 0.23, 0.11, 0.23, 0.05);
    for (let x of [-1, 0.06])
      box(trim, silver, x, 0.88, k * 0.889, 0.21, 0.042, 0.035, 0.017);
    box(trim, white, 2.045, 0.76, k * 0.57, 0.14, 0.084, 0.4, 0.035);
    box(trim, 0xff2036, -2.034, 0.82, k * 0.58, 0.09, 0.13, 0.38, 0.03);
    box(body, ink, 0, 0.29, k * 0.89, 3.84, 0.1, 0.06);
    for (let x of [-1.34, 1.34]) {
      cyl(body, ink, x, 0.42, k * 0.87, 0.466, 0.108, true);
      let w = group(root, x, 0.42, k * 0.93);
      wheels.push([w, k]);
      cyl(w, 0x101419, 0, 0, 0, 0.415, 0.25, true);
      cyl(w, silver, 0, 0, k * 0.13, 0.293, 0.026, true);
      cyl(w, ink, 0, 0, k * 0.15, 0.263, 0.02, true);
      for (let j = 0; j < 5; j++)
        box(w, silver, 0, 0, k * 0.17, 0.048, 0.53, 0.025, 0.01).rotation.z =
          j * 0.628;
      cyl(w, steel, 0, 0, k * 0.19, 0.075, 0.04, true);
    }
  }
  box(trim, ink, 2.1, 0.54, 0, 0.055, 0.27, 1.25, 0.025);
  box(trim, white, 2.14, 0.54, 0, 0.02, 0.125, 0.46);
  return { root, body, trim, wheels, paint };
}
const floor = box(s, 0x090e15, 0, -0.12, 0, 200, 0.2, 200);
floor.material = new T.MeshStandardMaterial({
  color: 0x03060b,
  roughness: 1,
  envMapIntensity: 0.06,
});
const pitch = 5.6,
  X = (i) => (i - 1.5) * pitch;
box(s, ink, 0, 0.13, 0, 22.7, 0.26, 4.9, 0.1);
for (let k of signs) {
  box(s, steel, 0, 0.32, k * 0.74, 22.5, 0.24, 0.18);
  box(s, yellow, 0, 0.27, k * 2.34, 22.4, 0.02, 0.052);
  for (let i = -25; i <= 25; i++)
    box(s, i % 2 ? steel : silver, i * 0.44, 0.44, k * 0.74, 0.18, 0.06, 0.23);
}
function beam(p, c, a, b, w, d) {
  let l = a.distanceTo(b),
    m = box(p, c, 0, 0, 0, w, l, d, 0.05);
  m.position.lerpVectors(a, b, 0.5);
  m.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  return m;
}
const V = (...a) => new T.Vector3(...a);
function robot(i, k) {
  let base = group(s, X(i) + k * 1.85, 0.26, -1.74);
  box(base, steel, 0, 0.08, 0, 1, 0.16, 1, 0.06);
  cyl(base, ink, 0, 0.21, 0, 0.47, 0.15);
  cyl(base, yellow, 0, 0.45, 0, 0.39, 0.37);
  let turret = group(base, 0, 0.87, 0);
  box(turret, yellow, 0, -0.17, 0, 0.56, 0.63, 0.5, 0.1);
  let upper = group(turret),
    elbow = group(upper, 0, 1.85, 0),
    wrist = group(elbow, 0, 1.68, 0);
  for (let [joint, L, w] of [
    [upper, 1.85, 0.39],
    [elbow, 1.68, 0.28],
    [wrist, 0.41, 0.14],
  ]) {
    box(joint, joint === wrist ? steel : yellow, 0, L / 2, 0, w, L, w, 0.06);
    if (joint !== wrist) {
      box(joint, ink, -w * 0.54, L * 0.5, 0, 0.07, L * 0.7, 0.13, 0.03);
      box(joint, steel, w * 0.62, L * 0.48, 0, 0.065, L * 0.72, 0.08);
    }
    for (let [c, q, t] of [
      [yellow, 0.83, 1.52],
      [ink, 0.65, 1.58],
      [steel, 0.49, 1.63],
      [ink, 0.24, 1.68],
    ])
      cyl(joint, c, 0, 0, 0, w * q, w * t, true);
  }
  cyl(wrist, ink, 0, 0.36, 0, 0.11, 0.22);
  cyl(wrist, steel, 0, 0.52, 0, 0.043, 0.13);
  let sparks = group(wrist, 0, 0.59, 0);
  for (let j = 0; j < 18; j++) {
    let a = j * 2.4;
    beam(
      sparks,
      new T.MeshBasicMaterial({ color: j % 3 ? 0xff9400 : white }),
      V(0, 0, 0),
      V(Math.cos(a) * 0.45, 0.3 * Math.sin(j), Math.sin(a) * 0.45),
      0.015,
      0.015,
    );
  }
  return (t, move) => {
    let dx = -k * (1.12 + 0.43 * Math.sin(t * 12)),
      dz = 1.55 + 0.52 * Math.sin(t * 6.28 + k),
      dy = 1.42 + move * 0.58 + 0.22 * Math.cos(t * 12);
    let h = Math.hypot(dx, dz),
      b = Math.acos(
        T.MathUtils.clamp(
          (h * h + dy * dy - 1.85 ** 2 - 1.68 ** 2) / (2 * 1.85 * 1.68),
          -1,
          1,
        ),
      );
    turret.rotation.y = -Math.atan2(dz, dx);
    upper.rotation.z =
      Math.atan2(dy, h) -
      Math.PI / 2 +
      Math.atan2(1.68 * Math.sin(b), 1.85 + 1.68 * Math.cos(b));
    elbow.rotation.z = -b;
    wrist.rotation.z = Math.PI - upper.rotation.z + b;
    sparks.visible =
      i === 0 && move === 0 && t > 0.32 && t < 0.86 && Math.sin(t * 110) > -0.3;
    sparks.scale.setScalar(0.4 + 0.6 * Math.abs(Math.sin(t * 80)));
  };
}

const strip = new T.MeshBasicMaterial({ color: 0xb9ecff });
for (let k of signs) {
  box(s, strip, 0, 0.145, k * 2.455, 22.38, 0.025, 0.022);
  for (let i = 0; i < 4; i++) {
    let x = X(i);
    box(s, steel, x, 0.35, k * 1.19, 5.48, 0.15, 0.09);
    box(s, strip, x, 0.435, k * 1.19, 5.28, 0.012, 0.035);
    if (k < 0) continue;
    let cabinet = group(s, x, 0.26, -2);
    box(cabinet, steel, 0, 0.55, 0, 0.92, 1.1, 0.52, 0.04);
    box(cabinet, ink, 0, 0.74, 0.27, 0.64, 0.44, 0.03);
    for (let j = 0; j < 5; j++)
      box(cabinet, ink, 0, 0.14 + j * 0.056, 0.27, 0.6, 0.028, 0.03);
    box(cabinet, strip, 0, 0.8, 0.29, 0.5, 0.042, 0.016);
  }
}
let arms = [];
for (let i = 0; i < 4; i++) {
  for (let k of signs) {
    if (i < 3) arms.push(robot(i, k));
    let post = group(s, X(i) + k * 2.49, 0.26, -2);
    box(post, steel, 0, 0.63, 0, 0.11, 1.26, 0.11);
    for (let j = 0; j < 3; j++)
      cyl(
        post,
        [0x17df95, yellow, 0xf3503a][j],
        0,
        1.33 + j * 0.14,
        0,
        0.066,
        0.12,
      );
    box(s, steel, X(i) + k * 2.48, 0.27, 0, 0.045, 0.02, 4.45);
  }
  for (let j = 0; j < 7; j++)
    box(
      s,
      yellow,
      X(i) + j * 0.21 - 0.63,
      0.276,
      1.91,
      0.1,
      0.02,
      0.44,
    ).rotation.y = -0.4;
}
let scan = group(s, X(3), 0.26, 0);
for (let k of signs) {
  box(scan, ink, 0, 1.38, k * 1.52, 0.25, 2.76, 0.19);
  box(scan, 0x00e9cf, 0, 1.38, k * 1.41, 0.12, 2.76, 0.04);
}
box(scan, ink, 0, 2.8, 0, 0.25, 0.18, 3.22);
let laser = box(
  scan,
  new T.MeshBasicMaterial({
    color: 0x00ffce,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  }),
  0,
  1.45,
  0,
  0.02,
  2.52,
  2.8,
);
const $ = (q) => document.querySelector(q),
  cars = Array.from({ length: 5 }, vehicle);
const names = ["Overview", "Body", "Paint", "Fit-out", "Inspection"],
  titles = [
    "Assembly line",
    "Body welding",
    "Paint booth",
    "Final assembly",
    "Quality gate",
  ],
  notes = [
    "Follow the build from floor pan to finished car.",
    "The shell lowers onto the floor pan for joining.",
    "A cobalt finish replaces the bare metal.",
    "Mirrors, lights and four wheels come into place.",
    "Scan the vehicle and check simulated fastener data.",
  ];
let view = innerWidth < 700 ? 1 : 0,
  t = 0.31,
  run = true,
  rate = 1,
  count = 0,
  defect = false,
  held = false,
  fix = 0;

let tour = true,
  log = [],
  reworked = false;
function manual() {
  $("#tag").textContent = "SIMULATION   /   MANUAL";
  tour = false;
  $("#tour").classList.remove("on");
}
control.addEventListener("start", manual);
$("#tour").onclick = () => {
  if (tour) {
    manual();
    return;
  }
  tour = true;
  run = true;
  cam.zoom = 1;
  $("#tour").classList.add("on");
};
$("#csv").onclick = () => {
  let a = document.createElement("a");
  a.href =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      [
        "simulated_cycle,nominal_seconds,initial_torque_nm,rework,release_status",
        ...log,
      ].join("\n"),
    );
  a.download = "TAKT-simulation.csv";
  a.click();
};
function focus(i) {
  manual();
  view = i;
  let x = i ? X(i - 1) : 0;
  control.target.set(x, 1.6, 0);
  cam.position.set(x + 6, 9, 19);
  cam.zoom = 1;
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("on", j === i));
  $("#tag").textContent =
    "SIMULATION   /   " + (i ? "STATION 0" + i : "LINE 01");
  $("#title").textContent = titles[i];
  $("#info").textContent = notes[i];
  resize();
  control.update();
}
function resize() {
  let a = innerWidth / innerHeight,
    w = Math.max(view ? 8 : 26, (view ? 8 : 13) * a);
  Object.assign(cam, {
    left: -w / 2,
    right: w / 2,
    top: w / a / 2,
    bottom: -w / a / 2,
  });
  cam.updateProjectionMatrix();
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  r.setSize(innerWidth, innerHeight);
}
onresize = resize;
names.forEach((name, i) => {
  let b = document.createElement("button");
  b.textContent = (i ? "0" + i + " " : "") + name;
  b.onclick = () => focus(i);
  $("nav").append(b);
});
focus(view);
tour = true;
$("#tour").classList.add("on");
$("#reset").onclick = () => focus(view);
$("#play").onclick = () => (run = !run);
$("#speed").onclick = () => (rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1);
$("input").oninput = (e) => {
  run = false;
  t = e.target.value / 1000;
};
$("#fault").onclick = () => {
  if (fix || held || reworked) return;
  defect = !defect;
  if (defect) {
    focus(4);
    t = 0.1;
    run = true;
  }
};
$("#repair").onclick = () => {
  held = false;
  fix = 1;
  run = true;
};
const ease = (a, b) => T.MathUtils.smoothstep(t, a, b);
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.15, (now - last) / 1000);
  last = now;
  if (fix) {
    fix = Math.max(0, fix - dt / 1.6);
    if (!fix) {
      reworked = true;
      defect = false;
      t = 0.74;
    }
  } else if (run && !held) t += (dt * rate) / 8;
  if (defect && !fix && t >= 0.68) {
    held = true;
    t = 0.68;
  }
  if (t >= 1) {
    t--;
    count++;
    log.push(
      [
        count,
        8,
        reworked ? 82 : 108 + (count % 5),
        reworked ? "yes" : "no",
        "pass",
      ].join(","),
    );
    reworked = false;
  }
  $("#stats").textContent = fix
    ? "RETESTING"
    : held
      ? "HOLD"
      : defect
        ? "FAULT ARMED"
        : !run
          ? "PAUSED"
          : "● RUN OK  /  " + count + " OUT";
  $("#play").textContent = run ? "Ⅱ Pause" : "▶ Play";
  $("#fault").textContent = defect ? "Defect armed" : "Inject defect";
  $("aside").hidden = !held;
  $("input").disabled = $("#play").disabled = held || !!fix;
  $("input").value = t * 1000;
  let travel = ease(0.78, 1),
    lift = ease(0.65, 0.78) + 1 - ease(0, 0.13);
  arms.forEach((f) => f(Math.min(t, 0.78), lift));
  scan.position.x =
    X(3) + 2.18 - 4.36 * ease(0.05, 0.71) + 4.36 * ease(0.72, 0.97);
  cars.forEach(({ root, body, trim, wheels, paint }, j) => {
    let i = j - 1;
    root.position.set(X(i + travel), 0.48, 0);
    root.visible = i >= 0 || travel > 0;
    root.scale.setScalar(i < 0 ? travel : i === 3 ? 1 - travel : 1);
    body.visible = i >= 0;
    body.position.y = i === 0 ? 1.24 * (1 - ease(0.02, 0.32)) : 0;
    paint.color
      .set(silver)
      .lerp(new T.Color(blue), i > 1 ? 1 : i === 1 ? ease(0.1, 0.68) : 0);
    trim.visible = i > 2 || (i === 2 && t > 0.29);
    wheels.forEach(([w, k]) => {
      w.visible = i > 2 || (i === 2 && t > 0.16);
      w.position.z = k * (0.93 + (i === 2 ? 1.1 * (1 - ease(0.16, 0.62)) : 0));
      w.scale.setScalar(i === 2 ? ease(0.16, 0.29) : 1);
      w.children.at(-1).material =
        defect && i === 3 && k === 1 && w.position.x > 0
          ? mats[yellow]
          : mats[steel];
    });
  });

  if (tour) {
    let step = (count + (innerWidth < 700 ? 1 : 0)) % 5,
      next = (step + 1) % 5;
    let f = ease(0.68, 1),
      a = innerWidth / innerHeight;
    let px = (j) => (j ? X(j - 1) : 0),
      span = (j) => Math.max(j ? 7.8 : 25, (j ? 7.4 : 12) * a);
    let x = T.MathUtils.lerp(px(step), px(next), f),
      w = T.MathUtils.lerp(span(step), span(next), f);
    let angle = 0.12 + 0.31 * Math.sin((count + t) * Math.PI * 0.8);
    control.target.set(x, 1.61, 0);
    cam.position.set(
      x + 20 * Math.sin(angle),
      7 + 1.4 * Math.cos((count + t) * Math.PI * 0.4),
      20 * Math.cos(angle),
    );
    Object.assign(cam, {
      left: -w / 2,
      right: w / 2,
      top: w / a / 2,
      bottom: -w / a / 2,
    });
    cam.updateProjectionMatrix();
    control.update();
    let i = f < 0.5 ? step : next;
    view = i;
    $("#tag").textContent =
      "CINEMATIC TOUR   /   " + (i ? "STATION 0" + i : "LINE 01");
    $("#title").textContent = titles[i];
    $("#info").textContent = notes[i];
    document
      .querySelectorAll("nav button")
      .forEach((b, j) => b.classList.toggle("on", j === i));
  }
  r.render(s, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
