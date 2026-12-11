// CayuOS · apparence (0.4) : Cayu de référence, dossiers, icônes d'applis, boutons de fenêtre, logo.
// Tous les dessins viennent du brief design. Les couleurs passent par les variables --cayu-* (css/cayu.css).

let uid = 0;

/* ---------- Cayu (SVG de référence) ----------
   etat : ok | activite | chargement | eco | horsligne
   yeux : calme | content | occupe | endormi (par défaut selon l'état) */
const YEUX_PAR_ETAT = { ok: 'calme', activite: 'occupe', chargement: 'occupe', eco: 'endormi', horsligne: 'calme' };
const G = 'cg', J = 'cj'; // pixel galet, pixel couleur d'état
const TRAINEE = [[100, 33, 6, J, 1], [101, 41, 5, G, .95], [107, 36, 5, G, .95], [112, 29, 4, J, .9], [113, 40, 4, G, .9], [118, 33, 4, J, .85], [123, 27, 3, J, .8], [124, 37, 3, J, .75]];
const FLANC = [[88, 30, G], [88, 36, G], [88, 42, G], [88, 48, G], [88, 54, G], [88, 60, G], [88, 66, G], [88, 72, G], [94, 36, G], [94, 42, G], [94, 48, G], [94, 60, G], [94, 66, J], [106, 48, G], [100, 54, G]];
const px = ([x, y, s, c, o]) => `<rect class="${c}" x="${x}" y="${y}" width="${s}" height="${s}"${o && o !== 1 ? ` opacity="${o}"` : ''}/>`;
const YEUX = {
  calme: '<rect class="cayu-oeil" x="45.5" y="49" width="5" height="14" rx="2.5"/><rect class="cayu-oeil" x="69.5" y="49" width="5" height="14" rx="2.5"/>',
  content: '<path class="cayu-oeil-trait" d="M43 59l5-6 5 6M67 59l5-6 5 6"/>',
  occupe: '<rect class="cayu-oeil" x="48.5" y="46" width="5" height="14" rx="2.5"/><rect class="cayu-oeil" x="72.5" y="46" width="5" height="14" rx="2.5"/>',
  endormi: '<rect class="cayu-oeil" x="43" y="55" width="10" height="3.4" rx="1.7"/><rect class="cayu-oeil" x="67" y="55" width="10" height="3.4" rx="1.7"/>',
};
export function cayu(w = 120, o = {}) {
  const etat = o.etat || 'ok', yeux = o.yeux || YEUX_PAR_ETAT[etat] || 'calme', id = 'cayu-coupe-' + (++uid);
  const court = w < 32 || o.court; // sous 32 px (et favicon) : seulement les 4 premiers pixels de la traînée
  const h = Math.round(w * 116 / 136 * 10) / 10;
  return `<svg class="cayu etat-${etat}${etat === 'chargement' ? ' chargement' : ''}${o.cls ? ' ' + o.cls : ''}" viewBox="-8 -14 136 116" width="${w}" height="${h}" ${o.label ? `role="img" aria-label="${o.label}"` : 'aria-hidden="true"'}>`
    + `<defs><clipPath id="${id}"><rect x="-10" y="-10" width="98" height="120"/></clipPath></defs>`
    + `<path class="cayu-corps" d="M60 22C88 22 106 37 106 58C106 76 92 86 60 86C28 86 14 76 14 58C14 37 32 22 60 22Z" clip-path="url(#${id})"/>`
    + `<g class="cayu-trainee">${(court ? TRAINEE.slice(0, 4) : TRAINEE).map(px).join('')}</g>`
    + FLANC.map(([x, y, c]) => px([x, y, 6, c, 1])).join('')
    + YEUX[yeux]
    + '<g transform="translate(120 0) scale(-1 1)"><g class="cayu-touffe">'
    + '<path class="cayu-feuille" d="M79 24Q71 25 66 18Q74 15 79 24Z"/><path class="cayu-nervure" d="M78 23.5Q72 21 68 18.5"/>'
    + '<path class="cayu-feuille" d="M92 30Q100 32 106 25Q98 22 92 30Z"/><path class="cayu-nervure" d="M93 29.5Q99 27 104 25.5"/>'
    + '<path class="cayu-brin" stroke-width="2.3" d="M85.5 26Q86 15 85 5"/><path class="cayu-brin" stroke-width="2.1" d="M83 25Q81 17 77.5 11"/>'
    + '<path class="cayu-brin" stroke-width="2.1" d="M88 27.5Q91 19 95 13"/><path class="cayu-brin" stroke-width="1.8" d="M81 24.5Q80 21 78 18.5"/>'
    + '<path class="cayu-brin" stroke-width="1.8" d="M90 28.5Q92 25 94.5 22.5"/>'
    + '</g></g></svg>';
}

