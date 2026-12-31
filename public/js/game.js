'use strict';
/* एक बार: पुरानी सेव की हुई प्रगति मिटाएँ, ताकि खेल नए सिरे से (0 से) शुरू हो */
try { if (!localStorage.getItem('jn_reset_v6')) { ['janneta1', 'janneta2'].forEach(k => localStorage.removeItem(k)); localStorage.setItem('jn_reset_v6', '1'); } } catch (e) {}
/* खेल: चुनाव, सरकार, कैमरा, कंट्रोल, स्क्रीन */
const $ = id => document.getElementById(id);
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('load').textContent = 'यह डिवाइस या ब्राउज़र 3D (WebGL) नहीं चला पा रहा।'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .4, 2400);
function resize() { renderer.setSize(innerWidth, innerHeight); if (GFX.grade) { const pr = renderer.getPixelRatio(); GFX.grade.uniforms.px.value.set(1.5 / (innerWidth * pr), 1.5 / (innerHeight * pr)); } if (GFX.composer) { GFX.composer.setPixelRatio(renderer.getPixelRatio()); GFX.composer.setSize(innerWidth, innerHeight); } camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const KEY = 'janneta2';
const RIVALS = [{ n: 'नीला मोर्चा', c: '#3b82f6' }, { n: 'हरा दल', c: '#22c55e' }, { n: 'बैंगनी संघ', c: '#a855f7' }];
const STAFF = [
  ['मीरा · चुनाव प्रबंधक', 5, 'हर रैली का असर 35% ज़्यादा'],
  ['अर्जुन · सोशल मीडिया', 4, 'प्रचार के दिनों में रोज़ समर्थन बढ़ता है'],
  ['फ़रीदा · अर्थशास्त्री', 6, 'सरकार में टैक्स आमदनी 25% ज़्यादा'],
  ['हरप्रीत · ज़मीनी कार्यकर्ता', 2, 'घर-घर जनसंपर्क का असर दोगुना'],
  ['थॉमस · वकील', 3, 'आचार संहिता की शिकायतों से बचाव']
];
const COSTS = [800, 1200, 1000, 700, 900, 600]; /* करोड़ */
const DEPOSIT = 543 * .25; /* लाख: ₹25,000 प्रति उम्मीदवार */

const fresh = () => ({
  v: 2, ver: 3, quality: 'high', sights: {}, day: 1, hr: 9, cash: .5, en: 100, party: '', team: [], npc: {}, members: [], off: {}, sup: CITIES.map(() => 3),
  riv: CITIES.map((c, i) => [26 + hash(i, 1) * 14, 18 + hash(i, 2) * 14, 10 + hash(i, 3) * 10]),
  phase: 'build', voteDay: 0, donated: {}, allies: [], seats: 0, treasury: 0, tax: 1, approval: 50, termEnd: 0,
  built: CITIES.map(() => []), pos: null, car: null, inCar: false, turbo: false, wp: null, seen: false,
  news: 'आपका सफ़र जयपुर से शुरू होता है।'
});
let S = fresh(), player, car, carModel, hero, beam, time = 0, ready = false;

function fmt(l) {
  if (l >= 100) return '₹' + (l / 100).toFixed(2) + ' करोड़';
  if (l >= 1) return '₹' + l.toFixed(1) + ' लाख';
  return '₹' + Math.round(l * 100000).toLocaleString('en-IN');
}
const has = i => S.team.includes(i);
const avg = () => S.sup.reduce((a, s, i) => a + s * CITIES[i].seats, 0) / 543;
const wet = () => hash(S.day, 9) < .22;
const silence = () => S.phase === 'campaign' && S.day >= S.voteDay - 2;
function say(t) { S.news = t; const el = $('toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => el.style.opacity = 0, 4200); }
function save() {
  if (!ready) return;
  S.pos = [player.x, player.z]; S.car = [car.x, car.z, car.h]; S.yaw = CAM.yaw;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}

/* ---------- पैनल ---------- */
function panel(title, html, buttons, noClose) {
  const p = $('panel'); p.innerHTML = '<h3></h3><div></div>';
  p.firstChild.textContent = title; p.children[1].innerHTML = html || '';
  for (const b of buttons || []) {
    const el = document.createElement('button'); el.textContent = b[0]; el.disabled = !!b[2]; if (b[3]) el.className = b[3];
    el.onclick = () => { b[1](); save(); }; p.append(el);
  }
  if (!noClose) { const c = document.createElement('button'); c.textContent = '✖ बंद करें'; c.className = 'sec'; c.onclick = close; p.append(c); }
  p.style.display = 'block';
}
const close = () => { $('panel').style.display = 'none'; };
const open = () => $('panel').style.display === 'block';

/* ---------- समय ---------- */
let pending = null;
function newDay(rested) {
  S.day++; S.hr = 6; S.donated = {}; S.en = rested ? 100 : Math.max(40, S.en); memberDay();
  if (S.phase === 'campaign') {
    const i = Math.floor(Math.random() * CITIES.length), r = Math.floor(Math.random() * 3);
    S.riv[i][r] = Math.min(48, S.riv[i][r] + 2.5);
    S.sup = S.sup.map(v => clamp(v + (has(1) ? .9 : -.3), 1, 70));
    say(RIVALS[r].n + ' ने ' + CITIES[i].name + ' में बड़ी रैली की।');
    if (Math.random() < .12 && !has(4)) { S.cash = Math.max(0, S.cash - 3); say('आचार संहिता की शिकायत पर जवाब देने में ₹3 लाख खर्च हुए। वकील रखने से बचाव होगा।'); }
    if (S.day === S.voteDay - 2) say('प्रचार थम गया (मतदान से 48 घंटे पहले)। अब रैली और विज्ञापन बंद, सिर्फ़ घर-घर संपर्क।');
    if (S.day >= S.voteDay) { S.phase = 'count'; say('मतगणना का दिन! ऊपर "नतीजे देखें" दबाएँ।'); }
  } else if (S.phase === 'pm') governDay();
}
function addHours(h) { S.hr += h; if (S.hr >= 24) newDay(false); }
function spend(h, e, money) {
  if (S.en < e) { say('आप थक गए हैं। ढाबे पर खाइए या सो जाइए।'); return false; }
  if (money && S.cash < money) { say('पैसे कम हैं: ' + fmt(money) + ' चाहिए।'); return false; }
  S.en -= e; if (money) S.cash -= money; addHours(h); return true;
}
function boost(i, n) { S.sup[i] = clamp(S.sup[i] + n * (n > 0 ? Math.max(.15, 1 - S.sup[i] / 75) : 1), 1, 70); }

/* ---------- जगहों के काम ---------- */
let rallyShow = null;
function rally(i, topic) {
  if (!spend(4, 28, 5)) return;
  const match = topic === CITIES[i].issue, before = S.sup[i];
  boost(i, (match ? 8 : 3) * (has(0) ? 1.35 : 1));
  CITIES.forEach((c, j) => { if (j !== i) boost(j, .4); });
  close(); setCrowd(i, S.sup[i]); cheer();
  rallyShow = { t: 6, city: i, text: (match ? 'जनता गूँज उठी! ' : 'भीड़ को यह मुद्दा कम जँचा। ') + CITIES[i].zone + ' में समर्थन ' + before.toFixed(0) + '% → ' + S.sup[i].toFixed(0) + '%' };
  say('“' + ISSUES[topic] + '” पर आपका भाषण शुरू…');
}
function sleepNow(cost) { if (cost && S.cash < cost) return say('विश्राम गृह का किराया ' + fmt(cost) + ' है।'); S.cash -= cost; newDay(true); close(); if (!pending) say('दिन ' + S.day + ': सुप्रभात!'); }

function openPlace(p) {
  if (p.talk) return talk(p);
  if (p.exit) return leaveInterior();
  if (!p.npc) p.npc = placeNpc(p);
  talk(p.npc);
}
function placeActions(p) {
  const i = p.city, c = CITIES[i], again = () => placeActions(p);
  const act = f => () => { if (f() !== false && open()) again(); hud(); };
  if (p.key === 'home') panel('आपका घर', 'आराम करें, परिवार के साथ समय बिताएँ।', [
    ['😴 सो जाएँ (अगला दिन)', () => { sleepNow(0); hud(); }],
    ['👨‍👩‍👧 परिवार के साथ 2 घंटे (+30 ऊर्जा)', act(() => { addHours(2); S.en = Math.min(100, S.en + 30); })],
    ['🗑️ नया खेल शुरू करें', () => panel('पक्का?', 'सारी प्रगति मिट जाएगी।', [['हाँ, नया खेल', () => { S = fresh(); try { localStorage.removeItem(KEY); } catch (e) {} ready = false; location.reload(); }]])]]);
  else if (p.key === 'rest') panel('विश्राम गृह · ' + c.name, '', [['😴 रात रुकें (₹1,000)', () => { sleepNow(.01); hud(); }]]);
  else if (p.key === 'dhaba') panel('ढाबा', 'ऊर्जा: ' + Math.round(S.en), [
    ['🍛 थाली ₹200 (+45 ऊर्जा)', act(() => { if (S.cash < .002) return say('पैसे कम हैं।'); S.cash -= .002; S.en = Math.min(100, S.en + 45); addHours(.5); })],
    ['☕ चाय ₹20 (+8 ऊर्जा)', act(() => { if (S.cash < .0002) return say('पैसे कम हैं।'); S.cash -= .0002; S.en = Math.min(100, S.en + 8); })]]);
  else if (p.key === 'job') panel(p.name, 'ईमानदारी की कमाई। फ़ंड: ' + fmt(S.cash), [
    ['💼 6 घंटे काम करें (+' + fmt(i === 5 ? .4 : .25) + ')', act(() => { if (spend(6, 35)) { S.cash += i === 5 ? .4 : .25; say('वेतन मिल गया।'); } })]]);
  else if (p.key === 'mine') panel('खदान', 'कड़ी मेहनत, ज़्यादा कमाई।', [
    ['⛏️ 8 घंटे खनन करें (+₹60,000)', act(() => { if (spend(8, 60)) { S.cash += .6; say('खदान से ₹60,000 कमाए।'); } })]]);
  else if (p.key === 'showroom') panel('गाड़ी शोरूम', 'अपनी पसंद की ज़िंदगी जिएँ।', [
    [S.turbo ? '✅ तेज़ इंजन लगा है' : '🏎️ तेज़ इंजन (₹8 लाख): रफ़्तार 200+ km/h', act(() => { if (S.cash < 8) return say('₹8 लाख चाहिए।'); S.cash -= 8; S.turbo = true; }), S.turbo],
    ['🎨 गाड़ी का रंग बदलें (₹5,000)', act(() => { if (S.cash < .05) return say('पैसे कम हैं।'); S.cash -= .05; carModel.paint.color.setHSL(Math.random(), .75, .5).convertSRGBToLinear(); })]]);
  else if (p.key === 'basti') {
    const d = S.donated['b' + i];
    panel('बस्ती · ' + c.name, c.zone + ': ' + c.seats + ' सीटें<br>मुख्य समस्या: <b>' + ISSUES[c.issue] + '</b><br>आपका समर्थन: <b>' + S.sup[i].toFixed(0) + '%</b>', [
      ['🚶 घर-घर जनसंपर्क (2 घंटे)', act(() => { if (spend(2, 20)) { boost(i, has(3) ? 3.6 : 1.8); say('लोगों ने आपको सुना। समर्थन ' + S.sup[i].toFixed(0) + '%'); } }), !S.party],
      [d ? '✅ आज का चंदा मिल चुका' : '🤝 छोटा चंदा जुटाएँ (रसीद के साथ)', act(() => { if (spend(3, 18)) { const got = 10 + S.sup[i] * 2.5; S.cash += got; S.donated['b' + i] = 1; say(fmt(got) + ' चंदा मिला।'); } }), !S.party || d]]);
  }
  else if (p.key === 'rally') {
    const why = !S.party ? 'पहले निर्वाचन आयोग (दिल्ली) में पार्टी का पंजीकरण कराएँ।' : silence() ? 'प्रचार थम चुका है (48 घंटे की मौन अवधि)।' : S.phase === 'count' ? 'मतदान हो चुका है।' : '';
    panel('रैली मैदान · ' + c.name, why || 'खर्च ₹5 लाख, 4 घंटे। भाषण का मुद्दा चुनें।<br>यहाँ की समस्या: <b>' + ISSUES[c.issue] + '</b> · समर्थन ' + S.sup[i].toFixed(0) + '%',
      why ? [] : ISSUES.map((t, k) => ['🎤 भाषण: ' + t, () => { rally(i, k); hud(); }]));
  }
  else if (p.key === 'party') {
    panel('पार्टी मुख्यालय', S.party ? '<b></b> · फ़ंड ' + fmt(S.cash) : 'पहले निर्वाचन आयोग में पार्टी का पंजीकरण कराएँ।', !S.party ? [] : [
      ...STAFF.map((s, k) => [has(k) ? '✅ ' + s[0] : '➕ ' + s[0] + ' (₹' + s[1] + ' लाख): ' + s[2], act(() => { if (S.cash < s[1]) return say('पैसे कम हैं।'); S.cash -= s[1]; S.team.push(k); say(s[0] + ' आपकी टीम में!'); }), has(k)]),
      ['📺 देशभर में TV और मीडिया प्रचार (₹25 लाख)', act(() => { if (spend(1, 5, 25)) { for (let j = 0; j < CITIES.length; j++) boost(j, 3); say('पूरे देश में आपका विज्ञापन चला।'); } }), silence() || S.phase === 'count']]);
    if (S.party) $('panel').querySelector('b').textContent = S.party;
  }
  else if (p.key === 'sight') panel(p.name, p.info, [[S.sights[p.name] ? '✅ घूम चुके' : '📸 घूमें और लोगों से मिलें (1 घंटा)', act(() => { addHours(1); S.sights[p.name] = 1; if (S.party) boost(6, 1.5); say('यादगार सैर!' + (S.party ? ' राजस्थान में समर्थन बढ़ा।' : '')); }), !!S.sights[p.name]]]);
  else if (p.key === 'ec') openEC(p);
  else if (p.key === 'sansad') openSansad();
  else if (p.key === 'proj') panel(p.name, p.info, []);
}

function openEC(p) {
  if (!S.party) {
    panel('निर्वाचन आयोग', 'राजनीतिक दल का पंजीकरण। शुल्क ₹10,000।<br>पार्टी का नाम लिखें:<br><input id="pname" maxlength="24" value="मेरी जनता पार्टी">', [
      ['📝 पंजीकरण कराएँ', () => { if (S.cash < .1) return say('₹10,000 चाहिए। पहले नौकरी करें।'); S.cash -= .1; S.party = $('pname').value.trim() || 'मेरी जनता पार्टी'; say('पार्टी पंजीकृत! अब जनसंपर्क और चंदे से ताकत बढ़ाएँ।'); updatePosters(S.party, avg()); openEC(p); hud(); }]]);
    return;
  }
  const info = 'लोकसभा: 543 सीटें, बहुमत 272।<br>जमानत ₹25,000 प्रति उम्मीदवार; 543 के लिए ' + fmt(DEPOSIT) + '। किसी इलाके में 1/6 से कम वोट मिले तो वहाँ की जमानत ज़ब्त।<br>प्रति सीट खर्च सीमा: ₹95 लाख (कुछ छोटे राज्यों में ₹75 लाख)।<br><br>';
  if (S.phase === 'build') panel('निर्वाचन आयोग', info + 'आपका फ़ंड: ' + fmt(S.cash), [
    ['🗳️ सभी 543 सीटों पर नामांकन भरें', () => {
      if (S.cash < DEPOSIT) return say(fmt(DEPOSIT) + ' चाहिए। बस्तियों से चंदा जुटाएँ।');
      S.cash -= DEPOSIT; S.phase = 'campaign'; S.voteDay = S.day + 14; say('चुनाव घोषित! आचार संहिता लागू। 14 दिन बाद नतीजे।'); close(); hud();
    }]]);
  else if (S.phase === 'campaign') panel('निर्वाचन आयोग', info + 'मतदान: दिन ' + S.voteDay + '<br><br>' + surveyHTML());
  else if (S.phase === 'count') panel('निर्वाचन आयोग', 'EVM और VVPAT की गिनती के लिए सब तैयार है।', [['📊 नतीजे देखें', countVotes]]);
  else panel('निर्वाचन आयोग', info + 'अभी आपकी सरकार है। अगला चुनाव दिन ' + S.termEnd + ' के बाद।');
}
const surveyHTML = () => '<b>सर्वे (आपका समर्थन)</b><br>' + CITIES.map((c, i) => c.zone + ' (' + c.seats + '): ' + S.sup[i].toFixed(0) + '%').join('<br>');

/* ---------- मतगणना ---------- */
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || .5)) * Math.cos(6.283 * Math.random());
let counting = null;
function countVotes() {
  const seats = [];
  CITIES.forEach((c, i) => {
    const rest = 94 - S.sup[i], sum = S.riv[i].reduce((a, b) => a + b);
    const share = [S.sup[i], ...S.riv[i].map(v => v / sum * rest)];
    for (let k = 0; k < c.seats; k++) {
      const v = share.map(s => s + gauss() * 7);
      seats.push(v.indexOf(Math.max(...v)));
    }
  });
  seats.sort(() => Math.random() - .5);
  let refund = 0; CITIES.forEach((c, i) => { if (S.sup[i] >= 16.67) refund += c.seats * .25; });
  S.cash += refund;
  const final = [0, 0, 0, 0]; seats.forEach(w => final[w]++);
  S.seats = final[0]; S.result = final; S.phase = 'result';
  counting = { seats, i: 0, tally: [0, 0, 0, 0], refund }; save();
  panel('मतगणना जारी…', '<div id="bars"></div>', [], true);
}
function bars(t, done) {
  const names = [S.party, ...RIVALS.map(r => r.n)], cols = ['#f97316', ...RIVALS.map(r => r.c)];
  return 'गिने गए: ' + done + ' / 543 · बहुमत 272' + t.map((n, i) => '<div class="bn"><span></span><b>' + n + '</b></div><div class="bar"><i style="width:' + n / 543 * 100 + '%;background:' + cols[i] + '"></i><u></u></div>').join('');
}
function fillNames() { const names = [S.party, ...RIVALS.map(r => r.n)]; $('panel').querySelectorAll('.bn span').forEach((e, i) => e.textContent = names[i]); }
function stepCount() {
  const c = counting;
  for (let k = 0; k < 5 && c.i < 543; k++) c.tally[c.seats[c.i++]]++;
  const b = $('bars'); if (b) { b.innerHTML = bars(c.tally, c.i); fillNames(); }
  if (c.i >= 543) { counting = null; showResult(c.refund); }
}
function showResult(refund) {
  const t = S.result, mine = t[0], extra = refund ? '<br>जमानत वापसी: ' + fmt(refund) : '';
  if (mine >= 272) { panel('🎉 पूर्ण बहुमत!', bars(t, 543) + '<br>राष्ट्रपति ने आपको सरकार बनाने का न्योता दिया है।' + extra, [['🤝 प्रधानमंत्री पद की शपथ लें', () => swearIn([])]], true); fillNames(); return; }
  S.allies = [];
  coalition(extra);
}
function coalition(extra) {
  const t = S.result, mine = t[0];
  const willing = [1, 2, 3].filter(i => t[i] < mine);
  const total = mine + S.allies.reduce((a, i) => a + t[i], 0);
  panel(total >= 272 ? 'गठबंधन के पास बहुमत!' : 'त्रिशंकु लोकसभा / हार', bars(t, 543) + '<br>आपके साथ: <b>' + total + '</b> / 272' + (extra || ''), [
    ...willing.map(i => [(S.allies.includes(i) ? '✅ ' : '➕ ') + RIVALS[i-1].n + ' (' + t[i] + ') से गठबंधन · बदले में मंत्री पद', () => { S.allies = S.allies.includes(i) ? S.allies.filter(x => x !== i) : [...S.allies, i]; coalition(extra); }]),
    ['🤝 सरकार बनाएँ और शपथ लें', () => swearIn(S.allies), total < 272],
    ['🪑 विपक्ष में बैठें, अगली तैयारी करें', () => { S.phase = 'build'; S.sup = S.sup.map(v => v * .9 + 1); say('जनता के बीच रहिए। अगली बार ज़रूर।'); close(); hud(); }, false, 'sec']], true);
  fillNames();
}
function swearIn(allies) {
  S.allies = allies; S.phase = 'pm'; S.treasury = 2500; S.approval = 55; S.termEnd = S.day + 30;
  cheer(); close(); hud();
  panel('🇮🇳 शपथ ग्रहण', '“मैं शपथ लेता/लेती हूँ कि संविधान के प्रति सच्ची निष्ठा रखूँगा/रखूँगी…”<br><br>आप भारत के प्रधानमंत्री बन गए हैं। खेल का 30 दिन = 5 साल का कार्यकाल। संसद भवन से विकास योजनाएँ शुरू करें।', []);
}

/* ---------- सरकार ---------- */
function governDay() {
  govtDay();
  const n = S.built.flat().length;
  S.treasury += Math.round((500 * [.7, 1, 1.35][S.tax] + n * 30) * (has(2) ? 1.25 : 1));
  S.approval = clamp(S.approval + [.6, -.5, -1.6][S.tax] - .4, 0, 100);
  S.cash += 1;
  memberGovDay();
  if (S.allies.length && S.approval < 35 && Math.random() < .4) {
    const gone = S.allies.pop();
    const total = S.result[0] + S.allies.reduce((a, i) => a + S.result[i], 0);
    if (total < 272) { endTerm('अविश्वास प्रस्ताव पास! ' + RIVALS[gone-1].n + ' के हटने से सरकार गिर गई।'); return; }
    say(RIVALS[gone-1].n + ' ने समर्थन वापस लिया, पर सरकार बची है।');
  }
  if (S.day >= S.termEnd) { endTerm('कार्यकाल पूरा हुआ। अब जनता के पास दोबारा जाना होगा।'); return; }
  if (Math.random() < .35) pending = EVENTS[Math.floor(Math.random() * EVENTS.length)];
}
function endTerm(msg) {
  S.phase = 'build'; clearGovPosts();
  S.sup = S.sup.map((v, i) => clamp(S.approval * .42 + S.built[i].length * 2 + (S.built[i].includes(CITIES[i].issue) ? 8 : 0), 3, 60));
  say(msg); pending = ['सरकार का कार्यकाल खत्म', msg + ' निर्वाचन आयोग जाकर नामांकन भरें।', []];
}
const eff = (money, appr, msg) => () => { if (money > S.treasury) return say('ख़ज़ाने में पैसा नहीं है।'); S.treasury -= money; S.approval = clamp(S.approval + appr, 0, 100); say(msg); close(); hud(); };
const EVENTS = [
  ['🌊 असम में बाढ़', 'हज़ारों परिवार प्रभावित हैं।', [['राहत दल और सहायता भेजें (₹600 करोड़)', eff(600, 7, 'राहत समय पर पहुँची।')], ['राज्य पर छोड़ दें', eff(0, -9, 'विपक्ष ने सरकार को घेरा।')]]],
  ['☀️ दक्षिण में सूखा', 'किसानों की फ़सल सूख रही है।', [['सिंचाई और मुआवज़ा (₹500 करोड़)', eff(500, 6, 'किसानों को राहत मिली।')], ['अगले बजट तक टालें', eff(0, -8, 'किसान नाराज़ हैं।')]]],
  ['📈 महँगाई बढ़ी', 'रसोई का बजट बिगड़ गया है।', [['राशन पर सब्सिडी (₹700 करोड़)', eff(700, 8, 'घर का खर्च कुछ हल्का हुआ।')], ['बाज़ार को संभलने दें', eff(0, -6, 'लोग परेशान हैं।')]]],
  ['📢 युवाओं का शांतिपूर्ण धरना', 'वे नौकरी की भर्ती माँग रहे हैं।', [['बातचीत करें और भर्ती निकालें (₹400 करोड़)', eff(400, 7, 'धरना खुशी से खत्म हुआ।')], ['कोई जवाब न दें', eff(0, -7, 'नाराज़गी बढ़ी।')]]]
];
function openSansad() {
  if (S.phase !== 'pm') return panel('संसद भवन', 'यहाँ काम करने के लिए पहले चुनाव जीतकर सरकार बनाएँ।');
  panel('संसद भवन · प्रधानमंत्री कार्यालय', 'ख़ज़ाना: <b>₹' + Math.round(S.treasury) + ' करोड़</b><br>जनता की संतुष्टि: <b>' + Math.round(S.approval) + '%</b><br>कार्यकाल: ' + Math.max(0, S.termEnd - S.day) + ' दिन बाकी', [
    ['💰 टैक्स दर: ' + ['कम', 'मध्यम', 'ज़्यादा'][S.tax] + ' (बदलें)', () => { S.tax = (S.tax + 1) % 3; openSansad(); }],
    ...CITIES.map((c, i) => ['🏗️ ' + c.name + ' (' + S.built[i].length + '/6 योजनाएँ)', () => projectsMenu(i)])]);
}
function projectsMenu(i) {
  const need = CITIES[i].issue, order = [need, ...[0, 1, 2, 3, 4, 5].filter(k => k !== need)];
  panel(CITIES[i].name + ' की योजनाएँ', 'ख़ज़ाना ₹' + Math.round(S.treasury) + ' करोड़ · ⭐ = यहाँ की सबसे बड़ी ज़रूरत', [
    ...order.map(k => [(S.built[i].includes(k) ? '✅ ' : '') + ISSUES[k] + (k === need ? ' ⭐' : '') + ' · ₹' + COSTS[k] + ' करोड़', () => {
      if (S.treasury < COSTS[k]) return say('ख़ज़ाने में पैसा कम है। दिन आगे बढ़ाएँ।');
      S.treasury -= COSTS[k]; S.built[i].push(k); S.approval = clamp(S.approval + (k === need ? 6 : 2.5), 0, 100); boost(i, k === need ? 12 : 4);
      buildProject(i, k); say(CITIES[i].name + ' में “' + ISSUES[k] + '” का निर्माण शुरू।'); projectsMenu(i); hud();
    }, S.built[i].includes(k)]),
    ['⬅️ वापस', openSansad, false, 'sec']]);
}

/* ---------- लक्ष्य और रास्ता ---------- */
const place = (key, city) => PLACES.find(p => p.key === key && (city === undefined || p.city === city));
function nearestCity() { let b = 0, d = 1e9; CITIES.forEach((c, i) => { const q = Math.hypot(c.x - player.x, c.z - player.z); if (q < d) { d = q; b = i; } }); return b; }
const closest = key => PLACES.filter(p => p.key === key).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
function goal() {
  if (!S.party) return S.cash < .1 ? ['नौकरी करके ₹10,000 जुटाएँ', closest('job')] : ['निर्वाचन कार्यालय में पार्टी बनाएँ', closest('ec')];
  if (S.phase === 'build') {
    if (S.cash >= DEPOSIT) return ['नामांकन भरें', closest('ec')];
    const i = CITIES.map((c, k) => k).find(k => !S.donated['b' + k]);
    return i === undefined ? ['सो जाएँ, कल फिर चंदा मिलेगा', place('home')] : ['बस्तियों से चंदा: ' + fmt(S.cash) + ' / ' + fmt(DEPOSIT), place('basti', S.donated['b' + nearestCity()] ? i : nearestCity())];
  }
  if (S.phase === 'campaign') {
    const i = S.sup.indexOf(Math.min(...S.sup));
    if (S.cash < 5) return ['रैली के लिए चंदा जुटाएँ', place('basti', nearestCity())];
    return silence() ? ['घर-घर संपर्क करें या सोकर मतदान तक पहुँचें', place('basti', i)] : [CITIES[i].zone + ' में रैली करें (' + S.sup[i].toFixed(0) + '%)', place('rally', i)];
  }
  if (S.phase === 'pm') return ['संसद से विकास योजनाएँ चलाएँ', place('sansad')];
  return ['मतगणना', closest('ec')];
}

/* ---------- नक्शा ---------- */
const MS = 1000, mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = MS;
const M = v => (v - ORG) / 2400 * MS;
(function () {
  const g = mapBase.getContext('2d'); g.fillStyle = '#1d5a80'; g.fillRect(0, 0, MS, MS);
  g.beginPath(); LAND.forEach(([x, z]) => g.lineTo(M(x), M(z))); g.closePath(); g.fillStyle = '#5f8f45'; g.fill(); g.strokeStyle = '#e8d9a8'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#e8eef5'; for (let x = -400; x < 80; x += 45) { g.beginPath(); g.moveTo(M(x - 30), M(-880)); g.lineTo(M(x), M(-960)); g.lineTo(M(x + 30), M(-880)); g.fill(); }
  g.fillStyle = '#2f86b5'; g.beginPath(); g.arc(M(LAKE.x), M(LAKE.z), LAKE.r / 2400 * MS, 0, 7); g.fill();
  g.fillStyle = '#b89a66'; g.beginPath(); g.arc(M(HILL.x), M(HILL.z), HILL.r / 2400 * MS, 0, 7); g.fill();
  g.strokeStyle = '#333'; g.lineWidth = 6; ROADS.forEach(r => { g.beginPath(); r.forEach(([x, z]) => g.lineTo(M(x), M(z))); g.stroke(); });
  CITIES.forEach(c => { g.fillStyle = '#c9bfae'; g.beginPath(); g.arc(M(c.x), M(c.z), c.r / 2400 * MS, 0, 7); g.fill(); });
})();
function drawMini() {
  const g = $('mini').getContext('2d'), span = 420 / 2400 * MS;
  g.fillStyle = '#1d5a80'; g.fillRect(0, 0, 220, 220);
  g.drawImage(mapBase, M(player.x) - span / 2, M(player.z) - span / 2, span, span, 0, 0, 220, 220);
  const P = (x, z) => [110 + (x - player.x) * 220 / 420, 110 + (z - player.z) * 220 / 420];
  for (const p of PLACES) { const [x, y] = P(p.x, p.z); if (x < 0 || y < 0 || x > 220 || y > 220) continue; g.fillStyle = '#' + p.color.toString(16).padStart(6, '0'); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  const [cx, cy] = P(car.x, car.z); g.fillStyle = '#e11d48'; g.fillRect(cx - 5, cy - 5, 10, 10);
  const h = S.inCar ? car.h : player.h;
  g.save(); g.translate(110, 110); g.rotate(Math.PI - h); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(0, 4); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function openMap() {
  close(); const wrap = $('map'), cv = $('mapc'); wrap.style.display = 'flex';
  cv.width = cv.height = MS; const g = cv.getContext('2d'); g.drawImage(mapBase, 0, 0);
  g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000';
  const text = (t, x, y, size, col) => { g.font = 'bold ' + size + 'px system-ui'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  CITIES.forEach((c, i) => { text(c.name, M(c.x), M(c.z) - 10, 42, '#fff'); text(c.zone + ' · ' + S.sup[i].toFixed(0) + '%', M(c.x), M(c.z) + 32, 32, '#ffd27a'); });
  text('⛏️', M(MINE.x), M(MINE.z) + 14, 34, '#ddd'); text('🏰', M(HILL.x), M(HILL.z) + 10, 30, '#fff');
  g.fillStyle = '#f00'; g.beginPath(); g.arc(M(player.x), M(player.z), 12, 0, 7); g.fill(); g.stroke();
}
$('mapx').onclick = () => $('map').style.display = 'none';
$('mapc').onclick = e => {
  const r = $('mapc').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2400 + ORG, z = (e.clientY - r.top) / r.height * 2400 + ORG;
  if (!inPoly(x, z)) return;
  $('map').style.display = 'none';
  const i = CITIES.findIndex(c => Math.hypot(c.x - x, c.z - z) < c.r + 40);
  const c = CITIES[i];
  panel(c ? c.name : 'चुनी हुई जगह', '', [
    ['🧭 यहाँ का रास्ता दिखाएँ', () => { S.wp = c ? [c.x, c.z] : [x, z]; close(); }],
    ...(c ? [['✈️ हवाई यात्रा से पहुँचें (₹5,000, 2 घंटे)', () => {
      if (S.cash < .05) return say('टिकट के पैसे नहीं हैं। गाड़ी से जाइए।');
      S.cash -= .05; addHours(2); S.inCar = false; S.wp = null;
      player.x = c.x; player.z = c.z + 14; player.y = 0; player.vx = player.vz = player.vy = 0; CAM.yaw = Math.PI;
      Object.assign(car, newCar(c.x + 7, c.z + 16, Math.PI)); close(); say(c.name + ' पहुँच गए। गाड़ी भी पास खड़ी है।'); hud();
    }]] : [])]);
};

/* ---------- आवाज़ ---------- */
let audio = null, muted = false;
function initAudio() {
  if (audio) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator(), f = ac.createBiquadFilter(), gain = ac.createGain();
    osc.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; gain.gain.value = 0;
    osc.connect(f); f.connect(gain); gain.connect(ac.destination); osc.start();
    const buf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    audio = { ac, osc, gain, buf };
  } catch (e) {}
}
function noiseBurst(freq, vol, dur) {
  if (!audio || muted) return;
  const { ac, buf } = audio, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(.001, ac.currentTime);
  g.gain.linearRampToValueAtTime(vol, ac.currentTime + Math.min(.4, dur / 3)); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + dur);
  s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); s.stop(ac.currentTime + dur);
}
const cheer = () => { noiseBurst(900, .25, 3); noiseBurst(1700, .12, 2.6); };
/* ---------- कंट्रोल ---------- */
const CAM = { yaw: Math.PI, pitch: .3, mode: 0, zoom: 1, idle: 9, shake: 0, dist: 8 };
const keys = {}, joy = { x: 0, y: 0 };
let jumpHeld = false, near = null;
const stick = $('joy'), nub = $('nub');
function moveStick(e) {
  const r = stick.getBoundingClientRect(); let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
  const m = Math.max(1, Math.hypot(x, y) / 48); x /= m; y /= m; joy.x = x / 48; joy.y = y / 48; nub.style.transform = 'translate(' + x + 'px,' + y + 'px)';
}
stick.onpointerdown = e => { initAudio(); stick.setPointerCapture(e.pointerId); moveStick(e); };
stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) moveStick(e); };
stick.onpointerup = stick.onpointercancel = () => { joy.x = joy.y = 0; nub.style.transform = ''; };
const touches = new Map();
$('c').onpointerdown = e => { initAudio(); $('c').setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); };
$('c').onpointermove = e => {
  const old = touches.get(e.pointerId); if (!old) return;
  if (touches.size === 2) {
    const other = [...touches].find(t => t[0] !== e.pointerId)[1];
    const a = Math.hypot(old[0] - other[0], old[1] - other[1]), b = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
    if (b > 0) CAM.zoom = clamp(CAM.zoom * a / b, .55, 2.4);
  } else {
    CAM.yaw -= (e.clientX - old[0]) * .007; CAM.pitch = clamp(CAM.pitch + (e.clientY - old[1]) * .005, -.25, 1.3); CAM.idle = 0;
  }
  touches.set(e.pointerId, [e.clientX, e.clientY]);
};
$('c').onpointerup = $('c').onpointercancel = e => touches.delete(e.pointerId);
addEventListener('wheel', e => { if (e.target === $('c')) CAM.zoom = clamp(CAM.zoom * (e.deltaY > 0 ? 1.1 : .9), .55, 2.4); }, { passive: true });
const interact = () => { if (near && !open() && !rallyShow) { joy.x = joy.y = 0; openPlace(near); } };
function toggleCar(fromKey) {
  if (open() || rallyShow || CTRL.seq) return;
  if (S.inCar) return startExit();
  if (Math.hypot(player.x - car.x, player.z - car.z) < 6) return fromKey ? startEnter() : say('नीचे दरवाज़े की स्लाइड खींचें 🚪');
  const sx = Math.sin(CAM.yaw), cz = Math.cos(CAM.yaw);
  let x = player.x - cz * 3.5, z = player.z + sx * 3.5; if (!walkable(x, z)) { x = player.x; z = player.z; }
  Object.assign(car, newCar(x, z, CAM.yaw)); CTRL.engine = false; CTRL.gear = 0; CTRL.rpm = 0; say('आपका ड्राइवर गाड़ी ले आया।');
}
const camMode = () => { CAM.mode = (CAM.mode + 1) % 4; CAM.zoom = 1; CAM.pitch = [.3, .42, 1.2, .05][CAM.mode]; say('कैमरा: ' + ['पास', 'दूर', 'ऊपर से', 'आँखों से'][CAM.mode]); };
$('act').onclick = interact; $('carb').onclick = () => toggleCar(false); $('camb').onclick = camMode; $('mapb').onclick = openMap;
$('jump').onpointerdown = () => { initAudio(); jumpHeld = true; };
$('jump').onpointerup = $('jump').onpointercancel = $('jump').onpointerleave = () => jumpHeld = false;
$('mute').onclick = () => { initAudio(); muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; };
$('help').onclick = () => help();
const QNAMES = { ultra: 'अल्ट्रा', high: 'अच्छी', low: 'हल्की (तेज़)' };
$('postb').onclick = officePanel;
$('govb').onclick = govtMenu;
$('mpb').onclick = mpMenu;
$('hmp').onclick = mpMenu;
$('mpsb').onclick = mpMenu;
/* असली बैटरी: ब्राउज़र की Battery API से स्तर और चार्ज होना */
if (navigator.getBattery) navigator.getBattery().then(b => {
  const u = () => { $('hbatt').textContent = '🔋 ' + Math.round(b.level * 100) + '%' + (b.charging ? ' ⚡ चार्ज हो रहा है' : ''); };
  u(); b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u);
}).catch(() => {});
$('gfxb').onclick = () => { S.quality = { high: 'ultra', ultra: 'low', low: 'high' }[GFX.q]; setQuality(S.quality); say('ग्राफ़िक्स क्वालिटी: ' + QNAMES[S.quality]); save(); };
$('countb').onclick = () => { if (S.phase === 'count') countVotes(); else if (S.phase === 'result') showResult(0); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || homeOn()) return;
  const k = e.key.toLowerCase(); keys[k] = 1;
  if (k === 'e') interact(); if (k === 'f') toggleCar(true); if (k === 'c') camMode(); if (k === 'm') openMap(); if (k === 'escape') { close(); $('map').style.display = 'none'; }
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0);
function help() {
  panel('कैसे खेलें', '<b>चलना:</b> बायाँ जॉयस्टिक<br><b>कैमरा:</b> स्क्रीन पर उँगली घसीटें, दो उँगलियों से ज़ूम<br><b>गाड़ी:</b> दरवाज़ा और चाबी स्लाइड करके खोलें/चालू करें। दाईं ओर <b>गैस/ब्रेक</b> स्लाइडर और <b>गियर गेट</b> से गियर बदलें (1, 3, 5 ऊपर; 2, 4, R नीचे; बीच में N)।<br><b>नक्शा:</b> ऊपर-दाएँ छोटा नक्शा दबाएँ<br><b>मेन्यू:</b> ☰ से होम पेज, पद, सेटिंग, कैमरा, आवाज़ और ग्राफ़िक्स<br><b>लक्ष्य:</b> समर्थन जुटाएँ → नामांकन → प्रचार → 272+ सीटें → प्रधानमंत्री', [['ठीक है', close]]);
}

