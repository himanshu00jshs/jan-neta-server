'use strict';
/* जन नेता · मल्टीप्लेयर सर्वर: 3 अलग खेल-कमरे (room-1, room-2, room-3).
   हर कमरे में अधिकतम 12 खिलाड़ी। खिलाड़ी अपनी जगह भेजते हैं, सर्वर उसे उसी कमरे में बाँटता है। */
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8787;
const ROOMS = ['room-1', 'room-2', 'room-3'];
const MAX = 12;
const rooms = Object.fromEntries(ROOMS.map(r => [r, new Map()])); /* roomId -> Map(id -> {ws, name, x, z, h}) */
let nextId = 1;

const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const each = (room, fn, except) => { for (const [id, p] of rooms[room]) if (id !== except) fn(p, id); };
const roomList = () => ROOMS.map(r => ({ id: r, count: rooms[r].size, max: MAX }));
const clean = (s, n) => String(s || '').replace(/[<>&"']/g, '').slice(0, n);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); /* गेम दूसरे डोमेन से कमरों की सूची पढ़ता है */
  if (req.url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (req.url === '/rooms') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(roomList())); }
  const pathOnly = decodeURIComponent(req.url.split('?')[0]);
  const PUB = require('path').join(__dirname, 'public');
  const file = require('path').normalize(require('path').join(PUB, pathOnly === '/' ? '/index.html' : pathOnly));
  if (file.startsWith(PUB) && require('fs').existsSync(file) && require('fs').statSync(file).isFile()) {
    const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.css': 'text/css' };
    res.writeHead(200, { 'content-type': TYPES[require('path').extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=300' });
    return require('fs').createReadStream(file).pipe(res);
  }
  res.writeHead(404); res.end('not found');
});
const wss = new WebSocketServer({ server });

wss.on('connection', ws => {
  ws.id = null; ws.room = null; ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  send(ws, { t: 'rooms', rooms: roomList() });

  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'list') return send(ws, { t: 'rooms', rooms: roomList() });
    if (m.t === 'join') {
      if (ws.room) return;
      if (!rooms[m.room]) return send(ws, { t: 'error', msg: 'ऐसा कमरा नहीं है' });
      if (rooms[m.room].size >= MAX) return send(ws, { t: 'error', msg: 'यह कमरा भरा है, दूसरा कमरा चुनें' });
      const id = 'p' + nextId++, name = clean(m.name, 16) || 'खिलाड़ी';
      ws.id = id; ws.room = m.room;
      const me = { ws, name, x: 0, z: 0, h: 0, car: null, pax: [], ride: null };
      send(ws, { t: 'welcome', id, room: m.room, players: [...rooms[m.room]].map(([pid, p]) => ({ id: pid, name: p.name, x: p.x, z: p.z, h: p.h, car: p.car, pax: p.pax, ride: p.ride })) });
      rooms[m.room].set(id, me);
      each(m.room, (p) => send(p.ws, { t: 'join', id, name }), id);
      return;
    }
    if (!ws.room) return;
    const me = rooms[ws.room].get(ws.id); if (!me) return;
    if (m.t === 'ride_invite' || m.t === 'ride_accept' || m.t === 'ride_off') {
      const target = rooms[ws.room].get(m.to);
      if (target) send(target.ws, { t: m.t, from: ws.id, fromName: me.name });
      return;
    }
    if (m.t === 'pos') {
      me.x = +m.x || 0; me.z = +m.z || 0; me.h = +m.h || 0;
      me.car = m.car && typeof m.car === 'object' ? { x: +m.car.x || 0, y: +m.car.y || 0, z: +m.car.z || 0, h: +m.car.h || 0 } : null;
      me.pax = Array.isArray(m.pax) ? m.pax.filter(v => typeof v === 'string').slice(0, 4) : [];
      me.ride = typeof m.ride === 'string' ? m.ride : null;
      each(ws.room, p => send(p.ws, { t: 'pos', id: ws.id, x: me.x, z: me.z, h: me.h, car: me.car, pax: me.pax, ride: me.ride }), ws.id);
    } else if (m.t === 'chat') {
      const text = clean(m.text, 120); if (!text) return;
      each(ws.room, p => send(p.ws, { t: 'chat', id: ws.id, name: me.name, text }));
    }
  });

  ws.on('close', () => {
    if (!ws.room) return;
    rooms[ws.room].delete(ws.id);
    each(ws.room, p => send(p.ws, { t: 'leave', id: ws.id }));
  });
});

/* बेकार (टूटे) कनेक्शन हटाएँ */
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 25000).unref();

server.listen(PORT, () => console.log('जन नेता सर्वर चालू: पोर्ट ' + PORT + ', कमरे: ' + ROOMS.join(', ')));
