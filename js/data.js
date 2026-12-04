// ============================================================
// Synthesize This! — game content (characters, items, levels)
// Edit lines and numbers here; the engine reads everything from this file.
// ============================================================

// Characters with real art: set to true once <id>_neutral.png, <id>_happy.png,
// <id>_annoyed.png exist in assets/characters/. Until then a placeholder face is drawn.
const ART = {
  gb: true, pk: true, ranjith: true, claudia: true, riddhi: true,
  thomas: true, kairvi: true, mahima: true, shubham: true,
};
// Items and equipment drawn from the Gemini sticker sheets (assets/items/<id>.webp)
const ITEM_ART = new Set(['dosa', 'masala', 'idli', 'vada', 'sambar', 'chutney', 'coffee', 'burnt',
  'tawa', 'steamer', 'kadai', 'masalabowl', 'vial_pink', 'vial_blue', 'tube_purple', 'buffer', 'buffer2',
  'ms_data', 'laptop', 'tips_full', 'tips_empty', 'aggregate', 'cfg_tubes', 'pipette', 'vial_green',
  'synth', 'centrifuge', 'massspec', 'fridge', 'cake', 'popper', 'coin', 'scroll', 'star', 'platter',
  'trophy', 'balloons']);

// patience: multiplier on how long they wait (chill > 1, impatient < 1)
// tip: multiplier on tips
const CHARACTERS = {
  pk: {
    name: 'Prof. PK', color: '#5B7DB1', skin: '#9C6B4A', hair: '#1d1612', hairStyle: 'curly',
    modes: ['dosa', 'lab'], patience: 1.5, tip: 1.2, bossTip: 3, prefers: ['masala', 'idli', 'dosa', 'msdata', 'ppt'],
    lines: {
      dosa: {
        arrive: ['Ayushi, can the professor get some peace and a masala dosa?', 'Ayushi, can the professor get some peace and some idli?'],
        happy: ['I knew you were my best PhD student ever!'],
        annoyed: ['Two points off your candidacy exam for the delay.'],
      },
      lab: {
        arrive: ['Ayushi, can the professor get some peace and the MS data?'],
        happy: ['I knew you were my best PhD student ever!'],
        annoyed: ['Two points off your candidacy exam for the delay.'],
      },
    },
  },
  ranjith: {
    name: 'Prof. Ranjith', color: '#7A9A4B', skin: '#8A5A3C', hair: '#16110d', hairStyle: 'curly', moustache: true,
    modes: ['dosa', 'lab'], patience: 1.1, tip: 2, orderTwo: true, prefers: ['dosa', 'coffee', 'buffer'],
    lines: {
      dosa: {
        arrive: ["Let's see if my BTech student learnt anything in the lab."],
        happy: ['Ten extra points on your BTech dissertation.'],
        annoyed: ['You really need to redo your BTech.'],
      },
      lab: {
        arrive: ['Why am I in your lab?'],
        happy: ['Ten extra points on your BTech dissertation.'],
        annoyed: ['You really need to redo your BTech.'],
      },
    },
  },
  gb: {
    name: 'Prof. GB', color: '#8C5BA8', skin: '#F0CDB0', hair: '#cfcfcf', hairStyle: 'bald', glasses: true,
    modes: ['lab'], patience: 0.8, tip: 3, bigOrder: true, prefers: ['ppt', 'msdata'],
    lines: {
      lab: {
        arrive: ["Professor? Doctor? Or PhD candidate? I'm here to test you."],
        happy: ['I would have done it exactly the way you did. Brilliant. Cookies at the next lab meeting.'],
        annoyed: ['Watch out for my midnight email. Minus five on the candidacy exam.'],
      },
    },
  },
  claudia: {
    name: 'Claudia', color: '#6DAA8E', skin: '#F2D3B5', hair: '#16110d', hairStyle: 'long', glasses: true,
    modes: ['lab'], patience: 1, tip: 2, prefers: ['peptide', 'cleancap'],
    lines: {
      lab: {
        arrive: ['你好 Ayushi! Take your time, I have matcha.', '你好 Ayushi! Reviewer 2 is back. I need this super quick!'],
        happy: ["我好开心! This is amazing, you're the boss!"],
        annoyed: ['我希望你快一点... next time faster, okay? 加油!'],
      },
    },
  },
  riddhi: {
    name: 'Riddhi', color: '#D9879B', skin: '#B9835E', hair: '#16110d', hairStyle: 'bob',
    modes: ['dosa', 'lab'], patience: 1.5, tip: 1, prefers: ['idli', 'dosa', 'msdata'],
    lines: {
      dosa: {
        arrive: ['No rush, Ayushi. Whenever the dosa is ready.'],
        happy: ['Perfect, this saves my whole week.'],
        annoyed: ["It's okay... I'll make it myself tonight."],
      },
      lab: {
        arrive: ["No rush, Ayushi. Whenever the spectrum's ready."],
        happy: ['Perfect, this saves my whole week.'],
        annoyed: ["It's okay... I'll run it myself tonight."],
      },
    },
  },
  thomas: {
    name: 'Thomas', color: '#C9A43A', skin: '#F3D2B8', hair: '#E8C766', hairStyle: 'short', tall: true,
    modes: ['lab'], patience: 1.4, tip: 1, prefers: ['peptide'],
    lines: {
      lab: {
        arrive: ['Hey! Quick one before I head to MIT.'],
        happy: ["Touchdown! MIT's gonna miss this."],
        annoyed: ["Guess I'll get this at MIT."],
      },
    },
  },
  kairvi: {
    name: 'Kairvi', color: '#E0703A', skin: '#F4D2B4', hair: '#2a1a12', hairStyle: 'curlylong',
    modes: ['dosa', 'lab'], patience: 1, tip: 1.2, prefers: ['idli', 'masala'],
    lines: {
      dosa: {
        arrive: ["We should go shopping when you're done, but first, food!", "Shopping after this. But first, the order!"],
        happy: ["Omg Ayushi, you're super cool!"],
        annoyed: ["I'll go to Gujarat and back. Maybe you'll be done by then."],
      },
      lab: {
        arrive: ['I need a... centrifuge? Is that a smoothie?'],
        happy: ["Omg Ayushi, you're super cool!"],
        annoyed: ["I'll go to Gujarat and back. Maybe you'll be done by then."],
      },
    },
  },
  mahima: {
    name: 'Mahima', color: '#D4A017', skin: '#A8714E', hair: '#16110d', hairStyle: 'long',
    modes: ['dosa', 'lab'], patience: 0.75, tip: 1.3, alwaysCoffee: true, prefers: ['vada', 'dosa'],
    lines: {
      dosa: {
        arrive: ['Filter coffee. Strong. Then we talk.', "Kairvi said you're fast. Prove it."],
        happy: ["Now that's coffee. You can stay."],
        annoyed: ["Kairvi, we're leaving. Text me when the coffee exists."],
      },
      lab: {
        arrive: ['Filter coffee. Strong. Then we talk.'],
        happy: ["Now that's coffee. You can stay."],
        annoyed: ["Kairvi, we're leaving. Text me when the coffee exists."],
      },
    },
  },
  shubham: {
    name: 'Shubham', color: '#4E6E8E', skin: '#B47B57', hair: '#16110d', hairStyle: 'short', glasses: true,
    modes: [], patience: 1, tip: 1, prefers: [],
    lines: {
      any: {
        arrive: [
          'Faraday, Darwin, Dyson. None had a PhD. I simply follow in their footsteps.',
          'Mister, not Doctor. The Doctor is implied.',
          "I hold a Master's degree. Etymologically, that makes me a master.",
        ],
        happy: ['You, my friend, are a true scientist indeed.'],
        annoyed: ["No result is still a result. Write it up; it's a paper."],
      },
    },
  },
};

