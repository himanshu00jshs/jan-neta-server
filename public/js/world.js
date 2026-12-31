'use strict';
/* दुनिया, भौतिकी (physics), गाड़ियाँ, लोग, मौसम */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const rng = (() => { let s = 4321; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const CITIES = [
  { name: 'दिल्ली', zone: 'उत्तर', x: -150, z: -640, r: 204, seats: 46, issue: 0, h: [7, 17] },
  { name: 'लखनऊ', zone: 'मध्य', x: -60, z: -240, r: 168, seats: 120, issue: 1, h: [6, 14] },
  { name: 'कोलकाता', zone: 'पूर्व', x: 540, z: -20, r: 168, seats: 117, issue: 2, h: [8, 22] },
  { name: 'गुवाहाटी', zone: 'पूर्वोत्तर', x: 810, z: -540, r: 120, seats: 25, issue: 3, h: [5, 11] },
  { name: 'मुंबई', zone: 'पश्चिम', x: -500, z: 90, r: 168, seats: 78, issue: 4, h: [14, 62] },
  { name: 'बेंगलुरु', zone: 'दक्षिण', x: -30, z: 600, r: 192, seats: 132, issue: 5, h: [8, 32] },
  { name: 'जयपुर', zone: 'राजस्थान', x: -420, z: -380, r: 165, seats: 25, issue: 5, h: [8, 12] }
];
const ISSUES = ['अस्पताल', 'रोज़गार', 'सड़क', 'बाढ़ सुरक्षा', 'आवास', 'पानी'];
const LAND = [[-250,-1100],[100,-950],[80,-750],[400,-560],[650,-640],[1000,-750],[1080,-500],[900,-250],[800,-350],[680,-300],[760,50],[620,150],[420,300],[220,520],[150,800],[30,1050],[-60,1080],[-180,900],[-350,550],[-500,300],[-620,250],[-700,120],[-850,80],[-1000,-40],[-850,-120],[-950,-220],[-750,-250],[-650,-450],[-500,-700],[-350,-850],[-420,-1000]];
const ROADS = [[0,1],[1,2],[0,[-290,-470],[-290,-380],6],[6,[-420,-240],4],[1,4],[4,[-300,350],5],[5,[250,300],2],[2,[620,-250],[650,-450],3]]
  .map(r => r.map(p => typeof p === 'number' ? [CITIES[p].x, CITIES[p].z] : p));
const SEGS = [];
ROADS.forEach(r => { for (let i = 1; i < r.length; i++) SEGS.push([r[i-1][0], r[i-1][1], r[i][0], r[i][1]]); });
const RAMPS = [
  { x: -295, z: -575, a: 0, l: 16, w: 8, h: 4.2 },
  { x: -215, z: -300, a: Math.PI, l: 20, w: 10, h: 6 },
  { x: 120, z: 150, a: Math.PI, l: 18, w: 9, h: 5 }
];
const MINE = { x: 330, z: 60 };
/* इमारत के अंदर: जब INT.on हो तो चलने की जगह कमरा होता है (दुनिया से अलग) */
const INT = { on: false, kind: null, city: 0, exitPos: null, box: null };
const LAKE = { x: -585, z: -470, r: 36 }, HILL = { x: -440, z: -600, r: 105, top: 38, h: 30 };
const walkable = (x, z) => INT.on ? (x > INT.box[0] && x < INT.box[1] && z > INT.box[2] && z < INT.box[3]) : inPoly(x, z) && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r - 2;

function inPoly(x, z) {
  let c = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const a = LAND[i][0], b = LAND[i][1], d = LAND[j][0], e = LAND[j][1];
    if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c;
  }
  return c;
}
function segDist(x, z, s) {
  const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t);
}
const roadDist = (x, z) => SEGS.reduce((m, s) => Math.min(m, segDist(x, z, s)), 1e9);
const isRoad = (x, z) => roadDist(x, z) < 9 || CITIES.some(c => Math.hypot(x - c.x, z - c.z) < c.r);

/* ---------- ज़मीन की ऊँचाई ---------- */
const CELL = 10, GN = 240, ORG = -1200, H = new Float32Array((GN + 1) * (GN + 1));
function rawHeight(x, z) {
  if (!inPoly(x, z)) return -5;
  let h = Math.max(0, noise(x / 130, z / 130) * .7 + noise(x / 45, z / 45) * .3 - .45) * 38;
  h += sstep(-840, -1000, z) * (35 + noise(x / 70, z / 70) * 55 + noise(x / 25, z / 25) * 14);
  h += sstep(170, 0, Math.hypot(x - 980, z + 680)) * noise(x / 40, z / 40) * 35;
  let f = sstep(16, 70, roadDist(x, z));
  for (const c of CITIES) f = Math.min(f, sstep(c.r, c.r + 80, Math.hypot(x - c.x, z - c.z)));
  for (const r of RAMPS) f = Math.min(f, sstep(45, 90, Math.hypot(x - r.x, z - r.z)));
  f = Math.min(f, sstep(30, 80, Math.hypot(x - MINE.x, z - MINE.z)));
  h = Math.max(h * f, HILL.h * sstep(HILL.r, HILL.top, Math.hypot(x - HILL.x, z - HILL.z)));
  return h - (h + 5) * sstep(LAKE.r + 10, LAKE.r - 6, Math.hypot(x - LAKE.x, z - LAKE.z));
}
for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) H[j * (GN + 1) + i] = rawHeight(ORG + i * CELL, ORG + j * CELL);
function terrainY(x, z) {
  let u = (x - ORG) / CELL, v = (z - ORG) / CELL;
  const i = clamp(Math.floor(u), 0, GN - 1), j = clamp(Math.floor(v), 0, GN - 1);
  u = clamp(u - i, 0, 1); v = clamp(v - j, 0, 1);
  const a = H[j*(GN+1)+i], d = H[j*(GN+1)+i+1], b = H[(j+1)*(GN+1)+i], c = H[(j+1)*(GN+1)+i+1];
  return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
}
function rampY(x, z) {
  for (const r of RAMPS) {
    const dx = x - r.x, dz = z - r.z, u = dx * Math.sin(r.a) + dz * Math.cos(r.a), v = dx * Math.cos(r.a) - dz * Math.sin(r.a);
    if (u >= 0 && u <= r.l && Math.abs(v) <= r.w / 2) return r.h * u / r.l;
  }
  return 0;
}
const groundY = (x, z) => INT.on ? 0 : terrainY(x, z) + rampY(x, z);

