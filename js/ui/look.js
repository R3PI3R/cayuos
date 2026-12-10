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

/* ---------- dossiers ---------- */
export const DOSSIER_TEINTE = { bureau: 'galet', documents: 'jade', telechargements: 'sable', 'f-notes': 'sable', 'f-textes': 'sable', 'f-images': 'petale', 'f-musique': 'petale' };
export const dossier = (s = 56, teinte = 'jade') => `<svg class="dossier d-${teinte}" viewBox="0 0 64 52" width="${s}" height="${Math.round(s * 52 / 64)}" aria-hidden="true"><path class="d-onglet" d="M4 10Q4 6 8 6H24Q27 6 29 9L31 12H56Q60 12 60 16V44Q60 48 56 48H8Q4 48 4 44Z"/><rect class="d-corps" x="4" y="17" width="56" height="31" rx="6"/></svg>`;

/* ---------- boutons de fenêtre (galets) ---------- */
const BTN = { m: '<path d="M7 10h6"/>', x: '<rect x="7" y="6.5" width="6" height="6" rx="1.5"/>', c: '<path d="M7.5 7l5 5M12.5 7l-5 5"/>' };
export const galetBtn = k => `<svg viewBox="0 0 20 18" width="22" height="18" aria-hidden="true"><ellipse class="g-fond" cx="10" cy="9.5" rx="9" ry="7.5"/><g class="g-picto">${BTN[k]}</g></svg>`;

/* ---------- icônes d'applis (gabarit 56 × 56) ---------- */
export const PICTO = {
  files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  notes: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  settings: '<path d="M4 7h16M4 12h16M4 17h16"/><circle class="p-teinte" cx="9" cy="7" r="2"/><circle class="p-teinte" cx="15" cy="12" r="2"/><circle class="p-teinte" cx="7" cy="17" r="2"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><ellipse cx="12" cy="12" rx="4" ry="9"/>',
  photos: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 17l4-5 3 3 2-2 3 4"/><circle cx="15.5" cy="9.5" r="1.5"/>',
  audio: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10l3 2-3 2M12 15h5"/>',
  messages: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-4 4v-4H6a2 2 0 0 1-2-2z"/>',
  trash: '<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/>',
  // pictogrammes CayuOS redessinés dans le même style (grille 24, trait 1,9)
  text: '<path d="M7 3h7l4 4v14H7z"/><path d="M9.5 11h6M9.5 14.5h6M9.5 18h4"/>',
  sheet: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.5h16M4 14.5h16M10 4v16"/>',
  pres: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8.5 20h7M7.5 8.5h6M7.5 11.5h4"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7"/><path class="p-points" d="M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01M9 18.5h.01M12 18.5h.01M15 18.5h.01"/>',
  pdf: '<path d="M7 3h7l4 4v14H7z"/><path d="M9.5 13h6M9.5 16.5h4"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10.5l6-3.5v10l-6-3.5"/>',
  guide: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  cursor: '<path d="M6 3.5l12 7.5-5.2 1.4 3 5.6-2.6 1.4-3-5.6L6 17.5z"/>',
  grid: '<path class="p-points" d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01"/>',
};
/** Teinte moyenne de chaque appli (la plus proche du tableau du brief pour les applis CayuOS). */
export const TEINTE = { files: 'jade', text: 'jade', guide: 'jade', notes: 'sable', photos: 'sable', pres: 'sable', pdf: 'sable', sheet: 'petale', audio: 'lilas', video: 'lilas', web: 'ciel', calc: 'terminal', settings: 'galet', trash: 'galet', grid: 'galet', cursor: 'galet' };
export const appIcon = (k, s = 56) => `<svg class="appi t-${TEINTE[k] || 'galet'}" viewBox="0 0 56 56" width="${s}" height="${s}" aria-hidden="true"><rect class="a-fond" x="0.75" y="0.75" width="54.5" height="54.5" rx="16.5"/><g class="a-picto" transform="translate(14 14) scale(1.17)">${PICTO[k] || ''}</g></svg>`;

/* ---------- curseurs de réglage : remplissage jade (variable --p, de 0 à 1) ---------- */
const remplir = r => { const min = +r.min || 0, max = r.max === '' ? 100 : +r.max; r.style.setProperty('--p', max > min ? (r.value - min) / (max - min) : 0); };
export function suivreCurseurs() {
  const tous = () => document.querySelectorAll('input[type=range]').forEach(remplir);
  document.addEventListener('input', e => { if (e.target.matches?.('input[type=range]')) remplir(e.target); }, true);
  document.addEventListener('timeupdate', tous, true);
  new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) tous(); }).observe(document.body, { childList: true, subtree: true });
}