// Items: price in rupees (dosa mode)
const ITEMS = {
  dosa: { name: 'Dosa', price: 40 },
  masala: { name: 'Masala dosa', price: 60 },
  idli: { name: 'Idli', price: 30 },
  vada: { name: 'Vada', price: 35 },
  sambar: { name: 'Sambar', price: 20 },
  chutney: { name: 'Chutney', price: 10 },
  coffee: { name: 'Filter coffee', price: 25 },
  // lab mode (paid in citations)
  peptide: { name: 'eIF4E binder', price: 60, img: 'vial_pink' },
  msdata: { name: 'MS data', price: 80, img: 'ms_data' },
  ppt: { name: 'Lab report', price: 50, img: 'laptop' },
  cleancap: { name: 'CleanCap mRNA', price: 20, img: 'tube_purple' },
  buffer: { name: 'Buffer', price: 15, img: 'buffer' },
  crude: { name: 'Crude peptide', price: 0, img: 'cfg_tubes' },
};
const ORDER_GROUPS = {
  dosa: { mains: ['dosa', 'masala', 'idli', 'vada'], sides: ['sambar', 'chutney'] },
  lab: { mains: ['peptide', 'msdata', 'ppt'], sides: ['buffer', 'cleancap'] },
};
const CURRENCY = { dosa: { pre: '₹', post: '', icon: 'coin' }, lab: { pre: '', post: ' cites', icon: 'scroll' } };

