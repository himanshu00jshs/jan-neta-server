'use strict';
/* कार के मैनुअल कंट्रोल: स्लाइड से दरवाज़ा, स्लाइड से चाबी (इंजन), मैनुअल गियर, असली-जैसी आवाज़ */
const GEAR_TOP = [0, 9, 17, 27, 38, 52];          /* हर गियर की अधिकतम रफ़्तार (m/s) */
const GEAR_TORQUE = [0, 1.7, 1.3, 1, .85, .75];   /* हर गियर में धक्का */
const CTRL = { glb: null, door: 0, doorTarget: 0, seq: null, seqT: 0, flag: 0, engine: false, cranking: 0, crankLen: 1, rpm: 0, gear: 0, shiftT: 0, pivot: null, slideMode: null, slideX: 0 };
let eng = null, slideEl = null, gateEl = null, pedalEl = null, knobEl = null, gDrag = false;
/* गियर गेट: H-पैटर्न (1,3,5 ऊपर; 2,4,R नीचे; बीच में N) */
const GATE_SLOTS = [[1, 30, 40], [3, 70, 40], [5, 110, 40], [2, 30, 100], [4, 70, 100], [-1, 110, 100], [0, 70, 70]];

const fwdSpeed = () => car.vx * Math.sin(car.h) + car.vz * Math.cos(car.h);
const gearName = () => CTRL.gear < 0 ? 'R' : CTRL.gear === 0 ? 'N' : CTRL.gear + ' गियर';
const carSpeed = () => Math.hypot(car.vx, car.vz);

/* एक छोटी आवाज़ (दरवाज़ा, क्लिक, चाबी) */
function blip(type, f0, f1, dur, vol) {
  if (!audio || muted) return;
  const ac = audio.ac, o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .05);
}
const doorSlam = () => { noiseBurst(200, .5, .2); blip('sine', 110, 50, .22, .35); };
const doorCreak = () => blip('sawtooth', 160, 330, .7, .045);
const gearClunk = () => { noiseBurst(1400, .18, .08); blip('square', 130, 60, .1, .07); };

/* इंजन, स्टार्टर और हवा की आवाज़ के लगातार बजने वाले नोड */
function carSoundInit() {
  if (eng || !audio) return;
  const ac = audio.ac, t = ac.currentTime;
  const o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
  const f = ac.createBiquadFilter(), og = ac.createGain(), g2 = ac.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'triangle';
  f.type = 'lowpass'; f.Q.value = 3; f.frequency.value = 300; og.gain.value = 0; g2.gain.value = .5;
  o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(og); og.connect(ac.destination);
  o1.start(t); o2.start(t); o3.start(t);
  /* स्टार्टर मोटर: घर्र-घर्र (नॉइज़ + त्रिकोण लहर) */
  const st = ac.createGain(), sf = ac.createBiquadFilter(), ns = ac.createBufferSource();
  sf.type = 'bandpass'; sf.frequency.value = 800; sf.Q.value = 1.4; st.gain.value = 0;
  ns.buffer = audio.buf; ns.loop = true; ns.connect(sf); sf.connect(st); o3.connect(st); st.connect(ac.destination); ns.start(t);
  /* हवा */
  const wf = ac.createBiquadFilter(), wg = ac.createGain(), wn = ac.createBufferSource();
  wf.type = 'bandpass'; wf.frequency.value = 400; wf.Q.value = .6; wg.gain.value = 0;
  wn.buffer = audio.buf; wn.loop = true; wn.connect(wf); wf.connect(wg); wg.connect(ac.destination); wn.start(t);
  eng = { ac, o1, o2, o3, f, og, st, wf, wg };
}
function carSound(dt, thrIn) {
  if (!eng) return;
  const t = eng.ac.currentTime, m = muted ? 0 : 1, sp = carSpeed(), top = CTRL.gear > 0 ? GEAR_TOP[CTRL.gear] : 8;
  const ratio = clamp(sp / top, 0, 1);
  const target = !CTRL.engine ? 0 : CTRL.gear === 0 ? 850 + 5400 * thrIn : 850 + 4600 * ratio + 900 * thrIn * (1 - ratio);
  CTRL.rpm += (target - CTRL.rpm) * Math.min(1, dt * 4);
  const r = CTRL.rpm, fr = Math.max(20, r / 30);       /* 4 सिलेंडर: फ़ायरिंग = RPM/30 Hz */
  eng.o1.frequency.setTargetAtTime(fr, t, .03); eng.o2.frequency.setTargetAtTime(fr * .5, t, .03);
  eng.f.frequency.setTargetAtTime(220 + r * .1 + thrIn * 260, t, .05);
  eng.og.gain.setTargetAtTime(m * (CTRL.engine && S.inCar ? .05 + .04 * thrIn + .025 * ratio : 0), t, .06);
  /* स्टार्टर */
  const cr = CTRL.cranking > 0 ? 1 - CTRL.cranking / CTRL.crankLen : 0;
  eng.st.gain.setTargetAtTime(m * (CTRL.cranking > 0 ? .11 : 0), t, .03);
  eng.o3.frequency.setTargetAtTime(60 + cr * 70, t, .05);
  eng.wg.gain.setTargetAtTime(m * (S.inCar ? Math.min(.07, sp * sp / 30000) : 0), t, .2);
  eng.wf.frequency.setTargetAtTime(350 + sp * 14, t, .2);
}

