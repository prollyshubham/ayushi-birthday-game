// ============================================================
// Co-op over the internet with a 4-letter room code.
// The host's phone runs the kitchen; the guest's phone sends taps and
// receives the game state about 15 times a second.
// Transport: PeerJS (WebRTC, direct phone-to-phone). For testing two tabs
// on one computer, add ?local=1 to the URL to use a BroadcastChannel instead.
// ============================================================
const NET = {
  role: null,        // 'host' | 'guest' | null
  code: null,
  connected: false,
  peer: null, conn: null, chan: null,
  onStatus: () => {},
  lastSend: 0,
};

// Optional TURN relay for networks that block direct connections
// (e.g. strict campus Wi-Fi). Paste credentials here if you set one up.
const TURN_SERVERS = [];

const PEER_PREFIX = 'synthesize-this-ayushi-';
const LOCAL = /[?&]local=1/.test(location.search);

function netCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

function loadPeerJS() {
  return new Promise((res, rej) => {
    if (window.Peer) return res();
    const sc = document.createElement('script');
    sc.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    sc.onload = res; sc.onerror = () => rej(new Error('Could not load the connection library. Check your internet.'));
    document.head.appendChild(sc);
  });
}

function peerOptions() {
  return { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, ...TURN_SERVERS] } };
}

function netSetupConn(conn) {
  NET.conn = conn;
  conn.on('open', () => { NET.connected = true; NET.onStatus('connected'); if (NET.role === 'guest') netSend({ t: 'hello' }); });
  conn.on('data', netReceive);
  conn.on('close', () => netLost());
  conn.on('error', () => netLost());
}

function netLost() {
  if (!NET.role) return;
  const wasGuest = NET.role === 'guest';
  NET.connected = false; NET.onStatus('lost');
  if (wasGuest) netLeave();
  else NET.conn = null; // host: let the partner rejoin with the same code
  else if (G && G.players.p2) { /* host keeps playing solo */ }
}

async function netHost() {
  netLeave();
  NET.role = 'host'; NET.code = netCode();
  if (LOCAL) {
    NET.chan = new BroadcastChannel('synth-' + NET.code);
    NET.chan.onmessage = e => netReceive(e.data);
    NET.onStatus('waiting');
    return;
  }
  await loadPeerJS();
  const start = () => {
    NET.peer = new Peer(PEER_PREFIX + NET.code, peerOptions());
    NET.peer.on('open', () => NET.onStatus('waiting'));
    NET.peer.on('connection', c => { if (NET.conn && NET.conn.open) { c.close(); return; } netSetupConn(c); });
    NET.peer.on('error', err => {
      if (err.type === 'unavailable-id') { NET.peer.destroy(); NET.code = netCode(); start(); }
      else NET.onStatus('error', err.message || String(err.type));
    });
  };
  start();
}

async function netJoin(code) {
  netLeave();
  NET.role = 'guest'; NET.code = code.toUpperCase().trim();
  if (LOCAL) {
    NET.chan = new BroadcastChannel('synth-' + NET.code);
    NET.chan.onmessage = e => netReceive(e.data);
    NET.connected = true; NET.onStatus('connected');
    netSend({ t: 'hello' });
    return;
  }
  await loadPeerJS();
  NET.peer = new Peer(peerOptions());
  NET.peer.on('open', () => netSetupConn(NET.peer.connect(PEER_PREFIX + NET.code, { reliable: true, serialization: 'json' })));
  NET.peer.on('error', err => NET.onStatus('error', err.type === 'peer-unavailable' ? 'No game with that code. Check the code with the host.' : (err.message || String(err.type))));
  setTimeout(() => { if (NET.role === 'guest' && !NET.connected) NET.onStatus('error', 'Could not connect. Try again, or try a different Wi-Fi or mobile data.'); }, 15000);
}

function netLeave() {
  try { if (NET.conn) NET.conn.close(); } catch (e) {}
  try { if (NET.peer) NET.peer.destroy(); } catch (e) {}
  try { if (NET.chan) { netSend({ t: 'bye' }); NET.chan.close(); } } catch (e) {}
  Object.assign(NET, { role: null, code: null, connected: false, peer: null, conn: null, chan: null });
}

function netSend(msg) {
  if (NET.chan) { NET.chan.postMessage(msg); return; }
  if (NET.conn && NET.connected) {
    try { NET.conn.send(msg); }
    catch (e) { console.error('co-op send failed', e); if (!NET.warned) { NET.warned = true; if (typeof toast === 'function') toast('Connection problem: ' + e.message, 'mail'); } }
  }
}

// host → guest: state snapshots
function netTickHost(now) {
  if (NET.role !== 'host' || !NET.connected || !G) return;
  if (now - NET.lastSend < 66) return;
  NET.lastSend = now;
  netSend({ t: 'state', s: G, paused });
}

function netReceive(msg) {
  if (!msg || !msg.t) return;
  if (NET.role === 'host') {
    if (msg.t === 'hello') { NET.connected = true; NET.onStatus('connected'); }
    else if (msg.t === 'act' && G) applyAction(G, Object.assign({}, msg.a, { pid: 'p2' }));
    else if (msg.t === 'bye') { NET.connected = false; NET.onStatus('lost'); }
  } else if (NET.role === 'guest') {
    if (msg.t === 'state') guestState(msg.s, msg.paused);
    else if (msg.t === 'home') guestHome();
    else if (msg.t === 'bye') { NET.onStatus('lost'); netLeave(); showHome(); }
  }
}
