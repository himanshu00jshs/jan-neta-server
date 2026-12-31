'use strict';
/* जीवन: इमारतों के अंदर के कमरे, लोगों से बात, पार्टी के सदस्य, पद (पार्षद → विधायक → सांसद → मुख्यमंत्री → प्रधानमंत्री) और घर-घर प्रचार */

const ROOM_BASE = { ghar: [9000, 9000], dukan: [9120, 9000], daftar: [9240, 9000] };
const ROOM_NAME = { ghar: 'घर', dukan: 'दुकान', daftar: 'पार्टी/सरकारी दफ़्तर' };
const FIRST = ['राम', 'सीता', 'मोहन', 'गीता', 'रहीम', 'सुनीता', 'अमित', 'नेहा', 'सुरेश', 'पूजा', 'इक़बाल', 'करण', 'मीरा', 'विकास', 'राधा', 'अशोक', 'शबनम', 'दीपक'];
const JOBS = ['दुकानदार', 'रिक्शा चालक', 'शिक्षक', 'किसान', 'मज़दूर', 'नर्स', 'छात्र', 'ऑटो चालक', 'गृहिणी', 'डॉक्टर', 'कारीगर', 'व्यापारी'];
const ROOMS = {};
let OUT = [];

/* NPC: नाम, काम, मूड (लोगों का झुकाव 30–90) */
function makeNpc(id, seed, city, x, z, ry) {
  const first = FIRST[Math.floor(hash(seed, 1) * FIRST.length)];
  const n = { id, city, x, z, first, name: first + ' से बात करें', job: JOBS[Math.floor(hash(seed, 2) * JOBS.length)], mood: Math.round(30 + hash(seed, 3) * 60), talk: true };
  n.m = makePerson(BRIGHT[Math.floor(hash(seed, 4) * BRIGHT.length)]);
  n.m.g.position.set(x, 0, z); n.m.g.rotation.y = ry;
  return n;
}
function buildLife() {
  /* गलियों में हर शहर के दो लोग (जयपुर को छोड़कर) */
  OUT = [];
  CITIES.forEach((c, i) => { if (i === 6) return; OUT.push(makeNpc('o' + i, 200 + i, i, c.x + 30, c.z + 30, Math.PI)); });
}