/* ---------- टक्कर (collision) ---------- */
const HASH = new Map();
function addCollider(o) {
  const x1 = o.r ? o.x - o.r : o.x1, x2 = o.r ? o.x + o.r : o.x2, z1 = o.r ? o.z - o.r : o.z1, z2 = o.r ? o.z + o.r : o.z2;
  for (let i = Math.floor(x1 / 40); i <= Math.floor(x2 / 40); i++)
    for (let j = Math.floor(z1 / 40); j <= Math.floor(z2 / 40); j++) {
      const k = i + ',' + j; if (!HASH.has(k)) HASH.set(k, []); HASH.get(k).push(o);
    }
}
const solidBox = (x, z, w, d, top) => addCollider({ x1: x - w/2, x2: x + w/2, z1: z - d/2, z2: z + d/2, top });
function eachHit(x, z, rad, y, cb) {
  const i = Math.floor(x / 40), j = Math.floor(z / 40), seen = new Set();
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const list = HASH.get(a + ',' + b); if (!list) continue;
    for (const o of list) {
      if (seen.has(o) || y > o.top) continue; seen.add(o);
      if (o.r) {
        const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
        if (d < rad + o.r && d > 1e-4) cb(dx / d, dz / d, rad + o.r - d);
      } else {
        const dx = x - clamp(x, o.x1, o.x2), dz = z - clamp(z, o.z1, o.z2), d = Math.hypot(dx, dz);
        if (d >= rad) continue;
        if (d > 1e-4) cb(dx / d, dz / d, rad - d);
        else {
          const s = [[x - o.x1, -1, 0], [o.x2 - x, 1, 0], [z - o.z1, 0, -1], [o.z2 - z, 0, 1]].sort((p, q) => p[0] - q[0])[0];
          cb(s[1], s[2], s[0] + rad);
        }
      }
    }
  }
}

/* ---------- जगहें ---------- */
const PLACES = [];
const addPlace = (key, name, x, z, color, city) => PLACES.push({ key, name, x, z, color, city });
CITIES.forEach((c, i) => {
  if (i === 6) return;
  addPlace('rally', 'रैली मैदान', c.x + 45, c.z + 45, 0xff8f1f, i);
  addPlace('dhaba', 'ढाबा', c.x - 45, c.z + 45, 0xef4444, i);
  addPlace('basti', 'बस्ती (जनसंपर्क)', c.x + 45, c.z - 45, 0x14b8a6, i);
  addPlace('rest', 'विश्राम गृह', c.x - 45, c.z - 45, 0xc08a6a, i);
});
for (const [key, name, dx, dz, color] of [['home', 'आपका घर', -84, 32, 0xc08a6a], ['rally', 'रामलीला मैदान', -28, 28, 0xff8f1f], ['dhaba', 'दाल-बाटी ढाबा', 84, 32, 0xef4444], ['basti', 'बस्ती (जनसंपर्क)', -84, 86, 0x14b8a6], ['ec', 'निर्वाचन कार्यालय', 28, 32, 0xffffff], ['party', 'पार्टी कार्यालय', -84, -24, 0xf97316], ['job', 'जौहरी बाज़ार (नौकरी)', 28, 86, 0x6366f1]])
  addPlace(key, name, CITIES[6].x + dx, CITIES[6].z + dz, color, 6);
addPlace('ec', 'निर्वाचन आयोग', -225, -640, 0xffffff, 0);
addPlace('party', 'पार्टी मुख्यालय', -75, -640, 0xf97316, 0);
addPlace('sansad', 'संसद भवन', -150, -700, 0xfacc15, 0);
addPlace('job', 'दफ़्तर (नौकरी)', -70, -580, 0x6366f1, 0);
addPlace('job', 'IT पार्क (नौकरी)', 50, 600, 0x6366f1, 5);
addPlace('showroom', 'गाड़ी शोरूम', -420, 90, 0x38bdf8, 4);
addPlace('mine', 'खदान', MINE.x, MINE.z, 0x9ca3af, -1);
/* हर शहर में घर और दुकान के दरवाज़े (अंदर जाने के लिए) */

const BEAMS = [];
/* हर इमारत का दरवाज़ा (अंदर जाने की जगह) */
const BUILDS = [];
/* एकल छोटे घरों की जगह असली सड़क-ब्लॉक (models/street.glb) लगते हैं */
const STREET_LOTS = [];
function mkMat(o) { return new THREE.MeshStandardMaterial(o); }
const PLOTS = [[-100,-20],[-100,60],[100,-60],[20,112],[-60,112],[100,20]];
const JPLOTS = [[140,40],[140,85],[-140,30],[-140,75],[-70,140],[-30,142]];
const plotPos = (i, k) => { const c = CITIES[i]; if (i === 6) return [c.x + JPLOTS[k][0], c.z + JPLOTS[k][1]]; const s = Math.min(1, c.r / 140); return [c.x + PLOTS[k][0] * s, c.z + PLOTS[k][1] * s]; };

