// CayuOS · interface · éléments partagés (icônes, dialogues, menus, notifications)

import { D, hydrate, shareFile, fileFor, copyBlobs, emit, save } from './data.js';
import { LABEL, BINARY } from '../core/fs.js';
import { ev, fmt, COLS } from '../core/formulas.js';
import { cayu, dossier, appIcon, pageExt } from './look.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Registre partagé entre modules (évite les imports circulaires). */
export const X = { mode: 'home', fclip: null };

export const G = { files: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z"/>', web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17"/>', text: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M9.5 11h6M9.5 14.5h6M9.5 18h4"/>', notes: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>', sheet: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9.5h16M4 14.5h16M10 4v16"/>', pres: '<rect x="3.5" y="4.5" width="17" height="11" rx="2"/><path d="M12 15.5V20M8.5 20h7M7.5 9h6M7.5 12h4"/>', calc: '<rect x="5.5" y="3" width="13" height="18" rx="2.5"/><path d="M8.5 7h7M9 11.5h.01M12 11.5h.01M15 11.5h.01M9 15h.01M12 15h.01M15 15h.01M9 18h.01M12 18h.01M15 18h.01"/>', photos: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8"/>', pdf: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M9.5 13h6M9.5 16.5h4"/>', audio: '<path d="M9.5 17.5V6l10-2v11.5"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/>', video: '<rect x="3.5" y="6" width="12" height="12" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>', grid: '<path d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01"/>', trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l1 13h9l1-13M9.5 7V4.5h5V7"/>', guide: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>', cursor: '<path d="M6 3.5l12 7.5-5.2 1.4 3 5.6-2.6 1.4-3-5.6L6 17.5z"/>', home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5"/>', back: '<path d="M14.5 6l-6 6 6 6"/>', fwd: '<path d="M9.5 6l6 6-6 6"/>', reload: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V9h-4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', list: '<path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01"/>', gridv: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', al: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', ac: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>', more: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', sort: '<path d="M7 4v16M4 17l3 3 3-3M14 6h6M14 11h4M14 16h2"/>', move: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z"/><path d="M10 13h6M13.5 10.5L16 13l-2.5 2.5"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>', rename: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', select: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>', download: '<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>' };
const DOTS = ['calc', 'grid', 'more', 'list'];
export const ic = (n, s = 18, w) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || (DOTS.includes(n) ? 2.4 : 1.8)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[n]}</svg>`;

export const APPS = {
  files: { t: 'Fichiers', w: 760, h: 480 },
  web: { t: 'Navigateur', w: 840, h: 560 },
  text: { t: 'Textes', w: 760, h: 580, type: 'doc', noun: 'document texte', nouns: 'textes' },
  sheet: { t: 'Classeurs', w: 800, h: 500, type: 'sheet', noun: 'classeur', nouns: 'classeurs' },
  pres: { t: 'Présentations', w: 860, h: 560, type: 'pres', noun: 'présentation', nouns: 'présentations' },
  notes: { t: 'Notes', w: 720, h: 480, type: 'note', noun: 'note', nouns: 'notes' },
  calc: { t: 'Calculatrice', w: 290, h: 430, one: 1 },
  photos: { t: 'Photos', w: 640, h: 470 },
  pdf: { t: 'Visionneuse PDF', w: 700, h: 560 },
  audio: { t: 'Musiques', w: 620, h: 440 },
  video: { t: 'Vidéos', w: 760, h: 500 },
  settings: { t: 'Paramètres', w: 660, h: 560, one: 1 },
  guide: { t: 'Bienvenue', w: 540, h: 520, one: 1, hide: 1 },
};
export const APP_FOR = { doc: 'text', sheet: 'sheet', pres: 'pres', note: 'notes', img: 'photos', pdf: 'pdf', audio: 'audio', video: 'video' };
export const appIc = (k, s = 52) => `<span class="aic" style="width:${s}px;height:${s}px">${appIcon(k, s)}</span>`;

/* ---------- formats d'affichage ---------- */
export const fsize = b => (b < 1024 ? b + ' o' : b < 1048576 ? (b / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Ko' : b < 1073741824 ? (b / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo' : (b / 1073741824).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Go');
export const fdate = t => {
  const d = new Date(t), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return same ? 'Aujourd’hui, ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
export const subOf = n => {
  if (n.type === 'trashf') { const k = D.fs.trashed().length; return k ? `${k} élément${k > 1 ? 's' : ''}` : 'Vide'; }
  if (n.type === 'notesf') { const k = notesApp().length; return k ? `${k} note${k > 1 ? 's' : ''}` : 'Aucune note'; }
  if (n.type === 'folder') { const k = D.fs.kids(n.id).length; return k ? `${k} élément${k > 1 ? 's' : ''}` : 'Vide'; }
  return fsize(D.fs.sizeOf(n));
};

/** Dossiers jaune sable par défaut ; chaque dossier peut prendre une autre couleur de la charte (0.5). */
export const COULEURS_DOSSIER = [['sable', 'Jaune'], ['jade', 'Jade'], ['galet', 'Galet'], ['petale', 'Pétale']];
const FOLDER = (s, id) => dossier(s, D.state.N[id]?.tint || 'sable');
/** Élément de menu « Couleur » pour des dossiers (grisé si la sélection contient autre chose). */
export function menuCouleur(ids) {
  const ok = ids.length && ids.every(i => D.state.N[i]?.type === 'folder');
  const cur = ok && ids.length === 1 ? (D.state.N[ids[0]].tint || 'sable') : null;
  return ['Couleur', '', null, !ok, COULEURS_DOSSIER.map(([k, l]) => [(cur === k ? '✓ ' : '') + l, '', () => ids.forEach(i => D.fs.touch(i, { tint: k }))])];
}
/* Documents créés par les applis (0.6) : la page blanche de la 0.5, avec l'étiquette du format à la couleur de l'appli. */
const PAGE = (s, body) => `<svg width="${Math.round(s * 0.83)}" height="${s}" viewBox="0 0 40 48" aria-hidden="true"><path d="M5 3a2.5 2.5 0 0 1 2.5-2.5H26L37 11.5V45a2.5 2.5 0 0 1-2.5 2.5h-27A2.5 2.5 0 0 1 5 45z" class="pg-feuille"/><path d="M26 .5V9a2.5 2.5 0 0 0 2.5 2.5H37" class="pg-coin"/>${body}</svg>`;
const TAG = (txt, app) => `<rect class="pg-etiq a-${app}" x="8" y="28" width="24" height="11" rx="2.5"/><text class="pg-etiq-txt" x="20" y="36.6" text-anchor="middle" font-size="7.5">${txt}</text>`;
const PAGES = {
  doc: () => '<rect class="pg-trait-fort" x="10" y="15" width="16" height="3" rx="1.5"/><rect class="pg-trait" x="10" y="21" width="20" height="2" rx="1"/>' + TAG('ODT', 'text'),
  sheet: () => '<path class="pg-grille" d="M9 14h22M9 19h22M16 14v11M23.5 14v11"/>' + TAG('ODS', 'sheet'),
  pres: () => '<rect class="pg-diapo" x="9" y="13" width="22" height="12" rx="1.5"/>' + TAG('ODP', 'pres'),
  note: () => '<rect class="pg-trait" x="10" y="15" width="20" height="2" rx="1"/><rect class="pg-trait" x="10" y="20" width="16" height="2" rx="1"/>' + TAG('TXT', 'notes'),
};
/** Icône d'un élément : documents des applis = page avec étiquette couleur de l'appli ; autres fichiers = icône de leur appli ; dossier = icône Fichiers dans sa teinte. */
const ICONE_DE = { pdf: 'pdf', img: 'photos', audio: 'audio', video: 'video' };
export function ficon(n, s = 40) {
  if (n.type === 'trashf') return appIcon('trash', s);
  if (n.type === 'notesf') return appIcon('notes', s);
  if (n.type === 'folder') return FOLDER(s, n.id);
  if (PAGES[n.type]) return PAGE(s, PAGES[n.type]());
  if (ICONE_DE[n.type]) return appIcon(ICONE_DE[n.type], s);
  return pageExt(esc((n.name.split('.').pop() || '?').slice(0, 4).toUpperCase()), s);
}

/* ---------- aperçu ---------- */
export function previewHTML(n) {
  if (n.type === 'img') return `<img alt="${esc(n.name)}" data-blob="${esc(n.id)}">`;
  if (n.type === 'audio') return `<audio controls preload="metadata" data-blob="${esc(n.id)}"></audio>`;
  if (n.type === 'video') return `<video controls playsinline preload="metadata" data-blob="${esc(n.id)}"></video>`;
  if (n.type === 'doc') { const d = document.createElement('div'); d.innerHTML = n.html || ''; return `<div class="ex">${esc((d.innerText || d.textContent || '').trim().slice(0, 700) || 'Document vide')}</div>`; }
  if (n.type === 'note') return `<div class="ex">${esc((n.text || '').slice(0, 700) || 'Note vide')}</div>`;
  if (n.type === 'sheet') {
    let h = '<table class="ss"><tbody>';
    for (let r = 1; r <= 8; r++) h += '<tr>' + COLS.slice(0, 4).map(c => { const v = ev(n.cells || {}, c + r); return `<td class="${typeof v === 'number' ? 'num' : ''}">${esc(fmt(v))}</td>`; }).join('') + '</tr>';
    return h + '</tbody></table>';
  }
  if (n.type === 'pres') return (n.slides || []).slice(0, 3).map(s => `<div class="slide" style="margin-bottom:8px"><h4>${esc(s.title || 'Sans titre')}</h4><ul>${String(s.body || '').split('\n').filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('');
  if (n.type === 'folder') return `<p>${esc(subOf(n))}</p>`;
  if (n.type === 'pdf') return '<p>La visionneuse PDF arrive avec la version 0.3. Vous pouvez déjà exporter ce fichier.</p>';
  return `<p>Aperçu indisponible pour ce type de fichier (${esc(fsize(D.fs.sizeOf(n)))}).</p>`;
}