/* कमरों का डिज़ाइन: दीवारें, फ़र्नीचर, लोग. पहली बार अंदर जाने पर बनता है */
function buildRoom(kind) {
  const [bx, bz] = ROOM_BASE[kind], g = new THREE.Group(); g.position.set(bx, 0, bz); scene.add(g);
  const parts = {}, P = (c, w, h, d, x, y, z) => (parts[c] = parts[c] || []).push(gBox(w, h, d, x, y, z));
  const W = 14, D = 10, H = 4, WALL = kind === 'dukan' ? 0xe6d8c4 : kind === 'daftar' ? 0xf1eee6 : 0xf3e0c0, FLOOR = kind === 'dukan' ? 0x7a5b3a : kind === 'daftar' ? 0x8a8f96 : 0x9c6b43;
  P(FLOOR, W, .2, D, 0, -.1, 0); P(WALL, W, .15, D, 0, H + .1, 0);
  P(WALL, W, H, .3, 0, H / 2, -D / 2); P(WALL, .3, H, D, -W / 2, H / 2, 0); P(WALL, .3, H, D, W / 2, H / 2, 0);
  /* सामने की दीवार: बीच में 3 मी का दरवाज़ा */
  P(WALL, 5.5, H, .3, -4.25, H / 2, D / 2); P(WALL, 5.5, H, .3, 4.25, H / 2, D / 2);
  solidBox(bx, bz - D / 2, W, .3, H + 1); solidBox(bx - W / 2, bz, .3, D, H + 1); solidBox(bx + W / 2, bz, .3, D, H + 1);
  solidBox(bx - 4.25, bz + D / 2, 5.5, .3, H + 1); solidBox(bx + 4.25, bz + D / 2, 5.5, .3, H + 1);
  if (kind === 'ghar') {
    P(0x8b5a2b, 2.4, .5, 1.2, -4, .25, -3.4); P(0xe2e8f0, 2.3, .25, 1.1, -4, .62, -3.4); P(0xb91c1c, 2.4, .55, .3, -4, .45, -4.6);
    P(0x7c4a24, 1.6, .08, 1, 2, .8, -2); P(0x7c4a24, .12, .8, .12, 1.2, .4, -2.4);
    P(0x7c4a24, 1.5, .08, 1, 2, .8, -.5); for (const [x, z] of [[1.2, -.5], [2.8, -.5], [2, .1]]) P(0x7c4a24, .4, .45, .4, x, .25, z);
    P(0x9a6b3c, 4.5, .4, 1.1, 0, .25, 2.7); P(0x7c4a24, .25, .75, .25, -4.1, .4, 2.7);
    P(0x374151, 1.4, .08, .45, 3.9, .9, -4.3); P(0x111827, 1.4, .7, .35, 3.9, .45, -4.3);
    P(0x7c3f2a, 1.6, 2, .6, 5.3, 1, -4.4); solidBox(bx + 5.3, bz - 4.4, 1.6, .6, 2.1); solidBox(bx - 4, bz - 3.4, 2.4, 1.2, .6);
  } else if (kind === 'dukan') {
    P(0x92400e, 8, 1.1, 1, 0, .55, -1.5); P(0x6b3a10, 8.2, .15, 1.2, 0, 1.2, -1.5); solidBox(bx, bz - 1.5, 8, 1, 1.2);
    P(0x7c4a24, 12, 2.6, .6, 0, 1.3, -4.6); solidBox(bx, bz - 4.6, 12, .6, 2.6);
    const goods = [0xef4444, 0x22c55e, 0x3b82f6, 0xfacc15, 0xec4899, 0xf97316];
    for (let k = 0; k < 16; k++) P(goods[k % goods.length], .55, .45, .45, -5.2 + (k % 8) * 1.5, .9 + Math.floor(k / 8) * .9, -4.45);
    P(0xf59e0b, 4.8, .5, 1.3, -.2, 2.6, 2.6); P(0x111827, .25, .8, .25, -2.2, 2.4, 2.6);
    P(0x7c4a24, .6, .6, .6, 4.4, .3, 1.6); P(0x7c4a24, .6, .6, .6, 5.3, .3, .8);
  } else {
    P(0x7c4a24, 4, .08, 1.2, 0, .9, -3.4); P(0x7c4a24, 4, 1.0, .12, 0, .5, -3.4); solidBox(bx, bz - 3.4, 4, 1.2, 1);
    for (const x of [-3, 3]) P(0x6b7280, .5, 1, .5, x, .5, -1.8);
    P(0x2563eb, 1.6, .7, .9, -4.5, .35, 1.8); P(0x15803d, 1.4, .7, .9, 4.5, .35, 1.8);
    P(0xffffff, 4, 2.2, .1, 0, 2.2, -4.92);
  }
  for (const c in parts) mergedMesh(parts[c], std(+c), g, false);
  /* कमरे की रोशनी (अंदर होने पर चालू) */
  const light = new THREE.PointLight(0xffe2b0, 0, 26, 1.4); light.position.set(0, 3.2, 0); g.add(light);
  if (kind === 'daftar') signBoard('पार्टी कार्यालय', bx, 3.3, bz - 4.8, 0, 5);
  /* लोग */
  const spots = kind === 'dukan' ? [[0, -2.8], [0, 1.6], [-2.6, 1.2]] : kind === 'daftar' ? [[-3, -1.2], [3, -1.2], [0, .6]] : [[-1, 1], [1.5, .5]];
  const base = { ghar: 300, dukan: 400, daftar: 500 }[kind];
  const npcs = spots.map(([x, z], k) => makeNpc(kind + k, base + k, 0, bx + x, bz + z, Math.PI));
  /* बाहर जाने का दरवाज़ा (जहाँ से आए) */
  const exit = { exit: true, name: 'बाहर जाएँ', x: bx, z: bz + 4.2 };
  ROOMS[kind] = { g, light, bx, bz, npcs, exit, items: [...npcs, exit] };
  return ROOMS[kind];
}
const roomOf = kind => ROOMS[kind] || buildRoom(kind);