/* ---------- 3D चीज़ें ---------- */
let scene, sun, hemi, skyMat, rain;
const mats = { win: [], road: [] };
const std = (color, extra) => mkMat(Object.assign({ color, roughness: .85, metalness: 0 }, extra));
function box(parent, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat.isMaterial ? mat : std(mat));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, r1, r2, h, mat, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 12), mat.isMaterial ? mat : std(mat));
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  return texOf(c);
}
function label(text, color, scale) {
  const t = canvasTex(512, 112, x => {
    x.font = 'bold 50px "Noto Sans Devanagari",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(text, 256, 58); x.fillStyle = color || '#fff'; x.fillText(text, 256, 58);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false }));
  const k = scale || 1; s.scale.set(11 * k, 2.4 * k, 1); return s;
}

function Merger() { this.p = []; this.n = []; this.u = []; this.c = []; }
Merger.prototype.box = function (x, y, z, w, h, d, col, plain) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position.array, Nn = g.attributes.normal.array, U = g.attributes.uv.array, c = lin(col);
  for (let i = 0; i < 36; i++) {
    const f = Math.floor(i / 6);
    this.p.push(P[i*3] + x, P[i*3+1] + y, P[i*3+2] + z); this.n.push(Nn[i*3], Nn[i*3+1], Nn[i*3+2]);
    if (plain || f === 2 || f === 3) this.u.push(.01, .01); else this.u.push(U[i*2] * (f < 2 ? d : w) / 16, U[i*2+1] * h / 16);
    this.c.push(c.r, c.g, c.b);
  }
  g.dispose();
};
Merger.prototype.mesh = function (mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
};

function ribbon(points, width, y, mat, vlen) {
  const p = [], u = [], n = []; let run = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i-1], [bx, bz] = points[i], len = Math.hypot(bx - ax, bz - az) || 1;
    const ox = -(bz - az) / len * width / 2, oz = (bx - ax) / len * width / 2, v1 = run / vlen, v2 = (run + len) / vlen; run += len;
    const q = [[ax+ox, az+oz, 0, v1], [bx+ox, bz+oz, 0, v2], [ax-ox, az-oz, 1, v1], [bx+ox, bz+oz, 0, v2], [bx-ox, bz-oz, 1, v2], [ax-ox, az-oz, 1, v1]];
    for (const [x, z, s, t] of q) { p.push(x, y, z); u.push(s, t); n.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}

function buildTerrain() {
  const detail = texOf(detailCanvas(), true);
  const mat = mkMat({ vertexColors: true, map: detail, normalMap: normalFrom(detailCanvas(), .9), roughness: .96 }), col = new THREE.Color(), C = 30, jp = CITIES[6];
  for (let cj = 0; cj < GN / C; cj++) for (let ci = 0; ci < GN / C; ci++) {
    const pos = [], clr = [], idx = [], uvs = [];
    for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) {
      const gi = ci * C + i, gj = cj * C + j, x = ORG + gi * CELL, z = ORG + gj * CELL, h = H[gj * (GN + 1) + gi];
      pos.push(x, h, z); uvs.push(x / 9, z / 9);
      const n = noise(x / 25, z / 25), m = noise(x / 160, z / 160);
      if (h < -.4) col.setHex(0xc9b27c);
      else if (h > 62) col.setHex(0xf4f7fb);
      else if (h > 32) col.setRGB(.42 + n * .12, .39 + n * .1, .35 + n * .09);
      else if (h > 9) col.setRGB(.36 + n * .1, .42 + n * .08, .22);
      else col.setRGB(.26 + m * .28 + n * .08, .48 + n * .1 - m * .03, .19 + n * .04);
      for (const c of CITIES) if (c !== jp && Math.hypot(x - c.x, z - c.z) < c.r - 4) col.setRGB(.55 + n * .07, .52 + n * .07, .47 + n * .06);
      const jd = Math.hypot(x - jp.x, z - jp.z);
      if (h > -.4) {
        col.lerp(new THREE.Color(.8 + n * .08, .66 + n * .08, .43 + n * .06), sstep(380, 210, jd) * (.55 + m * .5) * (h > 9 ? .55 : 1));
        if (jd < jp.r - 4) col.setRGB(.74 + n * .06, .58 + n * .05, .47 + n * .04);
      }
      if (Math.hypot(x - MINE.x, z - MINE.z) < 35) col.setRGB(.3, .25, .22);
      col.convertSRGBToLinear();
      clr.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const a = j * (C + 1) + i, b = a + C + 1, c = b + 1, d = a + 1; idx.push(a, b, d, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; scene.add(mesh);
  }
}

function buildRoads() {
  const tex = canvasTex(128, 128, x => {
    x.fillStyle = '#3b3b40'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) { x.fillStyle = rng() > .5 ? '#46464c' : '#333338'; x.fillRect(rng() * 128, rng() * 128, 2, 2); }
    x.fillStyle = '#eee'; x.fillRect(5, 0, 3, 128); x.fillRect(120, 0, 3, 128); x.fillStyle = '#f5c518'; x.fillRect(62, 10, 4, 60);
  });
  const hw = std(0xffffff, { map: tex, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide });
  ROADS.forEach((r, i) => ribbon(r, 14, .09 + i * .004, hw, 14));
  const st = std(0x6a6a70, { map: texOf(detailCanvas()), polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  mats.road.push(hw, st);
  for (const c of CITIES.slice(0, 6)) for (let k = -3; k <= 3; k++) {
    const half = Math.sqrt(Math.max(0, (c.r - 6) ** 2 - (k * 40) ** 2));
    if (half < 10) continue;
    ribbon([[c.x + k * 40, c.z - half], [c.x + k * 40, c.z + half]], 8, .04, st, 10);
    ribbon([[c.x - half, c.z + k * 40], [c.x + half, c.z + k * 40]], 8, .05, st, 10);
  }
  for (const r of RAMPS) {
    const g = new THREE.BufferGeometry(), w = r.w / 2, l = r.l, h = r.h;
    const A = [-w,0,0], B = [w,0,0], C = [-w,0,l], D = [w,0,l], E = [-w,h,l], F = [w,h,l];
    const tri = [A,E,F, A,F,B, C,D,F, C,F,E, A,C,E, B,F,D];
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xf59e0b, { side: THREE.DoubleSide }));
    m.position.set(r.x, .06, r.z); m.rotation.y = r.a; m.castShadow = true; scene.add(m);
  }
}

function reserved(x, z, half) {
  for (const p of PLACES) { const need = p.key === 'rally' ? 30 : 9; if (Math.abs(x - p.x) < half + need && Math.abs(z - p.z) < half + need) return true; }
  for (let i = 0; i < CITIES.length; i++) for (let k = 0; k < 6; k++) { const [a, b] = plotPos(i, k); if (Math.abs(x - a) < half + 13 && Math.abs(z - b) < half + 13) return true; }
  for (const r of RAMPS) if (Math.hypot(x - r.x, z - r.z) < half + 38) return true;
  const d = CITIES[0]; if (Math.hypot(x - d.x, z - (d.z - 98)) < half + 34) return true;
  if (Math.hypot(x - (d.x + 16), z - (d.z + 75)) < half + 20) return true;
  const b = CITIES[5]; if (Math.abs(x - b.x) < half + 36 && Math.abs(z - (b.z - 100)) < half + 16) return true;
  return false;
}

function buildCities() {
  const tiles = [windowTex('#e9e2d3', '#3d5a6e', '#ffd98a'), windowTex('#d9d9d9', '#27425c', '#fff2c4'), windowTex('#8fa9bd', '#1f4f73', '#bfe4ff', true)];
  mats.win.push(...tiles);
  const tints = [0xd6cfc2, 0xc9c2b6, 0xb36b4f, 0xa35d44, 0xe3dccd, 0xaab0b4, 0xbfb6a6];
  CITIES.forEach((c, ci) => {
    if (ci === 6) { const tag = label(c.name + ' · ' + c.zone, '#ffe08a', 3.3); tag.position.set(c.x, 52, c.z); scene.add(tag); return; }
    const merge = [new Merger(), new Merger(), new Merger()];
    for (let gx = -6; gx < 6; gx++) for (let gz = -6; gz < 6; gz++) {
      const x = c.x + gx * 40 + 20, z = c.z + gz * 40 + 20;
      if (Math.hypot(x - c.x, z - c.z) > c.r - 14) continue;
      const many = rng() > .45;
      const lots = many ? [[-7,-7],[7,-7],[-7,7],[7,7]] : [[0,0]];
      for (const [ox, oz] of lots) {
        const w = many ? 8 + rng() * 4 : 18 + rng() * 9, d = many ? 8 + rng() * 4 : 18 + rng() * 9, bx = x + ox, bz = z + oz;
        if (reserved(bx, bz, Math.max(w, d) / 2) || roadDist(bx, bz) < 9 + Math.max(w, d) / 2) continue;
        const h = c.h[0] + rng() * (c.h[1] - c.h[0]) * (many ? .6 : 1);
        const style = h > 28 ? 2 : (rng() > .5 ? 1 : 0), tint = style === 2 ? 0xdfe5e9 : tints[Math.floor(rng() * tints.length)];
        if (!many && h <= 14) STREET_LOTS.push({ x: bx, z: bz, w, d, r: rng() < .5 ? 0 : Math.PI });
        else {
          merge[style].box(bx, h / 2, bz, w, h, d, tint);
          merge[style].box(bx, h + .35, bz, w + .5, .7, d + .5, 0x9a938a, true);
          if (rng() > .4) merge[style].box(bx + (rng() - .5) * w * .5, h + 1.6, bz + (rng() - .5) * d * .5, 1.8, 1.8, 1.8, 0x222222, true);
        }
        solidBox(bx, bz, w, d, h);
        const key = h > 26 ? 'daftar' : (hash(bx, bz) < .5 ? 'ghar' : 'dukan'), front = bz + d / 2;
        merge[style].box(bx, 1.25, front + .15, 2.2, 2.5, .3, 0x7c2d12, true);
        BUILDS.push({ key, name: ROOM_NAME[key], x: bx, z: front + 1.8, dx: bx, dz: front, nx: 0, nz: 1, city: ci });
      }
    }
    merge.forEach((m, i) => { if (m.p.length) scene.add(m.mesh(tiles[i])); });
    const name = label(c.name + ' · ' + c.zone, '#ffe08a', 5); name.position.set(c.x, c.h[1] + 34, c.z); name.scale.multiplyScalar(.65); scene.add(name);
  });
}

function buildLandmarks() {
  const d = CITIES[0], stone = std(0xd9b98c), white = std(0xf2eee3), red = std(0xb5583c);
  const g = new THREE.Group(); g.position.set(d.x, 0, d.z - 98); scene.add(g);
  cyl(g, 24, 26, 3, red, 0, 1.5, 0, 36); cyl(g, 18, 18, 10, stone, 0, 8, 0, 36);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; cyl(g, .6, .7, 10, white, Math.cos(a) * 22, 8, Math.sin(a) * 22, 8); }
  cyl(g, 23.5, 23.5, 1.6, red, 0, 13.8, 0, 36);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), stone); dome.position.y = 14; g.add(dome);
  addCollider({ x: d.x, z: d.z - 98, r: 25, top: 20 });
  const ax = d.x + 16, az = d.z + 75;
  for (const s of [-1, 1]) { box(scene, 5, 20, 6, stone, ax + s * 11, 10, az); solidBox(ax + s * 11, az, 5, 6, 20); }
  box(scene, 30, 6, 7, stone, ax, 23, az); box(scene, 22, 2, 6, stone, ax, 27, az);
  const b = CITIES[5], v = new THREE.Group(); v.position.set(b.x, 0, b.z - 100); scene.add(v);
  box(v, 62, 12, 20, white, 0, 6, 0); box(v, 66, 2, 23, red, 0, 1, 0);
  for (let i = -7; i <= 7; i++) cyl(v, .7, .8, 10, stone, i * 4, 6, 11.5, 8);
  box(v, 18, 6, 14, white, 0, 15, 0);
  const dm = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), white); dm.position.y = 18; v.add(dm);
  solidBox(b.x, b.z - 100, 66, 23, 18);
  const mine = new THREE.Group(); mine.position.set(MINE.x, 0, MINE.z); scene.add(mine);
  for (let i = 0; i < 7; i++) {
    const a = .5 + i * .8, x = Math.cos(a) * 22, z = Math.sin(a) * 22, r = 3 + rng() * 4;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.2, 7), std(i % 2 ? 0x2b2b2b : 0x6b4f3a)); m.position.set(x, r * .6, z); m.castShadow = true; mine.add(m);
    addCollider({ x: MINE.x + x, z: MINE.z + z, r: r * .75, top: r });
  }
  const colors = [0xffffff, 0x8b5a2b, 0xef4444, 0x38bdf8, 0xa1887f, 0x6366f1];
  PLACES.forEach(p => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, .22, 8, 32), new THREE.MeshBasicMaterial({ color: p.color })); ring.rotation.x = Math.PI / 2; ring.position.set(p.x, groundY(p.x, p.z) + .35, p.z); scene.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(p.x, groundY(p.x, p.z) + 3.5, p.z); scene.add(beam); BEAMS.push(beam);
    const t = label(p.name, '#fff', .8); t.position.set(p.x, groundY(p.x, p.z) + 8.6, p.z); scene.add(t);
    if (p.key === 'rally') {
      box(scene, 16, 1.4, 6, 0x7c2d12, p.x, .7, p.z - 9); box(scene, 16, 6, .5, 0xfff7ed, p.x, 4.4, p.z - 12);
      mats.banner = mats.banner || [];
      for (const s of [-1, 1]) { cyl(scene, .2, .2, 8, 0x444444, p.x + s * 8.4, 4, p.z - 12, 6); }
      const bn = label('विशाल जनसभा · ' + CITIES[p.city].name, '#ffb347', 1.4); bn.position.set(p.x, 5.2, p.z - 11.4); scene.add(bn);
      solidBox(p.x, p.z - 10.5, 16, 4, 7);
    } else if (p.key === 'dhaba') {
      for (const s of [-3, 3]) cyl(scene, .15, .15, 3, 0x6b4f3a, p.x + s, 1.5, p.z - 5, 6);
      box(scene, 7.5, .35, 3.5, 0xc0392b, p.x, 3.1, p.z - 5); box(scene, 3, 1, 1, 0x8b5a2b, p.x, .5, p.z - 5.8); solidBox(p.x, p.z - 5.8, 3, 1, 1);
    } else if (p.key === 'ec' || p.key === 'party' || p.key === 'job' || p.key === 'showroom' || p.key === 'home' || p.key === 'rest') {
      const jaipur = p.city === 6, col = jaipur ? 0xd5826c : p.key === 'party' ? 0xfb923c : p.key === 'ec' ? 0xf5f5f4 : p.key === 'job' ? 0x818cf8 : p.key === 'showroom' ? 0x7dd3fc : colors[4];
      const w = p.key === 'home' || p.key === 'rest' ? 8 : 12;
      box(scene, w, 6, 6, col, p.x, 3, p.z - 8); box(scene, w + 1, .6, 7, 0x7f1d1d, p.x, 6.3, p.z - 8); box(scene, 1.6, 2.8, .2, 0x3f2d20, p.x, 1.4, p.z - 4.9);
      for (const s of [-1, 1]) box(scene, 1.8, 1.6, .2, 0x1e3a5f, p.x + s * w * .3, 3, p.z - 4.9);
      solidBox(p.x, p.z - 8, w, 6, 7);
      if (jaipur) { for (const s of [-1, 1]) { const d = new THREE.Mesh(domeGeo(1, p.x + s * (w / 2 - 1.2), 6.6, p.z - 8), std(0xb4503d)); d.castShadow = true; scene.add(d); } }
      const board = label(p.name, '#ffe9c7', .55); board.position.set(p.x, 5.2, p.z - 4.6); scene.add(board);
    }
  });
}

