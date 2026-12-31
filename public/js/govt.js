'use strict';
/* सरकारी काम (सरकार बनने के बाद): सड़क, अस्पताल, स्कूल, थाना, सेना, जेल, इमारत;
   भर्ती परीक्षा और मेरिट/सिफ़ारिश से चयन; हर दिन अपराध, गिरफ़्तारी, जेल और रिहाई */

const GV_PROJ = {
  road: { name: 'नई सड़क', cost: 40, days: 3, color: 0x6b7280, h: 1 },
  hospital: { name: 'सरकारी अस्पताल', cost: 120, days: 5, color: 0xf1f5f9, h: 26 },
  school: { name: 'प्राथमिक स्कूल', cost: 60, days: 4, color: 0xd97706, h: 12 },
  hsschool: { name: 'हाई स्कूल', cost: 80, days: 4, color: 0xb45309, h: 16 },
  police: { name: 'पुलिस थाना', cost: 70, days: 3, color: 0x1e3a8a, h: 12 },
  army: { name: 'सेना छावनी', cost: 150, days: 6, color: 0x4d5d3a, h: 9 },
  jail: { name: 'जेल', cost: 90, days: 4, color: 0x57534e, h: 10 },
  building: { name: 'सरकारी इमारत', cost: 110, days: 4, color: 0xd6d3c9, h: 30 }
};
const GV_POSTS = ['पुलिस कांस्टेबल', 'शिक्षक', 'नर्स', 'क्लर्क', 'इंजीनियर'];
const GV_CRIMES = ['चेन-स्नैचिंग', 'दुकान में चोरी', 'मोबाइल लूट', 'ज़मीन विवाद में मारपीट'];
const GV_JAILED = []; /* जेल में बंद लोग (रनटाइम): OUT से हटाए गए */

const gvS = () => (S.gv = S.gv || { work: [], done: [], exams: [], hired: [], crime: {}, jail: [], scandal: 0, pid: 0 });
const gvHas = (i, k) => gvS().done.some(d => d.city === i && d.k === k);
const gvJailCap = () => 2 + 3 * gvS().done.filter(d => d.k === 'jail').length;
const gvTr = v => '₹' + v + ' करोड़';

function govtMenu() {
  if (S.phase !== 'pm') return say('सरकार बनने के बाद ही सरकारी काम शुरू हो सकते हैं।');
  const g = gvS();
  panel('🏛️ सरकारी काम', 'ख़ज़ाना: ' + gvTr(Math.round(S.treasury)) + ' · चल रहे काम: ' + g.work.length + ' · जेल: ' + g.jail.length + '/' + gvJailCap(), [
    ['🏗️ निर्माण शुरू करें (सड़क, अस्पताल, स्कूल, थाना, जेल…)', govtBuild],
    ['📝 भर्ती परीक्षा करवाएँ', govtExam],
    ['📋 परीक्षा परिणाम और चयन', govtExamResults],
    ['👮 पुलिस, अपराध और जेल', govtPolice],
    ['🔎 चल रहे काम देखें', govtWork]
  ]);
}
function govtCityList(title, onPick) {
  panel(title, 'शहर चुनें। समर्थन जितना ऊँचा, जनता उतनी साथ।',
    CITIES.map((c, i) => [c.name + ' · समर्थन ' + Math.round(S.sup[i]) + '%', () => onPick(i)]).concat([['⬅️ वापस', govtMenu]]));
}

/* ---- निर्माण ---- */
function govtBuild() {
  panel('🏗️ कौन सा निर्माण?', 'हर काम का ख़र्च और समय अलग है। काम पूरा होने पर उस शहर में समर्थन बढ़ता है।',
    Object.entries(GV_PROJ).map(([k, p]) => [p.name + ' · ' + gvTr(p.cost) + ' · ' + p.days + ' दिन', () => govtCityList('कहाँ बनाएँ?', i => govtStart(k, i))])
      .concat([['⬅️ वापस', govtMenu]]));
}
function govtStart(k, i) {
  const P = GV_PROJ[k], g = gvS();
  if (S.treasury < P.cost) return say('ख़ज़ाने में ' + gvTr(P.cost) + ' नहीं हैं।');
  S.treasury -= P.cost;
  g.work.push({ id: ++g.pid, k, city: i, left: P.days });
  say(CITIES[i].name + ': ' + P.name + ' का काम शुरू हुआ।');
  close();
}
function govtWork() {
  const g = gvS();
  const rows = g.work.map(w => PROJ_NAME(w) + ' · ' + CITIES[w.city].name + ' · ' + w.left + ' दिन बाकी');
  panel('🔎 चल रहे काम', (rows.join('<br>') || 'अभी कोई काम नहीं।') + '<br><br><small>भर्ती से चुने गए: ' + g.hired.length + ' · घोटाले: ' + g.scandal + '</small>', [['⬅️ वापस', govtMenu]]);
}
const PROJ_NAME = w => GV_PROJ[w.k].name;