/* अंदर जाना / बाहर आना */
function enterInterior(p) {
  if (S.inCar) return say('पहले गाड़ी से उतरें।');
  const R = roomOf(p.key);
  INT.on = true; INT.kind = p.key; INT.city = p.city; INT.exitPos = { x: p.x, z: p.z + 3.5 };
  INT.box = [R.bx - 7, R.bx + 7, R.bz - 5, R.bz + 5.2];
  R.npcs.forEach(n => n.city = p.city);
  Object.assign(player, { x: R.bx, z: R.bz + 3.2, y: 0, vx: 0, vz: 0, vy: 0, h: Math.PI });
  CAM.yaw = Math.PI; close();
  say(p.name + ' के अंदर। लोगों से बात करें (E)।');
}
function leaveInterior() {
  if (!INT.on) return;
  const e = INT.exitPos; INT.on = false;
  Object.assign(player, { x: e.x, z: e.z, y: groundY(e.x, e.z), vx: 0, vz: 0, vy: 0 });
  close(); say('बाहर आ गए।');
}
/* पास की चीज़ें: अंदर कमरे के लोग और दरवाज़ा; बाहर गली के लोग */
function intNear(x, z) {
  const R = ROOMS[INT.kind]; if (!R) return null;
  return R.items.find(o => Math.hypot(o.x - x, o.z - z) < 3.4) || null;
}
/* दरवाज़ा: पास आने पर खुलता है; अंदर की ओर चलें तो सीधे घर/दुकान में। बाहर आने पर अपने-आप बाहर */
let DOOR = null, DOOR_OPEN = 0, DOOR_LEAF = null;
function doorTick(dt) {
  if (INT.on) {
    const R = ROOMS[INT.kind];
    if (R && player.z > R.bz + 4.6 && Math.abs(player.x - R.bx) < 1.6 && player.vz > .3) leaveInterior();
    return;
  }
  let best = null, bd = 6;
  for (const b of BUILDS) { const d = Math.hypot(b.dx - player.x, b.dz - player.z); if (d < bd) { bd = d; best = b; } }
  if (!best || S.inCar) { if (DOOR_LEAF && DOOR_LEAF.parent) scene.remove(DOOR_LEAF); DOOR = null; DOOR_OPEN = 0; return; }
  if (!DOOR_LEAF) DOOR_LEAF = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.3, .09).translate(.85, 1.15, 0), std(0x5b3418, { roughness: .6 }));
  if (DOOR !== best) { DOOR = best; DOOR_OPEN = 0; }
  if (!DOOR_LEAF.parent) scene.add(DOOR_LEAF);
  DOOR_OPEN += ((bd < 4.5 ? 1 : 0) - DOOR_OPEN) * Math.min(1, dt * 4);
  const tx = -best.nz, tz = best.nx, phi = Math.atan2(-tz, tx);
  DOOR_LEAF.rotation.y = phi + DOOR_OPEN * 1.25;
  DOOR_LEAF.position.set(best.dx + best.nx * .32 - tx * .85, 0, best.dz + best.nz * .32 - tz * .85);
  const vIn = -best.nx * player.vx - best.nz * player.vz;
  if (DOOR_OPEN > .85 && bd < 2.2 && vIn > .8) enterInterior(best);
}
/* हर जगह (पार्क, दफ़्तर, बाज़ार…) का एक व्यक्ति, जिससे वहीं बात हो सके */
function placeNpc(p) {
  const i = PLACES.indexOf(p), seed = 900 + i;
  const first = FIRST[Math.floor(hash(seed, 1) * FIRST.length)];
  return { id: 'pl' + i, city: p.city < 0 ? 0 : p.city, x: p.x, z: p.z, first, name: first, job: JOBS[Math.floor(hash(seed, 2) * JOBS.length)], mood: Math.round(30 + hash(seed, 3) * 60), talk: true, where: p.name, place: p };
}
function outNear(x, z) { return OUT.find(n => Math.hypot(n.x - x, n.z - z) < 4.5) || null; }
function interiorLights() {
  for (const k in ROOMS) ROOMS[k].light.intensity = INT.on && INT.kind === k ? 1.9 : 0;
  if (INT.on) { hemi.intensity *= .5; sun.intensity = 0; }
}