function buildLamps() {
  const pts = [];
  for (const c of CITIES.slice(0, 6)) for (let k = -2; k <= 2; k++) for (let t = -2; t <= 2; t++) pts.push([c.x + k * 40 + 5, c.z + t * 40 + 18]);
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .14, 6, 5), std(0x4b5563), pts.length);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(.35, 8, 6), mats.lamp, pts.length);
  const o = new THREE.Object3D();
  pts.forEach(([x, z], i) => { o.position.set(x, 3, z); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); o.position.y = 6.1; o.updateMatrix(); head.setMatrixAt(i, o.matrix); });
  pole.frustumCulled = head.frustumCulled = false; scene.add(pole, head);
}

/* ---------- हिलने वाली चीज़ें (rigid props) ---------- */
const PROPS = [];
function addProp(kind, x, z, lift, group) {
  let mesh, r, mass;
  if (kind === 'crate') { mesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), std(0xb7813f)); r = .55; mass = .12; }
  else if (kind === 'barrel') { mesh = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1.2, 10), std(0x2563eb)); r = .6; mass = .18; }
  else if (kind === 'matka') { mesh = new THREE.Mesh(new THREE.SphereGeometry(.46, 14, 10), std(0xb4623a)); r = .44; mass = .05; }
  else { mesh = new THREE.Mesh(new THREE.ConeGeometry(.35, .9, 10), std(0xf97316)); r = .45; mass = .04; }
  mesh.castShadow = true; scene.add(mesh);
  const y = groundY(x, z) + r + (lift || 0);
  mesh.position.set(x, y, z);
  PROPS.push({ mesh, r, mass, x, y, z, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, sleep: true, group });
}
function buildProps() {
  let g = 1;
  const stack = (x, z) => { for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) addProp('crate', x + i * 1.15 + row * .57, z, row * 1.1, g); g++; };
  stack(-296, -538); stack(-215, -268);
  for (const c of CITIES.slice(0, 6)) { stack(c.x + 7, c.z + 92); for (let i = 0; i < 5; i++) addProp('barrel', c.x - 6 + (i % 2) * 1.4, c.z - 25 - i * 1.5); for (let i = 0; i < 8; i++) addProp('cone', c.x + 8, c.z + 6 + i * 3.5); }
}
function wake(p) {
  if (!p.sleep) return; p.sleep = false;
  if (p.group) for (const q of PROPS) if (q.group === p.group) q.sleep = false;
}
function stepProps(dt, car) {
  if (car) {
    const sp = Math.hypot(car.vx, car.vz);
    for (const o of [1.25, -1.25]) {
      const cx = car.x + Math.sin(car.h) * o, cz = car.z + Math.cos(car.h) * o;
      for (const p of PROPS) {
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d > 1.15 + p.r || Math.abs(p.y - car.y - .8) > 2) continue;
        const nx = d ? dx / d : 1, nz = d ? dz / d : 0, rel = (p.vx - car.vx) * nx + (p.vz - car.vz) * nz;
        p.x = cx + nx * (1.15 + p.r); p.z = cz + nz * (1.15 + p.r);
        if (rel < 0) {
          const J = -1.4 * rel / (1 + 1 / p.mass);
          p.vx += nx * J / p.mass; p.vz += nz * J / p.mass; car.vx -= nx * J; car.vz -= nz * J;
          if (sp > 2) { p.vy += -rel * .3; p.wx = (rng() - .5) * sp; p.wz = (rng() - .5) * sp; wake(p); car.impact = Math.max(car.impact, -rel * p.mass * 2); }
        }
      }
    }
  }
  for (const p of PROPS) {
    if (p.sleep) continue;
    p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const g = groundY(p.x, p.z) + p.r; let down = false;
    if (p.y <= g) {
      p.y = g; p.vy = p.vy < -2.5 ? -p.vy * .35 : 0; down = true;
      const f = Math.exp(-3 * dt); p.vx *= f; p.vz *= f; p.wx *= f; p.wz *= f;
    }
    eachHit(p.x, p.z, p.r, p.y - p.r, (nx, nz, pen) => { p.x += nx * pen; p.z += nz * pen; const vn = p.vx * nx + p.vz * nz; if (vn < 0) { p.vx -= 1.5 * vn * nx; p.vz -= 1.5 * vn * nz; } });
    for (const q of PROPS) {
      if (q === p) continue;
      const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, m = p.r + q.r;
      if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
      const d = Math.hypot(dx, dy, dz); if (d >= m || d < 1e-3) continue;
      const nx = dx / d, ny = dy / d, nz = dz / d, push = (m - d) / 2;
      p.x -= nx * push; p.y -= ny * push; p.z -= nz * push; q.x += nx * push; q.y += ny * push; q.z += nz * push;
      const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny + (q.vz - p.vz) * nz;
      if (rel < 0) { const J = -.6 * rel; p.vx -= nx * J; p.vy -= ny * J; p.vz -= nz * J; q.vx += nx * J; q.vy += ny * J; q.vz += nz * J; if (-rel > .6) wake(q); }
      if (ny < -.5) down = true;
    }
    p.mesh.rotation.x += p.wx * dt; p.mesh.rotation.z += p.wz * dt;
    if (down && Math.hypot(p.vx, p.vy, p.vz) < .4) {
      p.sleep = true; p.vx = p.vy = p.vz = 0; p.group = 0;
      p.mesh.rotation.x = Math.round(p.mesh.rotation.x / Math.PI) * Math.PI; p.mesh.rotation.z = Math.round(p.mesh.rotation.z / Math.PI) * Math.PI;
    }
    p.mesh.position.set(p.x, p.y, p.z);
  }
}