/* ---------- हर फ़्रेम ---------- */
const focus = new THREE.Vector3(), camAt = new THREE.Vector3();
function stepPlayer(dt, ix, iy, jump) {
  const run = Math.hypot(ix, iy) > .93 || keys.shift, sp = run ? 10 : 4.6;
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw);
  const tx = (fx * -iy - fz * ix) * sp, tz = (fz * -iy + fx * ix) * sp, k = Math.min(1, (player.ground ? 12 : 2) * dt);
  player.vx += (tx - player.vx) * k; player.vz += (tz - player.vz) * k;
  if (jump && player.ground) player.vy = 8;
  const px = player.x, pz = player.z, pg = groundY(px, pz);
  player.x += player.vx * dt; player.z += player.vz * dt;
  if (!walkable(player.x, player.z) || rampY(player.x, player.z) - player.y > 1) { player.x = px; player.z = pz; }
  eachHit(player.x, player.z, .45, player.y + .2, (nx, nz, pen) => { player.x += nx * pen; player.z += nz * pen; });
  for (const o of [...NPC, car]) {
    const dx = player.x - o.x, dz = player.z - o.z, d = Math.hypot(dx, dz);
    if (d < 1.9 && d > 1e-3 && player.y < groundY(o.x, o.z) + 1.8) { player.x += dx / d * (1.9 - d); player.z += dz / d * (1.9 - d); }
  }
  for (const p of PROPS) {
    const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
    if (d < .45 + p.r && d > 1e-3 && Math.abs(p.y - player.y - .6) < 1.2) { p.vx += dx / d * sp * .35; p.vz += dz / d * sp * .35; p.x += dx / d * (.45 + p.r - d); p.z += dz / d * (.45 + p.r - d); wake(p); }
  }
  const gy = groundY(player.x, player.z);
  player.vy -= 22 * dt; player.y += player.vy * dt;
  if (player.y <= gy || (player.ground && player.vy <= 0 && player.y - gy < .4 && pg - gy < .4)) { player.y = gy; player.vy = 0; player.ground = true; } else player.ground = false;
  const speed = Math.hypot(player.vx, player.vz);
  if (speed > .4) { let d = Math.atan2(player.vx, player.vz) - player.h; d = Math.atan2(Math.sin(d), Math.cos(d)); player.h += d * Math.min(1, 12 * dt); }
  player.phase += speed * dt * 1.7;
  const sw = player.ground ? Math.sin(player.phase) * Math.min(1, speed / 5) * .9 : .5;
  hero.legs[0].rotation.x = sw; hero.legs[1].rotation.x = -sw; hero.arms[0].rotation.x = -sw * .8; hero.arms[1].rotation.x = sw * .8;
}