/* ---------- चाबी (इग्निशन) ---------- */
function startEngine() {
  if (!S.inCar || CTRL.engine || CTRL.cranking > 0 || CTRL.seq) return;
  CTRL.crankLen = CTRL.cranking = Math.random() < .3 ? 2.3 : 1.3; /* कभी-कभी इंजन देर से पकड़ता है */
  blip('square', 420, 300, .06, .03);
  say('चाबी घुमाई… 🔑');
}
function finishCranking() {
  CTRL.engine = true; CTRL.cranking = 0;
  noiseBurst(110, .28, .45); blip('sawtooth', 70, 45, .35, .18);
  say('इंजन चालू! 🔊 गियर बदलने के लिए ▲▼ या Z/X दबाएँ।');
}

/* ---------- मैनुअल गियर ---------- */
function shiftGear(dir) {
  if (!S.inCar) return;
  if (!CTRL.engine) return say('पहले चाबी स्लाइड करके इंजन चालू करें।');
  if (CTRL.shiftT > 0) return;
  const g = CTRL.gear + dir, sp = carSpeed(), tf = S.turbo ? 1.2 : 1;
  if (g < -1 || g > 5) return;
  if (g < 0 && sp > 2.5) return say('रिवर्स तभी लगेगा जब गाड़ी लगभग रुकी हो।');
  if (g > 0 && sp > GEAR_TOP[g] * 1.05 * tf) return say('गाड़ी बहुत तेज़ है, इंजन ओवर-रेव हो जाएगा! पहले धीमा करें।');
  CTRL.gear = g; CTRL.shiftT = .18; gearClunk();
  say('गियर: ' + gearName());
}

/* गियर गेट से सीधे गियर चुनना (नियम वही जो Z/X के लिए हैं) */
function engageGear(g) {
  if (!S.inCar) return;
  if (!CTRL.engine) return say('पहले चाबी स्लाइड करके इंजन चालू करें।');
  if (CTRL.shiftT > 0 || g === CTRL.gear) return;
  const sp = carSpeed(), tf = S.turbo ? 1.2 : 1;
  if (g < 0 && sp > 2.5) return say('रिवर्स तभी लगेगा जब गाड़ी लगभग रुकी हो।');
  if (g > 0 && sp > GEAR_TOP[g] * 1.05 * tf) return say('गाड़ी बहुत तेज़ है, इंजन ओवर-रेव हो जाएगा! पहले धीमा करें।');
  CTRL.gear = g; CTRL.shiftT = .18; gearClunk(); say('गियर: ' + gearName());
}
/* गियर गेट का गोला अभी के गियर पर रखें और लेबल बदलें */
function syncGate() {
  if (gDrag || !gateEl || gateEl.dataset.g === String(CTRL.gear)) return;
  gateEl.dataset.g = String(CTRL.gear);
  const q = GATE_SLOTS.find(s => s[0] === CTRL.gear) || GATE_SLOTS[6];
  knobEl.style.left = q[1] + 'px'; knobEl.style.top = q[2] + 'px';
  gateEl.querySelectorAll('.sl').forEach(el => el.classList.toggle('on', +el.dataset.g === CTRL.gear));
  $('gatelbl').textContent = 'गियर: ' + gearName();
}

