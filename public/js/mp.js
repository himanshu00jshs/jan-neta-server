'use strict';
/* मल्टीप्लेयर: 3 खेल-कमरे (सर्वर पर). खिलाड़ी जगह, कार और सवारी साझा करते हैं; चैट भी होती है. */

const MP_BASE = window.JN_SERVER || 'https://jan-neta-server.onrender.com';
const MP = { ws: null, id: null, room: null, name: '', remote: new Map(), chat: [], sendT: 0, open: false,
  pax: new Set(), rideWith: null, localFig: new Map() };
const MP_SEATS = [[-.42, .5, .25], [.42, .5, .25], [.42, .5, -.55], [-.42, .5, -.55], [0, .5, -.9]]; /* 0 = ड्राइवर, बाक़ी सवारी */
const MP_CARS = [0x2563eb, 0xe11d48, 0x16a34a, 0xf59e0b, 0x7c3aed, 0x0891b2];

function mpSend(obj) { if (MP.ws && MP.ws.readyState === 1) MP.ws.send(JSON.stringify(obj)); }

function mpMenu() {
  if (MP.open) return mpRoomPanel();
  panel('🌐 मल्टीप्लेयर', 'कमरे की सूची सर्वर से आ रही है… पहली बार 30-60 सेकंड लग सकते हैं (सर्वर जाग रहा है).', []);
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 60000);
  fetch(MP_BASE + '/rooms', { signal: ac.signal, cache: 'no-store' }).then(r => { clearTimeout(tm); if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(rooms => {
    const name = localStorage.getItem('jn_mp_name') || 'खिलाड़ी ' + Math.floor(Math.random() * 900 + 100);
    const rows = rooms.map(r => [r.id + ' · ' + r.count + '/' + r.max + ' खिलाड़ी', () => { mpJoin(r.id, $('mpname') ? $('mpname').value : name); playNow(); }, r.count >= r.max]);
    panel('🌐 मल्टीप्लेयर · कमरा चुनें', '<input id="mpname" maxlength="16" value="' + name.replace(/"/g, '') + '" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid #94a3b8">' +
      '<br><small>कमरा चुनते ही सीधे गेम खुलेगा। फ़्री सर्वर कुछ देर बिना खिलाड़ी के सो जाता है, पहला कनेक्शन धीमा हो सकता है।</small>', rows.concat([['⬅️ वापस', close]]));
  }).catch(() => panel('🌐 मल्टीप्लेयर', 'सर्वर से जुड़ नहीं पा रहे। एक मिनट रुककर "फिर कोशिश करें" दबाएँ। अगर फिर भी न खुले तो इंटरनेट जाँचें।', [['🔄 फिर कोशिश करें', mpMenu], ['⬅️ वापस', close]]));
}

function mpJoin(room, name) {
  name = (name || 'खिलाड़ी').slice(0, 16); localStorage.setItem('jn_mp_name', name); MP.name = name;
  const ws = new WebSocket(MP_BASE.replace(/^http/, 'ws'));
  MP.ws = ws;
  ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room, name }));
  ws.onmessage = e => mpOn(JSON.parse(e.data));
  ws.onclose = () => { if (MP.open) { say('मल्टीप्लेयर से जुड़ाव टूट गया।'); mpCleanup(); } };
  ws.onerror = () => say('सर्वर से जुड़ नहीं पाए।');
  close();
}

function mpOn(m) {
  if (m.t === 'welcome') {
    MP.open = true; MP.id = m.id; MP.room = m.room;
    m.players.forEach(p => { mpAddRemote(p.id, p.name, p.x, p.z, p.h); mpSetState(p.id, p); });
    say('कमरा ' + m.room + ' में जुड़ गए। खिलाड़ी: ' + (MP.remote.size + 1));
    mpBadge();
  } else if (m.t === 'join') { mpAddRemote(m.id, m.name, 0, 0, 0); say(m.name + ' कमरे में आए।'); mpBadge(); }
  else if (m.t === 'leave') { mpRemoveRemote(m.id); mpBadge(); }
  else if (m.t === 'pos') { const r = MP.remote.get(m.id); if (r) { r.tx = m.x; r.tz = m.z; r.th = m.h; mpSetState(m.id, m); } }
  else if (m.t === 'chat') { MP.chat = MP.chat.concat([[m.name, m.text]]).slice(-10); say(m.name + ': ' + m.text); mpChatRefresh(); }
  else if (m.t === 'ride_invite') { mpRideInvite(m); }
  else if (m.t === 'ride_accept') {
    if (!S.inCar) { mpSend({ t: 'ride_off', to: m.from }); return; }
    MP.pax.add(m.from); say(m.fromName + ' आपकी कार में बैठ गए।');
  }
  else if (m.t === 'ride_off') {
    if (MP.pax.delete(m.from)) say((MP.remote.get(m.from) || {}).name + ' कार से उतर गए।');
    if (MP.rideWith === m.from) { MP.rideWith = null; say('ड्राइवर ने आपको उतार दिया।'); }
  }
  else if (m.t === 'error') { say(m.msg); }
}

