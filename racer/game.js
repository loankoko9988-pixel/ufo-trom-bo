// Engine đua xe voxel 3D (Three.js) — xe tự ga, tự lái (AI), cần lái, NITRO, minimap, bóng ma.
import * as THREE from 'three';

export const TRACK_W = 14;
const HALF = TRACK_W / 2;
const CTRL = [[0,0],[90,-6],[170,-4],[230,14],[262,60],[250,112],[205,134],[160,122],[128,150],[80,186],[10,190],[-52,160],[-78,100],[-62,38]];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- Đường đua ----------
function buildTrack() {
  const curve = new THREE.CatmullRomCurve3(CTRL.map(([x, z]) => new THREE.Vector3(x * 1.5, 0, z * 1.5)), true, 'centripetal');
  const N = 2400, L = curve.getLength(), seg = L / N;
  const sp = curve.getSpacedPoints(N);
  const px = new Float32Array(N), pz = new Float32Array(N), tx = new Float32Array(N), tz = new Float32Array(N), kv = new Float32Array(N);
  for (let i = 0; i < N; i++) { px[i] = sp[i].x; pz[i] = sp[i].z; }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, h = (i - 1 + N) % N;
    const dx = px[j] - px[h], dz = pz[j] - pz[h], l = Math.hypot(dx, dz) || 1;
    tx[i] = dx / l; tz[i] = dz / l;
  }
  const K = 8;
  for (let i = 0; i < N; i++) {
    const a = (i - K + N) % N, b = (i + K) % N;
    const cross = tx[a] * tz[b] - tz[a] * tx[b], dot = tx[a] * tx[b] + tz[a] * tz[b];
    kv[i] = Math.atan2(cross, dot) / (2 * K * seg); // >0: rẽ phải
  }
  return { N, L, seg, px, pz, tx, tz, kv };
}
const T = buildTrack();
const idxAt = (d) => { const s = ((d % T.L) + T.L) % T.L; return Math.floor(s / T.seg) % T.N; };
function frameAt(d, o) {
  const s = ((d % T.L) + T.L) % T.L, f = s / T.seg, i = Math.floor(f) % T.N, j = (i + 1) % T.N, u = f - Math.floor(f);
  o.x = T.px[i] + (T.px[j] - T.px[i]) * u; o.z = T.pz[i] + (T.pz[j] - T.pz[i]) * u;
  const ax = T.tx[i] + (T.tx[j] - T.tx[i]) * u, az = T.tz[i] + (T.tz[j] - T.tz[i]) * u, l = Math.hypot(ax, az) || 1;
  o.tx = ax / l; o.tz = az / l; o.i = i; return o;
}
function maxAbsK(d, dist) {
  let m = 0; const i0 = idxAt(d), n = Math.ceil(dist / T.seg);
  for (let s = 0; s <= n; s += 3) { const k = Math.abs(T.kv[(i0 + s) % T.N]); if (k > m) m = k; }
  return m;
}
function distToTrack(x, z) {
  let m = Infinity;
  for (let i = 0; i < T.N; i += 6) { const dx = T.px[i] - x, dz = T.pz[i] - z, d = dx * dx + dz * dz; if (d < m) m = d; }
  return Math.sqrt(m);
}
const wrapGap = (a, b) => { let g = (b - a) % T.L; if (g > T.L / 2) g -= T.L; if (g < -T.L / 2) g += T.L; return g; };

// ---------- Dựng hình ----------
const lambert = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...extra });