/* अंदर की दुकानें (ग्राहक) बाहर के प्लेसमेंट से जुड़ती हैं */
/* लोगों से बात (टाइप करके), रोज़ का काम, पार्टी में शामिल होने का प्रस्ताव */
const stOf = n => { const key = n.city + '-' + n.id; return (S.npc[key] = S.npc[key] || { d: 0, j: 0 }); };
const moodOf = n => { const st = stOf(n); return st.m ?? n.mood; };
const greetLine = mood => mood >= 70 ? 'आपकी बातें अच्छी लगती हैं, हम आपके साथ हैं।' : mood >= 50 ? 'कुछ कहना है तो लिखिए, सुन रहे हैं।' : 'नेता आते हैं, जाते हैं… कुछ ठोस करके दिखाइए।';
/* हर शहर की समस्या के हिसाब से रोज़ के काम (ISSUES के क्रम में) */
const TASKS = [
  ['दवा की पर्ची अस्पताल पहुँचाएँ', 'बुज़ुर्ग को एंबुलेंस दिलवाएँ'],
  ['रोज़गार फ़ॉर्म भरवाएँ', 'कारीगर को कर्ज़ दिलवाएँ'],
  ['गड्ढे की शिकायत दर्ज कराएँ', 'नाली की सफ़ाई करवाएँ'],
  ['बाढ़ राहत का फ़ॉर्म भरवाएँ', 'तटबंध की मरम्मत की अर्ज़ी दें'],
  ['राशन कार्ड बनवाएँ', 'घर का पट्टा दिलवाएँ'],
  ['पानी का टैंकर भिजवाएँ', 'हैंडपंप की मरम्मत करवाएँ']
];
const taskOf = n => { const pick = Math.floor(hash(S.day, n.city * 31 + n.first.length) * 2); return { text: TASKS[CITIES[n.city].issue][pick], done: stOf(n).tk === S.day }; };
/* टाइप किए गए शब्दों के लिए नियम-आधारित जवाब (यह AI नहीं, शब्दों पर चलने वाले नियम हैं) */
const HITS = [[/अस्पताल|दवा|डॉक्टर|इलाज/, 0], [/नौकरी|रोज़गार|रोजगार|भर्ती|काम/, 1], [/सड़क|गड्ढ|नाली|रास्ता/, 2], [/बाढ़|तटबंध/, 3], [/आवास|घर|मकान|राशन|पट्टा/, 4], [/पानी|नल|टैंकर|हैंडपंप/, 5]];
const STOPW = ['है', 'हैं', 'का', 'की', 'के', 'में', 'को', 'से', 'और', 'या', 'तो', 'यह', 'ये', 'मैं', 'हम', 'आप', 'क्या', 'कैसे', 'कब', 'क्यों', 'कौन', 'हो', 'था', 'थे', 'मुझे', 'हमें', 'आपको', 'ने', 'पर', 'भी', 'एक', 'आपका', 'मेरा', 'कहाँ', 'हाँ', 'नहीं'];
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* जवाब: शब्दों और इरादे (intent) के हिसाब से; हर बार अलग, और पिछला जवाब नहीं दोहराता (यह AI नहीं, नियम-आधारित है) */
function replyTo(n, text, st) {
  const t = text.toLowerCase(), city = CITIES[n.city], mood = moodOf(n), where = (n.where || city.name) + ' में', last = st && st.last;
  const seed = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100003, 7) + (st && st.log ? st.log.length : 0) * 7 + S.day * 13;
  const word = esc(text.split(/\s+/).map(w => w.replace(/[?!.,।]/g, '')).find(w => w.length > 1 && !STOPW.includes(w)) || '');
  const W = word ? '“' + word + '”' : '';
  const pick = list => { const i = Math.floor(hash(seed, 9) * list.length) % list.length; let r = list[i](); if (r === last) r = list[(i + 1) % list.length](); return r; };
  const out = (r, d, s) => ({ r, d, s });
  if (/नमस्ते|नमस्कार|प्रणाम|हैलो|हेलो|hello|\bhi\b|राम राम/.test(t)) return out(pick([() => 'नमस्ते! मैं ' + n.first + ', ' + where + ' ' + n.job + ' हूँ। बताइए, क्या चल रहा है?', () => where + ' स्वागत है। हम ' + n.job + ' हैं, रोज़ की दिक्कतें हम देखते हैं। आप क्या लाए हैं?']), 1, .3);
  if (/धन्यवाद|शुक्रिया|thank/.test(t)) return out(pick([() => 'आपका भी धन्यवाद। अगली बार कुछ ठोस लेकर आइए।', () => 'शुक्रिया। बातें अच्छी लगीं, अब काम भी दिखाइए।']), 2, .4);
  if (/झूठ|चोर|भ्रष्ट|बेकार|फ़ेल|फेल|गद्दार/.test(t)) return out(pick([() => 'बातें तो बहुत सुनी हैं… काम दिखाइए।', () => 'गुस्सा जायज़ है, पर ' + where + ' सबसे पहले काम चाहिए।']), -4, -.5);
  if (/फिर मिलेंगे|अलविदा|चलता हूँ|चलती हूँ|चलते हैं|बाय|bye/.test(t)) return out(pick([() => 'ठीक है, फिर मिलेंगे।', () => 'चलिए, अपना ख़्याल रखिए।']), 0, 0);
  if (/आप कौन|आपका नाम|तुम्हारा नाम|आप क्या करते|आपका काम|क्या करते हैं/.test(t)) return out('मेरा नाम ' + n.first + ' है, ' + where + ' ' + n.job + ' हूँ।', 1, 0);
  const hit = HITS.find(([re]) => re.test(t));
  if (hit) {
    const k = hit[1];
    return k === city.issue
      ? out(pick([() => (W || ISSUES[k]) + ' की बात सही है। ' + where + ' यही सबसे बड़ी समस्या है। हल कीजिए तो हम साथ हैं।', () => ISSUES[k] + ' पर आपने ध्यान दिया, ' + where + ' यह सबसे ज़रूरी है।']), 2, 1)
      : out(pick([() => ISSUES[k] + ' भी ज़रूरी है, पर ' + where + ' पहले ' + ISSUES[city.issue] + ' चाहिए।', () => (W ? W + ' की बात आई, पर ' : '') + where + ' लोग सबसे पहले ' + ISSUES[city.issue] + ' माँगते हैं।']), 0, .2);
  }
  if (/पैसा|पैसे|चंदा|फ़ंड|फंड|रुपए|रुपये|खर्च/.test(t)) return out(pick([() => 'पैसों की बात पर सोचेंगे। चंदा मिले तो ' + where + ' काम दिखे, पर सिर्फ़ वादे से नहीं।', () => 'हिसाब साफ़ रखिए, तो लोग भी पैसा देंगे।']), 0, .2);
  if (/वादा|करेंगे|करूँगा|करवाऊँगा|करवाएँगे|बनवाएँगे|दिलवाएँगे|कर दूँगा|करा दूँगा/.test(t)) return out(pick([() => (W ? W + ' का वादा ठीक है, ' : 'वादा ठीक है, ') + 'पर कब तक? तारीख़ बताइए।', () => 'वादे तो बहुत सुने हैं। ' + (W || 'यह काम') + ' कब शुरू होगा?']), 0, .3);
  if (/पार्टी|वोट|चुनाव|जीत|समर्थन|सदस्य|जुड़/.test(t)) return out(pick([() => mood >= 60 ? 'वोट देंगे, अगर काम दिखे। ' + where + ' लोग आपको देख रहे हैं।' : 'पहले भरोसा दिलाइए, फिर बात होगी।', () => mood >= 60 ? 'पार्टी से जुड़ना अच्छा है, पर ' + where + ' नतीजे दिखने चाहिए।' : 'चुनाव से पहले सब वादे करते हैं। आप अलग कैसे होंगे?']), 0, .3);
  if (/\?|क्यों|कैसे|कब|कौन|क्या|कहाँ|कहां/.test(t)) return out(pick([() => (W ? W + ' के बारे में ' : 'इस बारे में ') + 'आप ही बताइए, ' + where + ' आप क्या करेंगे?', () => 'अच्छा सवाल है। ' + where + ' इस पर आपकी योजना क्या है?']), 1, 0);
  if (word) return out(pick([() => W + ' सुनी। ' + where + ' ' + n.job + ' के नाते मैं इस पर सोचूँगा। आगे बताइए।', () => W + ' के बारे में और बताइए, ' + where + ' हालात कैसे हैं?']), mood >= 60 ? 1 : 0, 0);
  return out(pick(mood >= 60 ? [() => 'सही बात है, आगे बताइए।', () => 'हम्म, ' + where + ' यही चल रहा है। और क्या?'] : [() => 'ठीक है, पर पहले कुछ करके दिखाइए।', () => 'बातें बहुत हैं, काम कब होगा?']), 0, 0);
}
function sendChat(n) {
  const inp = $('chatin'), text = inp ? inp.value.trim() : ''; if (!text) return;
  const st = stOf(n), r = replyTo(n, text, st), safe = text.replace(/</g, '&lt;');
  st.log = (st.log || []).concat([['आप', safe], [n.first, r.r]]).slice(-12);
  st.last = r.r; st.m = clamp(moodOf(n) + r.d, 20, 95); st.ct = S.day;
  if (st.cd !== S.day && r.s) { st.cd = S.day; boost(n.city, r.s); }
}
function doTask(n) {
  const st = stOf(n); if (st.tk === S.day) return;
  const day = S.day, text = taskOf(n).text;
  if (!spend(1, 6)) return;
  st.tk = day; st.m = clamp(moodOf(n) + 3, 20, 95); boost(n.city, 1.5 + moodOf(n) / 60);
  say(n.first + ' का काम पूरा: ' + text + '।');
}
function proposeJoin(n) {
  const st = stOf(n), mood = moodOf(n), p = clamp((mood - 35) / 60 * .8 + S.sup[n.city] / 200, .05, .9);
  st.jt = S.day;
  if (Math.random() < p) { st.j = 1; S.members.push({ n: n.first, c: n.city, post: null, pc: null }); boost(n.city, 2); say(n.first + ' पार्टी में शामिल हो गए। सदस्य: ' + S.members.length + ' · ' + memberRole()); }
  else { st.m = clamp(mood - 3, 20, 95); say(n.first + ': "अभी सोचेंगे, एक बार और बताइए।"'); }
}
const sayAct = (n, f) => () => { f(); save(); if (open()) talk(n); hud(); };

