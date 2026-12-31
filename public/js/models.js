'use strict';
/* गाड़ियाँ, लोग, पेड़ */
function mergeGeo(list) {
  const pos = [], nor = [], uv = [];
  for (let g of list) {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : null;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    for (let i = 0; i < p.length / 3 * 2; i++) uv.push(u ? u[i] : 0);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}
function mergedMesh(list, mat, parent, cast) {
  const m = new THREE.Mesh(mergeGeo(list), mat); m.castShadow = cast !== false; m.receiveShadow = true; (parent || scene).add(m); return m;
}
const gBox = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const gCyl = (r1, r2, h, seg, x, y, z) => new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y, z);
const gSph = (r, x, y, z, sx, sy, sz) => new THREE.SphereGeometry(r, 12, 9).scale(sx || 1, sy || 1, sz || 1).translate(x, y, z);

let glowTex;
function glow(color, size) {
  glowTex = glowTex || texOf(makeCanvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,240,190,.45)'); g.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
}

function makeCar(color, lite) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.rotation.order = 'YXZ';
  const paint = mkMat({ color, metalness: .55, roughness: .26 }); paint.userData.env = 1.1;
  const glass = mkMat({ color: 0x3a5068, metalness: .95, roughness: .06 }); glass.userData.env = 1.3;
  const dark = std(0x14161a, { roughness: .65 }), chrome = std(0xd9dee6, { metalness: .9, roughness: .24 }); chrome.userData.env = 1;
  const side = (shape, width, bev) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 5 : 10 });
    return geo.translate(0, 0, -(width - 2 * bev) / 2).rotateY(-Math.PI / 2);
  };
  const low = new THREE.Shape(); /* आकार का x = गाड़ी का आगे-पीछे */
  low.moveTo(-2.18, .5); low.lineTo(-2.24, .98); low.quadraticCurveTo(-2.18, 1.14, -1.75, 1.16); low.lineTo(1.1, 1.17);
  low.quadraticCurveTo(2.02, 1.08, 2.2, .9); low.lineTo(2.24, .5); low.lineTo(2.02, .42);
  low.absarc(1.45, .42, .56, 0, Math.PI, false); low.lineTo(-.89, .42); low.absarc(-1.45, .42, .56, 0, Math.PI, false); low.lineTo(-2.18, .5);
  const poly = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };
  const paints = [side(low, 2.12, .14), side(poly([[-.84, 1.7], [-.66, 1.81], [.36, 1.84], [.56, 1.72]]), 1.8, .06)];
  const glasses = [side(poly([[-1.36, 1.14], [-.76, 1.73], [.48, 1.76], [1.22, 1.15]]), 1.74, .05)];
  const darks = [gBox(2.14, .24, .26, 0, .6, 2.17), gBox(2.14, .24, .26, 0, .6, -2.17), gBox(1.1, .24, .06, 0, .88, 2.25), gBox(1.6, .14, 2.3, 0, .46, 0)];
  const chromes = [gBox(1.14, .05, .07, 0, 1.02, 2.25), gBox(.62, .18, .05, 0, .66, 2.31), gBox(.62, .18, .05, 0, .66, -2.31)];
  for (const s of [-1, 1]) {
    paints.push(gBox(.09, .62, .14, s * .875, 1.44, -.14), gBox(.24, .16, .12, s * 1.17, 1.28, .98));
    chromes.push(gBox(.03, .05, .22, s * 1.07, 1.02, -.5), gBox(.03, .05, .22, s * 1.07, 1.02, .5));
  }
  const tl = new THREE.MeshBasicMaterial({ color: 0x8f1212 }), hl = new THREE.MeshBasicMaterial({ color: 0xfff6cf });
  mergedMesh([-.72, .72].map(x => gBox(.42, .16, .09, x, .93, 2.21)), hl, body, false);
  mergedMesh([-.72, .72].map(x => gBox(.5, .17, .09, x, .94, -2.23)), tl, body, false);
  const wheels = [], pivots = [], glows = [];
  const tyre = () => new THREE.CylinderGeometry(.45, .45, .34, lite ? 12 : 24).rotateZ(Math.PI / 2);
  const rim = () => [new THREE.CylinderGeometry(.29, .29, .355, lite ? 10 : 18).rotateZ(Math.PI / 2)];
  const spokes = () => [0, 1, 2, 3, 4].map(k => new THREE.BoxGeometry(.38, .07, .5).rotateX(k * Math.PI / 5));
  for (const [x, z] of [[-.98, 1.45], [.98, 1.45], [-.98, -1.45], [.98, -1.45]]) {
    if (lite) { darks.push(tyre().translate(x, .46, z)); chromes.push(...rim().map(r => r.translate(x, .46, z))); continue; }
    const pv = new THREE.Group(); pv.position.set(x, .46, z); g.add(pv);
    const w = new THREE.Group(); pv.add(w);
    mergedMesh([tyre()], dark, w); mergedMesh(rim(), chrome, w, false); mergedMesh(spokes(), dark, w, false);
    wheels.push(w); pivots.push(pv);
  }
  mergedMesh(paints, paint, body); mergedMesh(glasses, glass, body); mergedMesh(darks, dark, body); mergedMesh(chromes, chrome, body, false);
  if (!lite) for (const x of [-.72, .72]) { const s = glow(0xffffff, 1.6); s.position.set(x, .93, 2.4); body.add(s); glows.push(s); }
  scene.add(g); return { g, body, wheels, pivots, paint, tl, glows };
}