function updateCamera(dt) {
  const x = S.inCar ? car.x : player.x, y = S.inCar ? car.y : player.y, z = S.inCar ? car.z : player.z;
  CAM.idle += dt;
  if (rallyShow) {
    const p = place('rally', rallyShow.city), a = -.9 + (6 - rallyShow.t) * .3;
    camAt.set(p.x + Math.sin(a) * 30, 16, p.z + 4 + Math.cos(a) * 26); camera.position.lerp(camAt, Math.min(1, 3 * dt)); camera.lookAt(p.x, 3, p.z);
    focus.set(p.x, 0, p.z); return;
  }
  focus.set(x, y, z);
  const speed = S.inCar ? Math.hypot(car.vx, car.vz) : 0;
  if (S.inCar && CAM.idle > 1.4 && CAM.mode !== 2) {
    const reversing = car.vx * Math.sin(car.h) + car.vz * Math.cos(car.h) < -2;
    let d = car.h - CAM.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (!reversing) CAM.yaw += d * Math.min(1, 3.2 * dt);
  }
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw);
  const sx = CAM.shake ? (Math.random() - .5) * CAM.shake : 0, sy = CAM.shake ? (Math.random() - .5) * CAM.shake : 0; CAM.shake *= Math.exp(-7 * dt);
  hero.g.visible = !S.inCar && CAM.mode !== 3;
  if (CAM.mode === 3) {
    camera.position.set(x + sx + (S.inCar ? Math.sin(car.h) * .6 : fx * .2), y + (S.inCar ? 2.15 : 1.95) + sy, z + (S.inCar ? Math.cos(car.h) * .6 : fz * .2));
    camera.lookAt(camera.position.x + fx * 10, camera.position.y - Math.sin(CAM.pitch) * 8, camera.position.z + fz * 10);
  } else {
    const base = [S.inCar ? 10 : 7, S.inCar ? 19 : 16, 70, 0][CAM.mode] * CAM.zoom, p = CAM.pitch, ty = y + (S.inCar ? 2 : 1.7);
    let want = base;
    if (CAM.mode < 2) for (let s = 1; s <= 12; s++) {
      const d = base * s / 12, cx = x - fx * Math.cos(p) * d, cy = ty + Math.sin(p) * d, cz = z - fz * Math.cos(p) * d;
      let hit = false; eachHit(cx, cz, .5, cy, () => hit = true);
      if (hit) { want = Math.max(2.5, base * (s - 1) / 12); break; }
    }
    CAM.dist += (want - CAM.dist) * Math.min(1, (want < CAM.dist ? 20 : 4) * dt);
    const d = CAM.dist, cx = x - fx * Math.cos(p) * d, cz = z - fz * Math.cos(p) * d;
    camera.position.set(cx + sx, Math.max(ty + Math.sin(p) * d, groundY(cx, cz) + .8) + sy, cz);
    camera.lookAt(x, ty, z);
  }
  const fov = 62 + Math.min(16, speed * .35);
  if (Math.abs(camera.fov - fov) > .1) { camera.fov += (fov - camera.fov) * Math.min(1, 4 * dt); camera.updateProjectionMatrix(); }
}