/** Logo côte à côte : Cayu (1,9 × la taille du texte), « CayuOS », pixel jade final. */
export const logo = (t = 28, o = {}) => `<span class="logo${o.sombre ? ' sombre' : ''}" style="--t:${t}px">${cayu(Math.round(t * 1.9), o)}<b>CayuOS<i class="pixel-final"></i></b></span>`;

/** Remplace chaque [data-cayu="taille"] (avec data-etat facultatif) par le dessin de Cayu. */
export function hydrateCayu(root = document) {
  root.querySelectorAll('[data-cayu]').forEach(el => {
    el.innerHTML = cayu(+el.dataset.cayu || 30, { etat: el.dataset.etat, yeux: el.dataset.yeux });
    el.removeAttribute('data-cayu');
  });
  root.querySelectorAll('[data-logo]').forEach(el => { el.outerHTML = logo(+el.dataset.logo || 28); });
}

/* ---------- dossiers (0.6) : forme de l'icône Fichiers du brief « icônes objets », teintes de dossier du brief principal ---------- */
export const dossier = (s = 48, teinte = 'sable') => `<svg class="dossier d-${teinte}" viewBox="0 0 56 56" width="${s}" height="${s}" aria-hidden="true"><path class="d-onglet" d="M6 14Q6 11 9 11H21Q23 11 24.5 13L26 15H47Q50 15 50 18V43Q50 46 47 46H9Q6 46 6 43Z"/><rect class="d-corps" x="6" y="19" width="44" height="27" rx="3"/></svg>`;

/* ---------- boutons de fenêtre (galets) ---------- */
const BTN = { m: '<path d="M7 10h6"/>', x: '<rect x="7" y="6.5" width="6" height="6" rx="1.5"/>', c: '<path d="M7.5 7l5 5M12.5 7l-5 5"/>', f: '<rect x="6" y="6.5" width="8" height="6" rx="1.2"/><path d="M10 6.5v6"/>' };
export const galetBtn = k => `<svg class="galet-${k}" viewBox="0 0 20 18" width="22" height="18" aria-hidden="true"><ellipse class="g-fond" cx="10" cy="9.5" rx="9" ry="7.5"/><g class="g-picto">${BTN[k]}</g></svg>`;

/* ---------- icônes d'applis (0.6) : les 12 SVG de référence du brief « icônes objets », copiés tels quels ----------
   Seules width et height changent selon la taille d'usage. */
