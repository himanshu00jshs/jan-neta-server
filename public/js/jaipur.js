'use strict';
/* जयपुर: परकोटा शहर, बाज़ार, दरवाज़े, हवा महल, सिटी पैलेस, जंतर मंतर, अल्बर्ट हॉल, आमेर, जल महल */
const JC = CITIES[6];
const J = { kites: [], posters: null, banners: [], posterKey: '' };
const sight = (name, x, z, info) => { addPlace('sight', name, x, z, 0xfde047, 6); PLACES[PLACES.length - 1].info = info; };
sight('हवा महल', JC.x + 68, JC.z - 4, '1799 में सवाई प्रताप सिंह का बनवाया "हवाओं का महल"। पाँच मंज़िलें और 953 झरोखे, जिनसे राजघराने की महिलाएँ बिना दिखे बाज़ार देखती थीं।');
sight('सिटी पैलेस', JC.x - 28, JC.z - 8, 'जयपुर राजपरिवार का निवास। परिसर में चंद्र महल और मुबारक महल हैं।');
sight('जंतर मंतर', JC.x + 28, JC.z - 8, 'सवाई जय सिंह द्वितीय की वेधशाला। यहाँ का सम्राट यंत्र पत्थर की विशाल धूप घड़ी है। यह UNESCO विश्व धरोहर है।');
sight('अल्बर्ट हॉल संग्रहालय', JC.x + 60, JC.z + 153, 'राम निवास बाग़ में राजस्थान का सबसे पुराना संग्रहालय। इंडो-सारसेनिक शैली; 1876 में प्रिंस ऑफ़ वेल्स ने नींव रखी।');
sight('आमेर क़िला', HILL.x, HILL.z + 16, 'अरावली की पहाड़ी पर बलुआ पत्थर का क़िला-महल। जयपुर बसने से पहले आमेर ही राजधानी था।');
sight('जल महल', LAKE.x + 44, LAKE.z, 'मान सागर झील के बीच बना महल।');

/* बनावट वाले डिब्बे: हर दीवार पर तस्वीर सही नाप में */
function Walls(tw, th, px, py) { this.tw = tw; this.th = th; this.px = px; this.py = py; this.list = []; }
Walls.prototype.box = function (x, y, z, w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), u = g.attributes.uv.array;
  for (let i = 0; i < 36; i++) {
    const f = Math.floor(i / 6);
    if (f === 2 || f === 3) { u[i*2] = this.px; u[i*2+1] = this.py; }
    else { u[i*2] *= (f < 2 ? d : w) / this.tw; u[i*2+1] *= h / this.th; }
  }
  this.list.push(g.translate(x, y, z));
};
Walls.prototype.mesh = function (mat) { if (this.list.length) mergedMesh(this.list, mat); };

const archPath = (x, a, b, w, h) => { x.beginPath(); x.moveTo(a, b + h); x.lineTo(a, b + h * .3); x.quadraticCurveTo(a, b + h * .06, a + w / 2, b); x.quadraticCurveTo(a + w, b + h * .06, a + w, b + h * .3); x.lineTo(a + w, b + h); x.closePath(); };
function paintedMat(W, H, draw) {
  /* draw(ctx, mode): mode 0 रंग, 1 रात की रोशनी, 2 ऊँचाई */
  const seed = rng() * 1e6;
  const make = mode => makeCanvas(W, H, x => { let s = Math.floor(seed) + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; draw(x, mode, r); });
  const m = mkMat({ map: texOf(make(0)), normalMap: normalFrom(make(2), 2.4), emissiveMap: texOf(make(1)), emissive: 0xffffff, emissiveIntensity: 0, roughness: .9 });
  mats.win.push(m); return m;
}
/* गुलाबी बाज़ार का अग्रभाग: 8.4 मी × 9.6 मी */
function bazaarMat() {
  return paintedMat(256, 288, (x, mode, r) => {
    x.fillStyle = ['#d5826c', '#000', '#999'][mode]; x.fillRect(0, 0, 256, 288);
    if (mode === 0) speckle(x, 256, 288, 2200, .06);
    const trim = ['#f6e9da', '#000', '#eee'][mode];
    x.strokeStyle = trim; x.lineWidth = 3;
    for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 32 + 16, 27, 11, Math.PI, 0); x.stroke(); }
    x.fillStyle = trim; for (const y of [32, 112, 188, 196]) x.fillRect(0, y, 256, 4);
    for (const row of [46, 122]) for (let k = 0; k < 4; k++) {
      const a = 12 + k * 62, lit = r() > .5;
      x.strokeStyle = trim; x.lineWidth = 9; archPath(x, a, row, 44, 60); x.stroke();
      x.fillStyle = mode === 0 ? '#44302a' : mode === 1 ? (lit ? '#ffc96b' : '#000') : '#333'; x.fill();
      if (mode === 0) { x.fillStyle = '#2f6a5a'; x.fillRect(a + 3, row + 26, 17, 32); x.fillRect(a + 24, row + 26, 17, 32); x.strokeStyle = '#f6e9da'; x.lineWidth = 1.5; for (let n = 1; n < 4; n++) { x.beginPath(); x.moveTo(a + n * 11, row + 8); x.lineTo(a + n * 11, row + 25); x.stroke(); } }
    }
    for (let k = 0; k < 2; k++) {
      const a = 10 + k * 128;
      x.strokeStyle = trim; x.lineWidth = 9; archPath(x, a, 206, 108, 82); x.stroke();
      x.fillStyle = ['#3b261d', '#8a5a20', '#222'][mode]; x.fill();
      if (mode !== 2) for (let row = 0; row < 3; row++) for (let n = 0; n < 9; n++) { x.fillStyle = 'hsl(' + r() * 360 + ',70%,' + (mode ? 40 : 55) + '%)'; x.fillRect(a + 9 + n * 10.5, 234 + row * 18, 8, 9 + r() * 7); }
    }
  });
}
/* महलों की मेहराबदार दीवार: 8 मी × 8 मी */
function arcadeMat(base, dark) {
  return paintedMat(256, 256, (x, mode, r) => {
    x.fillStyle = mode === 0 ? base : mode === 1 ? '#000' : '#999'; x.fillRect(0, 0, 256, 256);
    if (mode === 0) speckle(x, 256, 256, 1800, .05);
    const trim = ['#fbf3e4', '#000', '#eee'][mode];
    for (const row of [14, 142]) for (let k = 0; k < 4; k++) {
      const a = 10 + k * 64, lit = r() > .55;
      x.strokeStyle = trim; x.lineWidth = 8; archPath(x, a, row, 44, 92); x.stroke();
      x.fillStyle = mode === 0 ? dark : mode === 1 ? (lit ? '#ffd58a' : '#000') : '#333'; x.fill();
      if (mode === 0) { x.fillStyle = base; x.fillRect(a + 2, row + 62, 40, 6); x.fillStyle = '#fbf3e4'; for (let n = 0; n < 6; n++) x.fillRect(a + 4 + n * 7, row + 68, 2, 22); }
    }
    x.fillStyle = trim; x.fillRect(0, 118, 256, 8); x.fillRect(0, 246, 256, 8);
  });
}