function hud() {
  const hr = Math.floor(S.hr), mn = String(Math.floor((S.hr % 1) * 60)).padStart(2, '0');
  $('hrole').textContent = officeTitle() ? '🏛️ ' + officeTitle() : '🧑 ' + (S.party || 'आम नागरिक');
  $('hwhen').textContent = 'दिन ' + S.day + ' · ' + hr + ':' + mn + (wet() ? ' 🌧️' : '') + (S.phase === 'campaign' ? ' · 🗳️ दिन ' + S.voteDay : '');
  $('hcash').textContent = fmt(S.cash);
  $('hen').style.width = clamp(S.en, 0, 100) + '%';
  $('hsuplbl').textContent = S.phase === 'pm' ? 'संतुष्टि' : 'समर्थन';
  $('hsup').textContent = S.phase === 'pm' ? Math.round(S.approval) + '%' : avg().toFixed(0) + '%';
  $('countb').style.display = (S.phase === 'count' || S.phase === 'result') && !open() ? 'block' : 'none';
}
function guide() {
  const [text, target] = goal();
  const t = S.wp ? { x: S.wp[0], z: S.wp[1] } : target, dx = t.x - player.x, dz = t.z - player.z, d = Math.hypot(dx, dz);
  if (S.wp && d < 25) S.wp = null;
  $('arrow').style.transform = 'rotate(' + (CAM.yaw - Math.atan2(dx, dz)) + 'rad)';
  $('goal').textContent = (S.wp ? 'चुनी जगह' : text) + ' · ' + Math.round(d) + ' मी';
  const x = S.inCar ? car.x : player.x, z = S.inCar ? car.z : player.z, reach = S.inCar ? 8 : 4.5;
  near = nearThing(x, z, reach) || null;
  $('act').disabled = !near; $('act').textContent = near ? near.name + ' ➜' : 'पास कोई जगह नहीं';
  $('carb').textContent = S.inCar ? '🚶 उतरें' : Math.hypot(player.x - car.x, player.z - car.z) < 6 ? '🚪 दरवाज़ा' : '🚗 बुलाएँ';
  $('jump').textContent = S.inCar ? '🛑 हैंडब्रेक' : '⤴️ कूदें';
  $('speed').textContent = S.inCar ? carHud() : '';
}

