import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const site = new URLSearchParams(location.search).has("site");
const size = Number(new URLSearchParams(location.search).get("size") || 1000);
const render = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
render.setSize(size, (size * 9) / 16);
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(render.domElement);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 110);
scene.background = null;
render.setClearAlpha(0);
const pi = Math.PI,
  tau = 2 * pi,
  cos = Math.cos,
  sin = Math.sin;
let seed = 241297;
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const ramp = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, a, b, c, d) => ramp(t, a, b) - ramp(t, c, d);
const color = (hex, roughness = 0.8, metalness = 0) =>
  new T.MeshStandardMaterial({ color: hex, roughness, metalness });
const chalk = color(0xf4f5f4),
  blue = color(0x1743bf, 0.48, 0.09),
  navy = color(0x0e2677),
  steel = color(0x8e9aa5, 0.47, 0.32),
  black = color(0x1b232c),
  glass = color(0x203c54, 0.17, 0.25),
  orange = color(0xff9d00),
  white = color(0xffffff),
  ink = color(0x111722);
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
function mesh(p, geo, m, x, y, z) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}
function box(p, m, x, y, z, w, h, d, r = 0) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
}
function cyl(p, m, x, y, z, r, h, n = 32, rb = r) {
  return mesh(p, new T.CylinderGeometry(r, rb, h, n), m, x, y, z);
}
function pin(p, m, a, b, r, n = 8) {
  const v = new T.Vector3(...a),
    w = new T.Vector3(...b),
    d = w.clone().sub(v),
    j = cyl(p, m, ...v.lerp(w, 0.5).toArray(), r, d.length(), n);
  j.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return j;
}
function tex(n, f) {
  let c = document.createElement("canvas");
  c.width = c.height = n;
  let x = c.getContext("2d");
  f(x, n);
  let t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function mineral(rgb, amplitude, scale) {
  const map = tex(512, (x, n) => {
    let buf = x.createImageData(n, n);
    for (let i = 0; i < n * n * 4; i += 4) {
      const c = (rand() + rand() - 1) * amplitude;
      for (let k = 0; k < 3; k++) buf.data[i + k] = rgb[k] + c;
      buf.data[i + 3] = 255;
    }
    x.putImageData(buf, 0, 0);
    for (let i = 0; i < 13000; i++) {
      x.fillStyle = rand() < 0.6 ? "#12172133" : "#fefefe35";
      x.beginPath();
      x.ellipse(rand() * n, rand() * n, rand() * 2.1, rand() * 1.4, rand() * tau, 0, tau);
      x.fill();
    }
  });
  map.colorSpace = T.SRGBColorSpace;
  map.repeat.set(scale, scale);
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.012, roughness: 1 });
}
const concrete = mineral([198, 202, 202], 28, 0.38),
  cement = mineral([227, 226, 222], 30, 0.35),
  asphalt = mineral([44, 48, 52], 43, 0.22);
const ao = tex(256, (x, n) => {
  let r = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, "#112239");
  r.addColorStop(0.37, "#112239aa");
  r.addColorStop(0.73, "#11223935");
  r.addColorStop(1, "#11223900");
  x.fillStyle = r;
  x.fillRect(0, 0, n, n);
});
function shadow(p, x, y, z, w, h, opacity = 0.24) {
  const o = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: ao, opacity, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  );
  o.rotation.x = -pi / 2;
  o.castShadow = o.receiveShadow = false;
  return o;
}
scene.add(new T.HemisphereLight(0xffffff, 0xd1d7ff, 2.06));
const sun = new T.DirectionalLight(0xfff7f4, 2.17);
scene.add(sun);
sun.position.set(-7, 19, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.015;
sun.shadow.bias = -0.00025;
Object.assign(sun.shadow.camera, { left: -12, right: 12, bottom: -12, top: 12, near: 0.5, far: 55 });
sun.shadow.camera.updateProjectionMatrix();
const floor = mesh(
  scene,
  new T.PlaneGeometry(130, 130),
  new T.ShadowMaterial({ color: 0x514e96, opacity: 0.12 }),
  0,
  0,
  0,
);
floor.rotation.x = -pi / 2;
floor.castShadow = false;
const world = group(scene);
const mark = tex(512, (c, n) => {
  c.clearRect(0, 0, n, n);
  c.fillStyle = "#102fa5";
  c.beginPath();
  c.moveTo(12, 344);
  c.lineTo(102, 182);
  c.lineTo(192, 344);
  c.fill();
  c.font = "bold 239px Times New Roman";
  c.fillText("AR", 202, 344, 302);
});
mark.colorSpace = T.SRGBColorSpace;
const markMat = new T.MeshBasicMaterial({ map: mark, transparent: true, depthWrite: false });
function label(p, x, y, z, w, a = 0) {
  const logo = mesh(p, new T.PlaneGeometry(w, w), markMat, x, y, z);
  logo.rotation.y = a;
  logo.castShadow = logo.receiveShadow = false;
}
const plant = group(world, 0, 0, -0.27);
cyl(plant, concrete, 0, 0.34, 0, 3.43, 0.59, 96);
cyl(plant, cement, 0, 0.68, 0, 3.4, 0.13, 96);
shadow(plant, 0, 0.75, -0.15, 7.6, 6.8, 0.53);
function silo(x, z, height, r, marked) {
  const p = group(plant, x, 0.75, z);
  p.rotation.y = 0.21;
  shadow(p, 0, 0.01, 0, 3 * r, 3 * r, 0.65);
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2 + pi / 4,
      dx = cos(a) * r * 0.81,
      dz = sin(a) * r * 0.81;
    box(p, navy, dx, 0.74, dz, 0.115, 1.48, 0.115);
    box(p, steel, dx, 0.06, dz, 0.26, 0.12, 0.26);
  }
  cyl(p, steel, 0, 0.99, 0, r, 0.82, 40, 0.16);
  cyl(p, chalk, 0, (height + 1.35) / 2, 0, r, height - 1.35, 64);
  cyl(p, blue, 0, 1.5, 0, r + 0.013, 0.29, 64);
  cyl(p, blue, 0, height - 0.37, 0, r + 0.016, 0.59, 64);
  cyl(p, navy, 0, height - 0.706, 0, r + 0.018, 0.05, 64);
  for (let y of [1.37, 2.1, height - 0.065, height]) {
    cyl(p, steel, 0, y, 0, r + 0.027, 0.044, 64);
  }
  if (marked && !site) {
    let g = new T.CylinderGeometry(r + 0.012, r + 0.012, r * 1.64, 48, 1, true, -0.86, 1.72);
    let logo = mesh(p, g, markMat, 0, height - 1.97, 0);
    logo.castShadow = false;
  }
  cyl(p, steel, 0, height + 0.11, 0, 0.2, 0.21);
  cyl(p, white, 0, height + 0.24, 0, 0.24, 0.055);
  for (let i = 0; i < 12; i++)
    pin(
      p,
      steel,
      [cos((tau * i) / 12) * r, height, sin((tau * i) / 12) * r],
      [cos((tau * i) / 12) * r, height + 0.33, sin((tau * i) / 12) * r],
      0.014,
    );
  for (let u of [0.18, 0.33]) {
    let ring = mesh(p, new T.TorusGeometry(r, 0.014, 5, 40), steel, 0, height + u, 0);
    ring.rotation.x = pi / 2;
  }
  for (let a of [-0.15, 0.15]) pin(p, steel, [-r - 0.05, 0.03, a], [-r - 0.05, height + 0.33, a], 0.023);
  for (let y = 0.15; y < height; y += 0.2) pin(p, steel, [-r - 0.05, y, -0.15], [-r - 0.05, y, 0.15], 0.015);
}
silo(-1.5, -0.21, 5.52, 0.91, true);
silo(-0.17, -1.7, 5.94, 0.91, true);
silo(1.26, -1.13, 4.85, 0.57, false);
const tower = group(plant, 1.35, 0.75, 0.25);
for (let x of [-0.78, 0.78])
  for (let z of [-0.62, 0.62]) {
    box(tower, blue, x, 1.56, z, 0.115, 3.1, 0.115);
    box(tower, steel, x, 0.06, z, 0.29, 0.1, 0.29);
  }