function ribbon(off0, off1, y, colorFn, mat) {
  const pos = [], col = [], nor = [], c = new THREE.Color();
  for (let i = 0; i < T.N; i++) {
    const j = (i + 1) % T.N;
    const rxi = -T.tz[i], rzi = T.tx[i], rxj = -T.tz[j], rzj = T.tx[j];
    const A = [T.px[i] + rxi * off0, y, T.pz[i] + rzi * off0], B = [T.px[i] + rxi * off1, y, T.pz[i] + rzi * off1];
    const C = [T.px[j] + rxj * off1, y, T.pz[j] + rzj * off1], D = [T.px[j] + rxj * off0, y, T.pz[j] + rzj * off0];
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let k = 0; k < 6; k++) nor.push(0, 1, 0);
    if (colorFn) { c.set(colorFn(i)); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (colorFn) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; parent && parent.add(m); return m;
}

function makeCar(color) {
  const g = new THREE.Group();
  const body = lambert(color), dark = lambert('#2a2d35'), glass = lambert('#323b48'), black = lambert('#15161a');
  const chrome = lambert('#d5dae2'), gold = lambert('#ffd23f'), white = lambert('#ffffff'), tank = lambert('#3fb6ff');
  const tail = new THREE.MeshBasicMaterial({ color: '#ff3d7a' }), head = new THREE.MeshBasicMaterial({ color: '#fff3b0' });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb02e' });
  const top = lambert(color);
  box(2.1, 0.55, 4.4, body, 0, 0.55, 0, g);
  box(1.9, 0.32, 1.5, top, 0, 0.98, -1.25, g);
  box(1.9, 0.25, 1.3, top, 0, 0.92, 1.45, g);
  box(1.6, 0.5, 1.7, glass, 0, 1.08, 0.1, g);
  box(1.5, 0.12, 1.4, top, 0, 1.38, 0.05, g);
  const wing = new THREE.Group(); g.add(wing); wing.position.set(0, 0, -1.95);
  box(2.5, 0.12, 0.6, top, 0, 1.58, 0, wing);
  box(0.12, 0.45, 0.2, dark, 0.75, 1.3, 0, wing); box(0.12, 0.45, 0.2, dark, -0.75, 1.3, 0, wing);
  const wheels = [], rims = [];
  for (const x of [-1.02, 1.02]) for (const z of [-1.35, 1.35]) {
    const w = new THREE.Group(); w.position.set(x, 0.4, z); g.add(w); wheels.push(w);
    box(0.45, 0.8, 0.8, black, 0, 0, 0, w);
    rims.push(box(0.06, 0.42, 0.42, gold, Math.sign(x) * 0.24, 0, 0, w));
  }
  box(0.55, 0.18, 0.06, tail, 0.62, 0.68, -2.22, g); box(0.55, 0.18, 0.06, tail, -0.62, 0.68, -2.22, g);
  box(1.0, 0.28, 0.06, dark, 0, 0.5, -2.22, g);
  box(0.45, 0.15, 0.06, head, 0.65, 0.68, 2.22, g); box(0.45, 0.15, 0.06, head, -0.65, 0.68, 2.22, g);
  const flames = [box(0.3, 0.3, 1.0, flameMat, 0.45, 0.45, -2.8, g), box(0.3, 0.3, 1.0, flameMat, -0.45, 0.45, -2.8, g)];
  flames.forEach((f) => { f.visible = false; f.castShadow = false; });
  // phụ kiện theo cấp nâng cấp
  const scoop = new THREE.Group(); g.add(scoop);
  box(0.8, 0.28, 0.9, dark, 0, 1.18, 1.35, scoop); box(0.6, 0.12, 0.06, black, 0, 1.2, 1.8, scoop);
  const v12 = new THREE.Group(); g.add(v12);
  for (const x of [-0.25, 0.25]) for (const z of [1.1, 1.4, 1.7]) box(0.18, 0.16, 0.18, chrome, x, 1.38, z, v12);
  const exhaust = new THREE.Group(); g.add(exhaust);
  for (const x of [-0.35, 0.35]) box(0.24, 0.24, 0.5, chrome, x, 0.35, -2.4, exhaust);
  const tanks = new THREE.Group(); g.add(tanks);
  for (const x of [-0.45, 0.45]) { box(0.36, 0.36, 1.1, tank, x, 1.32, -1.2, tanks); box(0.38, 0.38, 0.12, chrome, x, 1.32, -0.68, tanks); }
  const stripes = new THREE.Group(); g.add(stripes);
  box(0.42, 0.03, 1.3, white, 0, 1.06, 1.45, stripes); box(0.42, 0.03, 1.4, white, 0, 1.455, 0.05, stripes); box(0.42, 0.03, 1.5, white, 0, 1.15, -1.25, stripes);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.2), new THREE.MeshBasicMaterial({ color: '#3fe8ff', transparent: true, opacity: 0.55, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.07; g.add(glow);
  const skin = new THREE.Group(); g.add(skin);
  const parts = { scoop, v12, exhaust, tanks, stripes, glow, wing, wheels, rims, flameMat, top, skin, forceGlow: false, lv: { engine: 0, tires: 0, nitro: 0, driver: 0 } };
  setParts(parts, parts.lv);
  return { group: g, body, flames, parts };
}

// skin: màu thân, màu nóc và hoạ tiết voxel
function setSkin(car, s) {
  const p = car.parts, g = p.skin;
  car.body.color.set(s.body); p.top.color.set(s.top || s.body);
  while (g.children.length) g.remove(g.children[0]);
  const A = lambert(s.accent || '#15161a'), B = lambert(s.accent2 || '#ffffff');
  const add = (w, h, d, m, x, y, z) => { const b = box(w, h, d, m, x, y, z, g); b.castShadow = false; return b; };
  const sides = [-1, 1];
  switch (s.pattern) {
    case 'stripes':
      for (const x of [-0.32, 0.32]) { add(0.24, 0.03, 1.3, A, x, 1.06, 1.45); add(0.24, 0.03, 1.4, A, x, 1.455, 0.05); add(0.24, 0.03, 1.5, A, x, 1.15, -1.25); add(0.24, 0.56, 0.03, A, x, 0.55, 2.215); }
      break;
    case 'taxi': {
      add(0.9, 0.32, 0.4, new THREE.MeshBasicMaterial({ color: '#fff3b0' }), 0, 1.6, 0.05);
      const W = lambert('#ffffff');
      for (const sx of sides) for (let i = 0; i < 10; i++) add(0.03, 0.14, 0.38, i % 2 ? A : W, sx * 1.06, 0.66, -1.7 + i * 0.38);
      break;
    }
    case 'police':
      add(0.5, 0.2, 0.34, new THREE.MeshBasicMaterial({ color: '#ff2d2d' }), -0.26, 1.54, 0.05);
      add(0.5, 0.2, 0.34, new THREE.MeshBasicMaterial({ color: '#2d6bff' }), 0.26, 1.54, 0.05);
      for (const sx of sides) add(0.03, 0.22, 2.6, B, sx * 1.06, 0.62, 0.3);
      break;
    case 'camo': {
      const rr = rng(5);
      for (let i = 0; i < 18; i++) {
        const m = i % 2 ? A : B, sx = sides[i % 2], w = 0.4 + rr() * 0.6;
        if (i < 12) add(0.03, 0.18 + rr() * 0.2, w, m, sx * 1.06, 0.4 + rr() * 0.35, -1.8 + rr() * 3.6);
        else add(0.35 + rr() * 0.4, 0.03, w, m, (rr() - 0.5) * 1.2, i < 15 ? 1.06 : 0.84, i < 15 ? 1.2 + rr() * 0.5 : -0.4 + rr() * 1.2);
      }
      break;
    }
    case 'flames': {
      const Y = lambert('#ffd23f'), O = lambert('#ff7a00'), R = lambert('#ff3b1f');
      for (const sx of sides) [[1.95, 0.4, 0.5, Y], [1.45, 0.32, 0.6, O], [0.9, 0.24, 0.6, O], [0.35, 0.16, 0.6, R], [-0.2, 0.1, 0.5, R]]
        .forEach(([z, h, d, m]) => add(0.03, h, d, m, sx * 1.06, 0.55, z));
      add(0.9, 0.03, 0.5, Y, 0, 1.06, 1.85); add(0.6, 0.03, 0.4, O, 0, 1.06, 1.4); add(0.3, 0.03, 0.3, R, 0, 1.06, 1.05);
      break;
    }
    case 'neon': {
      const N = new THREE.MeshBasicMaterial({ color: s.accent });
      for (const sx of sides) { add(0.04, 0.08, 4.0, N, sx * 1.07, 0.34, 0); add(0.04, 0.06, 1.6, N, sx * 0.82, 1.36, 0.05); }
      add(2.12, 0.06, 0.04, N, 0, 0.82, 2.22);
      break;
    }
    case 'galaxy': { // sao lấp lánh
      const rr = rng(9), cols = ['#ffffff', '#ff8ff0', '#9fd8ff', '#ffe066'].map((c) => new THREE.MeshBasicMaterial({ color: c }));
      for (let i = 0; i < 26; i++) {
        const m = cols[i % 4], z = -2 + rr() * 4;
        if (i < 16) add(0.03, 0.09, 0.09, m, sides[i % 2] * 1.06, 0.35 + rr() * 0.45, z);
        else add(0.09, 0.03, 0.09, m, (rr() - 0.5) * 1.6, 1.06, 0.9 + rr() * 1.2);
      }
      break;
    }
    case 'lava': { // vết nứt dung nham phát sáng
      const L1 = new THREE.MeshBasicMaterial({ color: '#ff6a00' }), L2 = new THREE.MeshBasicMaterial({ color: '#ffd23f' });
      for (const sx of sides) [[-1.8, 0.5, 0.06, 0.9], [-1.0, 0.62, 0.06, 0.7], [-0.4, 0.45, 0.06, 0.9], [0.4, 0.58, 0.06, 0.8], [1.2, 0.48, 0.06, 1.0], [1.9, 0.6, 0.06, 0.5]]
        .forEach(([z, y, h, d], i) => add(0.03, h, d, i % 2 ? L2 : L1, sx * 1.06, y, z));
      add(0.06, 0.03, 1.2, L1, 0.3, 1.06, 1.45); add(0.06, 0.03, 0.8, L2, -0.25, 1.06, 1.5); add(0.06, 0.03, 1.2, L1, 0.1, 1.15, -1.25);
      break;
    }
    case 'dragon': { // vảy rồng vàng + sừng
      const G = lambert('#f2c230'), G2 = lambert('#ffe68a');
      for (const sx of sides) for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++)
        add(0.03, 0.14, 0.3, (i + j) % 2 ? G : G2, sx * 1.06, 0.45 + j * 0.2, -1.6 + i * 0.5 + j * 0.25);
      for (const x of [-0.45, 0.45]) { add(0.12, 0.35, 0.12, G, x, 1.6, 0.4); add(0.1, 0.2, 0.1, G2, x * 1.15, 1.85, 0.55); }
      break;
    }
    case 'diamond': { // mặt kim cương sáng
      const W = new THREE.MeshBasicMaterial({ color: '#ffffff' }), C = new THREE.MeshBasicMaterial({ color: '#c9fbff' });
      for (const sx of sides) for (let i = 0; i < 8; i++) add(0.03, 0.22, 0.22, i % 2 ? W : C, sx * 1.06, i % 2 ? 0.45 : 0.68, -1.75 + i * 0.5);
      for (let i = 0; i < 6; i++) add(0.2, 0.03, 0.2, i % 2 ? W : C, (i % 3 - 1) * 0.5, 1.06, 1.2 + Math.floor(i / 3) * 0.45);
      add(0.4, 0.4, 0.4, C, 0, 1.75, 0.05).rotation.set(Math.PI / 4, 0, Math.PI / 4);
      break;
    }
    case 'rainbow': { // sọc 6 màu
      const cols = ['#ff3b3b', '#ff9a1f', '#ffd23f', '#3fd66b', '#3fb6ff', '#8b5cff'].map((c) => new THREE.MeshBasicMaterial({ color: c }));
      cols.forEach((m, i) => { for (const sx of sides) add(0.03, 0.08, 4.2, m, sx * 1.06, 0.32 + i * 0.08, 0); add(0.12, 0.03, 4.2, m, -0.3 + i * 0.12, 1.06, 0).scale.z = 0.3; });
      cols.forEach((m, i) => add(0.12, 0.03, 1.4, m, -0.3 + i * 0.12, 1.455, 0.05));
      break;
    }
    case 'king': { // vàng + sọc đen + vương miện
      const G = new THREE.MeshBasicMaterial({ color: '#ffd23f' }), R = new THREE.MeshBasicMaterial({ color: '#ff3b5c' });
      for (const x of [-0.32, 0.32]) { add(0.24, 0.03, 1.3, A, x, 1.06, 1.45); add(0.24, 0.03, 1.5, A, x, 1.15, -1.25); }
      add(0.9, 0.16, 0.7, G, 0, 1.52, 0.05);
      for (const [x, z] of [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.38], [0.38, 0.38], [0, 0.38], [0, -0.28]]) add(0.14, 0.24, 0.14, G, x, 1.72, 0.05 + z);
      add(0.16, 0.16, 0.06, R, 0, 1.56, 0.42);
      break;
    }
  }
  p.forceGlow = !!s.glow;
  p.glow.material.color.set(s.glow || '#3fe8ff');
  setParts(p, p.lv);
}