const domeGeo = (r, x, y, z) => new THREE.LatheGeometry([[1, 0], [1.06, .2], [.98, .5], [.74, .78], [.4, .96], [.12, 1.05], [.08, 1.2], [.13, 1.3], [0, 1.42]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 14).translate(x, y, z);
function chhatri(B, x, y, z, s, stone) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) B[stone].push(gCyl(.13 * s, .16 * s, 2 * s, 7, x + a * .9 * s, y + s, z + b * .9 * s));
  B.trim.push(gBox(2.7 * s, .22 * s, 2.7 * s, x, y + 2.1 * s, z), gBox(2.2 * s, .2 * s, 2.2 * s, x, y + .1 * s, z));
  B[stone].push(domeGeo(1.2 * s, x, y + 2.2 * s, z));
}
/* झरोखा: दीवार से बाहर निकली खिड़की */
function jharokha(B, x, y, z, nx, nz) {
  const dim = (t, h, d) => nx ? [d, h, t] : [t, h, d];
  B.pink.push(gBox(...dim(2.1, 2, .9), x + nx * .45, y, z + nz * .45));
  B.trim.push(gBox(...dim(2.4, .2, 1.1), x + nx * .55, y + 1.05, z + nz * .55), gBox(...dim(2.4, .2, 1.1), x + nx * .55, y - 1.05, z + nz * .55));
  B.dark.push(gBox(...dim(.55, 1.2, .06), x + nx * .92 - nz * .45, y, z + nz * .92 + nx * .45), gBox(...dim(.55, 1.2, .06), x + nx * .92 + nz * .45, y, z + nz * .92 - nx * .45));
  B.red.push(domeGeo(.85, x + nx * .45, y + 1.1, z + nz * .45));
  B.trim.push(gCyl(.75, .1, .7, 8, x + nx * .3, y - 1.45, z + nz * .3));
}

const SHOPS = ['मिठाई भंडार', 'जयपुरी रज़ाई', 'ब्लू पॉटरी', 'लाख की चूड़ियाँ', 'मोजड़ी घर', 'बंधेज साड़ी', 'कुल्हड़ लस्सी', 'कठपुतली कला', 'पगड़ी घर', 'रत्न आभूषण', 'मसाला भंडार', 'किताब घर'];
function signAtlas() {
  return texOf(makeCanvas(512, 768, x => {
    SHOPS.forEach((t, i) => {
      x.fillStyle = ['#7f1d1d', '#14532d', '#1e3a8a', '#f6e9da'][i % 4]; x.fillRect(0, i * 64, 512, 64);
      x.strokeStyle = '#d4a017'; x.lineWidth = 6; x.strokeRect(5, i * 64 + 5, 502, 54);
      x.fillStyle = i % 4 === 3 ? '#7f1d1d' : '#fff7e6'; x.font = 'bold 36px "Noto Sans Devanagari",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, i * 64 + 34);
    });
  }));
}
function signGeo(i, x, y, z, ry) {
  const g = new THREE.PlaneGeometry(4.6, .85), u = g.attributes.uv;
  for (let k = 0; k < u.count; k++) u.setY(k, (11 - i + u.getY(k)) / 12);
  return g.rotateY(ry).translate(x, y, z);
}