/* ---------- notifications ---------- */
let toastT;
/** Notification : carte blanche en haut à droite, avec Cayu dans l'état qui correspond. */
const etatDe = m => /…$/.test(m) ? ['chargement'] : /^(Créé|Tout est enregistré|Sauvegarde prête|Bureau restauré|Corbeille vidée|J’ai)|importé|déplacé|copié|coupé/.test(m) ? ['ok', 'content'] : ['ok'];
export function toast(msg, btn, fn, pos) {
  const host = X.mode === 'os' ? $('#scr') : $('#toastHome');
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  const [etat, yeux] = etatDe(String(msg));
  t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span class="tcayu">${cayu(46, { etat, yeux })}</span><span class="tmsg">${esc(msg)}</span>${btn ? `<span class="tbtns"><button class="btnp">${esc(btn)}</button></span>` : ''}<button class="tfermer" aria-label="Fermer la notification"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  host.append(t);
  if (btn) $('.btnp', t).onclick = () => { t.remove(); fn(); };
  $('.tfermer', t).onclick = () => t.remove(); // 0.8.1 : petite croix pour fermer
  clearTimeout(toastT);
  toastT = setTimeout(() => t.remove(), btn ? 9000 : 3600);
}

/* ---------- dialogues ---------- */
function dialog(html, bind) {
  const d = document.createElement('div');
  d.className = 'dlg';
  d.innerHTML = `<form>${html}</form>`;
  document.body.append(d);
  const close = () => d.remove();
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) close(); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  bind(d, close);
  hydrate(d);
  return d;
}
export function askName(title, def, cb) {
  dialog(`<h3>${esc(title)}</h3><input type="text" id="dlgin" aria-label="Nom" value="${esc(def)}" autocomplete="off"><div class="row"><button type="button" class="tbtn" data-x>Annuler</button><button class="btnp">Valider</button></div>`, (d, close) => {
    const i = $('#dlgin', d);
    setTimeout(() => { i.focus(); const dot = def.lastIndexOf('.'); i.setSelectionRange(0, dot > 0 ? dot : def.length); }, 30);
    $('form', d).onsubmit = e => { e.preventDefault(); close(); if (i.value.trim()) cb(i.value.trim()); };
  });
}
export function confirmDlg(title, text, ok, cb) {
  dialog(`<h3>${esc(title)}</h3><p class="meta">${esc(text)}</p><div class="row"><button type="button" class="tbtn" data-x>Annuler</button><button class="btnd arm">${esc(ok)}</button></div>`, (d, close) => {
    $('form', d).onsubmit = e => { e.preventDefault(); close(); cb(); };
  });
}
export function previewDlg(n, actions) {
  dialog(`<h3>${esc(n.name)}</h3><div class="prev">${previewHTML(n)}</div><p class="meta">${esc(LABEL[n.type] || '')} · ${esc(subOf(n))} · modifié ${esc(fdate(n.mtime))}</p><div class="row">${actions.map((a, i) => `<button type="button" class="${a.danger ? 'btnd' : 'tbtn'}" data-i="${i}">${esc(a.label)}</button>`).join('')}<button class="btnp">Fermer</button></div>`, (d, close) => {
    d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { close(); actions[+b.dataset.i].fn(); } });
    $('form', d).onsubmit = e => { e.preventDefault(); close(); };
  });
}
/** Feuille d'actions (mobile). items: [{label, icon, fn, danger, disabled}] */
export function actionSheet(title, items) {
  const d = document.createElement('div');
  d.className = 'sheet';
  d.innerHTML = `<div class="box" role="menu">${title ? `<h4>${esc(title)}</h4>` : ''}${items.map((a, i) => `<button data-i="${i}" class="${a.danger ? 'danger' : ''}" ${a.disabled ? 'disabled' : ''}>${a.icon ? (G[a.icon] ? ic(a.icon, 20) : a.icon) : ''}${esc(a.label)}</button>`).join('')}<button data-i="-1" style="justify-content:center;font-weight:500">Annuler</button></div>`;
  // 0.8.1 : le menu s'ouvre là où l'on a touché (sous les trois points, ou au doigt après un appui long)
  const ici = dernierAppui && Date.now() - dernierAppui.t < 2000 ? dernierAppui : null;
  if (ici) d.classList.add('pop');
  document.body.append(d);
  if (ici) {
    const box = $('.box', d), W = innerWidth, H = innerHeight, m = 8, bw = box.offsetWidth, bh = Math.min(box.offsetHeight, H - 2 * m);
    const r = ici.rect || { left: ici.x, right: ici.x, top: ici.y, bottom: ici.y };
    let x = ici.rect ? r.right - bw : r.left, y = r.bottom + 4;
    if (y + bh > H - m) y = r.top - bh - 4 >= m ? r.top - bh - 4 : Math.max(m, H - m - bh);
    box.style.left = Math.max(m, Math.min(x, W - bw - m)) + 'px';
    box.style.top = y + 'px';
    box.style.maxHeight = (H - 2 * m) + 'px';
  }
  d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (e.target === d || b) { d.remove(); if (ici) dernierAppui = { ...ici, t: Date.now() }; if (b && +b.dataset.i >= 0) items[+b.dataset.i].fn(); } });
}
/** Dernier endroit touché ou cliqué : un bouton (trois points…) sert d'ancre, sinon le point du doigt. */
let dernierAppui = null;
addEventListener('pointerdown', e => {
  if (e.target.closest?.('.sheet')) return;
  const el = e.target.closest?.('button');
  dernierAppui = { t: Date.now(), x: e.clientX, y: e.clientY, rect: el ? el.getBoundingClientRect() : null };
}, true);
/** Choix d'un dossier de destination. */
export function pickFolder(title, exclude, cb, okLabel = 'Déplacer ici') {
  const ex = new Set(exclude.flatMap(id => [id, ...D.fs.descendants(id)]));
  let chosen = null;
  const rows = [];
  const walk = (id, depth) => {
    const n = D.state.N[id];
    rows.push(`<button type="button" data-id="${esc(id)}" style="padding-left:${8 + depth * 18}px" ${ex.has(id) ? 'disabled' : ''}>${FOLDER(20, id)}${esc(n.name)}</button>`);
    D.fs.kids(id).filter(k => k.type === 'folder').forEach(k => walk(k.id, depth + 1));
  };
  walk('root', 0);
  dialog(`<h3>${esc(title)}</h3><div class="tree">${rows.join('')}</div><div class="row"><button type="button" class="tbtn" data-x>Annuler</button><button class="btnp" disabled>${esc(okLabel)}</button></div>`, (d, close) => {
    const okb = $('.btnp', d);
    $('.tree', d).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; chosen = b.dataset.id; $$('.tree button', d).forEach(x => x.classList.toggle('on', x === b)); okb.disabled = false; });
    $('form', d).onsubmit = e => { e.preventDefault(); if (chosen) { close(); cb(chosen); } };
  });
}