/* गाड़ी के पेडल: गैस = ऊपर, ब्रेक = नीचे (मैनुअल गियर के अनुसार) */
function carPedals(iy) {
  if (!S.inCar || !CTRL.engine || CTRL.shiftT > 0) return { thr: 0, top: 45 };
  const up = Math.abs(iy) > .12 ? -iy : 0, v = fwdSpeed(), tf = S.turbo ? 1.2 : 1;
  if (CTRL.gear === 0) return { thr: 0, top: 45 };
  if (CTRL.gear < 0) return { thr: up > 0 ? -up * .8 : (v > .5 ? up : 0), top: 8 };
  const top = GEAR_TOP[CTRL.gear] * tf;
  if (up > 0) return { thr: up * GEAR_TORQUE[CTRL.gear], top };
  if (up < 0) return { thr: v > .5 ? up : 0, top };
  return { thr: 0, top };
}

/* ---------- दरवाज़ा ---------- */
function ensureDoor() {
  if (CTRL.glb || CTRL.pivot || !carModel) return;
  const p = new THREE.Group(); p.position.set(-1.08, .5, .85);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(.07, .66, 1.6).translate(0, .33, -.8), carModel.paint);
  panel.castShadow = true; p.add(panel); carModel.body.add(p); CTRL.pivot = p;
}
function startEnter() {
  if (CTRL.seq || S.inCar) return;
  CTRL.seq = 'enter'; CTRL.seqT = 0; CTRL.flag = 0; CTRL.doorTarget = 1; doorCreak();
}
function startExit() {
  if (CTRL.seq || !S.inCar) return;
  if (carSpeed() > 4) return say('पहले गाड़ी रोकें।');
  CTRL.engine = false; CTRL.cranking = 0; CTRL.gear = 0; CTRL.rpm = 0;
  CTRL.seq = 'exit'; CTRL.seqT = 0; CTRL.flag = 0; CTRL.doorTarget = 1; doorCreak();
}
function updateSeq(dt) {
  const t = (CTRL.seqT += dt);
  if (CTRL.seq === 'enter') {
    if (t >= .7 && CTRL.flag === 0) {
      CTRL.flag = 1; S.inCar = true; CAM.yaw = car.h; CTRL.doorTarget = 0;
      say('अंदर बैठ गए। चाबी स्लाइड करके इंजन चालू करें 🔑');
    }
  } else if (CTRL.seq === 'exit') {
    if (t >= .6 && CTRL.flag === 0) {
      CTRL.flag = 1; S.inCar = false;
      /* ड्राइवर की तरफ़ (गाड़ी के बाईं ओर) उतरें */
      const sd = CTRL.glb ? 1 : -1; /* GLB मॉडल में दरवाज़ा दूसरी तरफ़ है */
      player.x = car.x + sd * Math.cos(car.h) * 2.3; player.z = car.z - sd * Math.sin(car.h) * 2.3; player.y = car.y;
      player.h = car.h; player.vx = player.vz = player.vy = 0; CTRL.doorTarget = 0; car.vx = car.vz = 0;
      say('गाड़ी से उतर गए।');
    }
  }
  if (CTRL.flag === 1 && t >= 1.3) { CTRL.flag = 2; doorSlam(); }
  if (t >= 1.5) { CTRL.seq = null; CTRL.flag = 0; }
}