/* ---- भर्ती परीक्षा ---- */
function govtExam() {
  panel('📝 भर्ती परीक्षा', 'पद चुनें। परीक्षा का शुल्क ₹5 करोड़ है और परिणाम 3 दिन में आता है।',
    GV_POSTS.map(p => [p, () => govtCityList('परीक्षा कहाँ?', i => govtStartExam(p, i))]).concat([['⬅️ वापस', govtMenu]]));
}
function govtStartExam(post, i) {
  const g = gvS();
  if (S.treasury < 5) return say('परीक्षा का ख़र्च ₹5 करोड़ है।');
  S.treasury -= 5;
  const applicants = Array.from({ length: 40 }, (_, k) => ({
    n: FIRST[Math.floor(hash(S.day * 97 + k, i + 3) * FIRST.length)] + ' ' + (k + 1),
    score: Math.round(hash(S.day * 31 + k, i + 7) * 100)
  }));
  g.exams.push({ id: ++g.pid, post, city: i, ends: S.day + 3, done: false, applicants, seats: 3 });
  say(CITIES[i].name + ': ' + post + ' की परीक्षा होगी, 3 दिन में परिणाम।');
  close();
}
function govtExamResults() {
  const g = gvS(), open = g.exams.filter(e => !e.done);
  const btns = open.map(e => [(S.day >= e.ends ? '✅ ' : '⏳ ' + (e.ends - S.day) + ' दिन बाकी · ') + e.post + ' · ' + CITIES[e.city].name, () => govtCompare(e), S.day < e.ends]);
  panel('📋 परिणाम और चयन', open.length ? 'परिणाम आने पर चयन करें।' : 'कोई परीक्षा चल नहीं रही।', btns.concat([['⬅️ वापस', govtMenu]]));
}
function govtCompare(ex) {
  const top = ex.applicants.slice().sort((a, b) => b.score - a.score).slice(0, 10);
  panel('परिणाम · ' + ex.post + ' · ' + CITIES[ex.city].name, top.map((a, r) => (r + 1) + '. ' + a.n + ' — अंक ' + a.score).join('<br>') + '<br><br><small>चयन ' + ex.seats + ' लोगों का होगा।</small>', [
    ['⚖️ मेरिट से चयन (सबसे ज़्यादा अंक)', () => govtAppoint(ex, top.slice(0, ex.seats), 'merit')],
    ['🤝 सिफ़ारिश से चयन (जोखिम: घोटाला)', () => govtAppoint(ex, ex.applicants.slice(0, ex.seats), 'favour')]
  ]);
}
function govtAppoint(ex, picks, how) {
  const g = gvS(); ex.done = true;
  picks.forEach(p => g.hired.push({ n: p.n, post: ex.post, city: ex.city, how }));
  if (how === 'merit') { boost(ex.city, 2.5); S.approval = clamp(S.approval + 1, 0, 100); say('मेरिट से ' + picks.length + ' लोग चुने गए। जनता ने सराहा।'); }
  else {
    boost(ex.city, 1);
    if (Math.random() < .5) { g.scandal++; S.approval = clamp(S.approval - 6, 0, 100); say('सिफ़ारिश का मामला उजागर! सरकार की साख गिरी।'); }
    else { S.approval = clamp(S.approval - 2, 0, 100); say('चयन हुआ, पर लोग सवाल उठा रहे हैं।'); }
  }
  close();
}