/* ---------- menus déroulants (bureau) ---------- */
export function closeMenus(keepRoot) {
  $$('.dd').forEach(d => { if (!keepRoot || d.dataset.level !== '0') d.remove(); });
  if (!keepRoot) $$('.wmenu button.open').forEach(b => b.classList.remove('open'));
}
/** items: ['-', {head}, [label, kbd, fn, disabled, sub]] — sub = tableau d'items pour un sous-menu */
export function ddEl(items, x, y, level = 0) {
  if (level === 0) closeMenus();
  else $$('.dd').forEach(d => { if (+d.dataset.level >= level) d.remove(); });
  const d = document.createElement('div');
  d.className = 'dd'; d.dataset.level = level; d.setAttribute('role', 'menu');
  items.forEach(it => {
    if (!it) return;
    if (it === '-') { d.append(document.createElement('hr')); return; }
    if (it.head) { const h = document.createElement('div'); h.className = 'hd2'; h.textContent = it.head; d.append(h); return; }
    const b = document.createElement('button');
    b.setAttribute('role', 'menuitem');
    if (/^(Mettre à la corbeille|Vider la corbeille|Supprimer)/.test(it[0])) b.className = 'danger';
    b.innerHTML = `<span>${esc(it[0])}</span>${it[4] ? '<kbd>›</kbd>' : it[1] ? `<kbd>${esc(it[1])}</kbd>` : ''}`;
    b.disabled = !!it[3];
    b.addEventListener('pointerdown', e => e.preventDefault());
    const openSub = () => { const r = b.getBoundingClientRect(); $$('button.open', d).forEach(o => o.classList.remove('open')); b.classList.add('open'); ddEl(it[4], r.right - 4, r.top - 5, level + 1); };
    if (it[4]) { b.onclick = openSub; b.onpointerenter = e => { if (e.pointerType === 'mouse') openSub(); }; }
    else { b.onclick = () => { closeMenus(); it[2](); }; b.onpointerenter = () => $$('.dd').forEach(o => { if (+o.dataset.level > level) o.remove(); }); }
    d.append(b);
  });
  document.body.append(d);
  const r = d.getBoundingClientRect();
  let left = x, top = y;
  if (left + r.width > innerWidth - 4) left = level ? x - r.width - 228 : innerWidth - r.width - 4;
  d.style.left = Math.max(4, left) + 'px';
  d.style.top = Math.max(4, Math.min(top, innerHeight - r.height - 4)) + 'px';
  return d;
}
export const ctx = (x, y, items) => ddEl(items, x, y);
X.ctx = ctx;
addEventListener('pointerdown', e => { if (!e.target.closest('.dd,.wmenu button')) closeMenus(); });