function talk(n) {
  const st = stOf(n), city = CITIES[n.city], mood = moodOf(n), task = taskOf(n);
  const chatToday = st.ct === S.day, asked = st.jt === S.day;
  const log = (st.log || []).map(([w, t]) => '<div><b style="color:' + (w === 'आप' ? '#fde68a' : '#bfdbfe') + '">' + w + ':</b> ' + t + '</div>').join('') || '<i>"' + greetLine(mood) + '"</i>';
  const joinLabel = st.j ? '✅ पार्टी में शामिल' : !S.party ? '🟠 पहले पार्टी बनाएँ' : !chatToday ? '🟠 पहले बात करें' : asked ? '🟠 आज जवाब मिल चुका' : '🟠 पार्टी में शामिल होने का प्रस्ताव';
  panel(n.first + ' · ' + n.job + (n.where ? ' · ' + n.where : ''), '<div style="max-height:34vh;overflow:auto;text-align:left;font-size:.92em;line-height:1.45;margin-bottom:8px">' + log + '</div>' +
    '<input id="chatin" maxlength="120" autocomplete="off" placeholder="कुछ लिखें: नमस्ते, पानी, सड़क, वोट…" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff">' +
    '<br><small>' + city.name + ' · समर्थन ' + Math.round(S.sup[n.city]) + '% · मूड ' + Math.round(mood) + '% · पार्टी सदस्य: ' + S.members.length + '</small>', [
    ['💬 भेजें', sayAct(n, () => sendChat(n))],
    [task.done ? '✔ आज का काम हो चुका' : '🛠️ आज का काम: ' + task.text + ' (6 ऊर्जा)', sayAct(n, () => doTask(n)), task.done || S.en < 6],
    [joinLabel, sayAct(n, () => proposeJoin(n)), !S.party || !chatToday || asked || st.j],
    ...(n.place ? [['🔧 इस जगह के काम', () => placeActions(n.place)]] : [])
  ]);
  const inp = $('chatin');
  if (inp) { inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sendChat(n); talk(n); } }; inp.focus(); }
}
const memberRole = () => { const k = S.members.length; return k >= 15 ? 'प्रदेश सचिव' : k >= 5 ? 'ज़िला प्रमुख' : k >= 1 ? 'कार्यकर्ता' : 'कोई सदस्य नहीं'; };
/* हर नए दिन सदस्य अपने शहर में प्रचार करते हैं (जिला प्रमुख/विधायक अपने क्षेत्र में ज़्यादा) */
function memberDay() { S.members.forEach(m => { const local = (m.post === 'zila' || m.post === 'mla') ? m.pc : m.c; boost(local, m.post ? .5 : .25); }); }