for (let x of [-0.78, 0.78]) for (let z of [-0.62, 0.62]) pin(tower, navy, [x, 0.1, z], [x, 1.65, -z], 0.04);
cyl(tower, steel, 0, 1.52, 0, 0.69, 1.04, 4, 0.17).rotation.y = pi / 4;
box(tower, blue, 0, 2.32, 0, 1.73, 1.22, 1.43, 0.028);
for (let j = 0; j < 19; j++) box(tower, navy, -0.81 + j * 0.09, 2.32, 0.724, 0.014, 1.21, 0.015);
for (let z of [-0.72, 0.72]) box(tower, steel, 0, 3, z, 1.92, 0.11, 0.28);
box(tower, white, 0, 3.36, 0, 1.88, 0.69, 1.58, 0.03);
box(tower, blue, 0, 3.735, 0, 1.99, 0.12, 1.75, 0.018);
box(tower, glass, 0, 3.36, 0.795, 1.73, 0.35, 0.025);
box(tower, glass, 0.95, 3.36, 0, 0.025, 0.35, 1.44);
for (let x = -0.86; x < 0.9; x += 0.35) box(tower, steel, x, 3.36, 0.82, 0.035, 0.4, 0.06);
box(tower, steel, 0, 1.81, 0, 2.14, 0.09, 1.93);
for (let x = -1; x <= 1; x += 0.5) pin(tower, orange, [x, 1.82, 0.93], [x, 2.22, 0.93], 0.019);
for (let y of [2, 2.22]) pin(tower, orange, [-1, y, 0.93], [1, y, 0.93], 0.021);
for (let x of [-1.01, 1.01]) {
  for (let z of [-0.93, -0.46, 0, 0.46, 0.93]) pin(tower, orange, [x, 1.82, z], [x, 2.22, z], 0.019);
  for (let y of [2, 2.22]) pin(tower, orange, [x, y, -0.93], [x, y, 0.93], 0.021);
}
pin(plant, steel, [-0.18, 6.94, -1.7], [1.43, 6.94, -1.7], 0.063);
pin(plant, steel, [1.43, 6.94, -1.7], [1.43, 5.63, -1.2], 0.063);
const conveyor = group(plant, -0.41, 1.86, 1.47);
conveyor.rotation.y = 0.2;
conveyor.rotation.z = 0.52;
box(conveyor, black, 0, 0, 0, 3.39, 0.13, 0.54);
for (let z of [-0.29, 0.29]) {
  box(conveyor, blue, 0, -0.03, z, 3.49, 0.19, 0.045);
  for (let i = -1.65; i < 1.7; i += 0.33) pin(conveyor, steel, [i, 0.08, z], [i, 0.23, z], 0.015);
  pin(conveyor, steel, [-1.67, 0.23, z], [1.67, 0.23, z], 0.016);
}
pin(plant, steel, [-0.44, 0.75, 1.59], [-0.44, 1.83, 1.59], 0.068);
const stonegeo = new T.DodecahedronGeometry(1, 0);
const stoneColors = [0x807992, 0xa19794, 0xb4aca1, 0x65647d, 0x716e7f, 0xc7c2b9];
const matRock = color(0xffffff);
const marker = new T.Object3D();
function instance(p, count) {
  let o = new T.InstancedMesh(stonegeo, matRock, count);
  p.add(o);
  o.frustumCulled = false;
  o.receiveShadow = o.castShadow = true;
  return o;
}
function place(o, i, x, y, z, w, h, d, a, b, c) {
  marker.position.set(x, y, z);
  marker.scale.set(w, h, d);
  marker.rotation.set(a, b, c);
  marker.updateMatrix();
  o.setMatrixAt(i, marker.matrix);
}
function pile(x, z, r, h, N) {
  const rocks = instance(plant, N);
  shadow(plant, x, 0.76, z, r * 3, r * 2.8, 0.62);
  cyl(plant, black, x, 0.75 + h * 0.41, z, 0.01, h * 0.82, 20, r * 0.9);
  for (let i = 0; i < N; i++) {
    let a = rand() * tau,
      l = Math.sqrt(rand()) * r,
      sz = (0.057 + rand() * 0.088) * Math.min(r, 1);
    place(
      rocks,
      i,
      x + l * cos(a),
      0.76 + h * (1 - l / r) * (0.7 + 0.3 * rand()),
      z + l * sin(a),
      sz,
      sz * 0.8,
      sz * 1.22,
      a,
      rand() * 6,
      rand() * 6,
    );
    rocks.setColorAt(i, new T.Color(stoneColors[Math.floor(rand() * 6)]));
  }
}
pile(-1.28, 1.69, 1.02, 1.04, 590);
pile(0.02, 2.28, 0.74, 0.74, 290);
pile(1.7, 1.98, 0.58, 0.58, 156);
// Vehicles. Local X is the forward direction.
function truck(mixer) {
  const p = group(world),
    cab = mixer ? white : blue;
  shadow(p, 0, 0.02, 0, 3.55, 1.19, 0.7);
  shadow(p, 0, 0.025, 0, 2.72, 1.03, 0.61);
  box(p, ink, 0, 0.31, 0, 2.21, 0.165, 0.59, 0.022);
  box(p, steel, -0.26, 0.412, 0, 1.64, 0.085, 0.66);
  const wheels = [];
  p.scale.setScalar(0.925);
  for (let x of [-0.82, -0.4, 0.814])
    for (let side of [-1, 1]) {
      let hub = group(p, x, 0.184, side * 0.323);
      wheels.push(hub);
      let tyre = cyl(hub, ink, 0, 0, 0, 0.185, 0.116, 22);
      tyre.rotation.x = pi / 2;
      cyl(hub, steel, 0, 0, 0, 0.112, 0.133, 20).rotation.x = pi / 2;
      cyl(hub, black, 0, 0, 0, 0.078, 0.14, 20).rotation.x = pi / 2;
      cyl(hub, steel, 0, 0, 0, 0.043, 0.152, 18).rotation.x = pi / 2;
      box(hub, steel, 0.071, 0, side * 0.071, 0.022, 0.018, 0.008);
    }
  box(p, cab, 0.839, 0.69, 0, 0.632, 0.677, 0.717, 0.046);
  box(p, cab, 0.8, 1.037, 0, 0.615, 0.065, 0.738, 0.03);
  box(p, glass, 0.919, 0.833, 0, 0.49, 0.31, 0.734, 0.04);
  box(p, cab, 1.132, 0.827, 0, 0.043, 0.33, 0.744, 0.012);
  box(p, glass, 1.152, 0.836, 0, 0.046, 0.284, 0.663, 0.023).rotation.z = 0.065;
  box(p, ink, 1.16, 0.468, 0, 0.043, 0.27, 0.491, 0.014);
  for (let y of [0.394, 0.461, 0.526]) box(p, steel, 1.19, y, 0, 0.023, 0.013, 0.456);
  box(p, steel, 1.125, 0.242, 0, 0.147, 0.109, 0.741, 0.016);
  box(p, orange, 1.207, 0.237, 0, 0.012, 0.071, 0.163);
  for (let sign of [-1, 1]) {
    box(p, white, 1.158, 0.34, sign * 0.297, 0.044, 0.078, 0.12, 0.01);
    box(p, orange, 1.16, 0.414, sign * 0.32, 0.042, 0.048, 0.074);
    pin(p, black, [1.07, 0.94, sign * 0.334], [1.07, 0.94, sign * 0.456], 0.014);
    box(p, black, 1.065, 0.872, sign * 0.45, 0.046, 0.146, 0.07, 0.014);
    box(p, steel, 0.175, 0.294, sign * 0.27, 0.47, 0.247, 0.184, 0.038);
    box(p, black, 0.154, 0.32, sign * 0.36, 0.039, 0.215, 0.015);
    box(p, ink, -0.609, 0.391, sign * 0.33, 0.839, 0.056, 0.132, 0.019);
    box(p, orange, -1.12, 0.32, sign * 0.273, 0.034, 0.092, 0.095);
  }
  let drum;
  if (mixer) {
    for (let sign of [-1, 1]) box(p, blue, -0.908, 0.69, sign * 0.183, 0.128, 0.53, 0.081);
    const mount = group(p, -0.29, 0.897, 0);
    mount.rotation.z = -0.146;
    drum = group(mount);
    const section = (x, w, r1, r2, m) => {
      const o = cyl(drum, m, x, 0, 0, r2, w, 36, r1);
      o.rotation.z = -pi / 2;
      return o;
    };
    section(-0.535, 0.374, 0.21, 0.432, white);
    section(-0.297, 0.102, 0.432, 0.45, blue);
    section(-0.14, 0.218, 0.45, 0.459, white);
    section(0.056, 0.176, 0.459, 0.453, blue);
    section(0.255, 0.222, 0.453, 0.404, white);
    section(0.435, 0.14, 0.404, 0.332, blue);
    section(0.56, 0.11, 0.332, 0.139, white);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      box(drum, white, -0.126, 0.456 * cos(a), 0.456 * sin(a), 0.19, 0.021, 0.021);
    }
    cyl(p, steel, -1.062, 1.138, 0, 0.232, 0.258, 8, 0.111);
    box(p, steel, -1.158, 0.797, 0, 0.123, 0.531, 0.174).rotation.z = -0.23;
    box(p, blue, -1.248, 0.52, 0, 0.351, 0.079, 0.192).rotation.z = 0.4;
    for (let x of [-1.12, -0.94]) pin(p, steel, [x, 0.35, 0.308], [x, 1.225, 0.308], 0.013);
    for (let y = 0.47; y < 1.23; y += 0.105) pin(p, steel, [-1.12, y, 0.308], [-0.94, y, 0.308], 0.012);
    if (!site) label(p, 0.82, 0.55, 0.362, 0.32);
  } else {
    box(p, navy, -0.368, 0.52, 0, 1.527, 0.174, 0.69);
    box(p, steel, -0.37, 0.72, 0, 1.57, 0.41, 0.729, 0.023);
    for (let side of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        box(p, blue, -1.09 + i * 0.239, 0.736, side * 0.374, 0.04, 0.47, 0.041).rotation.z = -0.134;
      box(p, blue, -0.361, 0.961, side * 0.376, 1.61, 0.052, 0.04);
      box(p, navy, -0.361, 0.52, side * 0.375, 1.61, 0.052, 0.04);
    }
    box(p, blue, 0.424, 0.841, 0, 0.06, 0.681, 0.771);
    box(p, blue, 0.53, 1.152, 0, 0.279, 0.066, 0.784);
    const load = instance(p, 245);
    for (let i = 0; i < 245; i++) {
      const x = rand() * 1.35 - 0.678,
        z = rand() * 0.557 - 0.28;
      place(
        load,
        i,
        -0.367 + x,
        0.965 + 0.103 * (1 - Math.abs(x)) - 0.25 * Math.abs(z),
        z,
        0.093,
        0.09,
        0.076,
        rand() * 6,
        rand() * 6,
        rand() * 6,
      );
      load.setColorAt(i, new T.Color(0x252638 + (i % 2) * 0x111111));
    }
  }
  return (x, z, heading, s, k) => {
    p.visible = k > 0.002;
    p.position.set(x, 1.054, z);
    p.rotation.y = heading;
    p.scale.setScalar(0.98 * k);
    for (const w of wheels) w.rotation.z = -s / 0.184;
    if (drum) drum.rotation.x = s * 1.25;
  };
}
const dump = truck(false),
  mixer = truck(true);