function mpSetState(id, m) {
  const r = MP.remote.get(id); if (!r) return;
  r.car = m.car || null; r.pax = Array.isArray(m.pax) ? m.pax : []; r.ride = m.ride || null;
}

function mpAddRemote(id, name, x, z, h) {
  if (id === MP.id || MP.remote.has(id)) return;
  const shirt = BRIGHT[Math.floor(Math.random() * BRIGHT.length)];
  const pm = makePerson(shirt);
  const tag = label(name, '#e0f2fe', 1.6); tag.position.set(0, 2.25, 0); pm.g.add(tag);
  pm.g.position.set(x, groundY(x, z), z); pm.g.rotation.y = h;
  MP.remote.set(id, { g: pm.g, tx: x, tz: z, th: h, name, shirt, car: null, cd: null, cm: null, pax: [], ride: null, fig: new Map() });
}
function mpRemoveRemote(id) {
  const r = MP.remote.get(id); if (!r) return;
  scene.remove(r.g); if (r.cm) scene.remove(r.cm.g); MP.remote.delete(id);
  MP.pax.delete(id);
  if (MP.rideWith === id) { MP.rideWith = null; say('ड्राइवर कमरे से चला गया।'); }
}
function mpCleanup() {
  MP.remote.forEach(r => { scene.remove(r.g); if (r.cm) scene.remove(r.cm.g); }); MP.remote.clear();
  MP.localFig.forEach(f => carModel && carModel.g.remove(f.g)); MP.localFig.clear();
  MP.pax.clear(); MP.rideWith = null;
  MP.open = false; MP.room = null; MP.id = null;
  if (MP.ws) { try { MP.ws.close(); } catch (e) {} MP.ws = null; }
  mpBadge();
}
function mpLeave() { mpCleanup(); mpBadge(); say('मल्टीप्लेयर से बाहर निकल गए।'); close(); }
/* ऊपर दाएँ: कमरा और खिलाड़ी गिनती. दबाने पर चैट और खिलाड़ियों की सूची */
function mpBadge() {
  mpChatBox();
  const b = $('mpbadge'); if (!b) return;
  if (!MP.open) { b.style.display = 'none'; return; }
  b.style.display = 'block'; b.textContent = '🌐 ' + MP.room + ' · ' + (MP.remote.size + 1) + '/12 खिलाड़ी';
}

/* कार में बैठे लोगों की आकृतियाँ: list[0] = ड्राइवर, बाक़ी सवारी. अपनी आकृति नहीं बनती. */
function mpFigs(parent, map, list) {
  map.forEach((f, pid) => { if (!list.includes(pid)) { parent.remove(f.g); map.delete(pid); } });
  list.forEach((pid, i) => {
    if (pid === MP.id || i >= MP_SEATS.length) return;
    let f = map.get(pid);
    if (!f) { const rr = MP.remote.get(pid); f = makePerson(rr ? rr.shirt : 0x334155); parent.add(f.g); map.set(pid, f); }
    f.g.position.set(MP_SEATS[i][0], MP_SEATS[i][1], MP_SEATS[i][2]); f.g.rotation.y = 0;
  });
}

