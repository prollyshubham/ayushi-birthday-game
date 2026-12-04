// ============================================================
// Game engine: pure state + actions. The host runs tick() and applyAction();
// renderers only read state. This keeps co-op simple: guests send actions,
// the host sends state back.
//
// Station kinds
//   cooker    tap empty slot to start (optionally consuming an `input` from the plate),
//             tap when ready to collect, spoils if left (unless ready: Infinity)
//   balance   centrifuge: two slots, spins only when both are loaded; an empty slot
//             tapped with nothing to load gets a balance tube
//   tapper    laptop: tap repeatedly to fill progress, then tap to collect
//   dispenser tap to add a portion to the plate; tap when empty to refill
//   modifier  tap to add a topping (masala) to something on another station
//   tips      pipette tip box: a shared resource used by lab transfers; tap to refill
// ============================================================

function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function levelDef(mode, idx) { return idx === 'endless' ? ENDLESS[mode] : LEVELS[mode][idx]; }

function newGame(mode, levelIndex, opts = {}) {
  const L = levelDef(mode, levelIndex);
  const stations = L.stations.map((type, i) => {
    const T = STATION_TYPES[type];
    const st = { id: 's' + i, type, kind: T.kind, blockedBy: null };
    if (T.kind === 'cooker' || T.kind === 'balance') st.slots = Array.from({ length: T.slots }, () => ({ state: 'empty', t: 0, mod: null }));
    else if (T.kind === 'tapper') { st.progress = 0; st.ready = false; }
    else { st.portions = T.portions; st.max = T.portions; st.refillT = 0; }
    return st;
  });
  const s = {
    gameId: Math.random().toString(36).slice(2), coop: !!opts.coop,
    mode, levelIndex, title: L.title, boss: !!L.boss, endless: !!L.endless,
    duration: L.endless ? Infinity : L.duration, t: 0, running: true, over: false, modal: null, modalSeq: 0,
    money: 0, served: 0, missed: 0, combo: 0,
    stations,
    customers: [], spots: Array(SPOTS).fill(null), uid: 0,
    players: { p1: { plate: [] } },
    nextSpawn: 1.2, spawned: 0,
    wanderer: { active: false, station: null, t: 0, next: L.wanderer && !L.boss ? rand(25, 40) : Infinity, line: '' },
    master: L.boss ? { charge: 0, uses: 0, max: 2 } : null,
    deadline: L.deadline ? { at: L.duration * L.deadline, active: false, t: 0, done: false, failed: false } : null,
    events: [], evSeq: 0,
    goals: L.endless ? [0, 0, 0] : computeGoals(L, mode),
  };
  if (opts.coop) s.players.p2 = { plate: [] };
  return s;
}

function emit(s, type, data = {}) {
  s.events.push({ id: ++s.evSeq, type, ...data });
  if (s.events.length > 40) s.events.shift();
}

// --- orders ----------------------------------------------------
function makeOrder(L, charId, mode) {
  const c = CHARACTERS[charId];
  const MODE = ORDER_GROUPS[mode];
  const mains = L.items.filter(i => MODE.mains.includes(i));
  const sides = L.items.filter(i => MODE.sides.includes(i));
  const hasCoffee = L.items.includes('coffee');
  const weighted = [];
  mains.forEach(m => { weighted.push(m); if (c.prefers.includes(m)) weighted.push(m, m); });
  let needs = [];
  if (c.bigOrder && L.boss) {
    // the boss wants everything, properly
    needs = mains.slice(0, 3);
    if (sides.length) needs.push(pick(sides));
  } else {
    if (weighted.length) needs.push(pick(weighted));
    if (c.orderTwo && weighted.length) needs.push(pick(weighted));
    sides.forEach(sd => { if (Math.random() < (L.sides ?? 0.5)) needs.push(sd); });
    if (!needs.length && sides.length) needs.push(pick(sides));
  }
  if (hasCoffee && (c.alwaysCoffee || Math.random() < (L.coffee ?? 0.25))) needs.push('coffee');
  return needs.slice(0, 4);
}