const canvas = document.createElement("canvas"),
  ctx = canvas.getContext("2d");
canvas.width = size;
canvas.height = (size * 9) / 16;
ctx.scale(size / 1600, size / 1600);
const bg = ctx.createLinearGradient(0, 0, 230, 900);
bg.addColorStop(0, "#eef2ff");
bg.addColorStop(0.58, "#dce4ff");
bg.addColorStop(1, "#b2bef5");
const objects = [];
function growth(p, at, duration = 0.46, mode = "grow", bounce = 0.09) {
  const scale = p.scale.clone(),
    pos = p.position.clone(),
    rot = p.rotation.clone();
  objects.push((t) => {
    const f = (t - at) / duration,
      k = ease(f / 0.8) + bounce * pulse(f, 0.55, 0.78, 0.78, 1);
    p.visible = f > 0.03;
    if (!p.visible) return;
    if (mode === "grow") p.scale.copy(scale).multiplyScalar(k);
    if (mode === "rise") p.scale.y = scale.y * k;
    if (mode === "flip") {
      p.scale.copy(scale).multiplyScalar(ease(f * (site ? 3.8 : 1.55)));
      const angle = pi * 0.5 * (1 - ease(f));
      if (!site) p.rotation.x = rot.x + angle;
      else if (Math.abs(pos.x) > Math.abs(pos.z)) p.rotation.z = Math.sign(pos.x) * angle;
      else p.rotation.x = -Math.sign(pos.z) * angle;
      p.position.y = pos.y + 1.1 * (1 - k);
    }
    if (mode === "land") {
      p.scale.copy(scale).multiplyScalar(ease(f * 2));
      p.position.y = pos.y + 2.4 * (1 - k);
    }
  });
  return p;
}
const tileIvory = 0xf6f5ff,
  field = 0x80d7aa,
  grass = 0x8be6bc,
  roadTone = 0x35385d,
  softBlue = 0x8fb5fb;
