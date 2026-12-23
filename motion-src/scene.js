import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const site = new URLSearchParams(location.search).has("site");
const size = Number(new URLSearchParams(location.search).get("size") || 1000);
const render = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
render.setSize(size, size);
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(render.domElement);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 110);
scene.background = new T.Color("white");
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
  blue = color(0x113aba, 0.48, 0.09),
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
scene.add(new T.HemisphereLight(0xffffff, 0xd6e0fb, 1.92));
const sun = new T.DirectionalLight(0xfff6e6, 2.42);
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
  new T.ShadowMaterial({ color: 0x3b506e, opacity: 0.16 }),
  0,
  0,
  0,
);
floor.rotation.x = -pi / 2;
floor.castShadow = false;
const world = group(scene);
shadow(world, 0.45, 0.012, -0.2, 19, 17, 0.22);
const H = 1.25,
  A = 4.32,
  Z = 4.48,
  R = Z - A / Math.sqrt(3),
  side = A * 2 + (2 * pi * R) / 3,
  perimeter = side * 3;
function route(s, d = 0) {
  const k = Math.floor((s + A) / side),
    l = s - k * side;
  const b = (k * tau) / 3,
    phi = Math.max(0, (l - A) / R);
  const x = l <= A ? l : A + R * sin(phi),
    z = Z - R + R * cos(phi);
  return [x * cos(b) + z * sin(b) + d * sin(phi + b), z * cos(b) - x * sin(b) + d * cos(phi + b), phi + b];
}
function ribbon(p, m, s0, s1, d0, d1, top, depth = 0) {
  const n = Math.ceil((s1 - s0) * 10),
    verts = [],
    uv = [],
    ids = [];
  let edge = [
    [d1, top],
    [d0, top],
  ];
  if (depth) edge.push([d0, top - depth], [d1, top - depth], [d1, top]);
  const cols = edge.length;
  for (let i = 0; i <= n; i++) {
    let s = s0 + ((s1 - s0) * i) / n;
    edge.forEach(([d, h], k) => {
      const [x, z] = route(s, d);
      verts.push(x, h, z);
      uv.push(s, d + h);
      if (i > 0 && k > 0) {
        const a = cols * i + k;
        ids.push(a - cols - 1, a - 1, a, a - cols - 1, a, a - cols);
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ids);
  geo.computeVertexNormals();
  m.side = T.DoubleSide;
  return mesh(p, geo, m, 0, 0, 0);
}
ribbon(world, concrete, 0, perimeter, -1.19, 1.19, H - 0.24, 0.39);
ribbon(world, navy, 0, perimeter, -1.2, 1.2, H - 0.38, 0.065);
ribbon(world, cement, 0, perimeter, -1.24, 1.24, H - 0.2, 0.13);
for (let i = 0; i < 18; i++) {
  const [x, z, yaw] = route((i * perimeter) / 18);
  const support = group(world, x, 0, z);
  support.rotation.y = yaw;
  box(support, concrete, 0, 0.115, 0, 0.74, 0.21, 1.95, 0.04);
  box(support, cement, 0, 0.43, 0, 0.48, 0.54, 1.4, 0.045);
  box(support, concrete, 0, 0.56, 0, 0.53, 0.17, 1.93, 0.024);
  shadow(support, 0, 0.004, 0, 2.8, 4.2, 0.43);
}
const gap = 3.22;
function pavement(p, from, to) {
  ribbon(p, asphalt, from, to, -1.22, 1.22, H, 0.205);
  for (let d of [-1.118, 1.118]) ribbon(p, white, from, to, d - 0.025, d + 0.025, H + 0.009);
  for (let d of [-0.045, 0.045]) ribbon(p, orange, from, to, d - 0.021, d + 0.021, H + 0.008);
}
pavement(world, gap, perimeter - gap);
const strip = group(world);
pavement(strip, -gap, gap);
for (let i = 0; i < 72; i++) {
  const s = (i * perimeter) / 72;
  if (s < gap || s > perimeter - gap) continue;
  const [x, z, angle] = route(s, 1.19);
  const stud = box(world, steel, x, H + 0.055, z, 0.048, 0.148, 0.043);
  stud.rotation.y = angle;
}
ribbon(world, steel, gap + 0.03, perimeter - gap - 0.03, 1.165, 1.21, H + 0.155, 0.046);
for (let i = 0; i < 36; i++) {
  const s = (i * perimeter) / 36;
  if (s < gap || s > perimeter - gap) continue;
  const [x, z, angle] = route(s, 1.22);
  const stud = box(world, orange, x, H + 0.14, z, 0.042, 0.062, 0.025);
  stud.rotation.y = angle;
}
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
    let logo = mesh(p, g, markMat, 0, height - 1.88, 0);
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
const stoneColors = [0x73777a, 0x85807c, 0xb4aca1, 0x565859, 0x454c50, 0xc7c2b9];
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
      load.setColorAt(i, new T.Color(stoneColors[Math.floor(rand() * 6)]));
    }
  }
  return (s, dir) => {
    const [x, z, angle] = route(s, 0.56 * dir);
    p.position.set(x, H + 0.015, z);
    p.rotation.y = angle + (dir < 0 ? pi : 0);
    for (let w of wheels) w.rotation.z = (-s * dir) / 0.184;
    if (drum) drum.rotation.x = (s * 6 * pi) / perimeter;
  };
}
const mixer = truck(true),
  dump = truck(false);