function orderValue(needs) { return needs.reduce((a, i) => a + ITEMS[i].price, 0); }

function computeGoals(L, mode) {
  // Estimate a reachable total from the spawn rate and average order value.
  let sum = 0; const N = 300;
  for (let k = 0; k < N; k++) sum += orderValue(makeOrder(L, pick(L.cast), mode));
  const avg = sum / N;
  const customers = (L.duration - 8) / ((L.spawn[0] + L.spawn[1]) / 2);
  const ceiling = customers * avg * 1.35 * (L.goalScale ?? 1);
  const r = x => Math.round(x / 10) * 10;
  return [r(ceiling * 0.45), r(ceiling * 0.75), r(ceiling * 1.0)];
}

function spawnCustomer(s) {
  const L = levelDef(s.mode, s.levelIndex);
  const freeSpots = s.spots.map((x, i) => (x === null ? i : -1)).filter(i => i >= 0);
  const spot = freeSpots.length ? pick(freeSpots) : -1;
  const present = s.customers.filter(c => !c.leaving).length;
  if (spot < 0 || present >= L.maxAt) return false;
  let charId, needs;
  if (L.cameo && s.spawned === 0) { charId = L.cameo.id; needs = L.cameo.order.slice(); }
  else {
    const presentIds = s.customers.map(c => c.charId);
    let pool = L.cast.filter(id => !presentIds.includes(id));
    if (!pool.length) pool = L.cast;
    charId = pick(pool);
    needs = makeOrder(L, charId, s.mode);
  }
  const c = CHARACTERS[charId];
  const perItem = s.mode === 'lab' ? 10 : 7;
  let maxP = (22 + perItem * needs.length) * c.patience * (L.patienceScale ?? 1);
  if (L.cameo && s.spawned === 0) maxP = 40;
  if (L.endless) maxP *= Math.max(0.6, 1 - s.t / 600);
  const cust = {
    uid: ++s.uid, charId, spot, needs, got: [], patience: maxP, maxPatience: maxP,
    mood: 'neutral', leaving: 0, result: null, talk: pick(c.lines[s.mode].arrive), talkT: 3.2, v: 0,
    vivaPending: charId === 'ranjith' && Math.random() < 0.8,
  };
  s.customers.push(cust); s.spots[spot] = cust.uid; s.spawned++;
  emit(s, 'arrive', { uid: cust.uid });
  return true;
}