/* ---- पार्टी सदस्यों को पद: चुनाव से (जिला प्रमुख, विधायक, सांसद) या मंत्री (सिर्फ़ सरकार बनने के बाद) ---- */
const GOV = [
  ['home', 'गृह मंत्री', 'हर दिन सभी शहरों में +0.4% समर्थन'],
  ['fin', 'वित्त मंत्री', 'हर दिन ख़ज़ाने में +₹100 करोड़'],
  ['health', 'स्वास्थ्य मंत्री', 'अस्पताल वाले शहर में हर दिन +0.6% समर्थन'],
  ['elec', 'चुनाव मंत्री', 'हर दिन सभी शहरों में +0.2% समर्थन']
];
const GOV_KEYS = GOV.map(g => g[0]);
const holderOf = key => S.members.find(m => m.post === key);
const postName = m => {
  if (!m.post) return 'कोई पद नहीं';
  if (m.post === 'zila') return 'जिला प्रमुख · ' + CITIES[m.pc].name;
  if (m.post === 'mla') return 'विधायक · ' + CITIES[m.pc].name;
  if (m.post === 'mp') return 'सांसद';
  return GOV.find(g => g[0] === m.post)[1];
};
function setPost(k, post, pc) {
  const m = S.members[k];
  if (GOV_KEYS.includes(post)) { const old = holderOf(post); if (old) { old.post = null; old.pc = null; } }
  if (post === 'zila' || post === 'mla') { const old = S.members.find(x => x.post === post && x.pc === pc); if (old) { old.post = null; old.pc = null; } }
  m.post = post; m.pc = pc ?? null;
}
function appoint(k, key) {
  if (S.phase !== 'pm') return say('सरकार बनने के बाद ही मंत्री बनाए जा सकते हैं।');
  setPost(k, key, null); say(S.members[k].n + ' ' + postName(S.members[k]) + ' बने।');
}
function runElection(k, post, i) {
  const m = S.members[k], zila = post === 'zila', cost = zila ? .5 : 1;
  if (!spend(zila ? 4 : 6, zila ? 20 : 25, cost)) return;
  const p = zila ? clamp(S.sup[i] / 65, .15, .9) : clamp(S.sup[i] / 80, .1, .85);
  if (Math.random() < p) { setPost(k, post, i); boost(i, 2); say(m.n + ' ' + CITIES[i].name + ' के ' + (zila ? 'जिला प्रमुख' : 'विधायक') + ' चुने गए! 🏆'); }
  else say(m.n + ' चुनाव हार गए। जनता का भरोसा बढ़ाकर फिर लड़ाएँ।');
  close(); hud();
}
function cityPick(k, post) {
  const m = S.members[k], zila = post === 'zila', need = zila ? 0 : 45;
  const rows = CITIES.map((c, i) => {
    const taken = S.members.some(x => x.post === post && x.pc === i), low = S.sup[i] < need;
    return [c.name + ' · समर्थन ' + Math.round(S.sup[i]) + '%' + (taken ? ' · पद भरा है' : low ? ' · ' + need + '% चाहिए' : ''), () => runElection(k, post, i), taken || low];
  });
  panel((zila ? 'जिला प्रमुख' : 'विधायक') + ' का चुनाव · ' + m.n, zila ? 'नामांकन ₹50,000 · 4 घंटे · जीत समर्थन पर निर्भर' : 'नामांकन ₹1 लाख · 6 घंटे · कम से कम 45% समर्थन', [...rows, ['⬅️ वापस', () => postMenu(k)]]);
}
function postMenu(k) {
  const m = S.members[k], mpCount = S.members.filter(x => x.post === 'mp').length;
  const rows = [
    ['🗳️ जिला प्रमुख का चुनाव लड़वाएँ', () => cityPick(k, 'zila')],
    ['🗳️ विधायक का चुनाव लड़वाएँ', () => cityPick(k, 'mla')],
    ['🏛️ सांसद बनाएँ' + (S.seats ? ' (सीटें ' + mpCount + '/' + S.seats + ')' : ' (पहले लोकसभा जीतें)'), () => {
      if (!S.seats) return say('पहले लोकसभा चुनाव जीतें।'); if (mpCount >= S.seats) return say('सभी सीटें भर चुकी हैं।');
      setPost(k, 'mp', null); say(m.n + ' सांसद बने।'); membersPanel();
    }, !S.seats || mpCount >= S.seats]
  ];
  for (const [key, name, eff] of GOV) {
    const h = holderOf(key), label = (S.phase === 'pm' ? '🏛️ ' : '🔒 ') + name + (h && h !== m ? ' (अभी: ' + h.n + ')' : '') + ' — ' + eff;
    rows.push([label, () => { appoint(k, key); membersPanel(); }, S.phase !== 'pm']);
  }
  rows.push(['⬅️ सदस्यों की सूची', membersPanel]);
  panel('🎯 ' + m.n + ' को पद दें', 'अभी: ' + postName(m) + '<br><small>चुनाव से मिले पद जनता के वोट से तय होते हैं। मंत्री पद सिर्फ़ सरकार बनने के बाद मिलते हैं।</small>', rows);
}
function membersPanel() {
  if (!S.members.length) return panel('👥 पार्टी सदस्य', 'अभी कोई सदस्य नहीं। शहरों में लोगों से बात करें और उन्हें पार्टी में शामिल होने का प्रस्ताव दें।', []);
  panel('👥 पार्टी सदस्य और पद', S.members.map(m => '<b>' + m.n + '</b> · ' + CITIES[m.c].name + ' · ' + postName(m)).join('<br>') + '<br><br><small>पद देने के लिए सदस्य चुनें।</small>', S.members.map((m, k) => ['🎯 ' + m.n + ' को पद दें', () => postMenu(k)]));
}
/* सरकार के दिन: मंत्रियों का असर */
function memberGovDay() {
  const on = key => S.members.some(m => m.post === key);
  if (on('home')) CITIES.forEach((c, i) => boost(i, .4));
  if (on('elec')) CITIES.forEach((c, i) => boost(i, .2));
  if (on('health')) { const i = CITIES.findIndex(c => c.issue === 0); if (i >= 0) boost(i, .6); }
  if (on('fin')) S.treasury += 100;
}
/* कार्यकाल खत्म होने पर मंत्री पद खाली */
function clearGovPosts() { S.members.forEach(m => { if (GOV_KEYS.includes(m.post)) { m.post = null; m.pc = null; } }); }