export function longPress(el, fn) {
  let t, x, y;
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; x = e.clientX; y = e.clientY; clearTimeout(t); t = setTimeout(() => fn(e), 560); });
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 8) clearTimeout(t); });
  ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, () => clearTimeout(t)));
}

/* ---------- apparence ---------- */
const VT = document.documentElement.dataset.theme;
export function applyTheme() {
  const r = document.documentElement, t = D.state.cfg.theme;
  if (t === 'auto') { if (VT) r.dataset.theme = VT; else delete r.dataset.theme; } else r.dataset.theme = t;
  document.body.classList.remove('calm'); // 0.8.1 : réglage « Réduire les animations » retiré
  // 0.7 : barre d'état de l'iPhone accordée au mode
  const sombre = r.dataset.theme === 'dark' || (r.dataset.theme !== 'light' && SOMBRE.matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sombre ? '#0B0B0C' : '#B9CFC5');
}
const SOMBRE = matchMedia('(prefers-color-scheme: dark)');
SOMBRE.addEventListener?.('change', () => D.state && applyTheme());
/** Fond d'écran sauge : dégradé (CSS), quatre galets ton sur ton qui débordent, quatre pixels jade en bas à droite. */
export function wallScene() {
  return '<i class="wg wg1"></i><i class="wg wg2"></i><i class="wg wg3"></i><i class="wg wg4"></i><i class="fpx fpx1"></i><i class="fpx fpx2"></i><i class="fpx fpx3"></i><i class="fpx fpx4"></i>';
}

