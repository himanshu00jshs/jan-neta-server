'use strict';
/* रोशनी, आसमान, पानी, बनावट (textures), घास और post-processing */
const lin = c => new THREE.Color(c).convertSRGBToLinear();
function linearize(root) {
  root.traverse(o => {
    if (!o.material) return;
    for (const m of [].concat(o.material)) {
      if (m.isShaderMaterial || m.userData.lin) continue;
      m.userData.lin = true;
      if (m.color) m.color.convertSRGBToLinear();
      if (m.emissive) m.emissive.convertSRGBToLinear();
      if (m.isMeshStandardMaterial) m.envMapIntensity = m.userData.env || .4;
    }
  });
}
function makeCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function texOf(c, linear) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (!linear) t.encoding = THREE.sRGBEncoding; return t;
}
function speckle(x, w, h, n, a) {
  for (let i = 0; i < n; i++) { x.fillStyle = rng() > .5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')'; x.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2); }
}
/* ऊँचाई वाली तस्वीर से normal map */
function normalFrom(c, k) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const L = (i, j) => src[(((j + h) % h) * w + (i + w) % w) * 4] / 255;
  return texOf(makeCanvas(w, h, x => {
    const img = x.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (L(i - 1, j) - L(i + 1, j)) * k, dy = (L(i, j + 1) - L(i, j - 1)) * k, n = Math.hypot(dx, dy, 1), p = (j * w + i) * 4;
      d[p] = (dx / n * .5 + .5) * 255; d[p+1] = (dy / n * .5 + .5) * 255; d[p+2] = (1 / n * .5 + .5) * 255; d[p+3] = 255;
    }
    x.putImageData(img, 0, 0);
  }), true);
}
function windowTex(wall, glass, litColor, big) {
  const spots = [];
  for (let i = 0; i < 16; i++) spots.push([(i % 4) * 64 + (big ? 5 : 15), Math.floor(i / 4) * 64 + (big ? 6 : 12), big ? 54 : 34, big ? 50 : 38, rng(), rng()]);
  const day = makeCanvas(512, 512, x => { x.scale(2, 2);
    x.fillStyle = wall; x.fillRect(0, 0, 256, 256); speckle(x, 256, 256, 2500, .06);
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(70,50,30,.07)'; x.fillRect(rng() * 256, rng() * 256, 2 + rng() * 5, 20 + rng() * 50); }
    for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, k * 64 + 61, 256, 3); }
    for (const [a, b, w, h, r, s] of spots) {
      x.fillStyle = '#d9d3c6'; x.fillRect(a - 3, b - 3, w + 6, h + 6);
      const g = x.createLinearGradient(a, b, a + w, b + h); g.addColorStop(0, '#9fc3dc'); g.addColorStop(.35, glass); g.addColorStop(1, '#14222f');
      x.fillStyle = g; x.fillRect(a, b, w, h);
      if (r > .7) { x.fillStyle = ['#b5462f', '#c9a227', '#2f7f6b'][Math.floor(s * 3)]; x.fillRect(a, b, w * .45, h); }
      x.fillStyle = '#4b5563'; x.fillRect(a + w / 2 - 1, b, 2, h);
      x.fillStyle = '#a8a092'; x.fillRect(a - 6, b + h + 3, w + 12, 4); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(a - 4, b + h + 7, w + 8, 3);
      if (!big && s > .72) { x.fillStyle = '#e5e7eb'; x.fillRect(a + 6, b + h + 6, 20, 10); x.fillStyle = '#6b7280'; x.fillRect(a + 8, b + h + 8, 16, 6); }
    }
  });
  const night = makeCanvas(512, 512, x => { x.scale(2, 2); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); for (const [a, b, w, h, r] of spots) if (r > .45) { x.fillStyle = litColor; x.fillRect(a, b, w, h); } });
  const height = makeCanvas(512, 512, x => { x.scale(2, 2);
    x.fillStyle = '#999'; x.fillRect(0, 0, 256, 256); speckle(x, 256, 256, 900, .1);
    for (const [a, b, w, h] of spots) { x.fillStyle = '#ddd'; x.fillRect(a - 3, b - 3, w + 6, h + 6); x.fillStyle = '#333'; x.fillRect(a, b, w, h); x.fillStyle = '#fff'; x.fillRect(a - 6, b + h + 3, w + 12, 4); }
  });
  return mkMat({ map: texOf(day), normalMap: normalFrom(height, 2.2), emissiveMap: texOf(night), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: .8, metalness: .05 });
}
const detailCanvas = () => makeCanvas(256, 256, x => {
  x.fillStyle = '#dedede'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const v = 170 + Math.floor(rng() * 85); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(rng() * 254, rng() * 254, 1 + rng() * 3, 1 + rng() * 3); }
});