const BLOCK_SIDES = { '0,1': 'NW', '1,1': '', '2,1': '', '3,1': 'N', '0,2': 'NW', '1,2': '', '2,2': 'E', '3,2': 'SE', '0,3': 'WS', '2,3': 'ES' };
function havelis(B, bazaar, signs) {
  const off = [-84, -28, 28, 84];
  let n = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const bx = JC.x + off[i], bz = JC.z + off[j], sides = BLOCK_SIDES[i + ',' + j] ?? 'NSEW';
    for (const s of sides) {
      const ns = s === 'N' || s === 'S', nz = s === 'N' ? -1 : s === 'S' ? 1 : 0, nx = s === 'W' ? -1 : s === 'E' ? 1 : 0;
      const x = bx + nx * 17, z = bz + nz * 17, w = ns ? 42 : 8, d = ns ? 8 : 26, h = 9.6;
      bazaar.box(x, h / 2, z, w, h, d); solidBox(x, z, w, d, h + 1);
      const dfx = x + nx * w / 2, dfz = z + nz * d / 2;
      B.dark.push(gBox(ns ? 2.2 : .3, 2.5, ns ? .3 : 2.2, dfx + nx * .15, 1.25, dfz + nz * .15));
      BUILDS.push({ key: 'dukan', name: ROOM_NAME.dukan, x: dfx + nx * 2.2, z: dfz + nz * 2.2, dx: dfx, dz: dfz, nx, nz, city: 6 });
      B.trim.push(gBox(w + .5, .25, d + .5, x, h + .1, z));
      const len = ns ? w : d, fx = x + nx * w / 2, fz = z + nz * d / 2;
      for (let t = -len / 2 + .6; t <= len / 2 - .5; t += 1.4) B.pink.push(gBox(ns ? .8 : .35, .7, ns ? .35 : .8, fx + (ns ? t : -nx * .2), h + .55, fz + (ns ? -nz * .2 : t)));
      const bays = Math.floor(len / 8.4);
      for (let k = 0; k < bays; k++) {
        const t = -len / 2 + (k + .5) * len / bays, px = fx + (ns ? t : 0), pz = fz + (ns ? 0 : t);
        if (k % 2 === 1 || bays < 4) jharokha(B, px, 6, pz, nx, nz);
        signs.push(signGeo(n++ % 12, px + nx * .1, 3.55, pz + nz * .1, Math.atan2(nx, nz)));
        const awn = ns ? new THREE.BoxGeometry(5, .09, 1.3).rotateX(nz * .35) : new THREE.BoxGeometry(1.3, .09, 5).rotateZ(-nx * .35);
        B[['orange', 'teal', 'red', 'green'][n % 4]].push(awn.translate(px + nx * .75, 2.85, pz + nz * .75));
      }
    }
    if (sides.length === 4) for (const a of [-1, 1]) for (const b of [-1, 1]) chhatri(B, bx + a * 18.6, 9.7, bz + b * 18.6, 1.15, 'pink');
  }
}

function hawaMahal(B) {
  const hx = JC.x + 84, hz = JC.z - 9.5, wall = new Walls(3, 3.2, .02, .98);
  const lattice = paintedMat(128, 128, (x, mode, r) => {
    x.fillStyle = ['#c9654f', '#000', '#999'][mode]; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      x.strokeStyle = ['#f6e9da', '#000', '#eee'][mode]; x.lineWidth = 5; archPath(x, 11 + i * 40, 10 + j * 40, 24, 30); x.stroke();
      x.fillStyle = mode === 0 ? '#4a2c24' : mode === 1 ? (r() > .4 ? '#ffc56a' : '#000') : '#333'; x.fill();
    }
  });
  const W = [36, 35, 31, 23, 13], HT = [4.6, 4, 3.8, 3.4, 3], N = [11, 11, 9, 7, 3];
  let y = 0;
  for (let t = 0; t < 5; t++) {
    const w = W[t], h = HT[t];
    wall.box(hx, y + h / 2, hz - 3, w, h, 5);
    B.trim.push(gBox(w + .8, .28, 6, hx, y + h, hz - 2.8));
    for (let k = 0; k < N[t]; k++) {
      const x = hx - w / 2 + (k + .5) * w / N[t], r = w / N[t] * .36;
      if (t === 0) { B.dark.push(gBox(1.5, 2.6, .12, x, 1.4, hz - .42)); B.trim.push(gBox(2.1, .25, .5, x, 2.85, hz - .3)); continue; }
      B.pink.push(gCyl(r, r, h * .72, 8, x, y + h * .46, hz - .35));
      B.trim.push(gCyl(r * 1.14, r * 1.14, .16, 8, x, y + h * .82, hz - .35), gCyl(r * 1.14, r * .55, .42, 8, x, y + h * .08, hz - .35));
      B.dark.push(gBox(r * .75, h * .34, .08, x, y + h * .48, hz - .35 + r * .93));
      B.red.push(domeGeo(r * .98, x, y + h * .86, hz - .35));
    }
    for (let k = 0; k <= N[t]; k++) B.gold.push(domeGeo(.22, hx - w / 2 + k * w / N[t], y + h + .1, hz - .4));
    y += h;
  }
  for (const s of [-1, 0, 1]) { B.red.push(domeGeo(s ? 1.6 : 2.3, hx + s * 4.3, y + (s ? 0 : .7), hz - 2.6)); if (!s) B.trim.push(gBox(4.8, .8, 4.8, hx, y + .35, hz - 2.6)); }
  wall.mesh(lattice); solidBox(hx, hz - 3, 36, 6, 20);
}

