'use strict';
/* मल्टीप्लेयर: 3 खेल-कमरे (सर्वर पर). खिलाड़ी अपनी जगह भेजते हैं, दूसरे खिलाड़ी दुनिया में दिखते हैं, कमरे में चैट होती है. */

const MP_BASE = window.JN_SERVER || 'https://jan-neta-server.onrender.com';
const MP = { ws: null, id: null, room: null, name: '', remote: new Map(), chat: [], sendT: 0, open: false };

function mpMenu() {
  if (MP.open) return mpRoomPanel();
  panel('🌐 मल्टीप्लेयर', 'कमरे की सूची सर्वर से आ रही है… पहली बार 30-60 सेकंड लग सकते हैं (सर्वर जाग रहा है).', []);
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 60000);
  fetch(MP_BASE + '/rooms', { signal: ac.signal, cache: 'no-store' }).then(r => { clearTimeout(tm); if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(rooms => {
    const name = localStorage.getItem('jn_mp_name') || 'खिलाड़ी ' + Math.floor(Math.random() * 900 + 100);
    const rows = rooms.map(r => [r.id + ' · ' + r.count + '/' + r.max + ' खिलाड़ी', () => mpJoin(r.id, $('mpname') ? $('mpname').value : name), r.count >= r.max]);
    panel('🌐 मल्टीप्लेयर · कमरा चुनें', '<input id="mpname" maxlength="16" value="' + name.replace(/"/g, '') + '" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid #94a3b8">' +
      '<br><small>फ़्री सर्वर कुछ देर बिना खिलाड़ी के सो जाता है, पहला कनेक्शन धीमा हो सकता है।</small>', rows.concat([['⬅️ वापस', close]]));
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
    m.players.forEach(p => mpAddRemote(p.id, p.name, p.x, p.z, p.h));
    say('कमरा ' + m.room + ' में जुड़ गए। खिलाड़ी: ' + (MP.remote.size + 1));
    mpChatPanel();
  } else if (m.t === 'join') { mpAddRemote(m.id, m.name, 0, 0, 0); say(m.name + ' कमरे में आए।'); }
  else if (m.t === 'leave') { mpRemoveRemote(m.id); }
  else if (m.t === 'pos') { const r = MP.remote.get(m.id); if (r) { r.tx = m.x; r.tz = m.z; r.th = m.h; } }
  else if (m.t === 'chat') { MP.chat = MP.chat.concat([[m.name, m.text]]).slice(-10); say(m.name + ': ' + m.text); mpChatRefresh(); }
  else if (m.t === 'error') { say(m.msg); }
}

function mpAddRemote(id, name, x, z, h) {
  if (id === MP.id || MP.remote.has(id)) return;
  const pm = makePerson(BRIGHT[Math.floor(Math.random() * BRIGHT.length)]);
  const tag = label(name, '#e0f2fe', 1.6); tag.position.set(0, 2.25, 0); pm.g.add(tag);
  pm.g.position.set(x, groundY(x, z), z); pm.g.rotation.y = h;
  MP.remote.set(id, { g: pm.g, tx: x, tz: z, th: h, name });
}
function mpRemoveRemote(id) {
  const r = MP.remote.get(id); if (!r) return;
  scene.remove(r.g); MP.remote.delete(id);
}
function mpCleanup() {
  MP.remote.forEach(r => scene.remove(r.g)); MP.remote.clear();
  MP.open = false; MP.room = null; MP.id = null;
  if (MP.ws) { try { MP.ws.close(); } catch (e) {} MP.ws = null; }
}
function mpLeave() { mpCleanup(); say('मल्टीप्लेयर से बाहर निकल गए।'); close(); }

/* हर फ़्रेम: दूसरों को सहज चलाना और अपनी जगह हर 100 ms में भेजना */
function mpTick(dt) {
  if (!MP.open) return;
  MP.remote.forEach(r => {
    const k = Math.min(1, dt * 8);
    r.g.position.x += (r.tx - r.g.position.x) * k;
    r.g.position.z += (r.tz - r.g.position.z) * k;
    r.g.position.y = groundY(r.g.position.x, r.g.position.z);
    r.g.rotation.y = r.th;
  });
  MP.sendT -= dt;
  if (MP.sendT <= 0 && MP.ws && MP.ws.readyState === 1) {
    MP.sendT = .1;
    MP.ws.send(JSON.stringify({ t: 'pos', x: player.x, z: player.z, h: player.h }));
  }
}

function mpChatPanel() {
  panel('🌐 कमरा ' + MP.room, '<div id="mplog" style="max-height:30vh;overflow:auto;text-align:left;font-size:.92em;line-height:1.45;margin-bottom:8px"></div>' +
    '<input id="mpmsg" maxlength="120" autocomplete="off" placeholder="कुछ लिखें…" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff">' +
    '<br><small>खिलाड़ी: ' + (MP.remote.size + 1) + ' / 12</small>', [
      ['💬 भेजें', () => mpChatSend()],
      ['👥 खिलाड़ी और पार्टी', mpPlayersPanel],
      ['🚪 कमरे से बाहर', mpLeave]
    ], true);
  mpChatRefresh();
  const inp = $('mpmsg');
  if (inp) { inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); mpChatSend(); } }; inp.focus(); }
}
/* कमरे के खिलाड़ियों की सूची: दोस्त को अपनी पार्टी का सदस्य बनाएँ */
function mpPlayersPanel() {
  const rows = [...MP.remote.entries()].map(([id, r]) => {
    const already = S.members.some(m => m.mp && m.n === r.name);
    return ['🤝 ' + r.name + (already ? ' (पार्टी में है)' : ' को पार्टी में जोड़ें'), () => mpAddToParty(id), already || !S.party];
  });
  const head = S.party ? 'आपकी पार्टी: ' + S.party + ' · सदस्य: ' + S.members.length : 'पहले निर्वाचन आयोग में पार्टी बनाएँ, तब दोस्तों को जोड़ सकेंगे।';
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
function mpChatRefresh() {
  const log = $('mplog'); if (!log) return;
  log.innerHTML = MP.chat.map(([n, t]) => '<div><b style="color:#1d4ed8">' + n.replace(/</g, '&lt;') + ':</b> ' + t.replace(/</g, '&lt;') + '</div>').join('') || '<i>अभी कोई संदेश नहीं।</i>';
}
function mpChatSend() {
  const inp = $('mpmsg'), text = inp ? inp.value.trim() : '';
  if (!text || !MP.ws || MP.ws.readyState !== 1) return;
  MP.ws.send(JSON.stringify({ t: 'chat', text }));
  if (inp) inp.value = '';
}