/* ---------- आसमान और पानी ---------- */
const SKYU = {
  top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
  time: { value: 0 }, cover: { value: .25 }, night: { value: 0 }, light: { value: 1 }, fogNear: { value: 200 }, fogFar: { value: 1200 }
};
const NOISE = 'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*nn(p);p=p*2.03+1.7;a*=.5;}return s;}';
const HEAD = 'uniform vec3 top,bot,sunDir,sunCol;uniform float time,cover,night,light,fogNear,fogFar;varying vec3 v;' + NOISE;
const SKY_VS = 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_FS = HEAD + `void main(){vec3 d=normalize(v);vec3 c=mix(bot,top,pow(max(d.y,0.),.5));
float s=max(dot(d,sunDir),0.);c+=sunCol*(pow(s,1400.)*14.+pow(s,90.)*.35+pow(s,8.)*.1)*step(-.05,sunDir.y)*(1.-cover*.8);
if(d.y>0.){vec2 uv=d.xz/(d.y+.14)*1.3+time*.006;float f=fbm(uv*1.4);float cl=smoothstep(.56-cover*.42,.86-cover*.3,f);
float shade=fbm(uv*1.4+sunDir.xz*.18);vec3 cc=mix(bot,vec3(1.)*(.08+light*.95),.7)*(1.12-shade*.55)+sunCol*pow(s,6.)*.25*light;
c+=vec3(step(.9975,hh(floor(d.xz/(d.y+.3)*240.))))*night*.9*(1.-cl);c=mix(c,cc,cl*smoothstep(0.,.16,d.y));}
c=mix(c,bot*.45,smoothstep(0.,-.25,d.y));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
const WATER_VS = 'varying vec3 v;void main(){vec4 w=modelMatrix*vec4(position,1.);v=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const WATER_FS = HEAD + `float H(vec2 q){return nn(q+vec2(time*.45,time*.2))+.5*nn(q*2.6-vec2(time*.7,-time*.5))+.25*nn(q*6.1+time);}
void main(){vec2 q=v.xz*.16;float e=.3,h0=H(q);vec3 n=normalize(vec3(h0-H(q+vec2(e,0.)),2.2,h0-H(q+vec2(0.,e))));
vec3 V=normalize(cameraPosition-v);vec3 R=reflect(-V,n);R.y=abs(R.y);float fr=.05+.9*pow(1.-max(dot(V,n),0.),4.);
vec3 sky=mix(bot,top,pow(R.y,.5));vec3 deep=vec3(.004,.055,.075)*(.15+light);vec3 c=mix(deep,sky,fr);
c+=sunCol*pow(max(dot(R,sunDir),0.),260.)*5.*step(-.05,sunDir.y)*(1.-cover*.8);
c=mix(c,bot,smoothstep(fogNear,fogFar,length(cameraPosition-v)));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
const shader = (vs, fs, extra) => new THREE.ShaderMaterial(Object.assign({ uniforms: SKYU, vertexShader: vs, fragmentShader: fs }, extra));

let pmrem, envScene, envRT, envHr = -99, envWet = null;
function buildSky() {
  hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .5); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 480 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .35; scene.add(sun, sun.target);
  skyMat = shader(SKY_VS, SKY_FS, { side: THREE.BackSide, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 16), skyMat); sky.frustumCulled = false; scene.add(sky); skyMat.userData.mesh = sky;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), shader(WATER_VS, WATER_FS)); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.3; scene.add(sea);
  scene.fog = new THREE.Fog(0xbfd9f2, 200, 1200);
  envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), shader(SKY_VS, SKY_FS, { side: THREE.BackSide })));
  const g = new THREE.BufferGeometry(), p = [];
  for (let i = 0; i < 1800; i++) p.push((rng() - .5) * 70, rng() * 30, (rng() - .5) * 70);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  rain = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbfdbfe, size: .16, transparent: true, opacity: .7 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}