function cityPalace(B) {
  const x = JC.x - 28, z = JC.z - 30, cream = new Walls(8, 8, .5, .53);
  let y = 0;
  for (const [w, d, h] of [[30, 20, 8], [25, 16, 4], [20, 13, 4], [15, 10, 4], [11, 8, 4], [7, 6, 3]]) {
    cream.box(x, y + h / 2, z, w, h, d); y += h; B.trim.push(gBox(w + 1, .35, d + 1, x, y, z));
    if (w > 8) for (const a of [-1, 1]) for (const b of [-1, 1]) chhatri(B, x + a * (w / 2 - 1.2), y, z + b * (d / 2 - 1.2), .7, 'cream');
  }
  B.gold.push(domeGeo(2.6, x, y, z), gCyl(.1, .1, 5, 6, x, y + 5.5, z));
  B.orange.push(gBox(2.6, 1.3, .08, x + 1.4, y + 7.3, z));
  solidBox(x, z, 30, 20, 30);
  for (const s of [-1, 1]) { B.pink.push(gBox(16, 4, 1.2, x + s * 13, 2, JC.z - 13)); solidBox(x + s * 13, JC.z - 13, 16, 1.2, 5); B.pink.push(gBox(2.2, 7, 2.2, x + s * 5.5, 3.5, JC.z - 13)); chhatri(B, x + s * 5.5, 7, JC.z - 13, .9, 'cream'); solidBox(x + s * 5.5, JC.z - 13, 2.2, 2.2, 8); }
  B.trim.push(gBox(13, 1.2, 1.8, x, 6.3, JC.z - 13));
  cream.mesh(arcadeMat('#e8cf9e', '#4d3626'));
}

function jantarMantar(B) {
  const x = JC.x + 28, z = JC.z - 30;
  const tri = new THREE.Shape(); tri.moveTo(-10, 0); tri.lineTo(10, 0); tri.lineTo(10, 12.5); tri.closePath();
  B.cream.push(new THREE.ExtrudeGeometry(tri, { depth: 2.2, bevelEnabled: false }).translate(0, 0, -1.1).rotateY(-Math.PI / 2).translate(x, 0, z));
  const slope = Math.atan2(12.5, 20), len = Math.hypot(20, 12.5);
  B.trim.push(new THREE.BoxGeometry(1, .3, len).rotateX(-slope).translate(x, 6.45, z));
  chhatri(B, x, 12.5, z + 9.2, .6, 'cream');
  for (const [rz, sx] of [[-Math.PI / 2, 1], [Math.PI, -1]]) {
    B.sand.push(new THREE.TorusGeometry(7.5, .65, 6, 24, Math.PI / 2).rotateZ(rz).translate(x + sx * 1.1, 8.3, z - 1));
    B.sand.push(gBox(1.3, 8, 1.3, x + sx * 8.6, 4, z - 1));
  }
  for (const s of [-1, 1]) {
    const bx = x + s * 12, bz = z + 12;
    B.cream.push(new THREE.TorusGeometry(3.4, .55, 8, 28).rotateX(Math.PI / 2).translate(bx, .7, bz), gCyl(.25, .25, 1.8, 6, bx, .9, bz));
    B.dark.push(gCyl(3.1, 3.1, .12, 28, bx, .14, bz));
    solidBox(bx, bz, 6.4, 6.4, 1.2);
  }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; B.sand.push(gBox(.7, 4, .7, x - 13 + Math.cos(a) * 4, 2, z - 6 + Math.sin(a) * 4)); }
  B.trim.push(new THREE.TorusGeometry(4, .3, 5, 32).rotateX(Math.PI / 2).translate(x - 13, 4, z - 6));
  solidBox(x, z, 2.6, 20, 12); solidBox(x - 13, z - 6, 8, 8, 4);
}

function albertHall(B) {
  const x = JC.x + 60, z = JC.z + 140, w = new Walls(8, 8, .5, .53);
  w.box(x, 4, z, 40, 8, 13); w.box(x, 11, z, 15, 6, 13);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { w.box(x + a * 19, 6, z + b * 6, 4.5, 12, 4.5); chhatri(B, x + a * 19, 12, z + b * 6, 1.35, 'cream'); chhatri(B, x + a * 6.2, 14, z + b * 5.2, .9, 'cream'); }
  B.trim.push(gBox(41, .4, 14, x, 8.1, z), gBox(16, .4, 14, x, 14.1, z));
  B.cream.push(gCyl(5, 5, 2, 20, x, 15, z), domeGeo(5.2, x, 16, z));
  for (let k = -3; k <= 3; k++) if (Math.abs(k) > 1) chhatri(B, x + k * 4.6, 8.2, z + 5.2, .65, 'cream');
  for (let k = -9; k <= 9; k++) { B.green.push(gSph(.7, x + k * 2.4, .45, z + 9.5, 1, .8, 1)); if (k % 2) B.orange.push(gSph(.22, x + k * 2.4, .95, z + 9.5)); }
  w.mesh(arcadeMat('#e3c9a0', '#53382a')); solidBox(x, z, 43, 17, 20);
}