function setParts(p, lv) {
  p.lv = lv;
  p.scoop.visible = lv.engine >= 10;
  p.v12.visible = lv.engine >= 50;
  p.exhaust.visible = lv.engine >= 25;
  p.rims.forEach((r) => { r.visible = lv.tires >= 10; });
  const ws = lv.tires >= 25 ? 1.15 : 1;
  p.wheels.forEach((w) => { w.scale.set(ws, ws, ws); w.position.y = 0.4 * ws; });
  p.tanks.visible = lv.nitro >= 10;
  p.flameMat.color.set(lv.nitro >= 30 ? '#5ad1ff' : '#ffb02e');
  p.stripes.visible = lv.driver >= 10;
  const big = lv.driver >= 25;
  p.wing.scale.set(big ? 1.12 : 1, big ? 1.35 : 1, big ? 1.4 : 1);
  p.glow.visible = p.forceGlow || lv.engine + lv.tires + lv.nitro + lv.driver >= 100;
}

function buildWorld(scene) {
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), lambert('#62c24a'));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);

  scene.add(ribbon(-HALF, HALF, 0.03, null, lambert('#4b4e58')));
  const curb = (i) => (Math.floor((i * T.seg) / 3) % 2 ? '#d8302c' : '#f4f4f4');
  const vc = lambert('#ffffff', { vertexColors: true });
  scene.add(ribbon(-HALF - 1.4, -HALF, 0.05, curb, vc));
  scene.add(ribbon(HALF, HALF + 1.4, 0.05, curb, vc));
  const line = lambert('#e9e9e1');
  scene.add(ribbon(-HALF - 3.2, -HALF - 1.4, 0.04, null, line));
  scene.add(ribbon(HALF + 1.4, HALF + 2.6, 0.04, null, line));

  // vạch xuất phát caro + cổng
  const cv = document.createElement('canvas'); cv.width = 140; cv.height = 24;
  const cx = cv.getContext('2d');
  for (let x = 0; x < 14; x++) for (let y = 0; y < 2; y++) { cx.fillStyle = (x + y) % 2 ? '#111' : '#fff'; cx.fillRect(x * 10, y * 12, 10, 12); }
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const f0 = frameAt(0, {}), yaw0 = Math.atan2(f0.tx, f0.tz);
  const sg = new THREE.PlaneGeometry(TRACK_W, 2.4); sg.rotateX(-Math.PI / 2);
  const start = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ map: tex }));
  start.position.set(f0.x, 0.06, f0.z); start.rotation.y = yaw0; scene.add(start);
  const gate = new THREE.Group(); gate.position.set(f0.x, 0, f0.z); gate.rotation.y = yaw0; scene.add(gate);
  const pole = lambert('#3a3f4a');
  box(0.8, 8, 0.8, pole, HALF + 2.5, 4, 0, gate); box(0.8, 8, 0.8, pole, -HALF - 2.5, 4, 0, gate);
  box(TRACK_W + 6, 1.6, 0.8, lambert('#e0158a'), 0, 8.4, 0, gate);

  const rand = rng(7);
  // khán đài phía ngoài đường thẳng xuất phát (bên trái)
  const grey = lambert('#c9ccd2'), grey2 = lambert('#b2b6be'), roofM = lambert('#b3262b'), poleM = lambert('#30333b');
  const crowdCols = ['#e0158a', '#e0a400', '#2a6fe0', '#1fb35a', '#7a3cf0', '#f05a28', '#ffffff', '#2fb8c9'];
  const crowd = [];
  for (let d = 12; d < 150; d += 12.5) {
    const f = frameAt(d, {}), rx = -f.tz, rz = f.tx, off = -(HALF + 4.5);
    const m = new THREE.Group(); m.position.set(f.x + rx * off, 0, f.z + rz * off); m.rotation.y = Math.atan2(f.tx, f.tz); scene.add(m);
    [1.2, 2.4, 3.6].forEach((h, t) => {
      box(2, h, 12, t % 2 ? grey2 : grey, 1.5 + t * 2, h / 2, 0, m);
      for (let z = -5.5; z <= 5.5; z += 1.1) if (rand() > 0.15) crowd.push([m, 1.3 + t * 2 + (rand() - 0.5) * 0.4, h + 0.5, z]);
    });
    box(1, 4.8, 12, grey2, 7.2, 2.4, 0, m);
    box(8.5, 0.3, 12.4, roofM, 3.7, 7.2, 0, m);
    for (const z of [-5.6, 5.6]) { box(0.3, 7.2, 0.3, poleM, 0, 3.6, z, m); box(0.3, 7.2, 0.3, poleM, 7.2, 3.6, z, m); }
  }
  const pg = new THREE.BoxGeometry(0.6, 1, 0.6);
  const pm = new THREE.InstancedMesh(pg, lambert('#ffffff'), crowd.length);
  const o = new THREE.Object3D(), col = new THREE.Color();
  crowd.forEach(([m, x, y, z], i) => {
    m.updateMatrixWorld(); o.position.set(x, y, z); o.updateMatrix();
    o.matrix.premultiply(m.matrixWorld); pm.setMatrixAt(i, o.matrix);
    pm.setColorAt(i, col.set(crowdCols[(rand() * crowdCols.length) | 0]));
  });
  scene.add(pm);

  // tường chắn bên trong đường thẳng
  const walls = [];
  for (let d = -70; d < 170; d += 4) walls.push(d);
  const wb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2.2, 3.8), lambert('#cfd2d8'), walls.length);
  const wt = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 0.4, 3.8), lambert('#ffffff'), walls.length);
  const topCols = ['#2a6fe0', '#e0a400', '#1fb35a', '#e0158a'];
  walls.forEach((d, i) => {
    const f = frameAt(d, {}), off = HALF + 5;
    o.position.set(f.x - f.tz * off, 1.1, f.z + f.tx * off); o.rotation.set(0, Math.atan2(f.tx, f.tz), 0); o.updateMatrix(); wb.setMatrixAt(i, o.matrix);
    o.position.y = 2.4; o.updateMatrix(); wt.setMatrixAt(i, o.matrix); wt.setColorAt(i, col.set(topCols[Math.floor(i / 3) % 4]));
  });
  scene.add(wb, wt);

  // cây
  const trees = [];
  for (let tries = 0; trees.length < 300 && tries < 6000; tries++) {
    const x = -300 + rand() * 800, z = -220 + rand() * 600;
    if (distToTrack(x, z) < HALF + 10) continue;
    if (x > -20 && x < 230 && z < -8 && z > -40) continue;
    trees.push([x, z, rand() > 0.5, 0.8 + rand() * 0.7]);
  }
  const trunk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 2, 0.7), lambert('#7a5530'), trees.length);
  const cones = trees.filter((t) => t[2]), balls = trees.filter((t) => !t[2]);
  const cm = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 6, 6), lambert('#2f8f3a'), cones.length);
  const bm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.2, 0), lambert('#48a63e'), balls.length);
  o.rotation.set(0, 0, 0);
  trees.forEach(([x, z, c, s], i) => { o.position.set(x, 1, z); o.scale.set(s, s, s); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix); });
  cones.forEach(([x, z, c, s], i) => { o.position.set(x, 2 + 3 * s, z); o.scale.set(s, s, s); o.updateMatrix(); cm.setMatrixAt(i, o.matrix); });
  balls.forEach(([x, z, c, s], i) => { o.position.set(x, 2 + 2 * s, z); o.scale.set(s, s, s); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); });
  scene.add(trunk, cm, bm);

  // nhà cao tầng phía xa
  const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
  const bCount = 60, bi = new THREE.InstancedMesh(bg, lambert('#ffffff'), bCount);
  const bCols = ['#dfe3ea', '#c9d0da', '#eef1f5', '#b9c3d1', '#d6dde6'];
  o.scale.set(1, 1, 1);
  for (let i = 0; i < bCount; i++) {
    const a = rand() * Math.PI * 2, r = 520 + rand() * 260;
    o.position.set(150 + Math.cos(a) * r, 0, 140 + Math.sin(a) * r);
    o.scale.set(25 + rand() * 45, 40 + rand() * 120, 25 + rand() * 45); o.rotation.y = rand();
    o.updateMatrix(); bi.setMatrixAt(i, o.matrix); bi.setColorAt(i, col.set(bCols[i % bCols.length]));
  }
  scene.add(bi);
}