const cB = new THREE.Color();
const aces = v => { v *= renderer.toneMappingExposure / .6; return clamp((v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081), 0, 1); };
function setSky(hr, wet, focus, camPos, dt) {
  const a = (hr - 6) / 13 * Math.PI, el = Math.sin(a), day = clamp(el * 2.2 + .15, 0, 1), dusk = clamp(1 - Math.abs(el) * 3, 0, 1);
  const top = SKYU.top.value, bot = SKYU.bot.value;
  top.copy(lin(0x070d28)).lerp(cB.copy(lin(wet ? 0x65717f : 0x2c6fd0)), day);
  bot.copy(lin(0x18223f)).lerp(cB.copy(lin(wet ? 0x97a1ab : 0xaecdee)), day).lerp(cB.copy(lin(0xff9e62)), dusk * .7);
  SKYU.sunCol.value.copy(lin(0xfff1d0)).lerp(cB.copy(lin(0xff8a3c)), dusk);
  const dir = SKYU.sunDir.value.set(Math.cos(a), Math.max(el, -.3), .55).normalize();
  SKYU.time.value += dt; SKYU.cover.value = wet ? 1 : .24; SKYU.night.value = 1 - day; SKYU.light.value = day;
  SKYU.fogNear.value = wet ? 60 : 240; SKYU.fogFar.value = wet ? 520 : 1350;
  scene.fog.near = SKYU.fogNear.value; scene.fog.far = SKYU.fogFar.value;
  scene.fog.color.setRGB(aces(bot.r), aces(bot.g), aces(bot.b));
  if (renderer.outputEncoding === THREE.sRGBEncoding) scene.fog.color.convertLinearToSRGB();
  hemi.color.copy(lin(0xbcd8ff)); hemi.groundColor.copy(lin(0x9a7a5c)); hemi.intensity = .28 + day * (wet ? .7 : .42);
  sun.color.copy(day < .25 ? lin(0x8aa6ff) : lin(0xfff0dc).lerp(cB.copy(lin(0xff9a48)), dusk));
  sun.intensity = day * (wet ? .6 : 2.1) + .2;
  sun.position.set(focus.x + dir.x * 170, focus.y + Math.max(dir.y, .28) * 170, focus.z + dir.z * 170); sun.target.position.copy(focus);
  skyMat.userData.mesh.position.copy(camPos);
  const night = 1 - day;
  if (mats.win) mats.win.forEach(m => m.emissiveIntensity = night * 1.15);
  if (mats.lamp) mats.lamp.color.copy(night > .5 ? lin(0xffe2a0) : lin(0x8a8a8a)).multiplyScalar(night > .5 ? 2.5 : 1);
  if (mats.road) mats.road.forEach(m => m.roughness = wet ? .24 : .86);
  if (Math.abs(hr - envHr) > 1.3 || wet !== envWet) {
    envHr = hr; envWet = wet;
    pmrem = pmrem || new THREE.PMREMGenerator(renderer);
    const old = envRT; envRT = pmrem.fromScene(envScene, .02); scene.environment = envRT.texture; if (old) old.dispose();
  }
  rain.visible = wet;
  if (wet) {
    rain.position.set(camPos.x, camPos.y - 14, camPos.z);
    const p = rain.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 27 * dt; if (y < 0) y += 30; p.setY(i, y); }
    p.needsUpdate = true;
  }
}