let last = 0, slow = 0, frames = 0, uiT = 0, saveT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now;
  const dt = clamp(raw, .001, .05); time += dt;
  frames++; if (raw > .045) slow++;
  if (frames >= 200) { /* धीमा हो तो क्वालिटी अपने-आप घटे */
    if (slow > 110 && GFX.q !== 'low') { S.quality = GFX.q === 'ultra' ? 'high' : 'low'; setQuality(S.quality); say('गेम तेज़ रखने के लिए क्वालिटी घटाई गई। ✨ से बदलें।'); }
    frames = slow = 0;
  }
  const busy = open() || $('map').style.display === 'flex' || rallyShow || homeOn();
  if (!busy) addHours(dt / 30);
  const kx = (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0), ky = (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0);
  const ix = busy ? 0 : clamp(joy.x + kx, -1, 1), iy = busy ? 0 : S.inCar ? clamp(-(CTRL.pedal || 0) + ky, -1, 1) : clamp(joy.y + ky, -1, 1);
  const jump = !busy && (jumpHeld || keys[' ']);
  const cp = carPedals(iy);
  const sub = Math.ceil(dt / .017), h = dt / sub;
  for (let s = 0; s < sub; s++) {
    if (S.inCar) {
      driveCar(car, h, cp.thr, Math.abs(ix) > .08 ? ix : 0, jump || busy, wet(), cp.top, NPC);
      player.x = car.x; player.z = car.z; player.y = car.y; player.h = car.h;
    } else {
      stepPlayer(h, ix, iy, jump);
      driveCar(car, h, 0, 0, true, wet(), 45, NPC);
    }
    stepProps(h, car);
  }
  if (car.impact > 4) { CAM.shake = Math.min(1.4, car.impact * .05); noiseBurst(140, Math.min(.5, car.impact * .02), .35); }
  car.impact = 0;
  doorTick(dt);
  mpTick(dt);
  if (car.slip > 5 && Math.random() < dt * 8) noiseBurst(2400, .05, .25);
  hero.g.position.set(player.x, player.y, player.z); hero.g.rotation.y = player.h;
  poseCar(carModel, car, dt);
  carModel.tl.color.setRGB(S.inCar && (iy > .2 || jump) ? 3 : .25, .006, .006);
  const dark = SKYU.night.value > .4;
  beam.intensity = dark && S.inCar ? 2.6 : 0; carModel.glows.forEach(s => s.visible = dark);
  stepTraffic(dt, [S.inCar ? car : player]);
  stepPeople(dt, player.x, player.z, S.inCar ? car : null, time);
  for (const g of STRUCTS) if (g.scale.y < 1) g.scale.y = Math.min(1, g.scale.y + dt / 12);
  if (rallyShow) { rallyShow.t -= dt; if (rallyShow.t <= 0) { say(rallyShow.text); rallyShow = null; setCrowd(-1, 0); hud(); } }
  updateCamera(dt);
  setSky(S.hr, wet(), focus, camera.position, dt); interiorLights();
  stepGrass(focus.x, focus.z); jaipurStep(time, camera.position);
  stepCarControls(dt, iy, !S.inCar && Math.hypot(player.x - car.x, player.z - car.z) < 6);
  if (counting) stepCount();
  if (pending && !open() && !rallyShow) { const e = pending; pending = null; panel(e[0], e[1], e[2]); }
  uiT += dt; if (uiT > .1) { uiT = 0; guide(); drawMini(); hud(); updateOffices(); }
  saveT += dt; if (saveT > 4) { saveT = 0; save(); updatePosters(S.party, avg()); }
  for (const b of BEAMS) b.visible = Math.hypot(b.position.x - camera.position.x, b.position.z - camera.position.z) > 14; /* पास की रोशनी नज़र न रोके */
  renderFrame();
}