/* ---------- स्लाइड का बटन ---------- */
function ensureUI() {
  if (slideEl) return;
  const st = document.createElement('style');
  st.textContent = '#cc-slide{position:fixed;left:50%;top:40%;transform:translateX(-50%);width:min(60vw,300px);display:none;flex-direction:column;align-items:center;gap:6px;z-index:20}' +
    '#cc-label{background:rgba(8,14,28,.85);color:#fff;font:600 13px system-ui,sans-serif;padding:5px 12px;border-radius:999px;white-space:nowrap}' +
    '#cc-track{position:relative;width:100%;height:46px;border-radius:999px;background:rgba(8,14,28,.75);border:2px solid #fff6;touch-action:none;user-select:none;overflow:hidden}' +
    '#cc-fill{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#f97316,#fde047)}' +
    '#cc-thumb{position:absolute;top:3px;left:0;width:36px;height:36px;border-radius:50%;background:#fff;color:#111;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 2px 6px #0006}' +
    '#gate{position:fixed;right:96px;bottom:14px;width:140px;height:140px;border-radius:18px;background:rgba(8,14,28,.8);border:2px solid #fff5;display:none;touch-action:none;z-index:15}' +
    '#gate .sl{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:2px solid #fff8;display:flex;align-items:center;justify-content:center;font:700 13px system-ui;color:#fff;background:rgba(255,255,255,.08)}' +
    '#gate .sl.on{background:#fde047;color:#111;border-color:#fde047}' +
    '#knob{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#9ca3af);box-shadow:0 3px 8px #000a;pointer-events:none;transition:left .1s,top .1s}' +
    '#gatelbl{position:absolute;left:0;right:0;bottom:3px;text-align:center;font:700 12px system-ui;color:#fde047}' +
    '#pedal{position:fixed;right:12px;bottom:14px;width:70px;height:190px;border-radius:18px;background:rgba(8,14,28,.8);border:2px solid #fff5;display:none;touch-action:none;z-index:15}' +
    '#ptrack{position:absolute;left:50%;top:12px;bottom:12px;width:8px;margin-left:-4px;border-radius:4px;background:#fff3}' +
    '#pthumb{position:absolute;left:50%;top:50%;width:52px;height:34px;margin:-17px 0 0 -26px;border-radius:12px;background:linear-gradient(#fde047,#f97316);box-shadow:0 2px 6px #000a}' +
    '#pedal .pl{position:absolute;left:0;right:0;text-align:center;font:700 11px system-ui;color:#fff}';
  document.head.appendChild(st);
  slideEl = document.createElement('div'); slideEl.id = 'cc-slide';
  slideEl.innerHTML = '<div id="cc-label"></div><div id="cc-track"><div id="cc-fill"></div><div id="cc-thumb">➜</div></div>';
  document.body.appendChild(slideEl);
  const track = $('cc-track'), thumb = $('cc-thumb'), fill = $('cc-fill');
  const maxX = () => Math.max(1, track.clientWidth - 42);
  const place = x => { CTRL.slideX = clamp(x, 0, maxX()); thumb.style.left = CTRL.slideX + 'px'; fill.style.width = (CTRL.slideX + 42) + 'px'; };
  let drag = false;
  const at = e => { const r = track.getBoundingClientRect(); place(e.clientX - r.left - 21); };
  track.onpointerdown = e => { if (!CTRL.slideMode) return; drag = true; track.setPointerCapture(e.pointerId); initAudio(); at(e); };
  track.onpointermove = e => { if (drag) at(e); };
  track.onpointerup = track.onpointercancel = () => {
    if (!drag) return; drag = false;
    const mode = CTRL.slideMode;
    if (CTRL.slideX >= maxX() * .9 && mode) { place(0); slideSet(null); if (mode === 'door') startEnter(); else if (mode === 'ignition') startEngine(); }
    else place(0);
  };

  /* गियर गेट: गोला खींचकर गियर के खाने में छोड़ें; बीच में छोड़ें तो N */
  gateEl = document.createElement('div'); gateEl.id = 'gate';
  gateEl.innerHTML = '<svg width="140" height="140" style="position:absolute;left:0;top:0"><path d="M30 40V100M110 40V100M30 70H110" stroke="#fff8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' +
    GATE_SLOTS.map(([g, x, y]) => '<div class="sl" data-g="' + g + '" style="left:' + x + 'px;top:' + y + 'px">' + (g < 0 ? 'R' : g === 0 ? 'N' : g) + '</div>').join('') +
    '<div id="knob"></div><div id="gatelbl"></div>';
  document.body.appendChild(gateEl);
  knobEl = gateEl.querySelector('#knob');
  const gp = e => { const r = gateEl.getBoundingClientRect(); return [clamp(e.clientX - r.left, 0, 140), clamp(e.clientY - r.top, 0, 140)]; };
  const knobAt = (x, y) => { knobEl.style.left = x + 'px'; knobEl.style.top = y + 'px'; };
  const slotNear = (x, y) => { let best = null, bd = 1e9; for (const q of GATE_SLOTS) { const d = Math.hypot(q[1] - x, q[2] - y); if (d < bd) { bd = d; best = q; } } return bd <= 22 ? best : null; };
  const hilite = s => gateEl.querySelectorAll('.sl').forEach(el => el.classList.toggle('on', !!s && +el.dataset.g === s[0]));
  gateEl.onpointerdown = e => { initAudio(); gDrag = true; gateEl.setPointerCapture(e.pointerId); const [x, y] = gp(e); knobAt(x, y); hilite(slotNear(x, y)); };
  gateEl.onpointermove = e => { if (!gDrag) return; const [x, y] = gp(e); knobAt(x, y); hilite(slotNear(x, y)); };
  gateEl.onpointerup = gateEl.onpointercancel = e => {
    if (!gDrag) return; gDrag = false;
    const [x, y] = gp(e), s = slotNear(x, y);
    engageGear(s ? s[0] : 0);
    gateEl.dataset.g = 'x'; syncGate();
  };

  /* गैस / ब्रेक: ऊपर खींचें = गैस, नीचे = ब्रेक; छोड़ते ही बीच में लौट आता है */
  CTRL.pedal = 0;
  pedalEl = document.createElement('div'); pedalEl.id = 'pedal';
  pedalEl.innerHTML = '<div class="pl" style="top:-18px">गैस ⬆</div><div id="ptrack"></div><div id="pthumb"></div><div class="pl" style="bottom:-18px;top:auto">ब्रेक ⬇</div>';
  document.body.appendChild(pedalEl);
  const pthumb = $('pthumb'); let pDrag = false;
  const pv = e => {
    const r = pedalEl.getBoundingClientRect(), top = 12, h = r.height - 24;
    const v = clamp(1 - 2 * (e.clientY - r.top - top) / h, -1, 1);
    CTRL.pedal = v; pthumb.style.top = (top + (1 - v) / 2 * h) + 'px';
  };
  pedalEl.onpointerdown = e => { initAudio(); pDrag = true; pedalEl.setPointerCapture(e.pointerId); pv(e); };
  pedalEl.onpointermove = e => { if (pDrag) pv(e); };
  pedalEl.onpointerup = pedalEl.onpointercancel = () => { pDrag = false; CTRL.pedal = 0; pthumb.style.top = '50%'; };
}
function slideSet(mode) {
  const shown = mode && !homeOn() ? 'flex' : 'none';
  if (mode === CTRL.slideMode && slideEl.style.display === shown) return;
  CTRL.slideMode = mode;
  $('cc-label').textContent = mode === 'door' ? '🚪 स्लाइड करके दरवाज़ा खोलें' : mode === 'ignition' ? '🔑 स्लाइड करके चाबी घुमाएँ' : '';
  slideEl.style.display = shown;
  $('cc-thumb').style.left = '0px'; $('cc-fill').style.width = '0px'; CTRL.slideX = 0;
}