/* ---------- actions sur les fichiers ---------- */
export const DEFAULT_PARENT = { folder: 'bureau' };
export const KIND_LABEL = { note: 'Notes', doc: 'Textes', sheet: 'Classeurs', pres: 'Présentations' };
export const NEW_NAMES = { folder: 'Nouveau dossier', note: 'Nouvelle note', doc: 'Sans titre', sheet: 'Sans titre', pres: 'Sans titre' };
export const NEW_KINDS = [['folder', 'Dossier', 'files'], ['doc', 'Document texte', 'text'], ['sheet', 'Classeur', 'sheet'], ['pres', 'Présentation', 'pres']];
/** 0.8.1 : menus « Nouveau » du bureau (clic droit, Fichier) : avec Note, qui ouvre Notes sur une nouvelle note. */
export const NOUVEAU_BUREAU = [...NEW_KINDS, ['note', 'Note', 'notes']];
/** 0.8.1 : Nouveau depuis un dossier (clic droit) : le document s'ouvre en brouillon ; il n'est créé dans ce dossier
 *  qu'au premier enregistrement (dès un caractère, la question est posée à la fermeture). */
export function brouillonDans(type, pid, ouvrir) {
  if (type === 'note') return newFromApp('note', ouvrir);
  const cible = pid && D.state.N[pid] && pid !== 'trash' && !D.fs.inTrash(pid) ? pid : null;
  const id = D.fs.mk(type, BROUILLONS, NEW_NAMES[type], { ...FIELDS(type), ...(cible ? { cible } : {}) });
  ouvrir && ouvrir(id);
  return id;
}
const FIELDS = type => ({ doc: { html: '' }, sheet: { cells: {} }, pres: { theme: 'sable', slides: [{ layout: 'title', title: '', body: '' }] }, note: { text: '', autoName: true } }[type] || {});
export const pathLabel = id => D.fs.path(id).filter(n => n.id !== 'root').map(n => n.name).join(' › ') || 'Accueil';
/** Création dans un dossier précis (depuis Fichiers, l'accueil, le bureau). */
export function newFile(type, pid) {
  if (type === 'note') return D.fs.mk('note', NOTES, NEW_NAMES.note, FIELDS('note')); // 0.7 : une note vit dans l'app Notes
  const parent = pid && D.state.N[pid] && pid !== 'trash' && !D.fs.inTrash(pid) ? pid : 'documents';
  return D.fs.mk(type, parent, NEW_NAMES[type], FIELDS(type));
}