// Station kinds:
//  cooker: tap an empty slot to start, tap when ready to collect, burns if left
//  dispenser: tap to add a portion to the plate; tap when empty to refill
//  modifier: tap to add masala to a dosa on the tawa
const STATION_TYPES = {
  tawa: { kind: 'cooker', label: 'Tawa', item: 'dosa', slots: 2, cook: 4.5, ready: 5, burnt: 'Burnt!', spoiled: 'burnt', base: 'tawa' },
  steamer: { kind: 'cooker', label: 'Idli steamer', item: 'idli', slots: 4, cook: 6, ready: 7, burnt: 'Rubbery!', plate: 'steamer' },
  fryer: { kind: 'cooker', label: 'Vada fryer', item: 'vada', slots: 2, cook: 4, ready: 4, burnt: 'Burnt!', base: 'kadai' },
  coffee: { kind: 'cooker', label: 'Filter coffee', item: 'coffee', slots: 1, cook: 4, ready: 4, burnt: 'Boiled over!' },
  masala: { kind: 'modifier', label: 'Masala', target: 'tawa', mod: 'masala', portions: 4, refill: 2.5, icon: 'masalabowl' },
  sambar: { kind: 'dispenser', label: 'Sambar', item: 'sambar', portions: 4, refill: 3 },
  chutney: { kind: 'dispenser', label: 'Chutney', item: 'chutney', portions: 5, refill: 3 },
  // lab
  synth: { kind: 'cooker', label: 'Peptide synthesizer', item: 'crude', slots: 2, cook: 5, ready: 6, burnt: 'Aggregated!', spoiled: 'aggregate', base: 'synth' },
  centrifuge: { kind: 'balance', label: 'Centrifuge', item: 'peptide', input: 'crude', slots: 2, cook: 3.5, ready: Infinity, plate: 'centrifuge' },
  massspec: { kind: 'cooker', label: 'Mass spec', item: 'msdata', input: 'peptide', tip: true, slots: 1, cook: 4, ready: 6, burnt: 'Messy spectrum!', base: 'massspec' },
  laptop: { kind: 'tapper', label: 'Laptop', item: 'ppt', step: 0.2, icon: 'laptop' },
  fridge: { kind: 'dispenser', label: 'Fridge', item: 'cleancap', portions: 4, refill: 3, icon: 'fridge' },
  buffer: { kind: 'dispenser', label: 'Buffer', item: 'buffer', tip: true, portions: 5, refill: 3 },
  tips: { kind: 'tips', label: 'Pipette tips', portions: 8, refill: 2.5, icon: 'tips_full' },
  labcoffee: { kind: 'cooker', label: 'Break-room coffee', item: 'coffee', slots: 1, cook: 4, ready: 4, burnt: 'Boiled over!' },
};