// --- tick --------------------------------------------------------
function tick(s, dt) {
  if (!s.running || s.modal) return;
  s.t += dt;
  const L = levelDef(s.mode, s.levelIndex);
  if (s.master && s.master.uses < s.master.max && s.master.charge < 1) s.master.charge = Math.min(1, s.master.charge + dt / 35);

  // stations
  for (const st of s.stations) {
    const T = STATION_TYPES[st.type];
    if (st.kind === 'cooker' || st.kind === 'balance') {
      for (const sl of st.slots) {
        if (sl.state === 'cooking') {
          sl.t += dt;
          if (sl.t >= T.cook) {
            sl.t = 0;
            if (sl.mod === 'balance') { sl.state = 'empty'; sl.mod = null; }
            else { sl.state = 'ready'; emit(s, 'ready', { st: st.id }); }
          }
        } else if (sl.state === 'ready' && T.ready !== Infinity) {
          sl.t += dt;
          if (sl.t >= T.ready) { sl.state = 'burnt'; sl.t = 0; emit(s, 'burn', { st: st.id, label: T.burnt }); }
        } else if (sl.state === 'loaded') sl.t += dt;
      }
    } else if (st.refillT > 0) {
      st.refillT -= dt;
      if (st.refillT <= 0) { st.refillT = 0; st.portions = st.max; emit(s, 'refilled', { st: st.id }); }
    }
  }

  // lab meeting deadline
  const d = s.deadline;
  if (d && !d.done && !d.failed) {
    if (!d.active && s.t >= d.at) { d.active = true; d.t = 50; emit(s, 'deadline'); }
    else if (d.active) {
      d.t -= dt;
      if (d.t <= 0) {
        d.active = false; d.failed = true;
        s.customers.forEach(c => { if (!c.result) c.patience *= 0.6; });
        emit(s, 'deadlineMissed');
      }
    }
  }

  // customers
  for (const c of s.customers) {
    if (c.talkT > 0) c.talkT -= dt;
    if (c.leaving > 0) { c.leaving -= dt; continue; }
    if (c.vivaPending && c.talkT <= 0 && !s.modal) {
      c.vivaPending = false;
      const q = pick(VIVA);
      const opts = Math.random() < 0.5 ? [q[1], q[2]] : [q[2], q[1]];
      s.modal = { id: ++s.modalSeq, type: 'viva', uid: c.uid, q: q[0], opts, answer: q[1] };
      emit(s, 'viva');
      return;
    }
    c.patience -= dt;
    const frac = c.patience / c.maxPatience;
    const mood = frac < 0.3 ? 'annoyed' : 'neutral';
    if (mood !== c.mood) { c.mood = mood; c.v++; }
    if (c.patience <= 0) {
      c.result = 'angry'; c.mood = 'annoyed'; c.leaving = 2.2; c.v++;
      c.talk = pick(CHARACTERS[c.charId].lines[s.mode].annoyed); c.talkT = 2.2;
      s.missed++; s.combo = 0;
      emit(s, 'angry', { uid: c.uid, charId: c.charId });
    }
  }
  const gone = s.customers.filter(c => c.result && c.leaving <= 0);
  for (const c of gone) { s.spots[c.spot] = null; }
  if (gone.length) s.customers = s.customers.filter(c => !(c.result && c.leaving <= 0));

  // spawning
  const active = s.customers.filter(c => !c.leaving).length;
  if (active === 0 && s.nextSpawn - s.t > 1.5) s.nextSpawn = s.t + 1.5;
  if (s.t >= s.nextSpawn && s.t < s.duration - 8) {
    const ramp = L.endless ? Math.max(0.45, 1 - s.t / 300) : 1;
    if (spawnCustomer(s)) s.nextSpawn = s.t + rand(L.spawn[0], L.spawn[1]) * ramp;
    else s.nextSpawn = s.t + 0.5;
  }
  if (L.endless && s.missed >= ENDLESS_LIVES) { endLevel(s); return; }

  // wanderer (Shubham)
  const w = s.wanderer;
  if (w.active) {
    w.t -= dt;
    if (w.t <= 0) endWanderer(s, false);
  } else if (s.t >= w.next && s.t < s.duration - 10) {
    const free = s.stations.filter(st => !st.blockedBy);
    if (free.length) {
      const st = pick(free);
      st.blockedBy = 'shubham';
      w.active = true; w.station = st.id; w.t = 5; w.line = pick(WANDER_LINES[s.mode]);
      emit(s, 'wander', { st: st.id });
    }
    w.next = s.t + rand(45, 70);
  }

  if (s.t >= s.duration) endLevel(s);
}

const WANDER_LINES = {
  dosa: [
    'Popper said a theory is scientific only if it can be proven wrong. That dosa is about to be very scientific.',
    'Every great experiment needs a control group. I volunteer to do nothing.',
    'Science is one percent inspiration and ninety-nine percent waiting.',
    'Is a dosa merely a crepe that went to grad school?',
    'Before you continue, a brief word on the nature of knowledge.',
    'Faraday never had a PhD. Just saying.',
  ],
  lab: [
    "Kuhn called it a paradigm shift. You'll call it 'the centrifuge exploded'.",
    'Every great experiment needs a control group. I volunteer to do nothing.',
    'Science is one percent inspiration and ninety-nine percent waiting for the mass spec.',
    'A negative result is still a result. Have you considered publishing this queue?',
    'Darwin took twenty years to publish. Your PPT can wait five seconds.',
    'Faraday never had a PhD. Just saying.',
  ],
};