/* पद: पार्षद → विधायक → सांसद → मुख्यमंत्री → प्रधानमंत्री (हर पद अपने-आप अर्जित होता है) */
const OFFICES = [
  ['ward', 'पार्षद', 'शहर में 35% समर्थन'],
  ['mla', 'विधायक (MLA)', 'पार्षद बनकर उसी शहर में 50% समर्थन'],
  ['mp', 'सांसद (MP)', 'लोकसभा चुनाव में कम से कम एक सीट'],
  ['cm', 'मुख्यमंत्री (CM)', 'सरकार बनने के बाद, विधायक होकर उसी राज्य में 50% समर्थन'],
  ['pm', 'प्रधानमंत्री (PM)', 'लोकसभा में बहुमत (272 सीटें)']
];
function updateOffices() {
  const O = S.off || (S.off = {});
  if (O.ward === undefined && S.party) { const i = S.sup.findIndex(v => v >= 35); if (i >= 0) { O.ward = i; say(CITIES[i].name + ' के पार्षद बने! 🏛️'); } }
  if (O.ward !== undefined && O.mla === undefined && S.sup[O.ward] >= 50) { O.mla = O.ward; say(CITIES[O.ward].name + ' से विधायक बने! 🏛️'); }
  if (O.mla !== undefined && O.mp === undefined && S.seats > 0) { O.mp = true; say('आप सांसद बने! 🏛️'); }
  if (S.phase === 'pm' && O.mla !== undefined && O.cm === undefined && S.sup[O.mla] >= 50) { O.cm = O.mla; say(CITIES[O.mla].name + ' राज्य के मुख्यमंत्री बने! 🏛️'); }
  if (O.pm === undefined && S.phase === 'pm') O.pm = true;
}
function officeTitle() {
  const O = S.off || {};
  if (O.pm) return 'प्रधानमंत्री'; if (O.cm !== undefined) return 'मुख्यमंत्री · ' + CITIES[O.cm].name; if (O.mp) return 'सांसद';
  if (O.mla !== undefined) return 'विधायक · ' + CITIES[O.mla].name; if (O.ward !== undefined) return 'पार्षद · ' + CITIES[O.ward].name; return '';
}
function officePanel() {
  const O = S.off || {}, rows = OFFICES.map(([k, name, need]) => {
    const ok = O[k] !== undefined && O[k] !== false, where = typeof O[k] === 'number' ? ' · ' + CITIES[O[k]].name : '';
    return (ok ? '✅ ' : '🔒 ') + '<b>' + name + '</b>' + where + '<br><small>' + need + '</small>';
  }).join('<br><br>');
  panel('🏛️ पद और सत्ता', rows + '<br><br><small>सदस्य: ' + S.members.length + ' · ' + memberRole() + '</small>', [['👥 सदस्य और पद सौंपें', membersPanel]]);
}

/* हर फ़्रेम के लिए: पास की चीज़ (E) */
function nearThing(x, z, reach) {
  if (INT.on) return intNear(x, z);
  return PLACES.find(p => Math.hypot(p.x - x, p.z - z) < reach) || (reach < 8 ? outNear(x, z) : null) || null;
}