const PLATE_MAX = 5;
const SPOTS = 3;

// Levels. spawn = seconds between customers [min, max]; maxAt = customers at the counter at once
const LEVELS = {
  dosa: [
    { title: 'Opening day', duration: 90, stations: ['tawa', 'chutney'], items: ['dosa', 'chutney'],
      cast: ['kairvi', 'riddhi'], spawn: [7, 10], maxAt: 2, sides: 0.6,
      tip: 'Tap an empty pan to pour a dosa. Collect it when it glows green, before it burns.' },
    { title: 'Masala and sambar', duration: 100, stations: ['tawa', 'masala', 'sambar', 'chutney'], items: ['dosa', 'masala', 'sambar', 'chutney'],
      cast: ['kairvi', 'riddhi', 'mahima', 'pk'], spawn: [7, 10], maxAt: 2, sides: 0.5,
      tip: 'New: masala dosa. Tap the masala bowl while a dosa is on the tawa.' },
    { title: 'Idli Saturday', duration: 110, stations: ['tawa', 'masala', 'steamer', 'sambar', 'chutney'], items: ['dosa', 'masala', 'idli', 'sambar', 'chutney'],
      cast: ['kairvi', 'riddhi', 'mahima', 'pk'], spawn: [6, 9], maxAt: 3, sides: 0.5, wanderer: true,
      tip: 'New: idli. Also, Shubham may wander in and block a station with philosophy. Tap him to shoo him away.' },
    { title: 'Coffee hour', duration: 120, stations: ['tawa', 'masala', 'steamer', 'coffee', 'sambar', 'chutney'], items: ['dosa', 'masala', 'idli', 'coffee', 'sambar', 'chutney'],
      cast: ['kairvi', 'riddhi', 'mahima', 'pk', 'ranjith'], spawn: [6, 8], maxAt: 3, sides: 0.45, coffee: 0.3, wanderer: true,
      tip: 'New: filter coffee. Mahima always wants one. It boils over if you leave it.' },
    { title: 'Full house', duration: 120, stations: ['tawa', 'masala', 'steamer', 'fryer', 'coffee', 'sambar', 'chutney'], items: ['dosa', 'masala', 'idli', 'vada', 'coffee', 'sambar', 'chutney'],
      cast: ['kairvi', 'riddhi', 'mahima', 'pk', 'ranjith'], spawn: [5, 7], maxAt: 3, sides: 0.45, coffee: 0.3, wanderer: true,
      tip: 'New: vada. Everything is open. Good luck.' },
    { title: 'BOSS: The Dosa Viva', boss: true, duration: 120, stations: ['tawa', 'masala', 'steamer', 'fryer', 'coffee', 'sambar', 'chutney'], items: ['dosa', 'masala', 'idli', 'vada', 'coffee', 'sambar', 'chutney'],
      cast: ['ranjith', 'ranjith', 'kairvi', 'riddhi', 'mahima', 'pk'], spawn: [4.5, 6.5], maxAt: 3, sides: 0.5, coffee: 0.35, patienceScale: 0.85,
      tip: 'Prof. Ranjith is here, ordering two of everything and asking viva questions. When Shubham\'s button fills up, tap Summon the Master (of Science) for a rescue.' },
  ],
  lab: [
    { title: 'First week in lab', duration: 90, stations: ['fridge', 'buffer', 'tips'], items: ['cleancap', 'buffer'],
      cast: ['claudia', 'riddhi', 'thomas'], spawn: [6, 9], maxAt: 2, sides: 0.7, cameo: { id: 'gb', order: ['buffer'] }, goalScale: 2.2,
      tip: 'Grab reagents from the fridge and buffer shelf. Every pipetting step uses a tip: refill the tip box before it runs out. Prof. GB is watching.' },
    { title: 'Synthesis day', duration: 110, stations: ['synth', 'centrifuge', 'fridge', 'buffer', 'tips'], items: ['peptide', 'cleancap', 'buffer'],
      cast: ['claudia', 'riddhi', 'thomas'], spawn: [8, 11], maxAt: 2, sides: 0.4,
      tip: 'New: peptides. Synthesize, then spin the crude in the centrifuge. It only spins when balanced: load two tubes, or tap the empty side to add a balance tube.' },
    { title: 'Mass spec queue', duration: 120, stations: ['synth', 'centrifuge', 'massspec', 'fridge', 'buffer', 'tips'], items: ['peptide', 'msdata', 'cleancap', 'buffer'],
      cast: ['claudia', 'riddhi', 'thomas', 'pk'], spawn: [8, 11], maxAt: 3, sides: 0.35, wanderer: true,
      tip: 'New: MS data. Put a purified peptide into the mass spec and collect the spectrum before it gets messy. Shubham is around, too.' },
    { title: 'Lab meeting week', duration: 120, stations: ['synth', 'centrifuge', 'massspec', 'laptop', 'labcoffee', 'fridge', 'buffer', 'tips'], items: ['peptide', 'msdata', 'ppt', 'coffee', 'cleancap', 'buffer'],
      cast: ['claudia', 'riddhi', 'thomas', 'pk', 'kairvi', 'mahima'], spawn: [7, 10], maxAt: 3, sides: 0.3, coffee: 0.2, wanderer: true, deadline: 0.3,
      tip: 'New: the laptop. Tap it to write reports. Mid-shift the lab meeting PPT falls due: finish a report on the laptop before the timer ends.' },
    { title: 'Everything breaks', duration: 120, stations: ['synth', 'centrifuge', 'massspec', 'laptop', 'labcoffee', 'fridge', 'buffer', 'tips'], items: ['peptide', 'msdata', 'ppt', 'coffee', 'cleancap', 'buffer'],
      cast: ['claudia', 'riddhi', 'thomas', 'pk', 'kairvi', 'mahima', 'ranjith'], spawn: [6.5, 9], maxAt: 3, sides: 0.3, coffee: 0.2, wanderer: true, deadline: 0.35,
      tip: 'Everyone is here, including Prof. Ranjith, who is not sure why.' },
    { title: 'BOSS: Candidacy Day', boss: true, duration: 130, stations: ['synth', 'centrifuge', 'massspec', 'laptop', 'labcoffee', 'fridge', 'buffer', 'tips'], items: ['peptide', 'msdata', 'ppt', 'coffee', 'cleancap', 'buffer'],
      cast: ['gb', 'gb', 'pk', 'claudia', 'riddhi', 'thomas'], spawn: [7, 9.5], maxAt: 3, sides: 0.3, coffee: 0.15, deadline: 0.4, patienceScale: 0.9, goalScale: 0.85,
      tip: 'Prof. GB wants everything, done properly, down to the font. Prof. PK is in his lab coat. When the button fills up, Summon the Master (of Science) for a rescue.' },
  ],
};

// Bored mode: endless shifts that get faster; the shift ends after ENDLESS_LIVES walkouts
const ENDLESS_LIVES = 5;
const ENDLESS = {
  dosa: { title: 'Endless shift', endless: true, duration: 0, stations: LEVELS.dosa[4].stations, items: LEVELS.dosa[4].items,
    cast: ['kairvi', 'riddhi', 'mahima', 'pk', 'ranjith'], spawn: [6, 8.5], maxAt: 3, sides: 0.45, coffee: 0.3, wanderer: true,
    tip: 'No timer. Customers keep coming, faster and faster. Five walkouts and the shift is over.' },
  lab: { title: 'Endless shift', endless: true, duration: 0, stations: LEVELS.lab[4].stations, items: LEVELS.lab[4].items,
    cast: ['claudia', 'riddhi', 'thomas', 'pk', 'kairvi', 'mahima', 'ranjith', 'gb'], spawn: [7, 10], maxAt: 3, sides: 0.3, coffee: 0.2, wanderer: true,
    tip: 'No timer. The lab never closes. Five walkouts and the shift is over.' },
};