function amberFort(B) {
  const y0 = HILL.h, R = 32, stone = new Walls(8, 8, .5, .53), pts = [];
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; pts.push([HILL.x + Math.sin(a) * R, HILL.z + Math.cos(a) * R]); }
  const run = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
    B.sand.push(new THREE.BoxGeometry(1.8, 8, len).rotateY(ry).translate((ax + bx) / 2, y0 + 2, (az + bz) / 2));
    for (let s = 1; s < len; s += 2.2) B.sand.push(new THREE.BoxGeometry(1.8, .9, 1.1).rotateY(ry).translate(ax + (bx - ax) * s / len, y0 + 6.4, az + (bz - az) * s / len));
    for (let s = 0; s <= len; s += 1.8) addCollider({ x: ax + (bx - ax) * s / len, z: az + (bz - az) * s / len, r: 1, top: y0 + 8 });
  };
  for (let k = 0; k < 8; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % 8], mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (mz - HILL.z > R * .8) { /* दक्षिण का मुख्य दरवाज़ा */
      const f = t => [ax + (bx - ax) * t, az + (bz - az) * t];
      run(ax, az, ...f(.28)); run(...f(.72), bx, bz);
      for (const s of [-1, 1]) { stone.box(mx + s * 6.5, y0 + 5, mz, 3.6, 12, 4); chhatri(B, mx + s * 6.5, y0 + 11, mz, 1.1, 'sand'); solidBox(mx + s * 6.5, mz, 3.6, 4, y0 + 12); }
      stone.box(mx, y0 + 9, mz, 9.4, 3.2, 3);
    } else run(ax, az, bx, bz);
    B.sand.push(gCyl(3, 3.5, 11, 14, ax, y0 + 3, az)); chhatri(B, ax, y0 + 8.5, az, 1.3, 'sand');
    addCollider({ x: ax, z: az, r: 3.2, top: y0 + 10 });
  }
  const z = HILL.z - 10;
  stone.box(HILL.x, y0 + 4.5, z, 30, 9, 12); stone.box(HILL.x, y0 + 12, z - 1, 18, 6, 9); stone.box(HILL.x, y0 + 17, z - 1, 8, 4, 6);
  for (const s of [-1, 1]) { chhatri(B, HILL.x + s * 13, y0 + 9, z, 1.4, 'sand'); chhatri(B, HILL.x + s * 7.5, y0 + 15, z - 1, 1, 'sand'); }
  B.trim.push(gBox(31, .4, 13, HILL.x, y0 + 9.1, z), domeGeo(2.6, HILL.x, y0 + 19, z - 1));
  solidBox(HILL.x, z, 30, 12, y0 + 20);
  stone.mesh(arcadeMat('#d9ae6c', '#50351f'));
}

function jalMahal(B) {
  const { x, z } = LAKE, w = new Walls(8, 8, .5, .53);
  w.box(x, 0, z, 26, 8, 22); w.box(x, 6.2, z, 20, 4.4, 17);
  B.trim.push(gBox(27.4, .5, 23.4, x, 4.1, z), gBox(21, .4, 18, x, 8.5, z));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { B.sand.push(gCyl(2.3, 2.5, 11, 8, x + a * 12.4, 2, z + b * 10.4)); chhatri(B, x + a * 12.4, 7.5, z + b * 10.4, 1.25, 'sand'); }
  for (const a of [-1, 1]) chhatri(B, x + a * 6, 8.7, z, .9, 'sand');
  chhatri(B, x, 8.7, z, 2, 'sand');
  w.mesh(arcadeMat('#d8b37a', '#3f2c1d'));
}