/* ---------- हर फ़्रेम ---------- */
function stepCarControls(dt, iy, nearCar) {
  if (!car || !carModel) return;
  ensureDoor(); ensureUI(); carSoundInit();
  CTRL.door += clamp(CTRL.doorTarget - CTRL.door, -dt * 1.8, dt * 1.8);
  if (CTRL.pivot) CTRL.pivot.rotation.y = CTRL.door * 1.05;
  patrolStep(CTRL.door, car.spin);
  if (CTRL.seq) updateSeq(dt);
  CTRL.shiftT = Math.max(0, CTRL.shiftT - dt);
  if (CTRL.cranking > 0) {
    CTRL.cranking -= dt;
    if (CTRL.cranking <= 0) finishCranking();
  }
  const thrIn = Math.abs(iy) > .12 ? Math.max(0, -iy) : 0;
  carSound(dt, thrIn);
  const free = !CTRL.seq && !open() && !rallyShow;
  slideSet(!free ? null : S.inCar ? (!CTRL.engine && CTRL.cranking <= 0 ? 'ignition' : null) : nearCar ? 'door' : null);
  if (gateEl) { const show = S.inCar && !homeOn() ? 'block' : 'none'; gateEl.style.display = show; pedalEl.style.display = show; syncGate(); }
}
function carHud() {
  const kmh = Math.round(carSpeed() * 3.6);
  const eng = CTRL.engine ? gearName() + ' · ' + Math.round(CTRL.rpm) + ' rpm' : CTRL.cranking > 0 ? 'चाबी घूम रही है…' : 'इंजन बंद';
  return eng + ' · ' + kmh + ' km/h';
}

addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'z') shiftGear(1);
  if (k === 'x') shiftGear(-1);
  if (k === 'k') { if (CTRL.slideMode === 'ignition') startEngine(); }
});