const paints = [];
function dye(tone, at = 5.65, base = tileIvory, len = 0.55) {
  const m = color(base);
  paints.push((t) => m.color.lerpColors(new T.Color(base), new T.Color(tone), ramp(t, at, at + len)));
  return m;
}
const tiles = group(world, 0, 1, 0);
const base = group(tiles, 0, 0, 0);
box(base, color(0x787ddc), 0, -0.73, 0, 14.88, 0.46, 14.88, 0.13);
box(base, color(0xb9c1fc), 0, -0.41, 0, 14.92, 0.28, 14.92, 0.08);
box(base, color(0xb2bce7), 0, -0.25, 0, 14.94, 0.11, 14.94, 0.05);
growth(base, 1.05, 0.8, "grow", 0);
const ground = shadow(world, 0, 0.005, 0, 28, 28, 0.33);
growth(ground, 0.4, 1.7, "grow", 0);
const axis = group(scene, 0, 0.78, 0);
for (let i = -10; i <= 10; i++)
  for (let j = 0; j < 2; j++) {
    let line = box(
      axis,
      new T.MeshBasicMaterial({ color: 0x96b5ed, transparent: true, opacity: 0.65 }),
      j ? i + 0.5 : 0,
      0,
      j ? 0 : i + 0.5,
      j ? 0.012 : 22,
      0.01,
      j ? 22 : 0.012,
    );
    line.castShadow = false;
    line.receiveShadow = false;
  }