function makePerson(shirt) {
  const g = new THREE.Group(), skin = std(0xb9794a, { roughness: .7 }), cloth = std(shirt), pant = std(0x2f3a4a), shoe = std(0x1a1310, { roughness: .4 }), legs = [], arms = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * .15, .94, 0);
    mergedMesh([gCyl(.13, .095, .86, 10, 0, -.43, 0)], pant, l); mergedMesh([gBox(.2, .12, .36, 0, -.88, .07)], shoe, l); g.add(l); legs.push(l);
    const a = new THREE.Group(); a.position.set(s * .37, 1.56, 0);
    mergedMesh([gCyl(.095, .07, .62, 10, 0, -.3, 0), gSph(.1, 0, 0, 0)], cloth, a); mergedMesh([gSph(.075, 0, -.68, 0)], skin, a); g.add(a); arms.push(a);
  }
  mergedMesh([new THREE.CylinderGeometry(.31, .27, .76, 14).scale(1, 1, .68).translate(0, 1.29, 0), gSph(.31, 0, 1.64, 0, 1, .42, .68)], cloth, g);
  mergedMesh([gCyl(.28, .33, .34, 14, 0, .93, 0).scale(1, 1, .8)], cloth, g);
  const scarf = mergedMesh([gBox(.13, .72, .04, -.15, 1.32, .215), gBox(.13, .5, .04, -.15, 1.42, -.215), gBox(.15, .05, .45, -.17, 1.7, 0)], std(0xf97316), g);
  mergedMesh([gCyl(.09, .1, .14, 10, 0, 1.73, 0), gSph(.21, 0, 1.93, 0, .95, 1.08, .98), gSph(.035, 0, 1.91, .2), gSph(.045, -.2, 1.92, 0), gSph(.045, .2, 1.92, 0)], skin, g);
  mergedMesh([new THREE.SphereGeometry(.222, 16, 10, 0, Math.PI * 2, 0, 1.25).rotateX(-.3).translate(0, 1.95, -.005)], std(0x17110d), g);
  mergedMesh([gSph(.024, -.075, 1.96, .19), gSph(.024, .075, 1.96, .19), gBox(.13, .025, .02, 0, 1.835, .195)], std(0x231a16), g, false);
  scene.add(g); return { g, legs, arms, scarf };
}