// A single front section breaks up from left to right, then closes in the same direction.
const N = 1550,
  grit = instance(world, N),
  grains = [];
for (let i = 0; i < N; i++) {
  const v = i / N,
    z = (rand() - 0.5) * 2.25;
  const dark = i < N * 0.72;
  grit.setColorAt(
    i,
    new T.Color(
      (dark ? [0x262729, 0x353636, 0x555450, 0x464744] : [0xac9a7c, 0xc5bcad, 0x878077])[
        Math.floor(rand() * (dark ? 4 : 3))
      ],
    ),
  );
  grains.push({ v: (v * 13) % 1, x: rand(), y: rand(), a: rand(), z, sz: 0.059 + rand() * 0.076, dark });
}
const lerp = (x, y, a) => x + (y - x) * a;
function cycle(t) {
  const cut = ramp(t, 3.3, 6.1),
    fill = ramp(t, 11.2, 14.0);
  const L = cut > 0 && fill === 0 ? 1 - cut : fill > 0 ? fill : 1;
  strip.visible = L > 0.0002;
  strip.scale.x = Math.max(0.00001, L);
  strip.position.x = (1 - L) * gap * (fill > 0 ? -1 : 1);
  grit.visible = t >= 3.1 && t < 14.35;
  if (!grit.visible) return;

  for (let i = 0; i < N; i++) {
    const { v, x, y, z, a, sz, dark } = grains[i];
    let X = 0,
      Y = 0,
      Z = 0,
      k = 0,
      r = 0;
    if (t < 10.4) {
      if (dark) {
        const start = 3.3 + 2.8 * v - 0.15 * y;
        const p = (t - start) / (2.39 + 0.75 * x);
        if (p > 0 && p < 1) {
          const q = ease(p);
          X = lerp((2 * ease(v) - 1) * gap, -1.56, q) + 0.46 * z * sin(pi * p);
          Y = H - 0.06 + sin(pi * p) * (1.48 + 1.2 * x) + y * 0.26;
          Z = lerp(Zfront(z), 1.27 - 0.46 * a, q) + 0.71 * sin(pi * p);
          k = pulse(p, 0, 0.055, 0.87, 1);
          r = p * 6;
        }
      } else {
        const p = (t - (6.39 + v * 1.91)) / 1.57;
        if (p > 0 && p < 1) {
          X = lerp(0.14 + 0.52 * z, -1.55, p);
          Y = 1.2 + sin(p * pi) * (0.54 + 0.91 * a);
          Z = lerp(2.04 + 0.4 * x, 1.34 + 0.3 * x, p);
          k = pulse(p, 0, 0.14, 0.76, 1);
          r = p * 4;
        }
      }
    }
    if (t > 8.45) {
      const end = 11.2 + 2.8 * v + 0.18 * a,
        p = 1 - (end - t) / (1.93 + 0.65 * y);
      if (p > 0 && p < 1) {
        const q = ease(p);
        X = lerp(1.39, (2 * ease(v) - 1) * gap, q) + 0.63 * z * sin(pi * p);
        Y = lerp(1.98, H - 0.1, q) + sin(pi * p) * (0.83 + 1.04 * x);
        Z = lerp(0.34 + 0.25 * x, Zfront(z), q) + 0.56 * sin(pi * p);
        k = pulse(p, 0, 0.1, 0.92, 1);
        r = p * 7;
      }
    }
    k *= sz;
    place(grit, i, X, Y, Z, k, k * 0.91, k * 1.1, x + r, z + r, a + r);
  }
  grit.instanceMatrix.needsUpdate = true;
}
function Zfront(z) {
  return Z + z;
}
const belt = instance(plant, 54);
for (let i = 0; i < 54; i++) belt.setColorAt(i, new T.Color(stoneColors[i % 6]));
function process(t) {
  for (let i = 0; i < 54; i++) {
    const p = (t * 1.2 + (i / 54) * 3) % 1,
      sz = (0.024 + (i % 5) * 0.012 + 0.056 * pulse(t, 5.5, 7.4, 10.7, 11.6)) * pulse(p, 0, 0.09, 0.93, 1);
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
}
function aim(t) {
  const lift = pulse(t, 12.6, 16.77, 17.36, 20),
    arc = pulse(t, 0.2, 8.4, 8.4, 16.7);
  const a = 0.38 * (1 - lift) - 0.757 * arc,
    angle = 0.598 + 0.222 * arc + 0.84 * lift;
  const targetX = -1.35 * sin(2.63 * a) * 0.59,
    targetY = 2.16 * (1 - lift) + 1.1 * lift,
    targetZ = -1.22 * lift;
  camera.position.set(
    targetX + 30 * sin(a) * cos(angle),
    targetY + 30 * sin(angle),
    targetZ + 30 * cos(a) * cos(angle),
  );
  camera.lookAt(targetX, targetY, targetZ);
  camera.zoom = 10 / (8.39 + 0.43 * lift + 0.13 * arc);
  camera.updateProjectionMatrix();
}
window.frame = (t) => {
  aim(t);
  mixer((t * perimeter) / 20, 1);
  dump(-5.7 - (t * perimeter) / 20, -1);
  cycle(t);
  process(t);
  render.render(scene, camera);
  return render.domElement.toDataURL("image/jpeg", 0.979);
};
// Detail illustrations for the product selector.
window.detail = (which) => {
  const g = group(scene);
  world.visible = false;
  const view = (x, y, z, a, alt, w) => {
    camera.position.set(x + 30 * sin(a) * cos(alt), y + 30 * sin(alt), z + 30 * cos(a) * cos(alt));
    camera.lookAt(x, y, z);
    camera.zoom = 10 / w;
    camera.updateProjectionMatrix();
  };
  if (which === "mix" || which === "gravel") {
    const p = truck(which === "mix");
    p(0, 1);
    const lorry = world.children.at(-1);
    g.add(lorry);
    lorry.position.set(0, 0, 0);
    view(0, 0.61, 0, 0.72, 0.36, 1.73);
  } else if (which === "surface") {
    for (let i = 0; i < 3; i++) {
      const y = i * 0.76;
      box(g, [concrete, cement, asphalt][i], 0, y + 0.207, 0, 3.58, 0.403, 2.67, 0.04);
      if (i === 2) {
        for (let z of [-1.19, 1.19]) box(g, chalk, 0, y + 0.411, z, 3.504, 0.008, 0.059);
        for (let z of [-0.056, 0.056]) box(g, orange, 0, y + 0.411, z, 3.504, 0.008, 0.051);
      }
    }
    shadow(g, 0, 0.006, 0, 5.62, 4.66, 0.52);
    view(0, 1, 0, 0.59, 0.51, 3.05);
  } else {
    g.add(plant);
    shadow(g, 0, 0.01, 0, 9, 7.7, 0.52);
    view(0, 3.31, 0, 0.12, 0.44, 5.39);
  }
  render.render(scene, camera);
  const result = render.domElement.toDataURL("image/jpeg", 0.96);
  if (which === "plant") world.add(plant);
  scene.remove(g);
  world.visible = true;
  return result;
};