function mural(kind) {
  return texOf(makeCanvas(512, 288, x => {
    x.fillStyle = ['#f4e3c1', '#1f4e79', '#8c2f39', '#155e4b'][kind]; x.fillRect(0, 0, 512, 288); speckle(x, 512, 288, 2500, .08);
    x.strokeStyle = '#e8b339'; x.lineWidth = 10; x.strokeRect(12, 12, 488, 264);
    x.lineWidth = 2; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(24 + i * 16, 26, 5, 0, 7); x.arc(24 + i * 16, 262, 5, 0, 7); x.stroke(); }
    const dot = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    if (kind === 0) { /* मोर */
      for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI, px = 256 + Math.cos(a) * 150, py = 200 + Math.sin(a) * 130; x.strokeStyle = '#1b7f5f'; x.lineWidth = 7; x.beginPath(); x.moveTo(256, 200); x.lineTo(px, py); x.stroke(); dot(px, py, 17, '#1b7f5f'); dot(px, py, 11, '#e8b339'); dot(px, py, 6, '#1e40af'); }
      dot(256, 196, 30, '#1e40af'); x.fillStyle = '#1e40af'; x.fillRect(248, 120, 16, 70); dot(256, 116, 17, '#1e40af'); x.fillStyle = '#d97706'; x.beginPath(); x.moveTo(270, 112); x.lineTo(292, 120); x.lineTo(270, 124); x.fill(); dot(261, 111, 4, '#fff');
    } else if (kind === 3) { /* फूलों का मंडल */
      for (let ring = 4; ring > 0; ring--) for (let i = 0; i < ring * 8; i++) { const a = i / (ring * 8) * 6.283; dot(256 + Math.cos(a) * ring * 26, 144 + Math.sin(a) * ring * 26, 11, ['#f97316', '#fde047', '#ec4899', '#38bdf8'][ring % 4]); }
      dot(256, 144, 18, '#fff7ed');
    } else {
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff4d6';
      const [a, b] = kind === 1 ? ['पानी बचाएँ', 'जीवन बचाएँ'] : ['मतदान ज़रूर करें', 'आपका वोट, आपकी आवाज़'];
      x.font = 'bold 58px "Noto Sans Devanagari",system-ui,sans-serif'; x.fillText(a, 256, 118);
      x.font = 'bold 36px "Noto Sans Devanagari",system-ui,sans-serif'; x.fillText(b, 256, 190);
      for (let i = 0; i < 9; i++) dot(80 + i * 44, 232, 8, i % 2 ? '#f97316' : '#fde047');
    }
  }));
}
const signBoard = (text, x, y, z, ry, w) => {
  const t = texOf(makeCanvas(512, 96, c => { c.fillStyle = '#f6e9da'; c.fillRect(0, 0, 512, 96); c.strokeStyle = '#7f1d1d'; c.lineWidth = 8; c.strokeRect(6, 6, 500, 84); c.fillStyle = '#7f1d1d'; c.font = 'bold 52px "Noto Sans Devanagari",system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 52); }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .1875), std(0xffffff, { map: t })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
};

function cityWall(B) {
  const H = 112, murals = [0, 1, 2, 3].map(k => std(0xffffff, { map: mural(k), roughness: 1 }));
  const gates = [['सूरज पोल', 1, 0], ['चाँद पोल', -1, 0], ['सांगानेरी गेट', 0, 1], ['ज़ोरावर सिंह गेट', 0, -1]];
  let m = 0;
  for (const [name, nx, nz] of gates) {
    const tx = -nz, tz = nx; /* दीवार की दिशा */
    for (const s of [-1, 1]) {
      const mid = s * 61, cx = JC.x + nx * H + tx * mid, cz = JC.z + nz * H + tz * mid, w = nx ? 2.4 : 102, d = nx ? 102 : 2.4;
      B.pink.push(gBox(w, 6.5, d, cx, 3.25, cz)); solidBox(cx, cz, w, d, 7);
      B.trim.push(gBox(w + (nx ? .5 : 0), .3, d + (nz ? .5 : 0), cx, 6.5, cz));
      for (let t = -50; t <= 50; t += 2) B.pink.push(domeGeo(.55, cx + tx * t * s, 6.6, cz + tz * t * s));
      for (let k = 0; k < 4; k++) {
        const t = mid - 36 + k * 24, mx = JC.x + nx * (H + 1.25) + tx * t, mz = JC.z + nz * (H + 1.25) + tz * t;
        const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), murals[m++ % 4]); p.position.set(mx, 3.1, mz); p.rotation.y = Math.atan2(nx, nz); scene.add(p);
      }
      const px = JC.x + nx * H + tx * s * 12.5, pz = JC.z + nz * H + tz * s * 12.5;
      B.pink.push(gCyl(3.1, 3.4, 11, 14, px, 5.5, pz));
      for (const y of [3.6, 7.4, 10.8]) B.trim.push(gCyl(3.45, 3.45, .3, 14, px, y, pz));
      chhatri(B, px, 11, pz, 1.5, 'pink'); addCollider({ x: px, z: pz, r: 3.3, top: 14 });
    }
    const gx = JC.x + nx * H, gz = JC.z + nz * H;
    B.pink.push(gBox(nx ? 3 : 19, 3, nx ? 19 : 3, gx, 9.2, gz));
    B.trim.push(gBox(nx ? 3.6 : 19, .4, nx ? 19 : 3.6, gx, 10.8, gz), gBox(nx ? 3.4 : 19, .3, nx ? 19 : 3.4, gx, 7.6, gz));
    for (const s of [-1, 0, 1]) chhatri(B, gx + tx * s * 5.5, 10.9, gz + tz * s * 5.5, s ? .8 : 1.2, 'pink');
    for (const out of [-1, 1]) signBoard(name, gx + nx * 1.65 * out, 9.2, gz + nz * 1.65 * out, Math.atan2(nx * out, nz * out), 10);
  }
}

function makeCow(x, z, ry, color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  mergedMesh([new THREE.CylinderGeometry(.55, .55, 1.5, 12).rotateX(Math.PI / 2).translate(0, 1.1, 0), gSph(.55, 0, 1.1, .75), gSph(.57, 0, 1.1, -.75), gSph(.28, 0, 1.6, .45), gBox(.42, .5, .75, 0, 1.5, 1.35), ...[[-.33, .7], [.33, .7], [-.33, -.7], [.33, -.7]].map(([a, b]) => gCyl(.12, .09, .9, 7, a, .45, b)), gCyl(.04, .04, .9, 5, 0, .9, -1.32)], std(color), g);
  mergedMesh([new THREE.ConeGeometry(.07, .35, 6).rotateZ(.5).translate(-.2, 1.92, 1.2), new THREE.ConeGeometry(.07, .35, 6).rotateZ(-.5).translate(.2, 1.92, 1.2), gBox(.3, .16, .1, 0, 1.34, 1.74)], std(0x3b2f26), g);
  addCollider({ x, z, r: 1, top: 2 });
}
function makeCamelCart() {
  const g = new THREE.Group(), hide = std(0xc49a63), wood = std(0x8a4b22), legs = []; scene.add(g);
  mergedMesh([gSph(.8, 0, 2.15, 0, .8, .85, 1.45), gSph(.55, 0, 2.7, -.1, .85, 1, 1.1), new THREE.CylinderGeometry(.18, .32, 1.6, 8).rotateX(.72).translate(0, 2.75, 1.45), gSph(.25, 0, 3.4, 2.1, .9, .9, 1.7), gCyl(.04, .09, .8, 5, 0, 1.8, -1.35)], hide, g);
  for (const [x, z] of [[-.38, .75], [.38, .75], [-.38, -.75], [.38, -.75]]) { const l = new THREE.Group(); l.position.set(x, 1.85, z); mergedMesh([gCyl(.16, .07, 1.85, 7, 0, -.92, 0)], hide, l); g.add(l); legs.push(l); }
  mergedMesh([gBox(1.8, .2, 2.4, 0, 1.15, -3), gBox(.1, .1, 2.6, -.75, 1.35, -1), gBox(.1, .1, 2.6, .75, 1.35, -1), gBox(1.8, .5, .1, 0, 1.5, -4.15)], wood, g);
  mergedMesh([-1.05, 1.05].flatMap(x => [new THREE.TorusGeometry(.9, .09, 6, 22).rotateY(Math.PI / 2).translate(x, .99, -3), gBox(.08, 1.8, .1, x, .99, -3), gBox(.08, .1, 1.8, x, .99, -3)]), std(0x3a2416), g);
  mergedMesh([gSph(.55, -.4, 1.65, -3.3, 1, .8, 1.1), gSph(.55, .45, 1.65, -2.7, 1, .8, 1)], std(0xd9c7a0), g);
  mergedMesh([gBox(1.7, .12, .7, 0, 2.95, -.1), gBox(.15, .5, .72, -.66, 2.62, -.1), gBox(.15, .5, .72, .66, 2.62, -.1)], std(0xdc2626), g);
  return { g, legs, wheels: [] };
}

function streetLife(B) {
  const c = JC;
  for (const [dx, dz, ry, col] of [[-30, -7.6, 1.57, 0xf1ece2], [-27, -7.9, 1.2, 0x8b5a35], [40, 7.8, -1.57, 0xd8cdbb], [-7.8, 74, 0, 0x6b4a34], [58, 49, 1.57, 0xf1ece2], [-100, 8, 1.3, 0x8b5a35]]) makeCow(c.x + dx, c.z + dz, ry, col);
  for (const [z, s] of [[56, 1], [-56, -1]]) NPC.push({ road: [[c.x - 100, c.z + z], [c.x + 100, c.z + z]], len: 200, s: 40 + (s > 0 ? 0 : 90), dir: s, v: 0, max: 2.6, wait: 0, x: 0, z: 0, h: 0, m: makeCamelCart(), auto: true, camel: true });
  /* चौपड़ के फ़व्वारे */
  for (const s of [-1, 1]) {
    const x = c.x + s * 56, z = c.z;
    B.trim.push(new THREE.TorusGeometry(1.6, .28, 8, 28).rotateX(Math.PI / 2).translate(x, .45, z), gCyl(.25, .35, 2.2, 10, x, 1.1, z), gCyl(.8, .25, .3, 14, x, 2.3, z));
    B.water.push(gCyl(1.55, 1.55, .1, 28, x, .42, z), new THREE.ConeGeometry(.3, 1.1, 10).translate(x, 3, z));
    addCollider({ x, z, r: 1.8, top: 2 });
  }
  const poles = [], lamps = [];
  for (let k = -2; k <= 2; k++) for (let t = -100; t <= 100; t += 25) {
    if (Math.abs(t % 56) < 9 && t) continue;
    for (const [x, z] of [[c.x + t, c.z + (k % 2 ? 6.4 : -6.4) + (k > 0 ? 56 : k < 0 ? -56 : 0)]]) if (Math.abs(k) < 2) { poles.push(gCyl(.08, .13, 4.6, 6, x, 2.3, z)); lamps.push(gSph(.3, x, 4.8, z)); }
  }
  mergedMesh(poles, std(0x2f3b36)); mergedMesh(lamps, mats.lamp, scene, false);
  /* पतंगें */
  const cols = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xec4899, 0xf97316];
  for (let i = 0; i < 24; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0,1.1,0, -.9,0,0, .9,0,0, -.9,0,0, 0,-1.1,0, .9,0,0], 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cols[i % 6], side: THREE.DoubleSide })); scene.add(m);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, 0,0,0], 3));
    const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3 })); line.frustumCulled = false; scene.add(line);
    J.kites.push({ m, line, x: c.x + (rng() - .5) * 210, z: c.z + (rng() - .5) * 210, y: 24 + rng() * 26, p: rng() * 6 });
  }
  /* दीवारों के पोस्टर और बाज़ार के बैनर (पार्टी बनने के बाद) */
  J.posterCanvas = makeCanvas(256, 320, () => {}); J.bannerCanvas = makeCanvas(1024, 128, () => {});
  J.posterTex = texOf(J.posterCanvas); J.bannerTex = texOf(J.bannerCanvas);
  const spots = [];
  for (let t = -96; t <= 96; t += 16) if (Math.abs(t) > 14) spots.push([t, -110.7, 0], [t, 110.7, Math.PI], [-110.7, t, Math.PI / 2], [110.7, t, -Math.PI / 2]);
  J.posters = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 3), std(0xffffff, { map: J.posterTex }), spots.length);
  const o = new THREE.Object3D();
  spots.sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1])).forEach(([x, z, ry], i) => { o.position.set(c.x + x, 2.5, c.z + z); o.rotation.set(0, ry, 0); o.updateMatrix(); J.posters.setMatrixAt(i, o.matrix); });
  J.posters.count = 0; J.posters.frustumCulled = false; scene.add(J.posters);
  const bm = std(0xffffff, { map: J.bannerTex, side: THREE.DoubleSide });
  for (const x of [-92, -30, 30, 104]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), bm); b.position.set(c.x + x, 7.4, c.z); b.rotation.y = Math.PI / 2; b.visible = false; scene.add(b); J.banners.push(b); }
}
function updatePosters(party, support) {
  J.posters.count = party ? Math.min(J.posters.instanceMatrix.count, Math.round(8 + support * 1.4)) : 0;
  J.banners.forEach((b, i) => b.visible = !!party && (i === 0 || support > i * 8));
  if (!party || J.posterKey === party) return;
  J.posterKey = party;
  const font = s => 'bold ' + s + 'px "Noto Sans Devanagari",system-ui,sans-serif';
  let x = J.posterCanvas.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#fff7ed'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#f97316'; x.fillRect(0, 0, 256, 76); x.fillRect(0, 264, 256, 56);
  x.fillStyle = '#fff'; x.font = font(38); x.fillText('वोट दें', 128, 40); x.fillText('विकास के लिए', 128, 293);
  x.strokeStyle = '#111827'; x.lineWidth = 9; x.beginPath(); x.arc(128, 144, 46, 0, 7); x.stroke(); x.beginPath(); x.moveTo(106, 144); x.lineTo(123, 162); x.lineTo(153, 126); x.stroke();
  x.fillStyle = '#111827'; x.font = font(30); x.fillText(party, 128, 230, 236);
  x = J.bannerCanvas.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#ea580c'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#fff'; x.fillRect(0, 10, 1024, 6); x.fillRect(0, 112, 1024, 6);
  x.font = font(64); x.fillText(party + ' को वोट दें', 512, 68, 980);
  J.posterTex.needsUpdate = J.bannerTex.needsUpdate = true;
}
function jaipurStep(time, camPos) {
  if (Math.hypot(camPos.x - JC.x, camPos.z - JC.z) > 700) return;
  for (const k of J.kites) {
    const x = k.x + Math.sin(time * .35 + k.p) * 7, y = k.y + Math.sin(time * .9 + k.p * 2) * 2.5, z = k.z + Math.cos(time * .27 + k.p) * 6;
    k.m.position.set(x, y, z); k.m.rotation.set(.3, k.p, Math.sin(time * 2 + k.p) * .25);
    const a = k.line.geometry.attributes.position; a.setXYZ(0, x, y - 1.1, z); a.setXYZ(1, k.x - 6, 10, k.z + 4); a.needsUpdate = true;
  }
}