/* ---------- 0.7 : notes dans l'app, documents en brouillon jusqu'au premier enregistrement ---------- */
/** Conteneurs cachés (hors de l'arborescence) : les notes de l'app Notes et les brouillons pas encore enregistrés. */
export const NOTES = 'notes-app', BROUILLONS = 'brouillons';
export const estBrouillon = id => D.state.N[id]?.parent === BROUILLONS;
export const notesApp = () => Object.values(D.state.N).filter(n => n.parent === NOTES && n.type === 'note');
/** « Enregistrer » un brouillon : nom et dossier, puis il devient un vrai fichier. */
export function enregistrerSous(id, cb) {
  const n = D.state.N[id]; if (!n) return;
  const ok = f => f && D.state.N[f] && D.state.N[f].type === 'folder' && !D.fs.inTrash(f);
  const def = ok(n.cible) ? n.cible : defaultFolder(n.type) || 'documents';
  let chosen = def;
  const rows = [];
  const walk = (fid, depth) => {
    const f = D.state.N[fid];
    rows.push(`<button type="button" data-id="${esc(fid)}" class="${fid === def ? 'on' : ''}" style="padding-left:${8 + depth * 18}px">${FOLDER(20, fid)}${esc(f.name)}</button>`);
    D.fs.kids(fid).filter(k => k.type === 'folder').forEach(k => walk(k.id, depth + 1));
  };
  walk('root', 0);
  const base = n.name.replace(/\.(odt|ods|odp)$/i, '');
  dialog(`<h3>Enregistrer ${{ doc: 'le document', sheet: 'le classeur', pres: 'la présentation' }[n.type] || 'le fichier'}</h3><label class="meta" for="dlgin">Nom</label><input type="text" id="dlgin" value="${esc(base)}" autocomplete="off"><p class="meta">Dossier</p><div class="tree">${rows.join('')}</div><div class="row"><button type="button" class="tbtn" data-x>Annuler</button><button class="btnp">Enregistrer</button></div>`, (d, close) => {
    const i = $('#dlgin', d);
    setTimeout(() => { i.focus(); i.select(); $('.tree .on', d)?.scrollIntoView({ block: 'nearest' }); }, 30);
    $('.tree', d).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; chosen = b.dataset.id; $$('.tree button', d).forEach(x => x.classList.toggle('on', x === b)); });
    $('form', d).onsubmit = e => {
      e.preventDefault(); if (!i.value.trim()) return i.focus();
      close();
      delete n.cible; D.fs.mv(id, chosen); D.fs.rename(id, i.value.trim());
      toast(`Enregistré dans ${pathLabel(chosen)}`);
      cb && cb(id);
    };
  });
}
/* ---------- 0.8 : un document sans contenu n'est ni enregistré ni gardé ---------- */
const sansBalises = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0|\u200b/g, '').trim();
/** Vrai si le document n'a aucun caractère (ni image, ni tableau). */
export function estVide(n) {
  if (!n) return true;
  if (n.type === 'note') return !String(n.text || '').trim();
  if (n.type === 'doc') return !sansBalises(n.html) && !/<(img|table|hr|video|audio)\b/i.test(n.html || '');
  if (n.type === 'sheet') return !Object.values(n.cells || {}).some(v => String(v ?? '').trim());
  if (n.type === 'pres') return !(n.slides || []).some(s => sansBalises(s.title) || sansBalises(s.body) || s.img);
  return false;
}
/** À la fermeture : un brouillon, une note ou un document tout juste créé depuis une appli, resté vide, disparaît
 *  sans question. Renvoie true s'il a été supprimé. */