function endWanderer(s, shooed) {
  const w = s.wanderer;
  const st = s.stations.find(x => x.id === w.station);
  if (st) st.blockedBy = null;
  w.active = false; w.station = null;
  emit(s, 'wanderEnd', { shooed, line: shooed ? pick(['Fine. Science waits for no one.', 'I shall philosophise elsewhere.', 'A strategic retreat.']) : '' });
}

function endLevel(s) {
  s.running = false; s.over = true; s.modal = null;
  s.stars = s.endless ? 0 : s.goals.filter(g => s.money >= g).length;
  emit(s, 'end', { stars: s.stars });
}

// tips: lab transfers need a pipette tip when the level has a tip box
function useTip(s) {
  const box = s.stations.find(x => x.kind === 'tips');
  if (!box) return true;
  if (box.portions <= 0) { emit(s, 'noTips', { st: box.id }); return false; }
  box.portions--;
  if (box.portions === 0) emit(s, 'tipsOut', { st: box.id });
  return true;
}

// --- actions ---------------------------------------------------
function applyAction(s, a) {
  if (!s.running) return;
  const P = s.players[a.pid || 'p1'];
  if (!P) return;
  if (a.type === 'answer') return answerModal(s, a);
  if (s.modal) return;
  if (a.type === 'shoo') {
    if (s.wanderer.active) endWanderer(s, true);
    return;
  }
  if (a.type === 'summon') return summonMaster(s);
  const st = a.st != null ? s.stations.find(x => x.id === a.st) : null;
  if (st && st.blockedBy) { emit(s, 'blocked', { st: st.id }); return; }
  const T = st ? STATION_TYPES[st.type] : null;
  const plateFull = () => { if (P.plate.length >= PLATE_MAX) { emit(s, 'plateFull'); return true; } return false; };

  switch (a.type) {
    case 'slot': {
      const sl = st.slots[a.i];
      if (!sl) return;
      if (sl.state === 'ready') {
        if (plateFull()) return;
        P.plate.push(sl.mod && sl.mod !== 'balance' ? sl.mod : T.item); sl.state = 'empty'; sl.mod = null; sl.t = 0;
        emit(s, 'pick', { pid: a.pid });
      } else if (sl.state === 'burnt') { sl.state = 'empty'; sl.t = 0; sl.mod = null; emit(s, 'trash'); }
      else if (sl.state === 'empty') {
        if (st.kind === 'balance') {
          const k = P.plate.indexOf(T.input);
          if (k >= 0) {
            if (!useTip(s)) return;
            P.plate.splice(k, 1); sl.state = 'loaded'; sl.mod = null; sl.t = 0; emit(s, 'load', { st: st.id });
          } else if (st.slots.some(x => x.state === 'loaded' && x.mod !== 'balance')) {
            sl.state = 'loaded'; sl.mod = 'balance'; sl.t = 0; emit(s, 'load', { st: st.id });
          } else { emit(s, 'needs', { st: st.id, item: T.input }); return; }
          if (st.slots.every(x => x.state === 'loaded')) {
            st.slots.forEach(x => { x.state = 'cooking'; x.t = 0; });
            emit(s, 'spin', { st: st.id });
          }
          return;
        }
        if (T.input) {
          const k = P.plate.indexOf(T.input);
          if (k < 0) { emit(s, 'needs', { st: st.id, item: T.input }); return; }
          if (T.tip && !useTip(s)) return;
          P.plate.splice(k, 1);
        }
        sl.state = 'cooking'; sl.t = 0; sl.mod = null; emit(s, 'start', { st: st.id, item: T.item });
      } else if (sl.state === 'loaded' && st.kind === 'balance') emit(s, 'unbalanced', { st: st.id });
      else emit(s, 'notReady', { st: st.id, i: a.i });
      break;
    }
    case 'tap': { // laptop
      if (st.ready) {
        const d = s.deadline;
        if (d && d.active) {
          d.active = false; d.done = true; st.ready = false; st.progress = 0;
          const bonus = 40; s.money += bonus;
          emit(s, 'deadlineMet', { st: st.id, bonus });
          return;
        }
        if (plateFull()) return;
        P.plate.push(T.item); st.ready = false; st.progress = 0; emit(s, 'pick', { pid: a.pid });
      } else {
        st.progress = Math.min(1, st.progress + T.step);
        emit(s, 'type', { st: st.id });
        if (st.progress >= 1) { st.ready = true; emit(s, 'ready', { st: st.id }); }
      }
      break;
    }
    case 'dispense': {
      if (st.refillT > 0) return;
      if (st.kind === 'tips') {
        if (st.portions < st.max) { st.refillT = T.refill; emit(s, 'refill', { st: st.id }); }
        return;
      }
      if (st.portions <= 0) { st.refillT = T.refill; emit(s, 'refill', { st: st.id }); return; }
      if (st.kind === 'modifier') {
        const target = s.stations.find(x => x.type === T.target);
        const sl = target && target.slots.find(x => (x.state === 'cooking' || x.state === 'ready') && !x.mod);
        if (!sl) { emit(s, 'nope', { st: st.id }); return; }
        sl.mod = T.mod; st.portions--; emit(s, 'masala');
      } else {
        if (plateFull()) return;
        if (T.tip && !useTip(s)) return;
        P.plate.push(T.item); st.portions--; emit(s, 'pick', { pid: a.pid });
      }
      if (st.portions <= 0) emit(s, 'empty', { st: st.id });
      break;
    }
    case 'discard': {
      if (a.i >= 0 && a.i < P.plate.length) { P.plate.splice(a.i, 1); emit(s, 'trash'); }
      break;
    }
    case 'serve': {
      const c = s.customers.find(x => x.uid === a.uid && !x.leaving);
      if (!c) return;
      const remaining = c.needs.slice();
      c.got.forEach(g => { const k = remaining.indexOf(g); if (k >= 0) remaining.splice(k, 1); });
      if (c.charId === 'gb' && !c.fontOk && remaining.includes('ppt') && P.plate.includes('ppt')) {
        const opts = FONT_OPTS.slice().sort(() => Math.random() - 0.5);
        s.modal = { id: ++s.modalSeq, type: 'font', uid: c.uid, pid: a.pid || 'p1', opts };
        emit(s, 'fontCheck');
        return;
      }
      let moved = 0;
      for (let k = P.plate.length - 1; k >= 0; k--) {
        const it = P.plate[k]; const r = remaining.indexOf(it);
        if (r >= 0) { remaining.splice(r, 1); c.got.push(it); P.plate.splice(k, 1); moved++; }
      }
      if (!moved) { emit(s, 'wrong', { uid: c.uid }); return; }
      c.v++;
      if (remaining.length === 0) {
        const ch = CHARACTERS[c.charId];
        const base = orderValue(c.needs);
        const frac = Math.max(0, c.patience / c.maxPatience);
        s.combo++;
        let mult = ch.tip;
        if (ch.bossTip && s.boss) mult = ch.bossTip;
        if (c.vivaBonus) mult *= 2;
        const tip = c.noTip ? 0 : Math.round(base * 0.6 * frac * mult + Math.min(s.combo, 5) * 2);
        s.money += base + tip; s.served++;
        c.result = 'happy'; c.mood = 'happy'; c.leaving = 1.8;
        c.talk = pick(ch.lines[s.mode].happy); c.talkT = 1.8;
        emit(s, 'paid', { uid: c.uid, base, tip, spot: c.spot });
      } else emit(s, 'partial', { uid: c.uid });
      break;
    }
  }
}