function buildJaipur() {
  const c = JC, keys = ['pink', 'red', 'trim', 'cream', 'sand', 'dark', 'green', 'teal', 'orange', 'gold', 'water'], B = {};
  keys.forEach(k => B[k] = []);
  const colors = { pink: 0xd5826c, red: 0xb4503d, trim: 0xf3e6d5, cream: 0xe8cf9e, sand: 0xd6ab6c, dark: 0x3b2a22, green: 0x4f8a3a, teal: 0x22808a, orange: 0xf08c12, gold: 0xd9a514, water: 0x3aa9cf };
  const st = std(0x9b7a6c, { polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, map: texOf(detailCanvas()) });
  mats.road.push(st);
  for (const t of [-56, 0, 56]) {
    ribbon([[c.x + t, c.z - 112], [c.x + t, c.z + 112]], 14, .045, st, 10);
    ribbon([[c.x - 112, c.z + t], [c.x + 112, c.z + t]], 14, .055, st, 10);
  }
  const bazaar = new Walls(8.4, 9.6, .02, .75), signs = [], bm = bazaarMat();
  havelis(B, bazaar, signs);
  /* दीवार के बाहर के घर */
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, r = 134 + hash(i, 4) * 18, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, w = 9 + hash(i, 5) * 5, h = hash(i, 6) > .5 ? 9.6 : 6.4;
    if (reserved(x, z, w / 2) || roadDist(x, z) < 9 + w / 2 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 12 || !walkable(x, z) || terrainY(x, z) > .3 || Math.hypot(x - c.x - 60, z - c.z - 140) < 34) continue;
    bazaar.box(x, h / 2, z, w, h, w); solidBox(x, z, w, w, h); B.trim.push(gBox(w + .5, .25, w + .5, x, h + .1, z));
    if (i % 3 === 0) chhatri(B, x, h + .1, z, 1.1, 'pink');
  }
  bazaar.mesh(bm);
  const signMat = mkMat({ map: signAtlas(), roughness: .6 }); signMat.emissiveMap = signMat.map; signMat.emissive.set(0xffffff); signMat.emissiveIntensity = 0; mats.win.push(signMat);
  mergedMesh(signs, signMat, scene, false);
  hawaMahal(B); cityPalace(B); jantarMantar(B); albertHall(B); amberFort(B); jalMahal(B); cityWall(B); streetLife(B);
  for (const k of keys) if (B[k].length) {
    const extra = k === 'water' ? { roughness: .08, metalness: .5, transparent: true, opacity: .8 } : k === 'gold' ? { roughness: .3, metalness: .8 } : {};
    mergedMesh(B[k], std(colors[k], extra));
  }
  let g = 500;
  for (const [ox, oz] of [[44, 5.2], [-70, -5.4], [64, -55]]) { for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) addProp('matka', c.x + ox + i * .9 + row * .45, c.z + oz, row * .85, g); g++; }
  for (let i = 0; i < 7; i++) addProp('cone', c.x + 122 + i * 3, c.z - 8.5);
}
