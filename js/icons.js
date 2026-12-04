// Flat, thick-outline SVG art for food, stations and placeholder faces.
const OL = '#3b2a20'; // outline colour

function svg(inner, vb = '0 0 64 64') {
  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

const ICON = {
  dosa: () => svg(`
    <path d="M6 44 L56 20 Q60 30 54 40 Q40 52 10 50 Z" fill="#E9A93B" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 46 L52 26" stroke="#C47F1E" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M22 48 L54 33" stroke="#C47F1E" stroke-width="2" stroke-linecap="round" opacity=".6"/>`),
  masala: () => svg(`
    <path d="M6 44 L56 20 Q60 30 54 40 Q40 52 10 50 Z" fill="#E9A93B" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="50" cy="30" rx="7" ry="6" fill="#F6CF3A" stroke="${OL}" stroke-width="2.5"/>
    <circle cx="48" cy="29" r="1.6" fill="#5c8a2e"/><circle cx="52" cy="32" r="1.4" fill="#c0392b"/>
    <path d="M14 46 L42 33" stroke="#C47F1E" stroke-width="2.5" stroke-linecap="round"/>`),
  idli: () => svg(`
    <ellipse cx="32" cy="42" rx="22" ry="8" fill="#d9e4c8" stroke="${OL}" stroke-width="3"/>
    <path d="M12 40 Q14 22 32 21 Q50 22 52 40 Q32 48 12 40 Z" fill="#FBF8F0" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 30 Q26 27 30 28" stroke="#e5dcc6" stroke-width="2.5" stroke-linecap="round" fill="none"/>`),
  vada: () => svg(`
    <circle cx="32" cy="34" r="20" fill="#C98A3D" stroke="${OL}" stroke-width="3"/>
    <circle cx="32" cy="34" r="6.5" fill="#f6ead2" stroke="${OL}" stroke-width="3"/>
    <path d="M18 26 Q22 20 28 19" stroke="#e7b06a" stroke-width="3" stroke-linecap="round" fill="none"/>`),
  sambar: () => svg(`
    <path d="M8 30 H56 Q54 52 32 52 Q10 52 8 30 Z" fill="#cfd6dc" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="32" cy="30" rx="24" ry="6" fill="#C8642A" stroke="${OL}" stroke-width="3"/>
    <circle cx="24" cy="30" r="2.2" fill="#f2b134"/><circle cx="36" cy="29" r="2" fill="#6a9c35"/><circle cx="42" cy="31" r="1.8" fill="#a33b1f"/>`),
  chutney: () => svg(`
    <path d="M14 32 H50 Q48 50 32 50 Q16 50 14 32 Z" fill="#cfd6dc" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="32" cy="32" rx="18" ry="5" fill="#EEF3DA" stroke="${OL}" stroke-width="3"/>
    <circle cx="27" cy="32" r="1.5" fill="#4f8a2b"/><circle cx="35" cy="31" r="1.4" fill="#4f8a2b"/><circle cx="31" cy="33" r="1.2" fill="#c0392b"/>`),
  coffee: () => svg(`
    <path d="M10 46 H54 L50 56 H14 Z" fill="#cfd6dc" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M20 14 H44 L41 46 H23 Z" fill="#dfe5ea" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="32" cy="15" rx="12" ry="3.5" fill="#D9B38C" stroke="${OL}" stroke-width="2.5"/>
    <path d="M26 8 Q28 4 26 1 M34 9 Q36 5 34 2" stroke="#b9a89a" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  burnt: () => svg(`
    <circle cx="32" cy="36" r="20" fill="#4a3326" stroke="${OL}" stroke-width="3"/>
    <path d="M24 30 l4 4 m6 -6 l3 5 m-12 10 l5 -2" stroke="#2a1c14" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M22 12 Q18 6 24 2 M34 12 Q30 6 36 2 M44 14 Q40 8 46 4" stroke="#9a948e" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  rawDosa: (p) => svg(`
    <circle cx="32" cy="32" r="22" fill="${mix('#F3E6C4', '#E9A93B', p)}" stroke="${OL}" stroke-width="3"/>
    <circle cx="25" cy="27" r="2" fill="#fff" opacity=".5"/><circle cx="38" cy="36" r="1.6" fill="#fff" opacity=".5"/>`),
  rawIdli: (p) => svg(`<ellipse cx="32" cy="36" rx="20" ry="13" fill="${mix('#efe9da', '#FBF8F0', p)}" stroke="${OL}" stroke-width="3"/>`),
  rawVada: (p) => svg(`<circle cx="32" cy="32" r="19" fill="${mix('#e7cf9a', '#C98A3D', p)}" stroke="${OL}" stroke-width="3"/><circle cx="32" cy="32" r="6" fill="#d77d22" stroke="${OL}" stroke-width="3"/>`),
  rawCoffee: (p) => svg(`
    <path d="M14 22 H50 V48 Q50 54 44 54 H20 Q14 54 14 48 Z" fill="#b8c2ca" stroke="${OL}" stroke-width="3"/>
    <rect x="14" y="${48 - 24 * p}" width="36" height="${24 * p}" fill="#7a4a2a" opacity=".55"/>
    <path d="M50 30 H56 V40 H50" fill="none" stroke="${OL}" stroke-width="3"/>`),
  bin: () => svg(`<path d="M16 20 H48 L45 56 H19 Z" fill="#9aa5ad" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M12 20 H52 M26 12 H38 V20" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26 28 V48 M32 28 V48 M38 28 V48" stroke="${OL}" stroke-width="2.5"/>`),
};

// rawX icons per cooker item, used while cooking
const COOKING_ICON = { dosa: 'rawDosa', idli: 'rawIdli', vada: 'rawVada', coffee: 'rawCoffee' };

function mix(a, b, t) {
  t = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

// Placeholder chibi face until real art arrives. mood: neutral | happy | annoyed
function faceSVG(c, mood) {
  const angry = mood === 'annoyed';
  const skin = c.skin;
  let hair = '';
  switch (c.hairStyle) {
    case 'bald': hair = `<path d="M14 40 Q12 30 18 28 M50 40 Q52 30 46 28" stroke="${c.hair}" stroke-width="7" fill="none" stroke-linecap="round"/>`; break;
    case 'curly': hair = `<g fill="${c.hair}" stroke="${OL}" stroke-width="2">${[16, 23, 30, 37, 44, 49].map((x, i) => `<circle cx="${x}" cy="${20 + (i % 2) * 3}" r="7"/>`).join('')}</g>`; break;
    case 'long': hair = `<path d="M10 58 Q8 16 32 14 Q56 16 54 58 L46 58 Q48 30 32 26 Q16 30 18 58 Z" fill="${c.hair}" stroke="${OL}" stroke-width="2.5"/>`; break;
    case 'curlylong': hair = `<g fill="${c.hair}" stroke="${OL}" stroke-width="2">${[[12, 46], [11, 34], [16, 22], [26, 15], [38, 15], [48, 22], [53, 34], [52, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`; break;
    case 'bob': hair = `<path d="M10 44 Q8 14 32 14 Q56 14 54 44 L48 44 Q48 28 32 26 Q16 28 16 44 Z" fill="${c.hair}" stroke="${OL}" stroke-width="2.5"/>`; break;
    default: hair = `<path d="M13 32 Q12 14 32 13 Q52 14 51 32 Q44 22 32 23 Q20 22 13 32 Z" fill="${c.hair}" stroke="${OL}" stroke-width="2.5"/>`;
  }
  const brows = angry
    ? `<path d="M20 30 L28 33 M44 30 L36 33" stroke="${OL}" stroke-width="2.5" stroke-linecap="round"/>`
    : '';
  const eyes = mood === 'happy'
    ? `<path d="M21 37 Q24 33 27 37 M37 37 Q40 33 43 37" stroke="${OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`
    : `<circle cx="24" cy="37" r="2.8" fill="${OL}"/><circle cx="40" cy="37" r="2.8" fill="${OL}"/>`;
  const glasses = c.glasses
    ? `<circle cx="24" cy="37" r="6.5" fill="none" stroke="${OL}" stroke-width="2"/><circle cx="40" cy="37" r="6.5" fill="none" stroke="${OL}" stroke-width="2"/><path d="M30.5 37 H33.5" stroke="${OL}" stroke-width="2"/>`
    : '';
  const mouth = mood === 'happy'
    ? `<path d="M25 46 Q32 54 39 46 Z" fill="#c0392b" stroke="${OL}" stroke-width="2.2" stroke-linejoin="round"/>`
    : angry
      ? `<path d="M26 50 Q32 45 38 50" stroke="${OL}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
      : `<path d="M27 48 H37" stroke="${OL}" stroke-width="2.5" stroke-linecap="round"/>`;
  const stache = c.moustache ? `<path d="M23 45 Q32 39 41 45 Q36 44 32 46 Q28 44 23 45 Z" fill="#16110d" stroke="${OL}" stroke-width="1.5"/>` : '';
  const cheeks = mood === 'happy' ? `<circle cx="18" cy="44" r="3" fill="#f08a8a" opacity=".55"/><circle cx="46" cy="44" r="3" fill="#f08a8a" opacity=".55"/>` : '';
  const steam = angry ? `<path d="M52 12 Q56 8 54 3 M58 18 Q63 15 62 10" stroke="#e0533d" stroke-width="2.5" fill="none" stroke-linecap="round"/>` : '';
  const back = (c.hairStyle === 'long' || c.hairStyle === 'bob') ? hair : '';
  const front = (c.hairStyle === 'long' || c.hairStyle === 'bob') ? `<path d="M15 30 Q20 16 32 16 Q44 16 49 30 Q40 22 32 23 Q24 22 15 30 Z" fill="${c.hair}" stroke="${OL}" stroke-width="2.5"/>` : hair;
  return svg(`
    <path d="M10 64 Q12 52 32 52 Q52 52 54 64 Z" fill="${c.color}" stroke="${OL}" stroke-width="3"/>
    ${back}
    <circle cx="32" cy="36" r="19" fill="${skin}" stroke="${OL}" stroke-width="3"/>
    ${front}${brows}${eyes}${glasses}${cheeks}${stache}${mouth}${steam}`);
}