/* ---------- गाड़ी और इंसान के मॉडल ---------- */
function makeAuto() {
  const g = new THREE.Group();
  box(g, 1.5, .9, 2.4, 0x16a34a, 0, .85, 0); box(g, 1.55, .25, 2.3, 0xfacc15, 0, 2.1, -.1);
  for (const s of [-1, 1]) { box(g, .1, .85, .1, 0x222222, s * .7, 1.65, .95); box(g, .1, .85, .1, 0x222222, s * .7, 1.65, -1.1); }
  box(g, 1.45, .8, .1, 0xfacc15, 0, 1.6, -1.15);
  for (const [x, z] of [[0, 1.1], [-.72, -.8], [.72, -.8]]) { const w = cyl(g, .34, .34, .24, 0x111111, x, .34, z, 12); w.rotation.z = Math.PI / 2; }
  scene.add(g); return { g };
}
/* ---------- गाड़ी की भौतिकी ---------- */
const newCar = (x, z, h) => ({ x, z, y: groundY(x, z), vx: 0, vz: 0, vy: 0, h, steer: 0, pitch: 0, roll: 0, ground: true, impact: 0, slip: 0, spin: 0 });
function driveCar(c, dt, thr, st, hand, wet, top, others) {
  let sn = Math.sin(c.h), cs = Math.cos(c.h);
  let vf = c.vx * sn + c.vz * cs, vr = -c.vx * cs + c.vz * sn;
  const vf0 = vf, road = isRoad(c.x, c.z); let yaw = 0;
  c.steer += (st - c.steer) * Math.min(1, 7 * dt);
  if (c.ground) {
    if (thr > 0) vf += (vf < -.5 ? 22 : 12.5 * Math.max(0, 1 - vf / top)) * thr * dt;
    else if (thr < 0) vf += (vf > .5 ? 24 : (vf > -11 ? 7 : 0)) * thr * dt;
    const dec = ((road ? .5 : 2) + (hand ? 9 : 0) + .0016 * vf * vf) * dt;
    if (Math.abs(vf) <= dec && !thr) vf = 0; else vf -= Math.sign(vf) * dec;
    const slope = (groundY(c.x + sn * 2, c.z + cs * 2) - groundY(c.x - sn * 2, c.z - cs * 2)) / 4;
    if (Math.abs(slope) > .02 && !(hand && !thr && Math.abs(vf) < 1)) vf -= 9.8 * clamp(slope, -.8, .8) * dt;
    vr *= Math.exp(-(hand ? 1.2 : road ? 8 : 4.5) * (wet ? .55 : 1) * dt);
    yaw = -vf / 2.8 * Math.tan(c.steer * .62 / (1 + Math.abs(vf) / 17));
    const lim = (hand ? 24 : wet ? 9 : 14) / Math.max(5, Math.abs(vf));
    yaw = clamp(yaw, -lim, lim) * (hand ? 1.5 : 1);
    c.h += yaw * dt;
    vr += vf * yaw * dt * (hand ? .8 : wet ? .4 : .12);
  }
  sn = Math.sin(c.h); cs = Math.cos(c.h);
  c.vx = sn * vf - cs * vr; c.vz = cs * vf + sn * vr; c.slip = c.ground ? Math.abs(vr) : 0;
  const px = c.x, pz = c.z, pg = groundY(px, pz);
  c.x += c.vx * dt; c.z += c.vz * dt;
  if (!walkable(c.x, c.z) || rampY(c.x, c.z) - c.y > 1.2) {
    c.x = px; c.z = pz; c.impact = Math.max(c.impact, Math.hypot(c.vx, c.vz)); c.vx *= -.3; c.vz *= -.3;
  }
  for (const off of [1.25, -1.25]) {
    const sx = Math.sin(c.h) * off, sz = Math.cos(c.h) * off;
    const resolve = (nx, nz, pen) => {
      c.x += nx * pen; c.z += nz * pen;
      const vn = c.vx * nx + c.vz * nz;
      if (vn < 0) {
        c.vx = (c.vx - 1.3 * vn * nx) * .93; c.vz = (c.vz - 1.3 * vn * nz) * .93;
        c.impact = Math.max(c.impact, -vn); c.h += clamp((sx * nz - sz * nx) * vn * .006, -.07, .07);
      }
    };
    eachHit(c.x + sx, c.z + sz, 1.15, c.y + .5, resolve);
    for (const o of others) {
      const dx = c.x + sx - o.x, dz = c.z + sz - o.z, d = Math.hypot(dx, dz);
      if (d < 2.7 && d > 1e-3 && Math.abs(c.y) < 2) { resolve(dx / d, dz / d, 2.7 - d); o.wait = 2; }
    }
  }
  const gy = groundY(c.x, c.z);
  c.vy -= 20 * dt; c.y += c.vy * dt;
  if (c.y <= gy) {
    if (c.vy < -10) c.impact = Math.max(c.impact, -c.vy * .6);
    c.y = gy; c.vy = clamp((gy - pg) / dt, 0, 14); c.ground = true;
  } else c.ground = c.y - gy < .35;
  sn = Math.sin(c.h); cs = Math.cos(c.h);
  let tp = c.vy * -.02, tr = 0;
  if (c.ground) {
    tp = -Math.atan((groundY(c.x + sn * 1.5, c.z + cs * 1.5) - groundY(c.x - sn * 1.5, c.z - cs * 1.5)) / 3);
    tr = Math.atan((groundY(c.x + cs, c.z - sn) - groundY(c.x - cs, c.z + sn)) / 2);
  }
  c.pitch += (tp - c.pitch) * Math.min(1, 10 * dt); c.roll += (tr - c.roll) * Math.min(1, 10 * dt);
  c.spin += vf * dt / .46;
  c.bodyPitch = clamp(-(vf - vf0) / Math.max(dt, .001) * .0035, -.07, .07);
  c.bodyRoll = clamp(yaw * vf * .006, -.09, .09);
  return vf;
}
function poseCar(m, c, dt) {
  m.g.position.set(c.x, c.y, c.z); m.g.rotation.set(c.pitch, c.h, c.roll);
  const k = Math.min(1, 6 * dt);
  m.body.rotation.x += ((c.bodyPitch || 0) - m.body.rotation.x) * k; m.body.rotation.z += ((c.bodyRoll || 0) - m.body.rotation.z) * k;
  m.wheels.forEach((w, i) => { w.rotation.x = c.spin; if (i < 2) m.pivots[i].rotation.y = -c.steer * .5; });
}