/* ---------- पैदल लोग और रैली की भीड़ ---------- */
const PEDS = []; let pedMesh, crowdMesh, crowd = { n: 0, x: 0, z: 0 };
const BRIGHT = [0xf8fafc, 0xef4444, 0x2563eb, 0xf59e0b, 0x10b981, 0xec4899, 0x8b5cf6, 0xfde047, 0xf97316, 0x0ea5e9];
function peopleMeshes(count) {
  const parts = [
    [new THREE.CylinderGeometry(.17, .27, .88, 8), .44, 0xffffff],
    [new THREE.CylinderGeometry(.29, .2, .7, 8).scale(1, 1, .68), 1.21, 0xffffff],
    [new THREE.SphereGeometry(.19, 10, 8), 1.74, 0xb9794a],
    [new THREE.SphereGeometry(.215, 10, 6).scale(1, .62, 1), 1.87, 0xffffff]
  ];
  return parts.map(([geo, y, color]) => {
    const m = new THREE.InstancedMesh(geo, std(color), count);
    m.userData.y = y; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m;
  });
}
function dress(meshes, i, turban) {
  const woman = hash(i, 11) > .58, pick = k => lin(BRIGHT[Math.floor(hash(i, k) * BRIGHT.length)]);
  meshes[0].setColorAt(i, woman ? pick(3) : lin(hash(i, 4) > .5 ? 0xe7e2d6 : 0x33404f));
  meshes[1].setColorAt(i, pick(5));
  meshes[3].setColorAt(i, woman ? pick(3) : turban && hash(i, 8) > .35 ? pick(9) : lin(0x1b1410));
}
const dummy = new THREE.Object3D();
function setPerson(meshes, i, x, y, z, ry) {
  for (const m of meshes) { dummy.position.set(x, y + m.userData.y, z); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
}
function buildPeople() {
  CITIES.forEach((c, ci) => {
    const jp = ci === 6;
    for (let i = 0; i < (jp ? 56 : 28); i++) {
      const k = Math.floor(rng() * (jp ? 3 : 5)) - (jp ? 1 : 2), side = rng() > .5 ? 1 : -1;
      PEDS.push({ city: ci, axis: i % 2, line: (i % 2 ? c.z : c.x) + k * (jp ? 56 : 40) + side * (jp ? 5.6 : 5), t: (rng() - .5) * c.r * 1.2, dir: rng() > .5 ? 1 : -1, sp: .8 + rng() * .9, off: 0, x: 0, z: 0 });
    }
  });
  pedMesh = peopleMeshes(PEDS.length); crowdMesh = peopleMeshes(360);
  PEDS.forEach((p, i) => { dress(pedMesh, i, p.city === 6); movePed(p, 0); setPerson(pedMesh, i, p.x, 0, p.z, 0); });
  for (let i = 0; i < 360; i++) dress(crowdMesh, i + 0, true);
  crowdMesh.forEach(m => m.count = 0);
}
function movePed(p, dt) {
  const c = CITIES[p.city], mid = p.axis ? c.x : c.z, lim = p.city === 6 ? 100 : c.r * .6;
  p.t += p.sp * p.dir * dt; if (Math.abs(p.t) > lim) { p.t = clamp(p.t, -lim, lim); p.dir *= -1; }
  p.x = p.axis ? mid + p.t : p.line + p.off; p.z = p.axis ? p.line + p.off : mid + p.t;
}
function stepPeople(dt, px, pz, car, time) {
  PEDS.forEach((p, i) => {
    const c = CITIES[p.city];
    if (Math.hypot(c.x - px, c.z - pz) > c.r + 220) return;
    movePed(p, dt);
    if (car && Math.hypot(car.vx, car.vz) > 2) {
      const dx = p.x - car.x, dz = p.z - car.z;
      if (Math.hypot(dx, dz) < 9) p.off += ((p.axis ? Math.sign(dz) : Math.sign(dx)) || 1) * 9 * dt; /* गाड़ी से बचकर हटते हैं */
    } else p.off *= Math.exp(-.6 * dt);
    p.off = clamp(p.off, -6, 6);
    setPerson(pedMesh, i, p.x, Math.abs(Math.sin(time * 7 * p.sp + i)) * .06, p.z, p.axis ? Math.PI / 2 * p.dir : (p.dir > 0 ? 0 : Math.PI));
  });
  pedMesh.forEach(m => m.instanceMatrix.needsUpdate = true);
  if (crowd.n) {
    for (let i = 0; i < crowd.n; i++) {
      const row = Math.floor(i / 24), col = i % 24;
      setPerson(crowdMesh, i, crowd.x + (col - 11.5) * .85 + hash(i, 2) * .4, Math.max(0, Math.sin(time * 6 + i * 1.7)) * .22, crowd.z - 2 + row * 1.15 + hash(i, 3) * .4, Math.PI);
    }
    crowdMesh.forEach(m => m.instanceMatrix.needsUpdate = true);
  }
}
function setCrowd(city, support) {
  const p = PLACES.find(q => q.key === 'rally' && q.city === city);
  crowd = city < 0 ? { n: 0 } : { n: Math.round(clamp(60 + support * 6, 60, 360)), x: p.x, z: p.z };
  crowdMesh.forEach(m => m.count = crowd.n);
}

/* ---------- पेड़-पौधे ---------- */
function leafTex(hue, light) {
  const t = texOf(makeCanvas(256, 256, x => {
    for (let i = 0; i < 430; i++) {
      const a = rng() * 6.28, r = Math.sqrt(rng()) * 114;
      x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(rng() * 6.28);
      x.fillStyle = 'hsl(' + (hue + rng() * 26 - 13) + ',' + (42 + rng() * 22) + '%,' + (light + rng() * 24) + '%)';
      x.beginPath(); x.ellipse(0, 0, 12, 5.5, 0, 0, 7); x.fill(); x.restore();
    }
  }));
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function crownGeo(count, radius, size) {
  const quads = [], v = () => new THREE.Vector3(rng() - .5, rng() - .5, rng() - .5).normalize();
  for (let i = 0; i < count; i++) {
    const c = v().multiplyScalar(i ? radius * (.45 + rng() * .55) : 0); c.y *= .75;
    const a = v(), b = v().cross(a).normalize(); a.multiplyScalar(size / 2); b.multiplyScalar(size / 2);
    const n = c.clone().add(new THREE.Vector3(0, radius * .55, 0)).normalize().toArray();
    quads.push([c.clone().sub(a).sub(b).toArray(), c.clone().add(a).sub(b).toArray(), c.clone().add(a).add(b).toArray(), c.clone().sub(a).add(b).toArray(), n]);
  }
  return quadsGeo(quads);
}
function frondGeo() {
  const quads = [];
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), lift = k % 2 ? 1.5 : .8;
    const at = (t, s) => [dx * t * 3.6 - dz * s * .8 * (1 - t * .7), lift * t - 2.3 * t * t, dz * t * 3.6 + dx * s * .8 * (1 - t * .7)];
    for (let i = 0; i < 4; i++) {
      const t = i / 4, u = (i + 1) / 4, q = [at(t, -1), at(u, -1), at(u, 1), at(t, 1), [0, 1, 0]];
      quads.push(q);
    }
  }
  return quadsGeo(quads);
}
function instanced(geo, mat, list, place, depthMap) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((t, i) => { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); const c = place(o, t, i, col); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (c) m.setColorAt(i, c); });
  if (depthMap) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: depthMap, alphaTest: .5 });
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
function buildTrees() {
  const jp = CITIES[6], mum = CITIES[4], broad = [], palm = [], dry = [], cactus = [];
  for (let tries = 0; broad.length + palm.length + dry.length < 2100 && tries < 60000; tries++) {
    const x = rng() * 2200 - 1050, z = rng() * 2200 - 1120;
    if (!walkable(x, z) || roadDist(x, z) < 17 || terrainY(x, z) > 45) continue;
    if (CITIES.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 4) || Math.hypot(x - MINE.x, z - MINE.z) < 45) continue;
    if (RAMPS.some(r => Math.hypot(x - r.x, z - r.z) < 50) || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 14 || Math.hypot(x - HILL.x, z - HILL.z) < HILL.top + 8) continue;
    const jd = Math.hypot(x - jp.x, z - jp.z), y = terrainY(x, z), t = [x, y, z, .75 + rng() * .75];
    if (jd < 340) { if (rng() < .6) dry.push(t); }
    else if ((z > 220 && rng() < .55) || Math.hypot(x - mum.x, z - mum.z) < 280) palm.push(t);
    else broad.push(t);
  }
  for (let i = 0; i < 1600 && cactus.length < 240; i++) {
    const a = rng() * 6.28, r = 175 + rng() * 170, x = jp.x + Math.cos(a) * r, z = jp.z + Math.sin(a) * r;
    if (!walkable(x, z) || roadDist(x, z) < 14 || CITIES.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 4) || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 8 || terrainY(x, z) > 20) continue;
    cactus.push([x, terrainY(x, z), z, .6 + rng() * .8]);
  }
  const bark = std(0x6e4c30, { roughness: 1 }), green = leafTex(98, 24), olive = leafTex(72, 30), frond = leafTex(92, 28);
  const leafMat = map => mkMat({ map, alphaTest: .5, roughness: .9 });
  const trunkAt = h => (o, [x, y, z, s]) => { o.position.set(x, y + h * s / 2, z); o.scale.set(s, s, s); };
  instanced(new THREE.CylinderGeometry(.2, .4, 3.4, 7), bark, broad, trunkAt(3.4));
  instanced(crownGeo(16, 2, 2.6), leafMat(green), broad, (o, [x, y, z, s], i, c) => { o.position.set(x, y + 4.5 * s, z); o.scale.set(s, s, s); o.rotation.y = i; return c.setRGB(.7 + hash(i, 1) * .55, .8 + hash(i, 2) * .35, .65 + hash(i, 3) * .3); }, green);
  instanced(new THREE.CylinderGeometry(.17, .42, 3, 6), bark, dry, trunkAt(3));
  instanced(crownGeo(11, 2.1, 2.3), leafMat(olive), dry, (o, [x, y, z, s], i, c) => { o.position.set(x, y + 3.6 * s, z); o.scale.set(s * 1.15, s * .65, s * 1.15); o.rotation.y = i; return c.setRGB(.95, .9 + hash(i, 2) * .2, .75); }, olive);
  instanced(new THREE.CylinderGeometry(.17, .3, 7, 8), bark, palm, trunkAt(7));
  instanced(frondGeo(), leafMat(frond), palm, (o, [x, y, z, s], i, c) => { o.position.set(x, y + 7 * s, z); o.scale.set(s, s, s); o.rotation.y = i; return c.setRGB(.9, 1 + hash(i, 2) * .2, .8); }, frond);
  const shape = mergeGeo([gCyl(.3, .34, 2.6, 8, 0, 1.3, 0), gSph(.3, 0, 2.6, 0), gBox(.9, .28, .28, .5, 1.3, 0), gCyl(.17, .17, 1.1, 7, .85, 1.85, 0), gBox(.8, .24, .24, -.45, .9, 0), gCyl(.15, .15, .9, 7, -.78, 1.3, 0)]);
  instanced(shape, std(0x4d7c3f), cactus, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.set(s, s, s); o.rotation.y = i; });
  for (const list of [broad, dry, palm, cactus]) for (const [x, y, z, s] of list) addCollider({ x, z, r: .4 * s, top: y + 5 });
}