objects.push((t) => {
  if (site && t > 9) t = 2 * (10 - t);
  axis.visible = t < 2;
  axis.scale.setScalar(0.36 + 0.64 * ramp(t, 0, 1.34));
  for (const o of axis.children) o.material.opacity = 0.7 * (1 - ramp(t, 1.3, 2));
});
// 반복할 때 마을이 작아진 자리에 처음의 아홉 타일이 다시 떠오른다.
const core = group(scene, 0, 1, 0);
function centerTile(x, z) {
  const tile = box(core, x || z ? navy : blue, x, -0.107, z, 0.966, 0.218, 0.966, 0.056);
  const delay = 0.045 * (x + z + 2);
  objects.push((t) => {
    const lift = 1 - ramp(t, delay, delay + 0.29) + ramp(t, 9.56 + delay, 10);
    const spread = 1 + 0.24 * lift;
    tile.position.set(x * spread, -0.107 + (1.02 - delay * 2) * lift, z * spread);
    tile.rotation.x = -z * 0.35 * lift;
    tile.rotation.z = x * 0.35 * lift;
  });
}
for (let x = -7; x <= 7; x++)
  for (let z = -7; z <= 7; z++) {
    let n = Math.max(Math.abs(x), Math.abs(z)),
      r = Math.hypot(x, z);
    if (n < 2) {
      if (site) centerTile(x, z);
      continue;
    }
    let access = (z === 3 && x >= -6 && x <= 3) || (x === 3 && z >= -6 && z <= 3);
    const roadside = x === -6 || x === -5;
    let lawn =
      x === 7 || z === 7 || z === -7 || x === -7 || (x < -2 && z < -2) || (z > 3 && x < 1) || (x < -2 && z > 0);
    let tint = lawn ? (rand() < 0.6 ? grass : field) : 0xd7dff6;
    if (z === 6 && x >= -3) tint = 0x61bdf3;
    if (roadside) tint = 0xa8b1d3;
    if (access) tint = roadTone;
    const blank = site ? 0xd5ddf7 : tileIvory;
    const roadStart = site ? 2.64 + 0.09 * Math.abs(Math.min(x, z)) : 2.8;
    const material = dye(tint, access ? roadStart : 5.58 + 0.08 * r, access ? 0xaaa9c2 : blank);
    const side = site ? 0.95 : 0.974;
    const tile = box(tiles, material, x, -0.107, z, side, 0.218, side, 0.056);
    const start = 0.39 + (n - 2) * 0.145 + 0.042 * rand();
    growth(tile, start, 0.52, "flip", 0.033);
    if (access && x !== 3 && x % 2 === 0) growth(box(tiles, white, x, 0.009, z, 0.41, 0.015, 0.04), 3, 0.2);
    if (access && z !== 3 && z % 2 === 0) growth(box(tiles, white, x, 0.009, z, 0.04, 0.015, 0.41), 3, 0.2);
  }
const badge = group(tiles);
box(badge, blue, 0, -0.095, 0, 2.975, 0.23, 2.975, 0.074);
const print = tex(1024, (c, n) => {
  c.fillStyle = "white";
  c.beginPath();
  c.moveTo(68, 662);
  c.lineTo(212, 359);
  c.lineTo(356, 662);
  c.fill();
  c.font = "bold 435px Times New Roman";
  c.fillText("AR", 394, 662, 568);
});
print.colorSpace = T.SRGBColorSpace;
const decal = mesh(
  badge,
  new T.PlaneGeometry(3, 3),
  new T.MeshBasicMaterial({ map: print, transparent: true }),
  0,
  0.025,
  0,
);
decal.rotation.x = -pi / 2;
decal.castShadow = false;
badge.visible = !site;
badge.rotation.y = pi / 4;
objects.push((t) => {
  badge.position.y = 1.01 * (1 - ramp(t, 0, 0.42)) - 0.1 * pulse(t, 0.28, 0.4, 0.4, 0.5);
  badge.rotation.y = (pi / 4) * (1 - ramp(t, 0.32, 0.78));
});
plant.scale.setScalar(0.88);
plant.rotation.y = 0.49;
plant.position.set(-0.38, 0.48, -0.6);
const factoryParts = plant.children.slice();
for (let k = 0; k < factoryParts.length; k++) {
  let child = factoryParts[k];
  const start = k < 3 ? 1.32 : k < 6 ? 1.5 + 0.12 * (k - 3) : k === 6 ? 1.93 : k < 11 ? 2.08 : 2.14;
  if (k >= 11) {
    const pivot = group(plant, 0, 0.75, 0);
    child.position.y -= 0.75;
    pivot.add(child);
    growth(pivot, start + 0.012 * (k - 11), 0.49, "grow", 0.014);
    continue;
  }
  if (k === 9) {
    growth(child, 2.04, 0.53, "grow", 0.02);
    continue;
  }
  growth(child, start, k < 3 ? 0.38 : 0.64, k < 2 || (site && k === 2) ? "grow" : "rise", 0.035);
}
const storage = group(tiles, -3.77, 0.02, 0.17);
for (let i = -1; i <= 1; i++) {
  const bin = group(storage, 0, 0, 1.42 * i);
  box(bin, steel, 0, 0.07, 0, 1.35, 0.12, 1.35, 0.025);
  for (let side of [-1, 1]) box(bin, chalk, 0, 0.3, 0.625 * side, 1.38, 0.56, 0.075, 0.02);
  box(bin, chalk, -0.64, 0.31, 0, 0.1, 0.57, 1.35, 0.023);
  const gravel = instance(bin, 185);
  for (let j = 0; j < 185; j++) {
    const a = rand() * tau,
      l = Math.sqrt(rand()) * 0.63,
      s = 0.072 + 0.07 * rand();
    place(
      gravel,
      j,
      l * cos(a),
      0.29 + (0.63 - l) * 1.12,
      l * sin(a),
      s,
      s * 0.78,
      s * 1.21,
      a,
      rand() * 6,
      rand() * 5,
    );
    gravel.setColorAt(j, new T.Color(stoneColors[(i + 1) * 2 + (j % 2)]));
  }
  growth(bin, 1.52 + 0.15 * (i + 1), 0.47, "grow");
}
const belt = instance(plant, 60);
for (let i = 0; i < 60; i++) belt.setColorAt(i, new T.Color(stoneColors[i % 6]));
objects.push((t) => {
  belt.visible = t > 2.58;
  for (let i = 0; i < 60; i++) {
    const p = (t * 1.2 + (i / 60) * 3) % 1,
      sz = (0.04 + (i % 5) * 0.016) * pulse(p, 0, 0.09, 0.9, 1);
    place(
      belt,
      i,
      -1.75 + 2.67 * p,
      1.27 + 1.57 * p,
      1.76 - 0.54 * p + 0.147 * sin(i * 3.74),
      sz,
      sz * 0.86,
      sz * 1.14,
      i * 0.43,
      i,
      i * 1.4,
    );
  }
  belt.instanceMatrix.needsUpdate = true;
});