/* हर फ़्रेम: दूसरों की जगह/कार को सहज चलाना, और सवार खिलाड़ी को ड्राइवर की कार के साथ रखना */
function mpTick(dt) {
  const k = Math.min(1, 10 * dt);
  MP.remote.forEach((r, id) => {
    if (r.car) {
      if (!r.cd) r.cd = { x: r.car.x, z: r.car.z, h: r.car.h };
      r.cd.x += (r.car.x - r.cd.x) * k; r.cd.z += (r.car.z - r.cd.z) * k;
      let dh = r.car.h - r.cd.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); r.cd.h += dh * k;
      if (!r.cm) { r.cm = makeCar(MP_CARS[(parseInt(id.replace(/\D/g, ''), 10) || 0) % MP_CARS.length], true); scene.add(r.cm.g); }
      r.cm.g.position.set(r.cd.x, groundY(r.cd.x, r.cd.z), r.cd.z); r.cm.g.rotation.y = r.cd.h;
      r.g.visible = false;
      mpFigs(r.cm.g, r.fig, [id, ...r.pax]);
    } else {
      if (r.cm) { scene.remove(r.cm.g); r.cm = null; r.cd = null; r.fig.clear(); }
      r.g.position.x += (r.tx - r.g.position.x) * k; r.g.position.z += (r.tz - r.g.position.z) * k;
      r.g.position.y = groundY(r.g.position.x, r.g.position.z);
      let dh = r.th - r.g.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); r.g.rotation.y += dh * k;
      r.g.visible = !r.ride;
    }
  });

  /* अपनी कार: सवारियों की आकृतियाँ; ड्राइवर उतरे तो सवारी भी उतर जाए */
  if (S.inCar && carModel && MP.pax.size) mpFigs(carModel.g, MP.localFig, [MP.id, ...MP.pax]);
  else if (MP.localFig.size) { MP.localFig.forEach(f => carModel && carModel.g.remove(f.g)); MP.localFig.clear(); }
  if (!S.inCar && MP.pax.size) {
    MP.pax.forEach(id => mpSend({ t: 'ride_off', to: id }));
    MP.pax.clear(); say('गाड़ी बंद होने पर साथी उतर गए।');
  }

  /* सवार खिलाड़ी: अपनी जगह ड्राइवर की कार के साथ */
  if (MP.rideWith) {
    const r = MP.remote.get(MP.rideWith);
    if (!r) { MP.rideWith = null; }
    else if (r.car && r.cd) { player.x = r.cd.x; player.z = r.cd.z; player.y = groundY(r.cd.x, r.cd.z); player.h = r.cd.h; player.vx = player.vz = player.vy = 0; }
    else if (!r.car) { MP.rideWith = null; say('ड्राइवर ने गाड़ी बंद कर दी। आप उतर गए।'); }
  }

  /* अपनी जगह और कार हर 100 ms में भेजें */
  MP.sendT -= dt;
  if (MP.sendT <= 0 && MP.ws && MP.ws.readyState === 1) {
    MP.sendT = .1;
    mpSend({ t: 'pos', x: player.x, z: player.z, h: player.h,
      car: S.inCar && car ? { x: car.x, y: car.y, z: car.z, h: car.h } : null,
      pax: S.inCar ? [...MP.pax] : [], ride: MP.rideWith });
  }
}

function mpChatPanel() {
  const btns = [
    ['💬 भेजें', () => mpChatSend()],
    ['👥 खिलाड़ी और पार्टी', mpPlayersPanel],
    MP.rideWith ? ['🚪 कार से उतरें', mpGetOff] : null,
    ['🚪 कमरे से बाहर', mpLeave]
  ].filter(Boolean);
  panel('🌐 कमरा ' + MP.room, '<div id="mplog" style="max-height:30vh;overflow:auto;text-align:left;font-size:.92em;line-height:1.45;margin-bottom:8px"></div>' +
    '<input id="mpmsg" maxlength="120" autocomplete="off" placeholder="कुछ लिखें…" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff">' +
    '<br><small>खिलाड़ी: ' + (MP.remote.size + 1) + ' / 12' + (MP.pax.size ? ' · कार में साथी: ' + MP.pax.size : '') + '</small>', btns, true);
  mpChatRefresh();
  const inp = $('mpmsg');
  if (inp) { inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); mpChatSend(); } }; inp.focus(); }
}