export function abandonnerSiVide(id) {
  const n = D.state.N[id]; if (!n) return false;
  const nouveau = n.parent === BROUILLONS || n.parent === NOTES || n.neuf;
  if (nouveau && estVide(n)) { D.fs.purge(id); return true; }
  if (n.neuf && !estVide(n)) delete n.neuf;
  return false;
}
/** Supprimer une note de l'app Notes (pas de corbeille de fichiers : la notification propose Annuler). */
export function supprimerNote(id, apres) {
  const n = D.state.N[id]; if (!n) return;
  const copie = { ...n };
  D.fs.purge(id); apres && apres();
  toast('Note supprimée', 'Annuler', () => { D.state.N[copie.id] = copie; D.fs.touch(copie.id, {}); apres && apres(); });
}
/** Fermer un brouillon : demander s'il faut l'enregistrer. fin(true) = la fenêtre peut se fermer. */
export function fermerBrouillon(id, fin) {
  if (!estBrouillon(id) || abandonnerSiVide(id)) return fin(true);
  dialog(`<h3>Enregistrer ce document ?</h3><p class="meta">« ${esc(D.state.N[id].name)} » n’a pas encore été enregistré. Sans enregistrement, il sera perdu.</p><div class="row"><button type="button" class="tbtn" data-x>Annuler</button><button type="button" class="btnd" data-non>Ne pas enregistrer</button><button class="btnp">Enregistrer…</button></div>`, (d, close) => {
    $('[data-non]', d).onclick = () => { close(); D.fs.purge(id); fin(true); };
    $('form', d).onsubmit = e => { e.preventDefault(); close(); enregistrerSous(id, () => fin(true)); };
  });
}
/** Dossier par défaut d'un type, s'il existe encore. */
export function defaultFolder(type) {
  const id = D.state.cfg.folders?.[type];
  return id && D.state.N[id] && D.state.N[id].type === 'folder' && !D.fs.inTrash(id) ? id : null;
}
/** Création depuis une application : dossier par défaut, ou question si ce dossier n'existe plus. */
export function newFromApp(type, cb) {
  // 0.7 : une note va dans l'app Notes ; un texte, un classeur ou une présentation commence en brouillon,
  // et n'arrive dans un dossier qu'au premier enregistrement
  if (type === 'note' || ['doc', 'sheet', 'pres'].includes(type)) {
    const id = D.fs.mk(type, type === 'note' ? NOTES : BROUILLONS, NEW_NAMES[type], FIELDS(type));
    cb && cb(id);
    return id;
  }
  const create = (pid, asked) => {
    const id = D.fs.mk(type, pid, NEW_NAMES[type], FIELDS(type));
    if (asked) toast(`Créé dans ${pathLabel(pid)}`, 'Dossier par défaut', () => { D.state.cfg.folders[type] = pid; save(); toast(`« ${D.state.N[pid].name} » est maintenant le dossier des ${KIND_LABEL[type].toLowerCase()}.`, null, null, 'left'); }, 'left');
    else toast(`Créé dans ${pathLabel(pid)}`, null, null, 'left');
    cb && cb(id);
    return id;
  };
  const pid = defaultFolder(type);
  if (pid) return create(pid, false);
  pickFolder(`Où enregistrer ce nouveau fichier ? Le dossier ${KIND_LABEL[type]} n’existe plus.`, [], p => create(p, true), 'Enregistrer ici');
  return null;
}
export async function exportIds(ids) {
  const files = [];
  for (const id of ids) { const n = D.state.N[id]; if (n && n.type !== 'folder') files.push(await fileFor(id)); }
  if (!files.length) { toast('Rien à exporter : les dossiers s’exportent avec la sauvegarde complète.'); return; }
  if (files.length > 1 && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); } catch (e) {} return; }
  for (const f of files) {
    const r = await shareFile(f);
    if (r === 'fail') { toast('L’export est bloqué dans cet aperçu. Il fonctionne dans l’app installée.'); return; }
  }
}
export function trashIds(ids) {
  const k = ids.filter(id => D.fs.del(id)).length;
  if (k) toast(`${k} élément${k > 1 ? 's' : ''} dans la corbeille`, 'Annuler', () => ids.forEach(id => D.fs.undel(id)));
}
export function emptyTrash() {
  const k = D.fs.trashed().length;
  if (!k) { toast('La corbeille est déjà vide.'); return; }
  confirmDlg('Vider la corbeille ?', `${k} élément${k > 1 ? 's seront supprimés' : ' sera supprimé'} définitivement.`, 'Vider la corbeille', () => { D.fs.emptyTrash(); toast('Corbeille vidée.'); });
}
/** Presse-papiers de fichiers (copier / couper / coller). */
export function clipFiles(mode, ids) {
  ids = ids.filter(id => D.state.N[id] && !D.fs.isSys(id));
  if (!ids.length) return false;
  X.fclip = { mode, ids };
  emit('clip', {});
  toast(`${ids.length} élément${ids.length > 1 ? 's' : ''} ${mode === 'cut' ? 'coupé' : 'copié'}${ids.length > 1 ? 's' : ''} : collez-les dans un dossier.`);
  return true;
}
export async function pasteFiles(pid) {
  const c = X.fclip;
  if (!c || !D.state.N[pid]) return false;
  const ids = c.ids.filter(id => D.state.N[id]);
  if (c.mode === 'cut') {
    for (const id of ids) { const err = D.fs.mv(id, pid); if (err) toast(err); }
    X.fclip = null;
  } else {
    for (const id of ids) { const r = D.fs.dup(id, pid === D.state.N[id].parent ? undefined : pid); if (r) await copyBlobs(r.pairs); }
  }
  emit('clip', {});
  return true;
}
export const isBinary = n => BINARY.includes(n.type);