/* ---------- ट्रैफ़िक, पैदल लोग, भीड़ ---------- */
const NPC = [];
function pathAt(r, s) {
  for (let i = 1; i < r.length; i++) {
    const dx = r[i][0] - r[i-1][0], dz = r[i][1] - r[i-1][1], len = Math.hypot(dx, dz);
    if (s <= len || i === r.length - 1) { const t = clamp(s / len, 0, 1); return { x: r[i-1][0] + dx * t, z: r[i-1][1] + dz * t, h: Math.atan2(dx, dz) }; }
    s -= len;
  }
}
function buildTraffic() {
  const colors = [0xdc2626, 0xf8fafc, 0x1d4ed8, 0x111827, 0x9ca3af, 0x7c3aed];
  for (let k = 0; k < 22; k++) {
    const road = ROADS[k % ROADS.length];
    let len = 0; for (let i = 1; i < road.length; i++) len += Math.hypot(road[i][0] - road[i-1][0], road[i][1] - road[i-1][1]);
    const auto = k % 3 === 0;
    NPC.push({ road, len, s: rng() * len, dir: k % 2 ? 1 : -1, v: 0, max: auto ? 9 : 14 + rng() * 8, wait: 0, x: 0, z: 0, h: 0, m: auto ? makeAuto() : makeCar(colors[k % colors.length], true), auto });
  }
}
function stepTraffic(dt, obstacles) {
  for (const n of NPC) {
    const p = pathAt(n.road, n.s), h = p.h + (n.dir < 0 ? Math.PI : 0), sn = Math.sin(h), cs = Math.cos(h);
    n.h = h; n.x = p.x + cs * 3.5; n.z = p.z - sn * 3.5; /* भारत में गाड़ियाँ बाईं ओर चलती हैं */
    let stop = n.wait > 0; n.wait -= dt;
    for (const o of obstacles) {
      const dx = o.x - n.x, dz = o.z - n.z, f = dx * sn + dz * cs, side = Math.abs(dx * cs - dz * sn);
      if (f > 0 && f < 13 && side < 2.6) stop = true;
    }
    n.v += ((stop ? 0 : n.max) - n.v) * Math.min(1, (stop ? 5 : 1.2) * dt);
    n.s += n.v * n.dir * dt;
    if (n.s >= n.len) { n.s = n.len; n.dir = -1; } else if (n.s <= 0) { n.s = 0; n.dir = 1; }
    n.m.g.position.set(n.x, terrainY(n.x, n.z), n.z); n.m.g.rotation.y = h;
    n.m.g.visible = !obstacles[0] || Math.hypot(n.x - obstacles[0].x, n.z - obstacles[0].z) < 450;
    if (n.camel) n.m.legs.forEach((l, i) => l.rotation.x = Math.sin(n.s * 2.2 + (i === 1 || i === 2 ? Math.PI : 0)) * .32 * Math.min(1, n.v));
    if (!n.auto) n.m.wheels.forEach(w => w.rotation.x += n.v * dt / .46);
  }
}
/* ---------- सरकारी योजनाओं की इमारतें ---------- */
const STRUCTS = [];
function buildProject(city, k, instant) {
  const [x, z] = plotPos(city, k), g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  if (k === 0) { box(g, 16, 10, 12, 0xf8fafc, 0, 5, 0); box(g, 1.2, 4, .2, 0xdc2626, 0, 7, 6.1); box(g, 4, 1.2, .2, 0xdc2626, 0, 7, 6.1); }
  else if (k === 1) { box(g, 16, 7, 12, 0x94a3b8, 0, 3.5, 0); for (const s of [-4, 1, 6]) cyl(g, .9, 1.2, 15, 0xb45309, s, 7.5, -3); }
  else if (k === 2) { for (const s of [-8, 0, 8]) cyl(g, .8, .8, 6, 0x9ca3af, s, 3, 0); box(g, 22, 1, 8, 0x374151, 0, 6.5, 0); box(g, 22, .1, .3, 0xfacc15, 0, 7.05, 0); }
  else if (k === 3) { box(g, 20, 3, 4, 0x78716c, 0, 1.5, 5); box(g, 8, 6, 8, 0x60a5fa, 0, 3, -3); }
  else if (k === 4) { for (const [a, b] of [[-5,-4],[5,-4],[-5,4],[5,4]]) { box(g, 7, 13, 6, 0xfdba74, a, 6.5, b); box(g, 7.4, .8, 6.4, 0x7c2d12, a, 13.4, b); } }
  else { for (const [a, b] of [[-3,-3],[3,-3],[-3,3],[3,3]]) cyl(g, .4, .4, 9, 0x6b7280, a, 4.5, b, 6); cyl(g, 5.5, 5.5, 5, 0x38bdf8, 0, 11.5, 0, 20); }
  const t = label(ISSUES[k] + ' योजना', '#86efac', .9); t.position.y = 19; g.add(t);
  solidBox(x, z, 16, 10, 8);
  linearize(g); g.scale.y = instant ? 1 : .02; STRUCTS.push(g);
}