/* ---------- घास (खिलाड़ी के आसपास) ---------- */
let grass; const grassAt = [1e9, 1e9];
function quadsGeo(quads) {
  const p = [], n = [], u = [];
  for (const [a, b, c, d, nr] of quads) {
    for (const [q, s, t] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1], [a,0,0],[c,1,1],[b,1,0],[a,0,0],[d,0,1],[c,1,1]]) { p.push(...q); n.push(...nr); u.push(s, t); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
}
function buildGrass() {
  const tex = texOf(makeCanvas(128, 64, x => {
    for (let i = 0; i < 70; i++) { const b = 6 + rng() * 116, t = b + (rng() - .5) * 30; x.fillStyle = 'hsl(' + (70 + rng() * 40) + ',55%,' + (35 + rng() * 30) + '%)'; x.beginPath(); x.moveTo(b - 2.5, 64); x.lineTo(t, 4 + rng() * 34); x.lineTo(b + 2.5, 64); x.fill(); }
  }));
  const quads = [0, 1, 2].map(k => { const a = k * Math.PI / 3, x = Math.cos(a) * .75, z = Math.sin(a) * .75; return [[-x, 0, -z], [x, 0, z], [x, .55, z], [-x, .55, -z], [0, 1, 0]]; });
  grass = new THREE.InstancedMesh(quadsGeo(quads), mkMat({ map: tex, alphaTest: .45, roughness: 1 }), 1750);
  grass.frustumCulled = false; grass.receiveShadow = true; grass.count = 0;
  const col = new THREE.Color();
  for (let i = 0; i < 1750; i++) grass.setColorAt(i, col.setRGB(1, 1, 1));
  scene.add(grass);
}
function stepGrass(fx, fz) {
  if (!grass.visible || Math.hypot(fx - grassAt[0], fz - grassAt[1]) < 7) return;
  grassAt[0] = fx; grassAt[1] = fz;
  const o = new THREE.Object3D(), col = new THREE.Color(), S = 2.6, R = 52; let n = 0;
  for (let i = Math.floor((fx - R) / S); i <= (fx + R) / S && n < 1750; i++) for (let j = Math.floor((fz - R) / S); j <= (fz + R) / S && n < 1750; j++) {
    const x = (i + hash(i, j)) * S, z = (j + hash(j, i + 7)) * S;
    if (Math.hypot(x - fx, z - fz) > R || !walkable(x, z) || roadDist(x, z) < 9) continue;
    if (CITIES.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 1) || Math.hypot(x - MINE.x, z - MINE.z) < 34) continue;
    const y = terrainY(x, z); if (y < -.3 || y > 34 || Math.hypot(x - HILL.x, z - HILL.z) < HILL.top) continue;
    const dry = sstep(360, 210, Math.hypot(x - CITIES[6].x, z - CITIES[6].z));
    if (hash(i + 3, j + 5) < dry * .75) continue;
    o.position.set(x, y - .03, z); o.rotation.y = hash(i, j + 2) * 6.3; const s = .6 + hash(i + 1, j) * .9; o.scale.set(s, s * (1 - dry * .35), s); o.updateMatrix(); grass.setMatrixAt(n, o.matrix);
    col.copy(lin(0xbfe08a)).lerp(cB.copy(lin(0xe2c57c)), dry).multiplyScalar(.75 + hash(j, i) * .4); grass.setColorAt(n, col); n++;
  }
  grass.count = n; grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true;
}

/* ---------- post-processing और क्वालिटी ---------- */
const GFX = { composer: null, q: 'high' };
const GRADE = {
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(.001, .001) } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;
c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.14),0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
c=(c-.5)*1.05+.5;vec2 d=u-.5;c*=1.-dot(d,d)*.38;c+=(fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`
};
function initGfx() {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .78;
  if (!renderer.capabilities.isWebGL2 || !THREE.EffectComposer || !THREE.UnrealBloomPass) return;
  const rt = new THREE.WebGLMultisampleRenderTarget(innerWidth, innerHeight, { format: THREE.RGBAFormat }); rt.samples = 4;
  const c = new THREE.EffectComposer(renderer, rt);
  c.addPass(new THREE.RenderPass(world, camera));
  c.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .3, .45, .86));
  GFX.grade = new THREE.ShaderPass(GRADE); c.addPass(GFX.grade);
  GFX.composer = c;
}
function setQuality(q) {
  GFX.q = q; const direct = q === 'low' || !GFX.composer;
  renderer.outputEncoding = direct ? THREE.sRGBEncoding : THREE.LinearEncoding;
  renderer.setPixelRatio(q === 'ultra' ? Math.min(Math.max(devicePixelRatio, 2160 / innerHeight), 2) : q === 'high' ? Math.min(devicePixelRatio, 1.35) : 1);
  resize();
  sun.castShadow = q !== 'low';
  const s = q === 'ultra' ? 2048 : 1536;
  if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); if (sun.shadow.map) sun.shadow.map.dispose(); sun.shadow.map = null; }
  grass.visible = q !== 'low'; grassAt[0] = 1e9;
  world.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
}
function renderFrame() { if (GFX.composer && GFX.q !== 'low') GFX.composer.render(); else renderer.render(world, camera); }