/* ---- पुलिस, अपराध, जेल ---- */
function govtPolice() {
  const g = gvS(), rows = [];
  Object.keys(g.crime).forEach(k => {
    const ci = +k, c = g.crime[k];
    if (!c.sus) return;
    const npc = OUT.find(n => n.id === c.sus.id && n.city === ci);
    if (npc) rows.push(['🚔 ' + c.sus.name + ' को गिरफ़्तार करें · ' + CITIES[ci].name + ' (' + c.text + ')', () => govtArrest(ci), !gvHas(ci, 'police') || g.jail.length >= gvJailCap()]);
  });
  g.jail.forEach(j => rows.push(['🔓 ' + j.name + ' की रिहाई · ' + CITIES[j.city].name, () => govtReleaseMenu(j)]));
  rows.push(['⬅️ वापस', govtMenu]);
  panel('👮 पुलिस और जेल', 'गिरफ़्तारी के लिए शहर में थाना ज़रूरी है। जेल की क्षमता: ' + gvJailCap() + ' · अभी बंद: ' + g.jail.length + '<br><small>अपराध हर दिन किसी शहर में हो सकता है।</small>', rows);
}
function govtArrest(ci) {
  const g = gvS(), c = g.crime[ci];
  const npc = c && OUT.find(n => n.id === c.sus.id && n.city === ci);
  if (!npc) return say('वह व्यक्ति अब वहाँ नहीं है।');
  if (g.jail.length >= gvJailCap()) return say('जेल भरी है। नई जेल बनवाएँ।');
  OUT.splice(OUT.indexOf(npc), 1); npc.m.g.visible = false; GV_JAILED.push(npc);
  g.jail.push({ city: ci, id: npc.id, name: npc.first, until: S.day + 3 });
  delete g.crime[ci];
  say(npc.first + ' गिरफ़्तार हुए। 3 दिन बाद सज़ा पूरी होगी।');
  close();
}
function govtReleaseMenu(j) {
  const rows = [['⚖️ जमानत (₹20 लाख, 70% सफलता)', () => govtTryRelease(j, 'bail'), S.cash < .2]];
  if (gvHas(j.city, 'hospital')) rows.push(['🏥 अस्पताल की रिपोर्ट से रिहाई (50%)', () => govtTryRelease(j, 'hospital')]);
  rows.push(['⏳ सज़ा पूरी होने तक इंतज़ार', () => say(j.name + ' की सज़ा चल रही है।')]);
  rows.push(['⬅️ वापस', govtPolice]);
  panel('रिहाई · ' + j.name, 'रिहाई के लिए तरीका चुनें।', rows);
}
function govtTryRelease(j, how) {
  if (how === 'bail') {
    S.cash -= .2;
    if (Math.random() < .7) return govtRelease(j);
    return say('जमानत अर्ज़ी ख़ारिज हुई। ₹20 लाख गए।');
  }
  if (Math.random() < .5) return govtRelease(j);
  say('अस्पताल की रिपोर्ट नहीं मानी गई।');
}
function govtReleaseCore(j) {
  const g = gvS(); g.jail = g.jail.filter(x => x !== j);
  const k = GV_JAILED.findIndex(n => n.id === j.id && n.city === j.city);
  if (k >= 0) { const n = GV_JAILED.splice(k, 1)[0]; n.m.g.visible = true; OUT.push(n); }
}
function govtRelease(j) { govtReleaseCore(j); say(j.name + ' रिहा हुए।'); close(); }

/* ---- हर दिन: काम पूरे, परिणाम तैयार, अपराध, सज़ा पूरी ---- */
function govtDay() {
  const g = gvS();
  g.work = g.work.filter(w => { w.left -= 1; if (w.left > 0) return true; govtFinish(w); return false; });
  g.exams.forEach(e => { if (!e.done && !e.ready && S.day >= e.ends) { e.ready = true; say(e.post + ' की परीक्षा का परिणाम तैयार है।'); } });
  CITIES.forEach((c, i) => {
    if (i === 6) return;
    if (g.crime[i] && S.day - g.crime[i].day > 3) delete g.crime[i];
    if (g.crime[i]) return;
    const p = Math.max(.02, .12 - (gvHas(i, 'police') ? .05 : 0) - (gvHas(i, 'army') ? .02 : 0));
    if (Math.random() < p) {
      const n = OUT.find(n => n.city === i);
      const text = GV_CRIMES[Math.floor(Math.random() * GV_CRIMES.length)];
      g.crime[i] = { day: S.day, text, sus: n ? { id: n.id, name: n.first } : null };
      boost(i, -1);
      say(c.name + ' में ' + text + ' की वारदात। पुलिस को सूचना दें।');
    }
  });
  g.jail.filter(j => S.day >= j.until).forEach(j => { govtReleaseCore(j); say(j.name + ' की सज़ा पूरी हुई और वे रिहा हुए।'); });
}
function govtFinish(w) {
  const g = gvS(), P = GV_PROJ[w.k], c = CITIES[w.city];
  const angle = hash(w.id, w.city) * Math.PI * 2, r = c.r + 30 + hash(w.id, 7) * 25;
  const e = { id: w.id, k: w.k, city: w.city, x: c.x + Math.cos(angle) * r, z: c.z + Math.sin(angle) * r };
  g.done.push(e); govtPlace(e);
  boost(w.city, w.k === 'road' ? 1.5 : 4);
  say(c.name + ': ' + P.name + ' बन गया।');
}
/* बने हुए काम को नक्शे और दुनिया में दिखाएँ */
function govtPlace(e) {
  const P = GV_PROJ[e.k], W = e.k === 'road' ? 14 : 16;
  const m = new THREE.Mesh(new THREE.BoxGeometry(W, P.h, W), std(P.color));
  m.position.set(e.x, P.h / 2, e.z); scene.add(m);
  if (P.h > 1) { const t = label(P.name, '#ffe08a', 3.2); t.position.set(e.x, P.h + 5, e.z); scene.add(t); }
  addPlace('proj', P.name, e.x, e.z, P.color, e.city);
  PLACES[PLACES.length - 1].info = CITIES[e.city].name + ' में ' + P.name + ' · सरकारी काम।';
}
/* सेव से लोड होने पर बने काम और जेल में बंद लोग फिर से लगाएँ */
function govtRestore() {
  const g = gvS();
  g.done.forEach(govtPlace);
  g.jail.forEach(j => { const k = OUT.findIndex(n => n.id === j.id && n.city === j.city); if (k >= 0) { const n = OUT.splice(k, 1)[0]; n.m.g.visible = false; GV_JAILED.push(n); } });
}