function buildWorld(s) {
  scene = s;
  buildSky(); buildTerrain(); buildRoads();
  mats.lamp = new THREE.MeshBasicMaterial({ color: 0x777777 });
  buildCities(); buildLandmarks(); buildJaipur(); buildTrees(); buildLamps(); buildProps(); buildTraffic(); buildPeople(); buildGrass();
}

/* सड़क-ब्लॉक: एक मॉडल, हर ब्लॉक के लिए InstancedMesh (ड्रॉ-कॉल कम रखने के लिए) */
function loadStreets() {
  new THREE.GLTFLoader().load('models/street.glb', gltf => {
    try { buildStreets(gltf); } catch (e) { console.warn('street', e); }
  }, undefined, e => console.warn('street load', e));
}
function buildStreets(gltf) {
  const root = gltf.scene; root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
  const parts = []; root.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) parts.push(o); });
  const N = STREET_LOTS.length; if (!N || !parts.length) return;
  const m = new THREE.Matrix4(), t = new THREE.Matrix4(), r = new THREE.Matrix4(), s = new THREE.Matrix4(), fit = new THREE.Matrix4();
  for (const part of parts) {
    const inst = new THREE.InstancedMesh(part.geometry, part.material, N);
    inst.castShadow = false; inst.receiveShadow = true; inst.frustumCulled = false;
    STREET_LOTS.forEach((L, k) => {
      /* ब्लॉक को केंद्र में लाएँ, ज़मीन पर रखें, फिर लॉट के माप में फ़िट करें */
      t.makeTranslation(-c.x, -box.min.y, -c.z);
      s.makeScale(L.w / 22.8, 1, L.d / 28);
      r.makeRotationY(L.r);
      fit.makeTranslation(L.x, 0, L.z);
      m.multiplyMatrices(fit, r); m.multiply(s); m.multiply(t); m.multiply(part.matrixWorld);
      inst.setMatrixAt(k, m);
    });
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);
  }
}