// --- modal questions (Prof. Ranjith's viva, Prof. GB's font check) ---------
const VIVA = [
  ['Reverse transcriptase makes DNA from…', 'RNA', 'Protein'],
  ['Fmoc groups come off with…', 'Piperidine (a base)', 'TFA (an acid)'],
  ['Dosa batter rises because of…', 'Fermentation', 'Baking soda'],
  ['A retrovirus stores its genome as…', 'RNA', 'DNA'],
  ['Peptide bonds join…', 'Amino acids', 'Nucleotides'],
  ['SDS-PAGE separates proteins by…', 'Size', 'Colour'],
  ['The central dogma runs…', 'DNA → RNA → protein', 'Protein → RNA → DNA'],
  ['eIF4E binds the mRNA…', "5′ cap", 'Poly-A tail'],
  ['In solid-phase synthesis the peptide grows on…', 'Resin beads', 'A glass slide'],
  ['A centrifuge must always be…', 'Balanced', 'Freshly painted'],
  ['A mass spectrometer measures…', 'Mass-to-charge ratio', 'Temperature'],
  ['Idli is…', 'Steamed', 'Deep fried'],
  ['Solid-phase peptide synthesis builds the chain…', 'C-terminus to N-terminus', 'N-terminus to C-terminus'],
  ['Most enzymes are…', 'Proteins', 'Sugars'],
  ['PCR makes copies of…', 'DNA', 'Lipids'],
  ['Pure water at 25 °C has a pH of…', '7', '0'],
];
const FONT_OPTS = [
  { label: 'Arial, 12 pt', css: 'Arial, Helvetica, sans-serif', size: 15, ok: false },
  { label: 'Comic Sans, 14 pt', css: '"Comic Sans MS", "Comic Neue", cursive', size: 17, ok: true },
  { label: 'Times New Roman, 11 pt', css: '"Times New Roman", Times, serif', size: 14, ok: false },
];

