// ============================================================
// Screens, rendering and input.
// ============================================================
const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');

let G = null;          // current game state
let paused = false;
let lastEv = 0;
let lastT = 0;
let currentMode = 'dosa';
let PID = 'p1';

// ---------- progress ----------
function loadProgress() {
  try { return JSON.parse(localStorage.getItem('synth.progress')) || { dosa: [], lab: [] }; }
  catch (e) { return { dosa: [], lab: [] }; }
}
function saveProgress(p) { try { localStorage.setItem('synth.progress', JSON.stringify(p)); } catch (e) {} }
let UNLOCK_ALL = /[?&]all=1/.test(location.search);
try { if (localStorage.getItem('synth.all') === '1') UNLOCK_ALL = true; } catch (e) {}
let logoTaps = 0; // tap the title 5 times to unlock every level (for testing)
const store = {
  get(k, d) { try { const v = localStorage.getItem('synth.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('synth.' + k, JSON.stringify(v)); } catch (e) {} },
};
let BORED = store.get('bored', false);

// ---------- character art ----------
function artId(charId) { return charId === 'pk' && G && G.boss ? 'pkboss' : charId; }
function faceHTML(charId, mood) {
  const c = CHARACTERS[charId];
  if (ART[charId]) {
    if (charId === 'shubham' && mood === 'annoyed') mood = 'neutral';
    return `<img src="assets/characters/${artId(charId)}_${mood}.webp" alt="${c.name}" draggable="false">`;
  }
  return faceSVG(c, mood);
}
function ayushiHTML(mode, mood) { return `<img src="assets/characters/ayushi_${mode}_${mood}.webp" alt="Ayushi" draggable="false">`; }
function itemHTML(id, style = '') {
  if (ITEMS[id] && ITEMS[id].img) id = ITEMS[id].img;
  if (ITEM_ART.has(id)) return `<img class="it" src="assets/items/${id}.webp" alt="" draggable="false"${style ? ` style="${style}"` : ''}>`;
  return ICON[id] ? ICON[id]() : '';
}
// preload art so nothing pops in mid-level
(function preload() {
  const ids = [];
  Object.keys(ART).forEach(k => ['neutral', 'happy', 'annoyed'].forEach(m => ids.push(`characters/${k}_${m === 'annoyed' && k === 'shubham' ? 'hero' : m}`)));
  ['pkboss_neutral', 'pkboss_happy', 'pkboss_annoyed'].forEach(x => ids.push('characters/' + x));
  ITEM_ART.forEach(x => ids.push('items/' + x));
  ids.forEach(p => { const i = new Image(); i.src = `assets/${p}.webp`; });
})();

// ---------- home ----------
function showHome() {
  G = null;
  if (NET.role === 'host' && NET.connected) netSend({ t: 'home' });
  const guest = NET.role === 'guest';
  const prog = loadProgress();
  const levels = LEVELS[currentMode];
  const cards = levels.map((L, i) => {
    const stars = prog[currentMode][i] || 0;
    const unlocked = !guest && (UNLOCK_ALL || i === 0 || (prog[currentMode][i - 1] || 0) >= 1);
    return `<button class="lvl ${L.boss ? 'boss' : ''} ${unlocked ? '' : 'locked'}" data-lvl="${i}" ${unlocked ? '' : 'disabled'}>
      <span class="n">${L.boss ? 'BOSS' : i + 1}</span>
      <span class="t">${L.boss ? L.title.replace('BOSS: ', '') : L.title}</span>
      <span class="st">${unlocked ? starStr(stars) : '🔒'}</span>
    </button>`;
  }).join('');
  app.innerHTML = `
  <div class="screen home ${currentMode}">
    <div class="logo">
      <div class="logo-icons">${itemHTML('masala')}${itemHTML('vial_pink')}</div>
      <h1>Synthesize This!</h1>
      <p class="sub">Ayushi's dosa counter &amp; peptide bench</p>
    </div>
    ${NET.role ? `<div class="coop-banner"><span>${NET.connected ? 'Playing together' : 'Connecting…'} · room <b>${NET.code}</b><br><small>${guest ? 'You are Ayushi². Ayushi picks the level.' : NET.connected ? 'Pick a level: Ayushi² joins automatically.' : 'Waiting for your partner to join…'}</small></span><button class="pill" id="leave">Leave</button></div>` : ''}
    <div class="tabs">
      <button class="tab ${currentMode === 'dosa' ? 'on' : ''}" data-mode="dosa">Dosa mode</button>
      <button class="tab ${currentMode === 'lab' ? 'on' : ''}" data-mode="lab">Lab mode</button>
    </div>
    ${BORED ? `<button class="lvl endless" id="endless"><span class="n">∞</span><span class="t">Endless shift</span><span class="st">Best: ${money(store.get('best.' + currentMode, 0), currentMode)}</span></button>` : ''}
    <div class="levels">${cards}</div>
    <div class="row">
      <button class="pill" id="howto">How to play</button>
      <button class="pill" id="credits">Credits</button>
    </div>
    <div class="row">
      <button class="pill ${BORED ? 'on' : ''}" id="bored">Bored mode: ${BORED ? 'on' : 'off'}</button>
      <button class="pill" id="snd">${SFX.on ? 'Sound on' : 'Sound off'}</button>
    </div>
    <div class="row">
      <button class="pill" id="coop">${NET.role ? 'Room ' + NET.code : 'Play together'}</button>
    </div>
  </div>`;
  $('#coop').onclick = showCoop;
  if ($('#leave')) $('#leave').onclick = () => { netSend({ t: 'bye' }); netLeave(); PID = 'p1'; showHome(); };
  if (guest && $('#endless')) $('#endless').disabled = true;
  if ($('#endless')) $('#endless').onclick = () => { SFX.unlock(); startLevel(currentMode, 'endless'); };
  $('#bored').onclick = () => { BORED = !BORED; store.set('bored', BORED); SFX.play('tap'); showHome(); };
  $('#howto').onclick = () => showTutorial();
  app.querySelectorAll('.tab').forEach(b => b.onclick = () => { currentMode = b.dataset.mode; SFX.play('tap'); showHome(); });
  app.querySelectorAll('.lvl[data-lvl]').forEach(b => b.onclick = () => { SFX.unlock(); startLevel(currentMode, +b.dataset.lvl); });
  $('#snd').onclick = () => { SFX.toggle(); showHome(); };
  $('#credits').onclick = showCredits;
  $('.logo h1').onclick = () => {
    if (++logoTaps >= 5) { UNLOCK_ALL = !UNLOCK_ALL; logoTaps = 0; try { localStorage.setItem('synth.all', UNLOCK_ALL ? '1' : '0'); } catch (e) {} showHome(); }
  };
}

function money(n, mode) { const c = CURRENCY[mode || (G && G.mode) || 'dosa']; return c.pre + n + c.post; }
function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

function labFlaskSVG() {
  return svg(`<path d="M24 6 H40 M27 6 V24 L12 52 Q10 58 16 58 H48 Q54 58 52 52 L37 24 V6" fill="#e8f4fb" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M17 44 H47 L51 52 Q52 56 48 56 H16 Q12 56 13 52 Z" fill="#7ec8a8"/><circle cx="26" cy="48" r="2.5" fill="#fff"/><circle cx="36" cy="44" r="1.8" fill="#fff"/>`);
}

const CAST_ORDER = ['gb', 'pk', 'ranjith', 'claudia', 'riddhi', 'thomas', 'kairvi', 'mahima', 'shubham'];
function showCredits() {
  const o = overlay(`<h2>Credits</h2>
    <div class="credit-star">${ayushiHTML('lab', 'happy')}<span>Starring <b>Ayushi</b></span></div>
    <div class="credit-grid">${CAST_ORDER.map(id => `<span><i>${faceHTML(id, 'happy')}</i>${CHARACTERS[id].name}</span>`).join('')}</div>
    <p class="thanks">Thank you to everyone who lent their face and their orders to this game. We hope you enjoy playing it as much as we enjoyed putting you in it.</p>
    <p class="made">Made by Shubham.</p>
    ${store.get('cake', false) ? '<button class="big alt" id="replaycake">Replay the party</button>' : ''}
    <button class="big" data-close>Back</button>`, 'credits');
  if ($('#replaycake', o)) $('#replaycake', o).onclick = () => { o.remove(); showCake(); };
}

function overlay(html, cls = '') {
  const o = document.createElement('div');
  o.className = 'overlay ' + cls;
  o.innerHTML = `<div class="card">${html}</div>`;
  app.appendChild(o);
  o.querySelectorAll('[data-close]').forEach(b => b.onclick = () => o.remove());
  return o;
}

// ---------- game ----------
let shownModal = 0;
function startLevel(mode, idx) {
  if (NET.role === 'guest') return;
  if (!store.get('tut', false)) { store.set('tut', true); return showTutorial(() => startLevel(mode, idx)); }
  G = newGame(mode, idx, { coop: NET.role === 'host' && NET.connected });
  paused = false; lastEv = 0; lastT = performance.now(); shownModal = 0;
  buildGame();
  showIntro(levelDef(mode, idx));
}

function showIntro(L) {
  paused = true;
  const o = overlay(`<div class="ayu">${ayushiHTML(G.mode, 'neutral')}</div><div class="intro-k">${L.endless ? 'Bored mode' : L.boss ? 'BOSS LEVEL' : 'Level ' + (G.levelIndex + 1)}</div>
    <h2>${L.title.replace('BOSS: ', '')}</h2>
    ${L.endless ? `<div class="goal-line">Best so far: <b>${money(store.get('best.' + G.mode, 0))}</b></div>` : `<div class="goal-line">Goal: <b>${money(G.goals[0])}</b> · ${money(G.goals[1])} · ${money(G.goals[2])}</div>`}
    <div class="menu-icons">${L.items.map(i => `<span>${itemHTML(i)}<small>${ITEMS[i].name}</small></span>`).join('')}</div>
    ${L.tip ? `<p class="newtip">${L.tip}</p>` : ''}
    <p class="howto">${G.mode === 'lab' ? 'Make it, collect it onto your tray, then tap a customer to hand it over.' : 'Cook, collect onto your plate, then tap a customer to serve.'} Tap a plate item to bin it.</p>
    <button class="big" id="go">Start!</button>`, 'intro');
  $('#go', o).onclick = () => { o.remove(); paused = false; lastT = performance.now(); SFX.unlock(); };
}

function buildGame() {
  const s = G;
  app.innerHTML = `
  <div class="screen game ${s.mode} ${s.boss ? 'bossl' : ''}">
    <header class="hud">
      <button class="icon-btn" id="pause" aria-label="Pause">❚❚</button>
      <div class="hud-mid">
        <div class="lvl-name">${s.title}</div>
        ${s.endless ? `<div class="lives"></div>` : `<div class="goalbar"><div class="fill"></div>${s.goals.map((g, i) => `<i style="left:${(g / s.goals[2]) * 100}%"></i>`).join('')}</div>`}
      </div>
      <div class="hud-r"><div class="money-row">${itemHTML(CURRENCY[s.mode].icon)}<div class="money">${money(0)}</div></div><div class="time">0:00</div></div>
    </header>
    <section class="counter">${Array.from({ length: SPOTS }, (_, i) => `<div class="spot" data-spot="${i}"></div>`).join('')}<div class="counter-front"></div></section>
    <section class="kitchen">${layoutStations(s.stations).map(([st, sp]) => stationHTML(st, sp)).join('')}</section>
    <footer class="tray ${s.master ? 'has-master' : ''}">
      ${s.master ? `<button class="master-btn" id="master"><span class="mface">${faceHTML('shubham', 'neutral')}</span><span class="mtxt">Summon the Master<br><small>(of Science)</small></span><span class="mbar"><i></i></span></button>` : ''}
      <div class="plate">${Array.from({ length: PLATE_MAX }, (_, i) => `<button class="pi" data-pi="${i}"></button>`).join('')}</div>
      <div class="tray-hint">${s.coop ? `<span class="partner"></span>` : 'Your plate · tap an item to bin it'}</div>
    </footer>
    <div class="deadline-bar" hidden></div>
    <div class="fx"></div>
  </div>`;
  $('#pause').onclick = pauseMenu;
  if ($('#master')) $('#master').onclick = () => { if (!paused) dispatch({ type: 'summon', pid: PID }); };
  const root = $('.screen.game');
  root.addEventListener('pointerdown', onTap);
  renderAll(true);
}

// Lay stations out on a 6-column grid with full rows: big cookers in pairs (half a row
// each), an odd big cooker shares its row with one small station, then smalls in threes.
function layoutStations(stations) {
  const isBig = st => (st.kind === 'cooker' || st.kind === 'balance') && st.slots.length >= 2;
  const bigs = stations.filter(isBig), smalls = stations.filter(st => !isBig(st));
  const out = [];
  for (let i = 0; i + 1 < bigs.length; i += 2) out.push([bigs[i], 3], [bigs[i + 1], 3]);
  if (bigs.length % 2) { out.push([bigs[bigs.length - 1], 3]); if (smalls.length) out.push([smalls.shift(), 3]); }
  const rem = smalls.length % 3;
  smalls.forEach((st, k) => out.push([st, k >= smalls.length - rem ? (rem === 1 ? 6 : 3) : 2]));
  return out;
}

function stationHTML(st, span) {
  const T = STATION_TYPES[st.type];
  let body = '';
  const slotBtn = i => `<button class="slot" data-st="${st.id}" data-i="${i}">${T.base ? itemHTML(T.base).replace('class="it"', 'class="base"') : ''}<div class="ic"></div><div class="hint"></div><div class="bar"><i></i></div></button>`;
  if (st.kind === 'cooker' || st.kind === 'balance') {
    const slots = st.slots.map((_, i) => slotBtn(i)).join('');
    body = T.plate
      ? `<div class="plate-wrap ${st.kind}">${itemHTML(T.plate).replace('class="it"', 'class="base"')}<div class="slots ${st.kind === 'balance' ? 'pair' : 'grid2'}">${slots}</div></div>`
      : `<div class="slots n${st.slots.length}">${slots}</div>`;
  } else if (st.kind === 'tapper') {
    body = `<button class="disp tapper" data-st="${st.id}" data-tap="1"><div class="ic">${itemHTML(T.icon)}</div><div class="prog"><i></i></div><div class="cap">Tap to type</div></button>`;
  } else {
    body = `<button class="disp" data-st="${st.id}" data-disp="1"><div class="ic">${itemHTML(T.icon || T.item)}</div><div class="dots"></div><div class="refill"><div></div></div></button>`;
  }
  return `<div class="station ${st.type} ${st.kind}" id="st-${st.id}" style="grid-column: span ${span}">
    <div class="st-label">${T.label}</div>${body}<div class="blocker" data-shoo="1"></div></div>`;
}

function masalaBowl() {
  return svg(`<path d="M10 30 H54 Q52 52 32 52 Q12 52 10 30 Z" fill="#cfd6dc" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M12 30 Q20 18 32 20 Q46 18 52 30 Z" fill="#F6CF3A" stroke="${OL}" stroke-width="3"/>
    <circle cx="24" cy="26" r="2" fill="#5c8a2e"/><circle cx="38" cy="25" r="2" fill="#c0392b"/><circle cx="31" cy="23" r="1.6" fill="#5c8a2e"/>`);
}

// ---------- input ----------
function onTap(e) {
  if (!G || paused || !G.running || G.modal) return;
  const t = e.target.closest('[data-st],[data-pi],[data-spot],[data-shoo]');
  if (!t) return;
  e.preventDefault();
  SFX.unlock();
  let a = null;
  if (t.dataset.shoo) a = { type: 'shoo' };
  else if (t.dataset.pi != null) a = { type: 'discard', i: +t.dataset.pi };
  else if (t.dataset.spot != null) {
    const uid = G.spots[+t.dataset.spot];
    if (uid) a = { type: 'serve', uid };
  } else if (t.dataset.disp) a = { type: 'dispense', st: t.dataset.st };
  else if (t.dataset.tap) a = { type: 'tap', st: t.dataset.st };
  else if (t.dataset.i != null) a = { type: 'slot', st: t.dataset.st, i: +t.dataset.i };
  if (a) { a.pid = PID; dispatch(a); bump(t); }
}
function dispatch(a) {
  if (NET.role === 'guest') netSend({ t: 'act', a });
  else applyAction(G, a);
}
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

// ---------- loop ----------
function loop(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (G && !paused && G.running && NET.role !== 'guest') tick(G, dt);
  netTickHost(now);
  if (G) { renderAll(false); handleEvents(); }
  requestAnimationFrame(loop);
}

function renderAll(force) {
  const s = G; if (!s) return;
  const root = $('.screen.game'); if (!root) return;
  // HUD
  const left = s.endless ? 0 : Math.max(0, s.duration - s.t);
  $('.time', root).textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  $('.time', root).classList.toggle('low', !s.endless && left < 15);
  $('.money', root).textContent = money(s.money);
  if (s.endless) {
    const lv = $('.lives', root); const txt = `Walkouts ${s.missed} / ${ENDLESS_LIVES}`;
    if (lv.textContent !== txt) lv.textContent = txt;
    $('.time', root).textContent = `${Math.floor(s.t / 60)}:${String(Math.floor(s.t % 60)).padStart(2, '0')}`;
  } else {
    $('.goalbar .fill', root).style.width = Math.min(100, (s.money / s.goals[2]) * 100) + '%';
    root.querySelectorAll('.goalbar i').forEach((m, i) => m.classList.toggle('hit', s.money >= s.goals[i]));
  }
  if (s.master) {
    const mb = $('#master', root);
    $('.mbar i', mb).style.width = (s.master.uses >= s.master.max ? 0 : s.master.charge * 100) + '%';
    mb.classList.toggle('full', s.master.charge >= 1 && s.master.uses < s.master.max);
    mb.classList.toggle('spent', s.master.uses >= s.master.max);
  }
  // viva / font check
  if (s.modal && shownModal !== s.modal.id) showModal(s.modal);
  if (!s.modal && shownModal) { const mo = $('.overlay.modalq'); if (mo) mo.remove(); shownModal = 0; }

  // stations
  for (const st of s.stations) {
    const el = $('#st-' + st.id, root);
    const T = STATION_TYPES[st.type];
    el.classList.toggle('blocked', !!st.blockedBy);
    if (st.kind === 'cooker' || st.kind === 'balance') {
      st.slots.forEach((sl, i) => {
        const b = el.querySelectorAll('.slot')[i];
        let key, html, p = 0;
        const out = sl.mod || T.item;
        if (sl.state === 'cooking') {
          p = sl.t / T.cook;
          const q = Math.round(p * 6) / 6;
          key = 'c' + q + (sl.mod || '');
          html = st.kind === 'balance'
            ? itemHTML(sl.mod === 'balance' ? 'crude' : T.input, sl.mod === 'balance' ? 'filter:grayscale(1) brightness(1.2);opacity:.7' : '')
            : itemHTML(out, `filter:saturate(${0.15 + 0.85 * q}) brightness(${1.45 - 0.45 * q});opacity:${0.65 + 0.35 * q};transform:scale(${0.7 + 0.3 * q})`);
        } else if (sl.state === 'ready') {
          p = sl.t / T.ready;
          key = 'r' + out;
          html = itemHTML(out);
        } else if (sl.state === 'loaded') {
          key = 'l' + (sl.mod || '');
          html = sl.mod === 'balance' ? itemHTML('crude', 'filter:grayscale(1) brightness(1.2);opacity:.7') : itemHTML(T.input);
        } else if (sl.state === 'burnt') {
          key = 'b';
          html = T.spoiled ? itemHTML(T.spoiled) : itemHTML(out, 'filter:grayscale(1) brightness(.55) sepia(.5)');
        } else { key = 'e'; html = `<span class="plus">+</span>`; }
        if (b.dataset.key !== key || force) { b.dataset.key = key; $('.ic', b).innerHTML = html; }
        ['empty', 'cooking', 'ready', 'burnt', 'loaded'].forEach(x => b.classList.toggle(x, x === sl.state));
        if (st.kind === 'balance' && i === 0) {
          const need = st.slots.some(x => x.state === 'loaded') && st.slots.some(x => x.state === 'empty');
          const lbl = $('.st-label', el); const txt = need ? 'Unbalanced: tap empty side' : T.label;
          if (lbl.textContent !== txt) { lbl.textContent = txt; lbl.classList.toggle('warnlbl', need); }
        }
        b.classList.toggle('warn', sl.state === 'ready' && p > 0.6);
        const bar = $('.bar i', b);
        bar.style.width = (sl.state === 'cooking' ? p * 100 : sl.state === 'ready' ? (1 - p) * 100 : 0) + '%';
      });
    } else if (st.kind === 'tapper') {
      const b = $('.disp', el);
      $('.prog i', b).style.width = st.progress * 100 + '%';
      b.classList.toggle('ready', st.ready);
      const due = s.deadline && s.deadline.active;
      const cap = st.ready ? (due ? 'Tap: present PPT!' : 'Tap to collect') : (due ? 'PPT due! Tap fast' : 'Tap to type');
      const cEl = $('.cap', b); if (cEl.textContent !== cap) cEl.textContent = cap;
      b.classList.toggle('due', !!due);
    } else {
      const b = $('.disp', el);
      if (st.kind === 'tips') {
        const want = st.portions > 0 ? 'tips_full' : 'tips_empty';
        if (b.dataset.icon !== want) { b.dataset.icon = want; $('.ic', b).innerHTML = itemHTML(want); }
        b.classList.toggle('low', st.portions <= 2 && st.refillT <= 0);
      }
      const dots = $('.dots', b);
      const dk = st.portions + '/' + st.max;
      if (dots.dataset.k !== dk) { dots.dataset.k = dk; dots.innerHTML = Array.from({ length: st.max }, (_, i) => `<i class="${i < st.portions ? 'on' : ''}"></i>`).join(''); }
      b.classList.toggle('empty', st.portions <= 0 && st.refillT <= 0);
      b.classList.toggle('tipsbox', st.kind === 'tips');
      b.classList.toggle('refilling', st.refillT > 0);
      $('.refill div', b).style.width = st.refillT > 0 ? (100 - (st.refillT / T.refill) * 100) + '%' : '0';
    }
    // wanderer
    const blk = $('.blocker', el);
    if (st.blockedBy) {
      if (!blk.dataset.on) {
        blk.dataset.on = '1';
        blk.innerHTML = `<div class="w-face">${faceHTML('shubham', 'neutral')}</div><div class="w-say">${s.wanderer.line}</div><div class="w-tip">tap to shoo</div>`;
      }
    } else if (blk.dataset.on) { blk.dataset.on = ''; blk.innerHTML = ''; }
  }

  // lab meeting deadline
  const dl = $('.deadline-bar', root);
  const d = s.deadline;
  if (d && d.active) { dl.hidden = false; dl.textContent = `Lab meeting PPT due in ${Math.ceil(d.t)}s · use the laptop`; dl.classList.toggle('urgent', d.t < 15); }
  else if (!dl.hidden) dl.hidden = true;

  // customers
  root.querySelectorAll('.spot').forEach((el, i) => {
    const uid = s.spots[i];
    const c = uid ? s.customers.find(x => x.uid === uid) : null;
    if (!c) { if (el.dataset.uid) { el.dataset.uid = ''; el.innerHTML = ''; el.className = 'spot'; } return; }
    const ch = CHARACTERS[c.charId];
    if (el.dataset.uid !== String(uid)) {
      el.dataset.uid = uid; el.dataset.v = '';
      el.innerHTML = `<div class="bubble"></div><div class="face"></div><div class="name">${ch.name}</div><div class="pat"><div></div></div>`;
      el.className = 'spot arrive';
    }
    const talking = c.talkT > 0;
    const vk = c.v + '|' + c.mood + '|' + (talking ? 't' : 'o');
    if (el.dataset.v !== vk) {
      el.dataset.v = vk;
      $('.face', el).innerHTML = faceHTML(c.charId, c.mood);
      const bub = $('.bubble', el);
      if (talking) { bub.className = 'bubble talk'; bub.textContent = c.talk; }
      else {
        const got = c.got.slice();
        bub.className = 'bubble order';
        bub.innerHTML = c.needs.map(n => { const k = got.indexOf(n); const done = k >= 0; if (done) got.splice(k, 1); return `<span class="oi ${done ? 'done' : ''}">${itemHTML(n)}</span>`; }).join('');
      }
    }
    const frac = Math.max(0, c.patience / c.maxPatience);
    const bar = $('.pat div', el);
    bar.style.width = (c.result ? (c.result === 'happy' ? 100 : 0) : frac * 100) + '%';
    bar.style.background = frac > 0.55 ? '#5cb85c' : frac > 0.3 ? '#f0ad4e' : '#e0533d';
    el.classList.toggle('leaving', !!c.result);
    el.classList.toggle('happy', c.result === 'happy');
    el.classList.toggle('angry', c.result === 'angry');
    el.classList.toggle('hurry', !c.result && frac < 0.3);
  });

  // partner's plate (co-op)
  if (s.coop && s.players.p2) {
    const other = PID === 'p1' ? 'p2' : 'p1';
    const op = s.players[other].plate; const ok = op.join(',');
    const pe = $('.partner', root);
    if (pe && pe.dataset.k !== ok) { pe.dataset.k = ok; pe.innerHTML = `You are ${PID === 'p1' ? 'Ayushi' : 'Ayushi²'} · ${PID === 'p1' ? 'Ayushi²' : 'Ayushi'} holds: ${op.length ? op.map(i => itemHTML(i)).join('') : 'nothing'}`; }
  }
  // plate
  if (!s.players[PID]) return;
  const plate = s.players[PID].plate;
  const pk = plate.join(',');
  const pl = $('.plate', root);
  if (pl.dataset.k !== pk || force) {
    pl.dataset.k = pk;
    pl.querySelectorAll('.pi').forEach((b, i) => { b.innerHTML = plate[i] ? itemHTML(plate[i]) : ''; b.classList.toggle('has', !!plate[i]); });
  }
}

// ---------- events → sound + popups ----------
function handleEvents() {
  const s = G;
  for (const ev of s.events) {
    if (ev.id <= lastEv) continue;
    lastEv = ev.id;
    switch (ev.type) {
      case 'start': SFX.play('start'); break;
      case 'ready': SFX.play('ready'); break;
      case 'pick': SFX.play('pick'); break;
      case 'arrive': SFX.play('arrive'); break;
      case 'trash': SFX.play('trash'); break;
      case 'refill': SFX.play('refill'); break;
      case 'masala': SFX.play('pick'); break;
      case 'burn': SFX.play('burn'); popAt('#st-' + ev.st, ev.label, 'bad'); break;
      case 'paid': SFX.play('paid'); popAt(`.spot[data-spot="${ev.spot}"]`, '+' + money(ev.base + ev.tip), 'good'); break;
      case 'angry': SFX.play('angry'); if (ev.charId === 'gb') toast(`<b>New email · Prof. GB · 11:58 PM</b><br>"We need to talk about your candidacy exam."`, 'mail'); break;
      case 'viva': SFX.play('wander'); break;
      case 'vivaRight': SFX.play('paid'); popAt(`.spot[data-spot="${ev.spot}"]`, 'Viva passed! Double tip', 'good small'); break;
      case 'vivaWrong': SFX.play('angry'); popAt(`.spot[data-spot="${ev.spot}"]`, 'Viva failed. No tip.', 'bad small'); break;
      case 'fontCheck': SFX.play('wander'); break;
      case 'fontRight': SFX.play('paid'); break;
      case 'fontWrong': SFX.play('angry'); popAt(`.spot[data-spot="${ev.spot}"]`, 'Wrong font! He is not pleased.', 'bad small'); break;
      case 'summon': SFX.play('paid'); toast(`<span class="hero">${faceHTML('shubham', 'hero')}</span><span><b>"Stand back. I have a Master's degree."</b><br>Burning things saved, bowls and tips refilled, everyone calmer.</span>`, 'heroT'); break;
      case 'wrong': SFX.play('wrong'); popAt(`.spot[data-spot="${spotOf(ev.uid)}"]`, 'Not on the order', 'bad small'); break;
      case 'partial': SFX.play('pick'); break;
      case 'plateFull': SFX.play('wrong'); popAt('.plate', 'Plate full!', 'bad small'); break;
      case 'notReady': break;
      case 'nope': SFX.play('wrong'); popAt('#st-' + ev.st, 'Put a dosa on the tawa first', 'bad small'); break;
      case 'empty': popAt('#st-' + ev.st, 'Empty! Tap to refill', 'small'); break;
      case 'blocked': SFX.play('wrong'); break;
      case 'wander': SFX.play('wander'); break;
      case 'wanderEnd': if (ev.line) popAt('.kitchen', `Shubham: "${ev.line}"`, 'small'); break;
      case 'needs': SFX.play('wrong'); popAt('#st-' + ev.st, `Needs ${ITEMS[ev.item].name.toLowerCase()} on your plate`, 'bad small'); break;
      case 'noTips': SFX.play('wrong'); popAt('#st-' + ev.st, 'Out of pipette tips! Tap to refill', 'bad small'); break;
      case 'tipsOut': popAt('#st-' + ev.st, 'Last tip used!', 'small'); break;
      case 'unbalanced': SFX.play('wrong'); popAt('#st-' + ev.st, 'Unbalanced! Tap the empty side for a balance tube', 'bad small'); break;
      case 'load': SFX.play('pick'); break;
      case 'spin': SFX.play('start'); break;
      case 'type': SFX.play('tap'); break;
      case 'deadline': SFX.play('wander'); popAt('.kitchen', 'Lab meeting PPT is due! Use the laptop.', 'bad small'); break;
      case 'deadlineMet': SFX.play('paid'); popAt('#st-' + ev.st, `PPT presented! +${money(ev.bonus)}`, 'good'); break;
      case 'deadlineMissed': SFX.play('angry'); popAt('.counter', 'Missed the lab meeting. Everyone is grumpy.', 'bad small'); break;
      case 'end': SFX.play('end'); setTimeout(showResults, 500); break;
    }
  }
}
function spotOf(uid) { const c = G.customers.find(x => x.uid === uid); return c ? c.spot : 0; }

function popAt(sel, text, cls = '') {
  const target = $(sel); const fx = $('.fx'); if (!target || !fx) return;
  const r = target.getBoundingClientRect(); const fr = fx.getBoundingClientRect();
  const p = document.createElement('div');
  p.className = 'pop ' + cls; p.textContent = text;
  p.style.left = (r.left - fr.left + r.width / 2) + 'px';
  p.style.top = (r.top - fr.top + r.height / 3) + 'px';
  fx.appendChild(p);
  setTimeout(() => p.remove(), 1400);
}

// ---------- pause / results ----------
function pauseMenu() {
  if (!G || !G.running) return;
  if (NET.role === 'guest') {
    const o = overlay(`<h2>Playing together</h2><p class="howto">Only Ayushi can pause. You can leave the game here.</p>
      <button class="big" data-close>Back to the kitchen</button><button class="big alt" id="gleave">Leave game</button>`);
    $('#gleave', o).onclick = () => { o.remove(); netSend({ t: 'bye' }); netLeave(); PID = 'p1'; showHome(); };
    return;
  }
  paused = true;
  const o = overlay(`<h2>Paused</h2>
    <button class="big" id="resume">Resume</button>
    <button class="big alt" id="restart">Restart level</button>
    <button class="big alt" id="quit">Home</button>`);
  $('#resume', o).onclick = () => { o.remove(); paused = false; lastT = performance.now(); };
  $('#restart', o).onclick = () => { o.remove(); startLevel(G.mode, G.levelIndex); };
  $('#quit', o).onclick = () => { o.remove(); showHome(); };
}

function showResults() {
  const s = G; if (!s) return;
  if (NET.role === 'guest') {
    overlay(`<div class="ayu">${ayushiHTML(s.mode, s.stars >= 1 || s.endless ? 'happy' : 'annoyed')}</div><div class="intro-k">Shift complete</div>
      ${s.endless ? '' : `<div class="stars big-stars">${[0, 1, 2].map(i => `<span class="${i < s.stars ? 'on' : ''}">★</span>`).join('')}</div>`}
      <div class="res-money">${money(s.money)}</div><div class="res-stats">Served ${s.served} · Walked out ${s.missed}</div>
      <p class="howto">Waiting for Ayushi to pick what's next…</p>`, 'results guestwait');
    return;
  }
  if (s.endless) {
    const best = store.get('best.' + s.mode, 0);
    const isBest = s.money > best; if (isBest) store.set('best.' + s.mode, s.money);
    const o = overlay(`<div class="ayu">${ayushiHTML(s.mode, isBest ? 'happy' : 'neutral')}</div><div class="intro-k">Shift over · ${Math.floor(s.t / 60)} min ${Math.floor(s.t % 60)} s</div>
      <div class="res-money">${money(s.money)}</div>
      <div class="res-stats">${isBest ? 'New personal best!' : 'Best: ' + money(best)} · Served ${s.served}</div>
      <p class="quip">Shubham: "${pick(['No result is still a result.', 'Sisyphus would be proud.', 'Science, like this shift, never truly ends.'])}"</p>
      <button class="big" id="retry">Again</button><button class="big alt" id="home">Home</button>`, 'results');
    $('#retry', o).onclick = () => { o.remove(); startLevel(s.mode, 'endless'); };
    $('#home', o).onclick = () => { o.remove(); showHome(); };
    return;
  }
  const prog = loadProgress();
  const prev = prog[s.mode][s.levelIndex] || 0;
  if (s.stars > prev) { prog[s.mode][s.levelIndex] = s.stars; saveProgress(prog); }
  const passed = s.stars >= 1;
  const hasNext = s.levelIndex + 1 < LEVELS[s.mode].length;
  const quip = passed
    ? pick(['Kairvi: "Omg Ayushi, you\'re super cool!"', 'Prof. PK: "I knew you were my best PhD student ever!"', 'Shubham: "You, my friend, are a true scientist indeed."'])
    : 'Shubham: "No result is still a result. Write it up; it\'s a paper."';
  const o = overlay(`<div class="ayu">${ayushiHTML(s.mode, passed ? 'happy' : 'annoyed')}</div><div class="intro-k">${passed ? 'Shift complete' : 'Not quite'}</div>
    <div class="stars big-stars">${[0, 1, 2].map(i => `<span class="${i < s.stars ? 'on' : ''}" style="animation-delay:${i * 0.25}s">★</span>`).join('')}</div>
    <div class="res-money">${money(s.money)}</div>
    <div class="res-stats">Served ${s.served} · Walked out ${s.missed}</div>
    <p class="quip">${quip}</p>
    ${passed && hasNext ? '<button class="big" id="next">Next level</button>' : ''}
    <button class="big ${passed && hasNext ? 'alt' : ''}" id="retry">Play again</button>
    <button class="big alt" id="home">Home</button>`, 'results');
  if (s.mode === 'lab' && s.boss && passed && !BORED && !store.get('cake', false)) {
    store.set('cake', true);
    setTimeout(() => { o.remove(); showCake(); }, 1800);
  }
  if ($('#next', o)) $('#next', o).onclick = () => { o.remove(); startLevel(s.mode, s.levelIndex + 1); };
  $('#retry', o).onclick = () => { o.remove(); startLevel(s.mode, s.levelIndex); };
  $('#home', o).onclick = () => { o.remove(); showHome(); };
}


// ---------- viva / font-check popups ----------
function showModal(m) {
  shownModal = m.id;
  const old = $('.overlay.modalq'); if (old) old.remove();
  const c = G.customers.find(x => x.uid === m.uid);
  const who = c ? c.charId : 'ranjith';
  let html;
  if (m.type === 'viva') {
    html = `<div class="ayu">${faceHTML(who, 'neutral')}</div><div class="intro-k">Pop viva</div>
      <h2 class="q">${m.q}</h2>
      ${m.opts.map(o => `<button class="big alt ans" data-a="${o}">${o}</button>`).join('')}
      <p class="howto">Right answer: double tip. Wrong: you really need to redo your BTech.</p>`;
  } else {
    html = `<div class="ayu">${faceHTML(who, 'neutral')}</div><div class="intro-k">Font check</div>
      <h2 class="q">Which font does the lab meeting PPT use?</h2>
      ${m.opts.map(o => `<button class="big alt ans" data-a="${o.ok ? 'ok' : 'no'}" style="font-family:${o.css.replace(/"/g, "'")};font-size:${o.size + 4}px;font-weight:400">${o.label}</button>`).join('')}
      <p class="howto">Prof. GB has opinions.</p>`;
  }
  const o = overlay(html, 'modalq');
  o.querySelectorAll('.ans').forEach(b => b.onclick = () => { dispatch({ type: 'answer', id: m.id, choice: b.dataset.a, pid: PID }); o.remove(); });
}

function toast(html, cls = '') {
  const root = $('.screen.game') || app;
  const t = document.createElement('div');
  t.className = 'toast ' + cls; t.innerHTML = html;
  root.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3200);
}

// ---------- How to play ----------
const TUTORIAL = [
  { title: 'Customers order', art: () => `<div class="tut-row"><div class="tut-face">${faceHTML('kairvi', 'neutral')}</div><div class="tut-bubble">${itemHTML('dosa')}${itemHTML('chutney')}</div></div><div class="tut-pat"><i></i></div>`,
    text: 'People come to the counter with an order bubble and a patience bar. Serve the whole order before the bar runs out, or they walk off annoyed.' },
  { title: 'Cook', art: () => `<div class="tut-row"><div class="tut-pan">${itemHTML('tawa')}<span>+</span></div><b class="arrow">→</b><div class="tut-pan">${itemHTML('tawa')}<span class="glow">${itemHTML('dosa')}</span></div></div>`,
    text: 'Tap an empty pan to start cooking. When it glows green, tap it again to put it on your plate. A red glow means hurry; after that it burns, and you tap it to clear it.' },
  { title: 'Serve', art: () => `<div class="tut-row"><div class="tut-plate">${itemHTML('dosa')}${itemHTML('chutney')}${itemHTML('sambar')}</div><b class="arrow">→</b><div class="tut-face sm">${faceHTML('kairvi', 'happy')}</div></div>`,
    text: 'Tap the customer. Everything on your plate that is in their order moves to them in one go. Anything else stays on your plate for the next person.' },
  { title: 'Bowls and the bin', art: () => `<div class="tut-row"><div class="tut-pan">${itemHTML('sambar')}<em>Tap to refill</em></div><div class="tut-plate one">${itemHTML('burnt')}<em>Tap to bin</em></div></div>`,
    text: 'Sambar, chutney and masala bowls run out. Tap an empty bowl to refill it. Tap anything on your plate to throw it away.' },
  { title: 'The lab', art: () => `<div class="tut-row lab">${itemHTML('synth')}<b class="arrow">→</b>${itemHTML('centrifuge')}<b class="arrow">→</b>${itemHTML('massspec')}</div>`,
    text: 'In Lab mode you synthesize a crude peptide, spin it in the centrifuge (it only spins when balanced: load two tubes or tap the empty side for a balance tube), then run it on the mass spec for MS data. Pipetting uses tips, so keep the tip box topped up, and use the laptop for reports.' },
  { title: 'Visitors', art: () => `<div class="tut-row"><div class="tut-face sm">${faceHTML('shubham', 'neutral')}</div><b class="arrow">→</b><div class="tut-face sm">${faceHTML('shubham', 'hero')}</div><div class="tut-face sm">${faceHTML('ranjith', 'neutral')}</div></div>`,
    text: 'Shubham wanders in and blocks a station with philosophy: tap him to shoo him away. On boss levels he helps instead: when his button fills, tap Summon the Master (of Science). Prof. Ranjith asks viva questions, and Prof. GB checks fonts.' },
  { title: 'Stars', art: () => `<div class="tut-row">${itemHTML('star')}${itemHTML('star')}${itemHTML('star')}</div>`,
    text: 'Earn enough before the timer ends to hit the star marks on the bar at the top. One star unlocks the next level. Turn on Bored mode for endless shifts with no timer.' },
];
function showTutorial(done) {
  let i = 0;
  const o = overlay('', 'tutorial');
  const card = $('.card', o);
  const draw = () => {
    const st = TUTORIAL[i];
    card.innerHTML = `<div class="intro-k">How to play · ${i + 1} / ${TUTORIAL.length}</div><h2>${st.title}</h2>
      <div class="tut-art">${st.art()}</div><p class="tut-text">${st.text}</p>
      <div class="row"><button class="big alt" id="tprev" ${i === 0 ? 'disabled' : ''}>Back</button><button class="big" id="tnext">${i === TUTORIAL.length - 1 ? (done ? "Let's go!" : 'Got it') : 'Next'}</button></div>`;
    $('#tprev', card).onclick = () => { if (i > 0) { i--; draw(); } };
    $('#tnext', card).onclick = () => { if (i < TUTORIAL.length - 1) { i++; draw(); } else { o.remove(); if (done) done(); } };
  };
  draw();
}

// ---------- the party ----------
const CAKE_LINES = {
  gb: 'Acceptable. Have a cookie. And some cake.',
  pk: 'Happy birthday to my best PhD student ever!',
  ranjith: 'Ten extra points. For being born.',
  claudia: '生日快乐, Ayushi! 加油!',
  riddhi: 'Happy birthday! The ring is extra shiny today.',
  thomas: 'Touchdown! Happy birthday!',
  kairvi: 'Birthday garba, then shopping!',
  mahima: 'Filter coffee and cake. Perfect.',
  shubham: 'Another trip around the sun. Empirically verified.',
};
function showCake() {
  paused = true;
  const o = document.createElement('div');
  o.className = 'cake-scene';
  o.innerHTML = `
    <div class="confetti">${Array.from({ length: 40 }, (_, k) => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * 3}s;background:${['#f2b134', '#e0533d', '#5cb85c', '#4a90d9', '#d9879b', '#8C5BA8'][k % 6]}"></i>`).join('')}</div>
    <h1 class="hb">Happy Birthday,<br>Ayushi!</h1>
    <div class="party">
      <div class="balloons l">${itemHTML('balloons')}</div><div class="balloons r">${itemHTML('balloons')}</div>
      <div class="crowd">${CAST_ORDER.map((id, k) => `<div class="guest" style="animation-delay:${0.2 + k * 0.18}s">${faceHTML(id, 'happy')}</div>`).join('')}</div>
      <div class="star-row"><div class="ayu-big">${ayushiHTML('dosa', 'happy')}</div><div class="cake-img">${itemHTML('cake')}</div><div class="popper">${itemHTML('popper')}</div></div>
    </div>
    <div class="speech"><span class="sp-face"></span><span class="sp-text"></span></div>
    <button class="big" id="cakeok">Thank you, everyone!</button>`;
  app.appendChild(o);
  SFX.play('end');
  let k = 0;
  const say = () => {
    const id = CAST_ORDER[k % CAST_ORDER.length];
    $('.sp-face', o).innerHTML = faceHTML(id, 'happy');
    $('.sp-text', o).innerHTML = `<b>${CHARACTERS[id].name}:</b> ${CAKE_LINES[id]}`;
    o.querySelectorAll('.guest').forEach((g, j) => g.classList.toggle('talking', j === k % CAST_ORDER.length));
    k++;
  };
  say();
  const iv = setInterval(say, 2600);
  $('#cakeok', o).onclick = () => { clearInterval(iv); o.remove(); showHome(); showCredits(); };
}


// ---------- co-op screens ----------
function showCoop() {
  const o = overlay('', 'coop');
  const card = $('.card', o);
  const draw = (status, msg) => {
    if (NET.role === 'host') {
      card.innerHTML = `<div class="ayu">${ayushiHTML('dosa', 'happy')}</div><div class="intro-k">Hosting</div>
        <h2>Room code</h2><div class="room-code">${NET.code || '····'}</div>
        <p class="howto">${status === 'connected' ? '<b>Ayushi² has joined!</b> Pick a level and you will both be in the kitchen.' : status === 'error' ? 'Problem: ' + msg : 'Send this code to your partner. They open the game, tap Play together, then Join.'}</p>
        <button class="big" data-close>${status === 'connected' ? 'Pick a level' : 'OK'}</button><button class="big alt" id="cancel">Stop hosting</button>`;
    } else if (NET.role === 'guest') {
      card.innerHTML = `<div class="ayu">${ayushiHTML('dosa', 'neutral')}</div><div class="intro-k">Joining ${NET.code}</div>
        <h2>${status === 'connected' ? 'Connected!' : status === 'error' ? 'Could not join' : 'Connecting…'}</h2>
        <p class="howto">${status === 'connected' ? 'You are Ayushi². The host picks the level; you will jump in automatically.' : status === 'error' ? msg : 'Hang on a few seconds.'}</p>
        <button class="big" data-close>OK</button><button class="big alt" id="cancel">Leave</button>`;
    } else {
      card.innerHTML = `<div class="intro-k">Play together</div><h2>Two Ayushis, one kitchen</h2>
        <p class="howto">One phone hosts and runs the kitchen; the other joins with a 4-letter code. Both of you can use every station.</p>
        <button class="big" id="host">Host a game</button>
        <div class="join-row"><input id="code" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="big alt" id="join">Join</button></div>
        <button class="big alt" data-close>Back</button>`;
      $('#host', card).onclick = () => { netHost().catch(e => draw('error', e.message)); draw('waiting'); };
      $('#join', card).onclick = () => { const c = $('#code', card).value; if (c.trim().length === 4) { PID = 'p2'; netJoin(c).catch(e => draw('error', e.message)); draw('connecting'); } };
    }
    card.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { o.remove(); showHome(); });
    const cancel = $('#cancel', card);
    if (cancel) cancel.onclick = () => { netSend({ t: 'bye' }); netLeave(); PID = 'p1'; o.remove(); showHome(); };
  };
  NET.onStatus = (st, msg) => {
    if (st === 'lost') { PID = NET.role === 'guest' ? 'p1' : PID; toast('Your partner disconnected.', 'mail'); }
    if (document.body.contains(o)) draw(st, msg);
    else if (st === 'connected' && NET.role === 'host' && !G) showHome();
  };
  draw(NET.connected ? 'connected' : 'waiting');
}

// guest: mirror the host's game
function guestState(s, hostPaused) {
  if (!G || G.gameId !== s.gameId) {
    app.querySelectorAll('.overlay').forEach(x => x.remove());
    G = s; lastEv = s.events.length ? s.events[s.events.length - 1].id : 0; shownModal = 0;
    buildGame();
  } else G = s;
  const wait = $('.overlay.waithost');
  if (hostPaused && !G.over && !wait) overlay(`<div class="ayu">${ayushiHTML(G.mode, 'neutral')}</div><h2>${G.title.replace('BOSS: ', '')}</h2><p class="howto">You are <b>Ayushi²</b>. Waiting for Ayushi to start…</p>`, 'waithost');
  if (!hostPaused && wait) wait.remove();
}
function guestHome() { G = null; showHome(); }
// ---------- boot ----------
document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.running && !paused && NET.role !== 'guest') pauseMenu(); });
showHome();
requestAnimationFrame(t => { lastT = t; loop(t); });