/* ---------- शुरुआत ---------- */
/* ---------- होम पेज, ☰ साइड मेन्यू, ऑटो-सेव ---------- */
const homeOn = () => $('home').style.display === 'flex';
function showHome(hasSave) {
  save();
  $('hplay').textContent = hasSave ? '▶️ जारी रखें' : '▶️ नया खेल शुरू करें';
  $('hnew').style.display = '';
  $('home').style.display = 'flex';
}
function playNow() {
  if (!S.seen) { S.seen = true; setTimeout(help, 300); }
  try { const el = document.documentElement; Promise.resolve(el.requestFullscreen && el.requestFullscreen()).catch(() => {}); } catch (e) {}
  try { Promise.resolve(screen.orientation && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {}
  $('home').style.display = 'none';
}
function newGame() { if (!confirm('पक्का? पुरानी सारी प्रगति मिट जाएगी।')) return; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); }
function goHome() { $('side').classList.remove('open'); close(); showHome(true); }
$('settb').onclick = () => { $('side').classList.remove('open'); settingsPanel(); };
$('menub').onclick = () => $('side').classList.toggle('open');
$('sidex').onclick = () => $('side').classList.remove('open');
['mapb', 'postb', 'govb', 'mpsb', 'help'].forEach(id => $(id).addEventListener('click', () => $('side').classList.remove('open')));
$('homeb').onclick = goHome;
$('mini').onclick = openMap;
$('hplay').onclick = playNow;
$('hnew').onclick = newGame;
$('hset').onclick = () => settingsPanel();
$('hexit').onclick = () => { save(); try { window.close(); } catch (e) {} say('गेम सेव हो गया है। ब्राउज़र का टैब बंद कर दें।'); };
setInterval(() => { if (ready) save(); }, 10000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

/* ---------- सेटिंग और एडमिन पैनल ---------- */
const ADMIN_KEY = 'jn_admin_hash';
async function sha(str) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jn|' + str)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 2166136261; for (const ch of 'jn|' + str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return 'fnv' + (h >>> 0).toString(16); }
}
function settingsPanel() {
  panel('⚙️ सेटिंग', '<small>गेम इसी फ़ोन या ब्राउज़र में अपने-आप सेव होता है। हर नए फ़ोन पर खेल 0 से शुरू होता है।<br>3D मॉडल: “abandoned city street for games” by dasy444 (Sketchfab Standard लाइसेंस)</small><br><br><b>आवाज़:</b> ' + (muted ? 'बंद' : 'चालू') + '<br><b>ग्राफ़िक्स:</b> ' + QNAMES[GFX.q] + '<br><small>बदलाव तुरंत लागू होते हैं और सेव रहते हैं।</small>', [
    ['🔊 आवाज़ चालू / बंद', () => { $('mute').click(); settingsPanel(); }],
    ['✨ ग्राफ़िक्स बदलें', () => { $('gfxb').click(); settingsPanel(); }],
    ['🛡️ एडमिन पैनल', openAdmin],
    ['🏠 होम पेज', goHome]
  ]);
}
function openAdmin() {
  let h = null; try { h = localStorage.getItem(ADMIN_KEY); } catch (e) {}
  if (!h) return panel('🛡️ एडमिन पैनल · पासवर्ड बनाएँ', 'पहली बार एडमिन पासवर्ड बनाएँ (कम से कम 6 अक्षर)। यह इसी फ़ोन पर सेव होगा।<br><input id="apw" type="password" placeholder="नया पासवर्ड"><br><input id="apw2" type="password" placeholder="दोबारा लिखें">', [
    ['✅ पासवर्ड सेट करें', async () => {
      const a = $('apw').value, b = $('apw2').value;
      if (a.length < 6 || a !== b) return say('पासवर्ड कम से कम 6 अक्षर का हो और दोनों बार एक जैसा लिखें।');
      try { localStorage.setItem(ADMIN_KEY, await sha(a)); } catch (e) { return say('पासवर्ड सेव नहीं हो सका।'); }
      adminPanel();
    }],
    ['⬅️ सेटिंग', settingsPanel]
  ]);
  panel('🛡️ एडमिन पैनल', 'पासवर्ड डालें।<br><input id="apw" type="password" placeholder="पासवर्ड">', [
    ['🔓 खोलें', async () => { if ((await sha($('apw').value)) !== h) return say('पासवर्ड गलत है।'); adminPanel(); }],
    ['⬅️ सेटिंग', settingsPanel]
  ]);
}
function adminPanel() {
  const rows = CITIES.map((c, i) => '<tr><td>' + c.name + '</td><td><input id="as' + i + '" type="number" min="0" value="' + c.seats + '"></td><td><input id="ap' + i + '" type="number" min="0" max="100" value="' + Math.round(S.sup[i]) + '"></td></tr>').join('');
  const phases = ['build', 'campaign', 'count', 'result', 'pm'];
  const ph = '<select id="a_phase">' + phases.map(p => '<option value="' + p + '"' + (p === S.phase ? ' selected' : '') + '>' + p + '</option>').join('') + '</select>';
  panel('🛡️ एडमिन पैनल', '<table><tr><th>शहर</th><th>सीटें</th><th>समर्थन %</th></tr>' + rows + '</table>' +
    '<small id="a_sum">कुल सीटें: ' + CITIES.reduce((a, c) => a + c.seats, 0) + ' (लोकसभा में 543 होनी चाहिए)</small><br><br>' +
    '<label>नकद (₹ लाख): <input id="a_cash" type="number" step="0.1" value="' + S.cash.toFixed(2) + '"></label><br>' +
    '<label>ऊर्जा (0–100): <input id="a_en" type="number" value="' + Math.round(S.en) + '"></label><br>' +
    '<label>दिन: <input id="a_day" type="number" min="1" value="' + S.day + '"></label><br>' +
    '<label>पार्टी की लोकसभा सीटें: <input id="a_seats" type="number" min="0" value="' + S.seats + '"></label><br>' +
    '<label>पार्टी का नाम: <input id="a_party" value="' + (S.party || '') + '"></label><br>' +
    '<label>चरण: ' + ph + '</label><br>' +
    '<label>संतुष्टि % (सरकार में): <input id="a_appr" type="number" value="' + Math.round(S.approval) + '"></label><br>' +
    '<label>ख़ज़ाना (₹ करोड़): <input id="a_tre" type="number" value="' + Math.round(S.treasury) + '"></label>', [
    ['✅ सभी बदलाव लागू करें', adminApply],
    ['🧹 सभी पार्टी सदस्य हटाएँ', () => { S.members = []; say('सभी सदस्य हटा दिए गए।'); adminPanel(); }],
    ['🔑 पासवर्ड बदलें', () => { try { localStorage.removeItem(ADMIN_KEY); } catch (e) {} openAdmin(); }],
    ['⬅️ सेटिंग', settingsPanel]
  ]);
}
function adminApply() {
  const num = (id, d) => { const v = parseFloat($(id).value); return isFinite(v) ? v : d; };
  CITIES.forEach((c, i) => { c.seats = Math.max(0, Math.round(num('as' + i, c.seats))); S.sup[i] = clamp(num('ap' + i, S.sup[i]), 0, 100); });
  S.seatsOv = CITIES.map(c => c.seats);
  S.cash = Math.max(0, num('a_cash', S.cash)); S.en = clamp(num('a_en', S.en), 0, 100); S.day = Math.max(1, Math.round(num('a_day', S.day)));
  S.seats = Math.max(0, Math.round(num('a_seats', S.seats))); S.party = $('a_party').value.trim() || S.party;
  S.approval = clamp(num('a_appr', S.approval), 0, 100); S.treasury = Math.max(0, num('a_tre', S.treasury));
  const ph = $('a_phase').value;
  if (ph !== S.phase) {
    S.phase = ph;
    if (ph === 'campaign' && S.voteDay <= S.day) S.voteDay = S.day + 14;
    if (ph === 'pm') { S.termEnd = Math.max(S.termEnd || 0, S.day + 30); S.allies = S.allies || []; S.result = S.result || [S.seats, 0, 0, 0]; }
  }
  save(); hud(); say('एडमिन: बदलाव लागू और सेव हुए।'); adminPanel();
}

function load(data) {
  let d = data && data.v === 2 ? data : null, old = null;
  if (!d) try {
    const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2) d = s;
    if (!d) old = JSON.parse(localStorage.getItem('janneta1'));
  } catch (e) {}
  const older = d && d.ver !== 3;
  if (d) S = Object.assign(fresh(), d);
  else if (old && old.day) { S.day = old.day; S.cash = Math.max(.5, (old.cash || 0) / 100000); }
  const blank = fresh();
  for (const k of ['sup', 'riv', 'built']) while (S[k].length < CITIES.length) S[k].push(k === 'sup' ? S.sup[0] : blank[k][S[k].length]);
  if (older) { S.ver = 3; S.pos = S.car = S.wp = null; S.yaw = undefined; S.inCar = false; S.seen = false; }
  if (S.seatsOv) CITIES.forEach((c, i) => { if (S.seatsOv[i] !== undefined) c.seats = S.seatsOv[i]; });
  initGfx();
  buildWorld(world); loadStreets(); buildLife(); govtRestore();
  const jc = CITIES[6], first = !S.pos;
  const at = S.pos || [jc.x + 84, jc.z + 12];
  player = { x: at[0], z: at[1], y: groundY(at[0], at[1]), vx: 0, vy: 0, vz: 0, h: S.yaw ?? Math.PI, phase: 0, ground: true };
  const c = S.car || [jc.x + 72, jc.z + 9.6, Math.PI / 2];
  car = newCar(c[0], c[1], c[2]); carModel = makeCar(0xc8102e); hero = makePerson(0xf8fafc);
  beam = new THREE.SpotLight(0xfff0c8, 0, 70, .55, .6); beam.position.set(0, 1.1, 2.1); beam.target.position.set(0, 0, 16); carModel.g.add(beam, beam.target);
  loadPatrol(m => { if (!m) return; const old = carModel; carModel = m; scene.remove(old.g); CTRL.glb = m.glb; CTRL.pivot = null; m.g.add(beam, beam.target); });
  CAM.yaw = S.inCar ? car.h : player.h; if (first) CAM.pitch = -.07;
  S.built.forEach((list, i) => list.forEach(k => buildProject(i, k, true)));
  linearize(world); setQuality(S.quality); updatePosters(S.party, avg());
  ready = true; $('load').style.display = 'none'; hud();
  if (S.phase === 'result') showResult(0);
  showHome(!!d);
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.claude?.hot?.snapshot(() => { save(); return S; });
setTimeout(() => window.claude?.hot?.ready ? window.claude.hot.ready(load) : load(window.claude?.hot?.data), 30);