// ---------- Game: đua vô tận ----------
export function createGame(canvas, miniCanvas, hud) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const SKY = '#9fd3ef';
  scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 320, 1100);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 2000);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6a8f5a', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 1.9);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
  scene.add(sun, sun.target);
  buildWorld(scene);

  const AI_COLORS = ['#e0a400', '#2a6fe0', '#1fb35a', '#e23b2e', '#8a3cf0', '#f0f0f0'];
  const racers = [];
  function mkRacer(color, isPlayer) {
    const car = makeCar(color); scene.add(car.group);
    return { car, isPlayer, color, stats: { maxSpeed: 48, accel: 8.5, mu: 1.24, corner: 0.93, nitroDur: 2.5 }, d: 0, lat: 0, speed: 0, slip: 0, latVel: 0, yaw: 0, nitroT: 0, nitroLeft: 0, lanePref: 0, gapPrev: 0 };
  }
  const player = mkRacer('#e0158a', true); racers.push(player);
  AI_COLORS.forEach((c) => racers.push(mkRacer(c, false)));
  const rand = Math.random;

  let pStats = { maxSpeed: 48.5, accel: 8.5, mu: 1.24, nitroDur: 2, nitroCount: 3, corner: 0.9, infiniteNitro: false };
  let paused = false, time = 0, lapStart = 0, lastLapIdx = 0, overtakes = 0, nitroRegen = 0, onLap = null, onOvertake = null;
  let best = null, curSplits = [], ghostText = '', fov = 62;
  try { best = JSON.parse(localStorage.getItem('vr_bestlap2') || 'null'); } catch (e) { best = null; }
  const CP = 50;

  function aiStatsFor(r) {
    const k = 0.74 + rand() * 0.14; // AI luôn chậm hơn người chơi một chút → liên tục có xe để vượt
    r.stats = { maxSpeed: pStats.maxSpeed * k, accel: 8.5, mu: pStats.mu * (0.8 + rand() * 0.08), corner: pStats.corner * 0.95, nitroDur: 2 };
  }
  function spawnAhead(r, min, span) {
    r.d = player.d + min + rand() * span; r.lat = (rand() - 0.5) * (TRACK_W - 4);
    r.lanePref = r.lat * 0.5; r.speed = r.stats.maxSpeed * 0.7; r.slip = 0; r.nitroT = 0; r.nitroLeft = 1;
    r.gapPrev = wrapGap(player.d, r.d); poseRacer(r, 0, true);
  }
  function reset() {
    player.d = 5; player.lat = 0; player.speed = 20; player.nitroLeft = pStats.nitroCount;
    racers.forEach((r, i) => { if (!r.isPlayer) { aiStatsFor(r); spawnAhead(r, i * 35, 20); } });
    poseRacer(player, 0, true); lastLapIdx = 0; lapStart = time;
  }

  const F1 = {}, F2 = {};
  function poseRacer(r, dt, snap) {
    const f = frameAt(r.d, F2), rx = -f.tz, rz = f.tx;
    r.car.group.position.set(f.x + rx * r.lat, 0, f.z + rz * r.lat);
    const target = Math.atan2(f.tx, f.tz) + Math.atan2(r.latVel, Math.max(r.speed, 8)) * 0.8;
    if (snap) r.yaw = target;
    else { let dy = target - r.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.yaw += dy * (1 - Math.exp(-10 * dt)); }
    r.car.group.rotation.y = r.yaw;
    const on = r.nitroT > 0;
    r.car.flames.forEach((fl) => { fl.visible = on && rand() > 0.25; fl.scale.z = 0.7 + rand() * 0.8; });
  }
  function fireNitro(r) {
    if (r.nitroT > 0) return false;
    if (r.isPlayer && pStats.infiniteNitro) { r.nitroT = r.stats.nitroDur; return true; }
    if (r.nitroLeft <= 0) return false;
    r.nitroLeft -= 1; r.nitroT = r.stats.nitroDur; return true;
  }

  function updateRacer(r, dt) {
    const st = r.stats;
    if (r.nitroT > 0) r.nitroT -= dt;
    const nitroOn = r.nitroT > 0;
    const vmax = st.maxSpeed * (nitroOn ? 1.3 : 1);
    const f = frameAt(r.d, F1), k = T.kv[f.i];
    const kA = maxAbsK(r.d, 15 + r.speed * 1.3);
    let target = Math.min(vmax, Math.sqrt((st.mu * 9.8) / Math.max(kA, 1e-4)) * st.corner);
    let desired = clamp(T.kv[idxAt(r.d + 28)] * 450, -1, 1) * (HALF - 2.5) + r.lanePref * 0.4;
    const straight = maxAbsK(r.d, 130) < 0.006;
    if (r.isPlayer && straight && r.speed > 0.7 * st.maxSpeed && (pStats.infiniteNitro || r.nitroLeft > 0)) fireNitro(r);
    else if (!r.isPlayer && straight && r.nitroLeft > 0 && rand() < dt * 0.3) fireNitro(r);
    if (r.avoidT > 0) r.avoidT -= dt;
    for (const o of racers) {
      if (o === r) continue;
      const gap = wrapGap(r.d, o.d), dl = Math.abs(o.lat - r.lat);
      if (gap > 0 && gap < 24 && dl < 3.6 && o.speed < r.speed + 2) {
        if (!(r.avoidT > 0)) {
          const side = r.lat >= o.lat ? 1 : -1;
          let alt = o.lat + side * 3.6;
          if (Math.abs(alt) > HALF - 1.2) alt = o.lat - side * 3.6;
          r.avoidLat = clamp(alt, -(HALF - 1.2), HALF - 1.2);
        }
        r.avoidT = 1.2;
      }
      if (gap > 0 && gap < 6 && dl < 2.2) target = Math.min(target, o.speed - 0.3);
    }
    if (r.avoidT > 0) desired = r.avoidLat;
    if (r.isPlayer && steerT > 0) desired = steerLat; // người chơi chạm để lái (nhặt kim cương)
    if (r.speed < target) {
      const a = st.accel * (nitroOn ? 1.8 : 1) * Math.max(0.15, 1 - (r.speed / vmax) ** 2);
      r.speed = Math.min(target, r.speed + a * dt);
    } else r.speed = Math.max(target, r.speed - 11 * dt);
    const aReq = r.speed * r.speed * Math.abs(k), aMax = st.mu * 9.8;
    if (aReq > aMax) { r.slip += -Math.sign(k) * (aReq - aMax) * 0.45 * dt; r.speed -= (aReq - aMax) * 0.15 * dt; }
    r.slip *= Math.exp(-2.5 * dt);
    r.latVel = clamp((desired - r.lat) * 1.6, -6, 6) + r.slip;
    r.lat += r.latVel * dt;
    const wall = HALF + 5.5;
    if (Math.abs(r.lat) > wall) { r.lat = Math.sign(r.lat) * wall; r.speed *= Math.exp(-2 * dt); r.slip = 0; }
    r.speed = Math.max(0, r.speed);
    r.d += r.speed * dt;
  }

  function collide() {
    for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i], b = racers[j], dd = wrapGap(a.d, b.d), dl = b.lat - a.lat;
      if (Math.abs(dd) < 4.3 && Math.abs(dl) < 2.1) {
        const push = (2.1 - Math.abs(dl)) * 0.5 * (Math.sign(dl) || 1);
        a.lat -= push; b.lat += push;
        const rear = dd > 0 ? a : b, front = dd > 0 ? b : a;
        if (rear.speed > front.speed) rear.speed = front.speed * 0.98;
      }
    }
  }

  function trackPlayer() {
    // vượt xe & hồi sinh xe AI phía trước
    for (const r of racers) {
      if (r.isPlayer) continue;
      const g = wrapGap(player.d, r.d);
      if (r.gapPrev > 0 && g <= 0 && g > -30) { overtakes += 1; onOvertake && onOvertake(overtakes); }
      r.gapPrev = g;
      if (g < -120) { aiStatsFor(r); spawnAhead(r, 100, 140); }
    }
    const li = Math.floor(player.d / T.L);
    if (li > lastLapIdx) {
      const lt = time - lapStart;
      if (!best || lt < best.time) { best = { time: lt, splits: curSplits.slice() }; try { localStorage.setItem('vr_bestlap2', JSON.stringify(best)); } catch (e) { /* ignore */ } }
      const ov = overtakes; overtakes = 0;
      lapStart = time; lastLapIdx = li; curSplits = [];
      const pk = lapPicked; lapPicked = 0;
      onLap && onLap({ lap: li, lapTime: lt, overtakes: ov, best: best.time, picked: pk });
    }
    const cp = Math.floor(((player.d - li * T.L) / T.L) * CP);
    if (curSplits[cp] === undefined) {
      curSplits[cp] = time - lapStart;
      if (best && best.splits[cp] !== undefined && cp > 0) {
        const dlt = curSplits[cp] - best.splits[cp];
        ghostText = `Bóng ma: ${dlt >= 0 ? 'chậm hơn' : 'nhanh hơn'} ${Math.abs(dlt).toFixed(1).replace('.', ',')} giây`;
      }
    }
  }

  function drawMinimap() {
    if (!miniCanvas) return;
    const c = miniCanvas.getContext('2d'), W = miniCanvas.width, H = miniCanvas.height;
    if (!drawMinimap.s) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < T.N; i++) { x0 = Math.min(x0, T.px[i]); x1 = Math.max(x1, T.px[i]); z0 = Math.min(z0, T.pz[i]); z1 = Math.max(z1, T.pz[i]); }
      const s = Math.min((W - 24) / (x1 - x0), (H - 24) / (z1 - z0));
      drawMinimap.s = { s, ox: (W - (x1 - x0) * s) / 2 - x0 * s, oz: (H - (z1 - z0) * s) / 2 - z0 * s };
    }
    const { s, ox, oz } = drawMinimap.s, P = (x, z) => [ox + x * s, oz + z * s];
    c.clearRect(0, 0, W, H);
    c.beginPath();
    for (let i = 0; i <= T.N; i += 8) { const [x, y] = P(T.px[i % T.N], T.pz[i % T.N]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
    for (const r of [...racers].reverse()) {
      const p = r.car.group.position, [x, y] = P(p.x, p.z);
      c.beginPath(); c.arc(x, y, r.isPlayer ? 6 : 4, 0, Math.PI * 2);
      c.fillStyle = r.isPlayer ? '#ff2d55' : r.color; c.fill();
      if (r.isPlayer) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    }
  }

  let hudT = 0;
  function pushHud(dt) {
    hudT += dt; if (hudT < 0.1) return; hudT = 0;
    hud.update({
      speed: Math.round(player.speed * 3.6), lapTime: time - lapStart, best: best ? best.time : null,
      progress: ((player.d % T.L) + T.L) % T.L / T.L, lap: lastLapIdx + 1,
      nitroLeft: player.nitroLeft, nitroMax: pStats.nitroCount, nitroOn: player.nitroT > 0, infinite: pStats.infiniteNitro,
      ghost: ghostText, overtakes, drops: drops.length,
    });
    drawMinimap();
  }

  // hạt lấp lánh khi lên cấp / buff
  const sparkGeo = new THREE.BoxGeometry(0.25, 0.25, 0.25), sparks = [];
  const sparkMats = ['#ffd23f', '#ff3fa6', '#3fe8ff', '#ffffff'].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(sparkGeo, sparkMats[i % 4]); m.visible = false; scene.add(m); sparks.push({ m, v: new THREE.Vector3(), life: 0 }); }
  function celebrate() {
    const p = player.car.group.position;
    sparks.forEach((s) => { s.m.visible = true; s.m.position.set(p.x, 1.2, p.z); s.v.set((rand() - 0.5) * 10, 6 + rand() * 8, (rand() - 0.5) * 10); s.life = 0.8 + rand() * 0.6; });
  }
  function updateFx(dt) {
    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.life -= dt; s.v.y -= 18 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 8;
      if (s.life <= 0 || s.m.position.y < 0) { s.life = 0; s.m.visible = false; }
    }
  }

  // rương kim cương xuất hiện trên đường, xe chạy qua là nhặt
  const chests = []; let onChest = null;
  function makeChest() {
    const c = new THREE.Group();
    const blue = lambert('#1a8fd6'), gold = lambert('#ffd23f'), gem = new THREE.MeshBasicMaterial({ color: '#9ff3ff' });
    box(1.8, 1.1, 1.3, blue, 0, 0.55, 0, c); box(1.9, 0.5, 1.4, lambert('#3fb6ff'), 0, 1.3, 0, c);
    box(0.25, 1.65, 1.42, gold, -0.55, 0.85, 0, c); box(0.25, 1.65, 1.42, gold, 0.55, 0.85, 0, c); box(0.4, 0.4, 0.1, gold, 0, 0.95, 0.7, c);
    const g1 = box(0.6, 0.6, 0.6, gem, 0, 2.3, 0, c); g1.rotation.set(Math.PI / 4, 0, Math.PI / 4);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 6, 32), new THREE.MeshBasicMaterial({ color: '#9ff3ff' }));
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.1; c.add(halo);
    c.scale.setScalar(1.7); scene.add(c); return c;
  }
  function spawnChest() {
    const m = makeChest(), d = player.d + 90, f = frameAt(d, {});
    m.position.set(f.x, 0, f.z); chests.push({ m, d, t: 0 });
  }
  function updateChests(dt) {
    for (let i = chests.length - 1; i >= 0; i--) {
      const c = chests[i]; c.t += dt;
      c.m.rotation.y += dt * 2; c.m.position.y = 0.3 + Math.sin(c.t * 4) * 0.3;
      if (wrapGap(player.d, c.d) <= 0) {
        scene.remove(c.m); chests.splice(i, 1);
        const p = player.car.group.position;
        sparks.forEach((s) => { s.m.visible = true; s.m.position.set(p.x, 1.5, p.z); s.v.set((rand() - 0.5) * 8, 5 + rand() * 7, (rand() - 0.5) * 8); s.life = 0.6 + rand() * 0.5; });
        onChest && onChest();
      }
    }
  }

  // kim cương rơi trên đường — người chơi chạm trái/phải để lái xe vào nhặt
  const drops = []; let onGem = null, lapPicked = 0;
  const gemGeo = new THREE.OctahedronGeometry(1.0, 0), gemMat = new THREE.MeshBasicMaterial({ color: '#7ff6ff' });
  const gemRing = new THREE.TorusGeometry(1.4, 0.1, 6, 24), ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 });
  function spawnDrops(n) {
    for (let i = 0; i < n; i++) {
      const g0 = new THREE.Group(), gem = new THREE.Mesh(gemGeo, gemMat), ring = new THREE.Mesh(gemRing, ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = -0.9; g0.add(gem, ring);
      const d = player.d + 80 + rand() * (T.L - 260), lat = (rand() * 2 - 1) * (HALF - 1.5), f = frameAt(d, {});
      g0.position.set(f.x - f.tz * lat, 1.2, f.z + f.tx * lat); scene.add(g0);
      drops.push({ m: g0, gem, d, lat, t: rand() * 6 });
    }
  }
  function updateDrops(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const o = drops[i]; o.t += dt;
      o.gem.rotation.y += dt * 3; o.m.position.y = 1.2 + Math.sin(o.t * 3) * 0.25;
      if (wrapGap(player.d, o.d) <= 0) {
        scene.remove(o.m); drops.splice(i, 1);
        if (Math.abs(player.lat - o.lat) < 2.0) {
          lapPicked += 1;
          const p = player.car.group.position;
          sparks.slice(0, 20).forEach((s) => { s.m.visible = true; s.m.position.set(p.x, 1.5, p.z); s.v.set((rand() - 0.5) * 6, 4 + rand() * 5, (rand() - 0.5) * 6); s.life = 0.5 + rand() * 0.4; });
          onGem && onGem();
        }
      }
    }
  }
  // chạm/kéo trên màn hình để chọn làn
  const steerAt = (e) => { const r = canvas.getBoundingClientRect(); steerLat = clamp((((e.clientX - r.left) / r.width) * 2 - 1) * 1.25, -1, 1) * (HALF - 1); steerT = 1.6; };
  canvas.addEventListener('pointerdown', (e) => { steerHold = true; steerAt(e); });
  canvas.addEventListener('pointermove', (e) => { if (steerHold) steerAt(e); });
  addEventListener('pointerup', () => { steerHold = false; });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { steerLat = Math.max(-(HALF - 1), (steerT > 0 ? steerLat : player.lat) - 3); steerT = 1.6; } if (e.key === 'ArrowRight') { steerLat = Math.min(HALF - 1, (steerT > 0 ? steerLat : player.lat) + 3); steerT = 1.6; } });

  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();
  function updateCamera(dt, snap) {
    const p = player.car.group.position;
    const f = frameAt(player.d, F1);
    let dx = f.tx * 0.6 + Math.sin(player.yaw) * 0.4, dz = f.tz * 0.6 + Math.cos(player.yaw) * 0.4;
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    tmp.set(p.x - dx * 9, 4, p.z - dz * 9);
    const a = snap ? 1 : 1 - Math.exp(-6 * dt);
    camPos.lerp(tmp, a); camera.position.copy(camPos);
    tmp.set(p.x + dx * 10, 1.2, p.z + dz * 10); camLook.lerp(tmp, a); camera.lookAt(camLook);
    const want = 62 + player.speed * 0.12 + (player.nitroT > 0 ? 8 : 0);
    fov += (want - fov) * Math.min(1, dt * 4);
    camera.fov = fov; camera.updateProjectionMatrix();
    sun.position.set(p.x + 30, 60, p.z + 20); sun.target.position.copy(p);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  let showcase = false, orbit = 0;
  let steerLat = 0, steerT = 0, steerHold = false;
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) {
      time += dt;
      if (!pStats.infiniteNitro && player.nitroLeft < pStats.nitroCount) {
        nitroRegen += dt; if (nitroRegen >= 15) { nitroRegen = 0; player.nitroLeft += 1; }
      } else nitroRegen = 0;
      racers.forEach((r) => updateRacer(r, dt));
      collide();
      racers.forEach((r) => poseRacer(r, dt));
      if (steerT > 0 && !steerHold) steerT -= dt;
      trackPlayer();
      updateChests(dt);
      updateDrops(dt);
      updateCamera(dt);
      updateFx(dt);
      pushHud(dt);
    }
    if (showcase) {
      orbit += dt * 0.6; updateFx(dt);
      const p = player.car.group.position, port = camera.aspect < 0.8;
      camera.position.set(p.x + Math.sin(orbit) * (port ? 13 : 9), 3.4, p.z + Math.cos(orbit) * (port ? 13 : 9));
      camera.lookAt(p.x, port ? -4.2 : -0.8, p.z); camera.fov = 62; camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }
  reset(); updateCamera(0, true);
  requestAnimationFrame(loop);

  return {
    setShowcase(b) { showcase = b; racers.forEach((r) => { if (!r.isPlayer) r.car.group.visible = !b; }); if (!b) updateCamera(0, true); },
    setSkin(s) { player.color = s.body; setSkin(player.car, s); },
    setPlayerLevels(lv) { setParts(player.car.parts, lv); },
    setStats(s) {
      const grow = s.maxSpeed > pStats.maxSpeed + 0.01;
      pStats = { ...s }; player.stats = { ...s };
      if (player.nitroLeft > s.nitroCount) player.nitroLeft = s.nitroCount;
      if (grow) racers.forEach((r) => { if (!r.isPlayer) aiStatsFor(r); });
    },
    onLap(cb) { onLap = cb; },
    onOvertake(cb) { onOvertake = cb; },
    onChest(cb) { onChest = cb; },
    onGem(cb) { onGem = cb; },
    spawnDrops,
    spawnChest,
    setPaused(b) { paused = b; last = performance.now(); },
    get paused() { return paused; },
    nitro() { return fireNitro(player); },
    celebrate,
    debug: () => racers.map((r) => ({ p: r.isPlayer, gap: Math.round(wrapGap(player.d, r.d)), v: Math.round(r.speed), vmax: Math.round(r.stats.maxSpeed), lat: +r.lat.toFixed(1) })),
  };
}