const PAGE = '<path d="M16 6H34L43 15V47Q43 50 40 50H16Q13 50 13 47V9Q13 6 16 6Z" fill="';
const COIN = '<path d="M34 6V12Q34 15 37 15H43Z" fill="';
const ENGRENAGE = [0, 45, 90, 135, 180, 225, 270, 315].map(r => `<rect x="25" y="6" width="6" height="8" rx="1.5"${r ? ` transform="rotate(${r} 28 28)"` : ''}/>`).join('');
export const ICONES = {
  files: '<path d="M6 14Q6 11 9 11H21Q23 11 24.5 13L26 15H47Q50 15 50 18V43Q50 46 47 46H9Q6 46 6 43Z" fill="#C8A869"/><rect x="6" y="19" width="44" height="27" rx="3" fill="#DBBB79"/>',
  notes: '<path d="M12 10H44V37L35 46H12Q10 46 10 44V12Q10 10 12 10Z" fill="#CAA03F"/><path d="M35 46V40Q35 37 38 37H44Z" fill="#A28032"/><rect x="16" y="18" width="22" height="2" rx="1" fill="#FFFFFF"/><rect x="16" y="23" width="15" height="2" rx="1" fill="#FFFFFF"/>',
  text: PAGE + '#446FB1"/>' + COIN + '#36598E"/><rect x="18" y="22" width="20" height="2" rx="1" fill="#FFFFFF"/><rect x="18" y="27" width="20" height="2" rx="1" fill="#FFFFFF"/><rect x="18" y="32" width="20" height="2" rx="1" fill="#FFFFFF"/><rect x="18" y="37" width="12" height="2" rx="1" fill="#FFFFFF"/>',
  sheet: PAGE + '#398661"/>' + COIN + '#2E6B4E"/><path d="M18 22H38V42H18Z M18 28.5H38 M18 35H38 M25 22V42 M31.5 22V42" fill="none" stroke="#FFFFFF" stroke-width="2"/>',
  pres: '<rect x="6" y="12" width="44" height="29" rx="3" fill="#CE723F"/><rect x="6" y="41" width="44" height="3" rx="1.5" fill="#A55B32"/><rect x="17" y="29" width="4" height="6" rx="1" fill="#FFFFFF"/><rect x="24" y="24" width="4" height="11" rx="1" fill="#FFFFFF"/><rect x="31" y="20" width="4" height="15" rx="1" fill="#FFFFFF"/><rect x="38" y="26" width="4" height="9" rx="1" fill="#FFFFFF"/>',
  web: '<circle cx="28" cy="28" r="20" fill="#3587A3"/><ellipse cx="28" cy="28" rx="8" ry="20" fill="none" stroke="#FFFFFF" stroke-width="2"/><path d="M8 28H48M11 18H45M11 38H45" stroke="#FFFFFF" stroke-width="2"/>',
  calc: '<rect x="14" y="6" width="28" height="44" rx="4" fill="#515862"/><rect x="18" y="10" width="20" height="8" rx="1.5" fill="#41464E"/><g fill="#FFFFFF"><rect x="18" y="24" width="5" height="5" rx="1"/><rect x="18" y="31" width="5" height="5" rx="1"/><rect x="18" y="38" width="5" height="5" rx="1"/><rect x="25.5" y="24" width="5" height="5" rx="1"/><rect x="25.5" y="31" width="5" height="5" rx="1"/><rect x="25.5" y="38" width="5" height="5" rx="1"/><rect x="33" y="24" width="5" height="5" rx="1"/><rect x="33" y="31" width="5" height="5" rx="1"/><rect x="33" y="38" width="5" height="5" rx="1"/></g>',
  photos: '<rect x="7" y="11" width="42" height="34" rx="3" fill="#BF6A60"/><path d="M11 41L21 29L28 36L33 31L45 41Z" fill="#FFFFFF"/><circle cx="38" cy="20" r="3" fill="#FFFFFF"/>',
  pdf: PAGE + '#BA4E4E"/>' + COIN + '#953E3E"/><text x="28" y="37" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="600" font-size="9" letter-spacing="0.5" fill="#FFFFFF">PDF</text>',
  audio: '<rect x="6" y="12" width="44" height="32" rx="3" fill="#B15777"/><g fill="#FFFFFF"><rect x="13" y="25" width="3" height="6" rx="1.5"/><rect x="18" y="21" width="3" height="14" rx="1.5"/><rect x="23" y="18" width="3" height="20" rx="1.5"/><rect x="28" y="23" width="3" height="10" rx="1.5"/><rect x="33" y="20" width="3" height="16" rx="1.5"/><rect x="38" y="24" width="3" height="8" rx="1.5"/><rect x="43" y="26" width="3" height="4" rx="1.5"/></g>',
  video: '<rect x="6" y="12" width="44" height="32" rx="3" fill="#6A5CB1"/><path d="M24 21L35 28L24 35Z" fill="#FFFFFF"/>',
  settings: '<g fill="#7A8393">' + ENGRENAGE + '<circle cx="28" cy="28" r="16"/></g><circle cx="28" cy="28" r="6" fill="#FFFFFF"/>',
  // sans SVG de référence : dessinés selon les règles de dessin du brief (aplat, gris Paramètres, détails blancs de 2 px, ton foncé × 0,8)
  grid: '<g fill="#7A8393"><rect x="9" y="9" width="17" height="17" rx="3"/><rect x="30" y="9" width="17" height="17" rx="3"/><rect x="9" y="30" width="17" height="17" rx="3"/><rect x="30" y="30" width="17" height="17" rx="3"/></g>',
  trash: '<rect x="22" y="6" width="12" height="6" rx="2" fill="#626976"/><rect x="10" y="10" width="36" height="6" rx="3" fill="#7A8393"/><path d="M14 18H42L39.5 47Q39.2 50 36.2 50H19.8Q16.8 50 16.5 47Z" fill="#7A8393"/><g fill="#FFFFFF"><rect x="22" y="24" width="2" height="19" rx="1"/><rect x="27" y="24" width="2" height="19" rx="1"/><rect x="32" y="24" width="2" height="19" rx="1"/></g>',
  guide: '<circle cx="28" cy="28" r="20" fill="#7A8393"/><circle cx="28" cy="19.5" r="2.2" fill="#FFFFFF"/><rect x="26" y="25" width="4" height="14" rx="2" fill="#FFFFFF"/>',
  cursor: '<path d="M16 8L42 26L31 29L37 42L31 45L25 32L16 40Z" fill="#7A8393"/>',
};
/** Documents créés par Textes, Classeurs, Présentations et Notes (0.6) : la page du brief, couleur de l'appli, format écrit dessus. */
const COUL_DOC = { odt: ['#446FB1', '#36598E'], ods: ['#398661', '#2E6B4E'], odp: ['#CE723F', '#A55B32'], txt: ['#CAA03F', '#A28032'] };
export const docIcon = (ext, s = 48) => { const [c, f] = COUL_DOC[ext]; return `<svg class="obj" viewBox="0 0 56 56" width="${s}" height="${s}" aria-hidden="true">${PAGE}${c}"/>${COIN}${f}"/><text x="28" y="37" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="600" font-size="9" letter-spacing="0.5" fill="#FFFFFF">${ext.toUpperCase()}</text></svg>`; };
/** Page grise avec l'extension, pour les fichiers sans appli (même forme que PDF). */
export const pageExt = (ext, s = 48) => `<svg class="obj" viewBox="0 0 56 56" width="${s}" height="${s}" aria-hidden="true">${PAGE}#7A8393"/>${COIN}#626976"/><text x="28" y="37" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="600" font-size="${ext.length > 3 ? 7.5 : 9}" letter-spacing="0.5" fill="#FFFFFF">${ext}</text></svg>`;
export const appIcon = (k, s = 48) => `<svg class="obj" viewBox="0 0 56 56" width="${s}" height="${s}" aria-hidden="true">${ICONES[k] || ICONES.grid}</svg>`;

/* ---------- curseurs de réglage : remplissage jade (variable --p, de 0 à 1) ---------- */
const remplir = r => { const min = +r.min || 0, max = r.max === '' ? 100 : +r.max; r.style.setProperty('--p', max > min ? (r.value - min) / (max - min) : 0); };
export function suivreCurseurs() {
  const tous = () => document.querySelectorAll('input[type=range]').forEach(remplir);
  document.addEventListener('input', e => { if (e.target.matches?.('input[type=range]')) remplir(e.target); }, true);
  document.addEventListener('timeupdate', tous, true);
  new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) tous(); }).observe(document.body, { childList: true, subtree: true });
}