for (let i = 0; i < 2; i++) {
  const ring = mesh(
    tiles,
    new T.RingGeometry(0.945, 1, 90),
    new T.MeshBasicMaterial({ color: i ? 0xfaffff : 0x38baf4, transparent: true, side: T.DoubleSide }),
    0,
    0.033,
    0,
  );
  ring.rotation.x = -pi / 2;
  ring.castShadow = false;
  ring.receiveShadow = false;
  objects.push((t) => {
    const phase = (t - 2.7 - 0.18 * i) / 1.22;
    ring.visible = phase > 0 && phase < 1;
    ring.scale.setScalar(1 + 5.33 * ease(phase));
    ring.material.opacity = 0.96 * (1 - ramp(phase, 0.48, 1));
  });
}
objects.push((t) => {
  const l = 3.78 * ramp(t, 3.24, 4.8),
    r = 3.22 * ramp(t, 3.75, 5.19);
  dump(-0.27 - l, 3, pi, l, ramp(t, 2.88, 3.3));
  mixer(3, 1.58 - r, pi / 2, r, ramp(t, 3.18, 3.61));
});
// Road sections are added to a prepared foundation. The dump truck stops at the edge.
for (let j = -7; j <= 7; j++) {
  const seg = group(tiles, -5.5, 0, j);
  box(seg, color(0x32375a), 0, 0.079, 0, 1.982, 0.14, 1.002, 0.018);
  for (let x of [-0.87, 0.87]) box(seg, chalk, x, 0.151, 0, 0.053, 0.009, 1);
  box(seg, orange, 0, 0.151, 0, 0.037, 0.01, 1);
  for (let x of [-1.11, 1.11]) box(seg, chalk, x, 0.093, 0, 0.163, 0.18, 0.97, 0.021);
  if (j === 2 || j === 3) seg.children.slice(-1)[0].visible = false;
  growth(seg, 4.76 + 0.103 * Math.abs(j - 3), 0.36, "grow", 0.032);
}
function building(x, z, breadth, depth, floors, start, tint, bare) {
  const b = group(tiles, x, 0.01, z);
  const wall = dye(tint, 6.05 + 0.035 * (x - z), 0xf4f4ff),
    win = dye(0x6e93c9, 6.22, 0xd0d8f1),
    roof = dye(0x65cdad, 6.32, 0xf7f7fb);
  const fs = 0.8;
  for (let j = 0; j < floors; j++) {
    const floor = group(b, 0, j * fs, 0);
    box(floor, chalk, 0, 0.063, 0, breadth, 0.125, depth, 0.034);
    for (let k of [-1, 1])
      for (let l of [-1, 1])
        box(floor, concrete, k * (breadth / 2 - 0.14), 0.428, l * (depth / 2 - 0.14), 0.18, 0.81, 0.18, 0.021);
    const skin = group(floor);
    box(skin, wall, 0, 0.465, 0, breadth - 0.094, 0.693, depth - 0.094, 0.046);
    for (let s = -1; s <= 1; s += 2) {
      for (let k = -1; k <= 1; k++)
        box(skin, win, breadth * k * 0.296, 0.487, s * (depth / 2 - 0.034), breadth * 0.171, 0.322, 0.05, 0.021);
      for (let k = -1; k <= 1; k++)
        box(skin, win, s * (breadth / 2 - 0.034), 0.487, depth * k * 0.293, 0.05, 0.322, depth * 0.171, 0.021);
    }
    growth(floor, start + 0.195 * j, 0.284, "rise", 0.015);
    growth(skin, start + (bare ? 0.67 : 0.16) + 0.19 * j, 0.34, "rise", 0.02);
  }
  const top = group(b, 0, floors * fs, 0);
  box(top, chalk, 0, 0.065, 0, breadth + 0.04, 0.132, depth + 0.04, 0.029);
  box(top, roof, 0, 0.16, 0, breadth - 0.3, 0.085, depth - 0.3, 0.02);
  box(top, chalk, -breadth * 0.16, 0.24, -depth * 0.18, breadth * 0.42, 0.28, depth * 0.38, 0.032);
  growth(top, start + floors * 0.195, 0.32, "grow", 0.06);
  const occlude = shadow(b, 0, 0.01, 0, breadth * 1.8, depth * 1.83, 0.4);
  growth(occlude, start, 0.4);
}
building(5.22, -4.48, 2.35, 2.65, 4, 5.22, 0xe9f2ff, true);
building(5.68, 1.75, 1.72, 1.63, 2, 5.68, 0xffbd8e, false);
building(5.76, -1.39, 1.58, 1.36, 1, 5.95, 0xf4f2ff, false);
building(1.45, -5.09, 1.86, 2.13, 4, site ? 4.27 : 5.78, 0xbbd7fb, site);
building(-0.99, -5.03, 2.31, 1.95, 2, site ? 3.73 : 5.6, 0xf6eee1, site);
function pine(x, z, h, start, conic = false) {
  const tree = group(tiles, x, 0.009, z);
  tree.scale.setScalar(h);
  shadow(tree, 0.04, 0.01, 0, 1.25, 1.25, 0.45);
  cyl(tree, color(0x715b67), 0, 0.25, 0, 0.062, 0.5, 9);
  const leaf = dye(
    [0x2db488, 0x68c591, 0x32bbaf, 0x80d99f][Math.floor(rand() * 4)],
    5.84 + 0.54 * rand(),
    0xb7dfda,
  );
  if (conic) {
    cyl(tree, leaf, 0, 0.713, 0, 0.018, 0.94, 9, 0.384);
    cyl(tree, leaf, 0, 1.005, 0, 0.017, 0.72, 9, 0.3);
  } else {
    const l = mesh(tree, new T.DodecahedronGeometry(0.365, 1), leaf, 0, 0.688, 0);
    l.scale.y = 1.27;
  }
  growth(tree, start, 0.387, "grow", 0.12);
}
function home(x, z, hue, start) {
  const p = group(tiles, x, 0.008, z);
  shadow(p, 0.04, 0.016, 0, 1.91, 1.63, 0.36);
  box(p, chalk, 0, 0.37, 0, 1.1, 0.735, 0.92, 0.031);
  const roof = dye(hue, 6.22, 0xdee4f6);
  for (let i of [-1, 1]) {
    box(p, roof, 0.284 * i, 0.818, 0, 0.728, 0.121, 1.13, 0.031).rotation.z = -0.526 * i;
    box(p, glass, 0.556 * i, 0.419, 0, 0.023, 0.232, 0.317);
  }
  box(p, blue, -0.211, 0.242, 0.47, 0.228, 0.471, 0.035);
  box(p, glass, 0.244, 0.412, 0.47, 0.312, 0.223, 0.032);
  box(p, chalk, 0.32, 0.9, -0.216, 0.13, 0.331, 0.175);
  growth(p, start, 0.41, "grow");
}
for (let i = 0; i < 8; i++) {
  const x = -3.7 + i * 1.44;
  if (i !== 3 && i !== 4 && i !== 7) home(x, 4.48, [0xfd936a, 0x7cb4fd, 0xffbd7b][i % 3], 5.6 + i * 0.076);
  pine(x + 0.64, 4.47, 0.73, 5.55 + i * 0.076, !!(i % 2));
}
for (let i = 0; i < 18; i++)
  pine(-7.04, (i - 8.5) * 0.774, 0.55 + rand() * 0.45, 5.56 + 0.07 * (i % 10), i % 2 === 0);