function answerModal(s, a) {
  const m = s.modal; if (!m || a.id !== m.id) return;
  const c = s.customers.find(x => x.uid === m.uid);
  s.modal = null;
  if (!c || c.result) return;
  const ch = CHARACTERS[c.charId];
  if (m.type === 'viva') {
    if (a.choice === m.answer) { c.vivaBonus = true; c.talk = pick(ch.lines[s.mode].happy); emit(s, 'vivaRight', { spot: c.spot }); }
    else { c.noTip = true; c.talk = 'You really need to redo your BTech.'; emit(s, 'vivaWrong', { spot: c.spot }); }
    c.talkT = 2.4; c.v++;
  } else if (m.type === 'font') {
    if (a.choice === 'ok') { c.fontOk = true; emit(s, 'fontRight', { spot: c.spot }); applyAction(s, { type: 'serve', uid: c.uid, pid: m.pid }); }
    else { c.patience *= 0.7; c.talk = 'Comic Sans. Readable for everyone, including dyslexic readers.'; c.talkT = 2.4; c.v++; emit(s, 'fontWrong', { spot: c.spot }); }
  }
}

function summonMaster(s) {
  const m = s.master;
  if (!m || m.uses >= m.max || m.charge < 1) return;
  m.uses++; m.charge = 0;
  for (const st of s.stations) {
    if (st.slots) {
      st.slots.forEach(sl => { if (sl.state === 'ready') sl.t = 0; if (sl.state === 'burnt') { sl.state = 'empty'; sl.t = 0; sl.mod = null; } });
      if (st.kind === 'balance' && st.slots.some(x => x.state === 'loaded') && st.slots.some(x => x.state === 'empty')) {
        st.slots.forEach(x => { if (x.state === 'empty') { x.state = 'loaded'; x.mod = 'balance'; } });
        st.slots.forEach(x => { x.state = 'cooking'; x.t = 0; });
      }
    }
    if (st.kind === 'tapper') { st.progress = 1; st.ready = true; }
    if (st.max != null) { st.portions = st.max; st.refillT = 0; }
  }
  s.customers.forEach(c => { if (!c.result) c.patience = Math.min(c.maxPatience, c.patience + c.maxPatience * 0.35); });
  emit(s, 'summon');
}