function mpRoomPanel() { mpChatPanel(); }
/* नीचे बाएँ का छोटा चैट बॉक्स: आख़िरी दो संदेश */
function chatTap() { if (MP.open) mpChatPanel(); else mpMenu(); }
function mpChatBox() {
  const el = $('chatlast'); if (!el) return;
  if (!MP.open) { el.textContent = 'मल्टीप्लेयर में चैट यहाँ दिखेगी'; return; }
  const esc = s => String(s).replace(/</g, '&lt;');
  const last = MP.chat.slice(-2);
  el.innerHTML = last.length ? last.map(([n, t]) => '<div><b style="color:#38bdf8">' + esc(n) + ':</b> ' + esc(t) + '</div>').join('') : '<i>अभी कोई संदेश नहीं</i>';
}
function mpChatRefresh() {
  mpChatBox();
  const log = $('mplog'); if (!log) return;
  log.innerHTML = MP.chat.map(([n, t]) => '<div><b style="color:#1d4ed8">' + n.replace(/</g, '&lt;') + ':</b> ' + t.replace(/</g, '&lt;') + '</div>').join('') || '<i>अभी कोई संदेश नहीं।</i>';
}
function mpChatSend() {
  const inp = $('mpmsg'), text = inp ? inp.value.trim() : '';
  if (!text || !MP.ws || MP.ws.readyState !== 1) return;
  MP.ws.send(JSON.stringify({ t: 'chat', text }));
  if (inp) inp.value = '';
}

/* कमरे के खिलाड़ी: पार्टी में जोड़ें या कार में बिठाएँ */
function mpPlayersPanel() {
  const rows = [];
  MP.remote.forEach((r, id) => {
    const inParty = S.members.some(m => m.mp && m.n === r.name);
    rows.push(['🤝 ' + r.name + (inParty ? ' (पार्टी में है)' : ' को पार्टी में जोड़ें'), () => mpAddToParty(id), inParty || !S.party]);
    rows.push(['🚗 ' + r.name + ' को कार में बिठाएँ', () => mpInvite(id), !S.inCar || MP.pax.has(id) || !!r.ride]);
  });
  const head = (S.party ? 'आपकी पार्टी: ' + S.party + ' · सदस्य: ' + S.members.length : 'पहले निर्वाचन आयोग में पार्टी बनाएँ, तब दोस्तों को जोड़ सकेंगे।') +
    (S.inCar ? '' : '<br><small>कार में बिठाने के लिए पहले अपनी गाड़ी में बैठें।</small>');
  panel('👥 कमरे के खिलाड़ी', head + '<br>' + (rows.length ? '' : '<small>कमरे में अभी और कोई नहीं।</small>'), rows.concat([['⬅️ चैट पर वापस', mpChatPanel]]), true);
}
function mpAddToParty(id) {
  const r = MP.remote.get(id); if (!r) return;
  if (!S.party) { say('पहले पार्टी बनाएँ।'); return; }
  if (S.members.some(m => m.mp && m.n === r.name)) { say(r.name + ' पहले से सदस्य हैं।'); return; }
  S.members.push({ n: r.name, c: 6, post: null, pc: null, mp: 1 });
  save(); say(r.name + ' आपकी पार्टी में शामिल हो गए! सदस्य: ' + S.members.length);
  mpPlayersPanel();
}

/* सवारी: ड्राइवर न्योता भेजता है, साथी स्वीकार करता है */
function mpInvite(id) {
  const r = MP.remote.get(id); if (!r) return;
  if (!S.inCar) return say('पहले अपनी गाड़ी में बैठें।');
  if (MP.pax.has(id)) return say(r.name + ' पहले से आपकी कार में हैं।');
  mpSend({ t: 'ride_invite', to: id }); say(r.name + ' को न्योता भेजा गया।');
}
function mpRideInvite(m) {
  if (MP.rideWith) return;
  const who = String(m.fromName || 'कोई खिलाड़ी').replace(/</g, '&lt;');
  panel('🚗 सवारी का न्योता', '<b>' + who + '</b> आपको अपनी कार में बिठाना चाहते हैं।', [
    ['✅ हाँ, बैठें', () => { MP.rideWith = m.from; mpSend({ t: 'ride_accept', to: m.from }); close(); say(m.fromName + ' की कार में बैठ गए।'); }],
    ['❌ नहीं', close]
  ], true);
}
function mpGetOff() {
  const r = MP.remote.get(MP.rideWith);
  if (r && r.cd) { player.x = r.cd.x + 2.4 * Math.cos(r.cd.h); player.z = r.cd.z - 2.4 * Math.sin(r.cd.h); player.y = groundY(player.x, player.z); }
  mpSend({ t: 'ride_off', to: MP.rideWith }); MP.rideWith = null; say('कार से उतर गए।'); close();
}