for (let i = 0; i < 16; i++) pine(7.02, (i - 8) * 0.79, 0.72 + rand() * 0.6, 5.75 + 0.055 * (i % 8), i % 3 === 1);
for (let i = 0; i < 14; i++)
  pine(-4 + rand() * 1.81, -6.88 + rand() * 4.82, 0.74 + rand() * 0.86, 4.95 + i * 0.099, i % 2 === 1);
for (let i = 0; i < 14; i++) pine(-4.12 + i * 0.801, -6.75, 0.84 + rand() * 0.83, 5.25 + i * 0.086, i % 2 === 0);
for (let i = 0; i < 7; i++)
  pine(-4 + rand() * 1.16, 5.34 + rand() * 1.7, 0.63 + rand() * 0.57, 5.44 + i * 0.096, !!(i % 2));
for (let i = 0; i < 8; i++) {
  const l = group(tiles, -2.7 + 1.31 * i, 0.024, 5.89 + 0.21 * sin(i * 3.6));
  box(l, white, 0, 0, 0, 0.51, 0.02, 0.063, 0.01);
  box(l, white, 0.31, 0, 0.18, 0.324, 0.02, 0.063, 0.01);
  growth(l, 6.23 + i * 0.063, 0.41);
}
for (let i = 0; i < 7; i++)
  growth(box(tiles, cement, 0.67, 0.12, 3.94 + i * 0.489, 1.11, 0.17, 0.508, 0.031), 6.16 + i * 0.052, 0.4);
for (let x of [0.126, 1.216]) {
  const rail = group(tiles, x, 0.2, 5.5);
  box(rail, blue, 0, 0.263, 0, 0.054, 0.077, 3.23);
  for (let i = 0; i <= 6; i++) box(rail, blue, 0, 0.13, (i - 3) * 0.52, 0.04, 0.26, 0.051);
  growth(rail, 6.52, 0.43, "rise");
}
for (let i = 0; i < 5; i++) {
  let dx = -3.29 + i * 1.0;
  const lane = group(tiles, dx, 0, 3);
  for (let k of [-1, 1]) box(lane, white, 0, 0.015, 0.453 * k, 0.97, 0.017, 0.042);
  growth(lane, 3.24 + i * 0.07, 0.36);
}
function view(t) {
  const finish = ramp(t, 7.72, 8.85),
    wider = ramp(t, 0, 1.99),
    mid = ramp(t, 2.57, 5.04);
  const h = 5.04 + 7.3 * wider + 3.46 * mid + 4.07 * finish;
  const cX = 0.186 * finish;
  const y = 0.94 + 1.64 * ramp(t, 1.39, 2.16) - 1.04 * mid;
  const target = new T.Vector3((((-h * 16) / 9) * cX) / Math.SQRT2, y, (((h * 16) / 9) * cX) / Math.SQRT2);
  const alt = 0.596 + 0.096 * (1 - ramp(t, 0.2, 2.2));
  camera.position.set(27 * cos(alt), 27 * Math.SQRT2 * sin(alt), 27 * cos(alt)).add(target);
  camera.lookAt(target);
  Object.assign(camera, { left: (-h * 8) / 9, right: (h * 8) / 9, bottom: -h / 2, top: h / 2 });
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function car(x, direction, paint) {
  const body = group(tiles, x, 0.16, 0);
  body.rotation.y = direction === 1 ? 0 : pi;
  shadow(body, 0, 0.01, 0, 1.35, 2);
  box(body, paint, 0, 0.22, 0, 0.58, 0.25, 1.13, 0.07);
  box(body, glass, 0, 0.39, -0.04, 0.5, 0.22, 0.69, 0.09);
  box(body, paint, 0, 0.5, -0.04, 0.45, 0.05, 0.5, 0.04);
  for (const side of [-1, 1]) {
    box(body, white, side * 0.17, 0.24, 0.56, 0.13, 0.07, 0.02);
    for (const axle of [-0.34, 0.34])
      cyl(body, black, side * 0.278, 0.105, axle, 0.105, 0.07, 16).rotation.z = pi / 2;
  }
  return (z) => {
    body.position.z = z;
    body.scale.setScalar(1 - ramp(Math.abs(z), 6.64, 7.42));
  };
}
const traffic = site && [car(-5.93, 1, orange), car(-5.07, -1, blue)];
function siteView(t) {
  const wide = ramp(t, 0.14, 1.55) - ramp(t, 9.27, 10);
  const h = 6.1 + 9.7 * wide;
  const y = 1.62 - 0.4 * wide;
  camera.position.set(21, y + 20, 21);
  camera.lookAt(0, y, 0);
  Object.assign(camera, { left: -h * 8 / 9, right: h * 8 / 9, bottom: -h / 2, top: h / 2 });
  camera.updateProjectionMatrix();
  world.scale.setScalar(1 - ramp(t, 9, 9.64));
  world.visible = t < 9.64;
  core.scale.setScalar(1 - ramp(t, 8.9, 9) + ramp(t, 9.38, 9.64));
  traffic[0](-7.5 + 4.55 * (t - 6.15));
  traffic[1](7.5 - 4.7 * (t - 6.64));
}

window.frame = (t) => {
  objects.forEach((f) => f(t));
  paints.forEach((f) => f(t));
  if (site) siteView(t);
  else view(t);
  render.render(scene, camera);
  ctx.fillStyle = site ? "#fff" : bg;
  ctx.fillRect(0, 0, 1600, 900);
  ctx.drawImage(render.domElement, 0, 0, 1600, 900);
  if (!site) drawLabels(t);
  return canvas.toDataURL("image/jpeg", 0.974);
};
function screenPos(x, y, z) {
  const p = new T.Vector3(x, y, z).project(camera);
  return [(p.x + 1) * 800, (1 - p.y) * 450];
}
function logo(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(43, -86);
  ctx.lineTo(86, 0);
  ctx.fill();
  ctx.font = "bold 126px Times New Roman";
  ctx.fillText("AR", 97, 0, 170);
  ctx.restore();
}
function cloud(x, y, mag, offset, t) {
  ctx.save();
  ctx.globalAlpha = 0.96 * ramp(t, 5.85 + offset, 6.65 + offset);
  ctx.translate(x + t * 9, y + Math.sin(t * 2.4 + offset) * 4);
  ctx.scale(mag, mag);
  const g = ctx.createLinearGradient(0, -44, 0, 14);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#edefff");
  ctx.fillStyle = g;
  for (let [xx, yy, r] of [
    [-27, 1, 15],
    [-14, -7, 20],
    [3, -10, 22],
    [23, 0, 15],
    [34, 5, 11],
    [0, 0, 18],
  ]) {
    ctx.beginPath();
    ctx.arc(xx, yy, r, 0, tau);
    ctx.fill();
  }
  ctx.restore();
}
function card(t, a, b, x, y, z, title, dx, dy) {
  const k = pulse(t, a, a + 0.26, b - 0.23, b);
  if (k < 0.01) return;
  const [px, py] = screenPos(x, y, z),
    endX = px + dx * k,
    endY = py + dy * k;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#1c399a";
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + dx * 0.46 * k, endY);
  ctx.lineTo(endX, endY);
  ctx.save();
  ctx.lineWidth = 5.4;
  ctx.strokeStyle = "#ffffffb5";
  ctx.stroke();
  ctx.restore();
  ctx.stroke();
  ctx.fillStyle = "#2851de";
  ctx.strokeStyle = "white";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, tau);
  ctx.fill();
  ctx.stroke();
  ctx.translate(endX, endY);
  ctx.scale(k, k);
  ctx.font = "800 34px Apple SD Gothic Neo, sans-serif";
  const w = ctx.measureText(title).width + 59;
  ctx.translate(dx < 0 ? -w : 0, 0);
  ctx.shadowColor = "#405ebc3b";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(0, -34, w, 68, 14);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#163aa9";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 29, 2);
  ctx.restore();
}
function drawLabels(t) {
  cloud(68, 273, 0.91, 0, t);
  cloud(1325, 129, 1.17, 0.3, t);
  cloud(826, 95, 0.69, 0.58, t);
  cloud(1380, 728, 0.72, 0.15, t);
  ctx.save();
  ctx.globalAlpha = pulse(t, 0.36, 0.86, 7.66, 8.02);
  ctx.fillStyle = "#132d88";
  logo(58, 76, 0.454);
  ctx.font = "700 25px Apple SD Gothic Neo, sans-serif";
  ctx.fillText("건설자재 생산 · 공급", 207, 71);
  ctx.restore();
  card(t, 2.35, 4.27, -3.82, 1.73, 0.92, "골재", -225, -118);
  card(t, 3.91, 7.94, -0.27 - 3.78 * ramp(t, 3.24, 4.8), 2.1, 3, "아스콘", -226, 95);
  card(t, 4.33, 7.94, 3, 2.2, 1.58 - 3.22 * ramp(t, 3.75, 5.19), "레미콘", 260, -120);
  card(t, 5.69, 7.94, -3.82, 1.73, 0.92, "골재", -208, -140);
  const reveal = ramp(t, 8.01, 8.68);
  if (reveal < 0.001) return;
  ctx.save();
  ctx.globalAlpha = reveal;
  ctx.translate(99, 310 - 17 * reveal);
  for (let j = 10; j >= 0; j--) {
    ctx.fillStyle = j ? "#142774" : "#1c41bd";
    logo(0, j + 64 * (1 - reveal), 1.25);
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = ramp(t, 8.34, 8.81);
  ctx.translate(95, 412 + 27 * (1 - ramp(t, 8.34, 8.81)));
  ctx.font = "800 68px Apple SD Gothic Neo, sans-serif";
  ctx.letterSpacing = "-2px";
  ctx.fillStyle = "#12214c";
  ctx.fillText("길과 건물의 재료를", 0, 0);
  ctx.fillText("만듭니다.", 0, 81);
  ctx.globalAlpha = ramp(t, 8.62, 8.96);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = "#304989";
  ctx.font = "700 32px Apple SD Gothic Neo, sans-serif";
  ctx.fillText("아스콘  ·  레미콘  ·  골재", 1, 159);
  ctx.restore();
}
