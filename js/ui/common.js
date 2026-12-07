// CayuOS · interface · éléments partagés (icônes, dialogues, menus, notifications)

import { D, hydrate, shareFile, fileFor, copyBlobs, emit, save } from './data.js';
import { LABEL, BINARY } from '../core/fs.js';
import { ev, fmt, COLS } from '../core/formulas.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Registre partagé entre modules (évite les imports circulaires). */
export const X = { mode: 'home', fclip: null };

export const G = { files: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z"/>', web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17"/>', text: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M9.5 11h6M9.5 14.5h6M9.5 18h4"/>', notes: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>', sheet: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9.5h16M4 14.5h16M10 4v16"/>', pres: '<rect x="3.5" y="4.5" width="17" height="11" rx="2"/><path d="M12 15.5V20M8.5 20h7M7.5 9h6M7.5 12h4"/>', calc: '<rect x="5.5" y="3" width="13" height="18" rx="2.5"/><path d="M8.5 7h7M9 11.5h.01M12 11.5h.01M15 11.5h.01M9 15h.01M12 15h.01M15 15h.01M9 18h.01M12 18h.01M15 18h.01"/>', photos: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8"/>', pdf: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M9.5 13h6M9.5 16.5h4"/>', audio: '<path d="M9.5 17.5V6l10-2v11.5"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/>', video: '<rect x="3.5" y="6" width="12" height="12" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>', grid: '<path d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01"/>', trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l1 13h9l1-13M9.5 7V4.5h5V7"/>', guide: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>', cursor: '<path d="M6 3.5l12 7.5-5.2 1.4 3 5.6-2.6 1.4-3-5.6L6 17.5z"/>', home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5"/>', back: '<path d="M14.5 6l-6 6 6 6"/>', fwd: '<path d="M9.5 6l6 6-6 6"/>', reload: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V9h-4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', list: '<path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01"/>', gridv: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', al: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', ac: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>', more: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', sort: '<path d="M7 4v16M4 17l3 3 3-3M14 6h6M14 11h4M14 16h2"/>', move: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z"/><path d="M10 13h6M13.5 10.5L16 13l-2.5 2.5"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>', rename: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', select: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>', download: '<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>' };
const DOTS = ['calc', 'grid', 'more', 'list'];
export const ic = (n, s = 18, w) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || (DOTS.includes(n) ? 2.4 : 1.8)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[n]}</svg>`;

export const APPS = {
  files: { t: 'Fichiers', c: '#4a8fe7', w: 760, h: 480 },
  web: { t: 'Navigateur', c: '#1fa59a', w: 840, h: 560 },
  text: { t: 'Textes', c: '#ff7a59', w: 760, h: 580, type: 'doc', noun: 'document texte', nouns: 'textes' },
  sheet: { t: 'Classeurs', c: '#2f9e5b', w: 800, h: 500, type: 'sheet', noun: 'classeur', nouns: 'classeurs' },
  pres: { t: 'Présentations', c: '#e8a33d', w: 860, h: 560, type: 'pres', noun: 'présentation', nouns: 'présentations' },
  notes: { t: 'Notes', c: '#f2c14e', w: 720, h: 480, type: 'note', noun: 'note', nouns: 'notes' },
  calc: { t: 'Calculatrice', c: '#3d434b', w: 290, h: 430, one: 1 },
  photos: { t: 'Photos', c: '#e0577f', w: 640, h: 470 },
  pdf: { t: 'Visionneuse PDF', c: '#d9534f', w: 700, h: 560 },
  audio: { t: 'Musiques', c: '#8a5cd6', w: 620, h: 440 },
  video: { t: 'Vidéos', c: '#3a6fd8', w: 760, h: 500 },
  settings: { t: 'Paramètres', c: '#7d8790', w: 660, h: 560, one: 1 },
  guide: { t: 'Bienvenue', c: '#1fa59a', w: 540, h: 520, one: 1, hide: 1 },
};
export const APP_FOR = { doc: 'text', sheet: 'sheet', pres: 'pres', note: 'notes', img: 'photos', pdf: 'pdf', audio: 'audio', video: 'video' };
export const appIc = (k, s = 52) => `<span class="aic" style="--c:${APPS[k].c};width:${s}px;height:${s}px;border-radius:${Math.round(s * 0.27)}px">${ic(k, Math.round(s * 0.52), k === 'calc' ? 2.3 : 2)}</span>`;

/* ---------- formats d'affichage ---------- */
export const fsize = b => (b < 1024 ? b + ' o' : b < 1048576 ? (b / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Ko' : b < 1073741824 ? (b / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo' : (b / 1073741824).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Go');
export const fdate = t => {
  const d = new Date(t), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return same ? 'Aujourd’hui, ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
export const subOf = n => {
  if (n.type === 'trashf') { const k = D.fs.trashed().length; return k ? `${k} élément${k > 1 ? 's' : ''}` : 'Vide'; }
  if (n.type === 'folder') { const k = D.fs.kids(n.id).length; return k ? `${k} élément${k > 1 ? 's' : ''}` : 'Vide'; }
  return fsize(D.fs.sizeOf(n));
};

const FOLDER = (s, sys) => `<svg width="${s}" height="${Math.round(s * 0.84)}" viewBox="0 0 48 40" aria-hidden="true"><path d="M2 7a4 4 0 0 1 4-4h11l4 4h21a4 4 0 0 1 4 4v23a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="${sys ? '#2f8fc9' : '#4f93e6'}"/><path d="M2 13a3 3 0 0 1 3-3h38a3 3 0 0 1 3 3v21a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="${sys ? '#5bb3e3' : '#78b2f4'}"/><path d="M5 11h38" stroke="#bfe0fb" stroke-width="1.5"/>${sys ? `<g transform="translate(17 17) scale(.58)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${{ bureau: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>', documents: G.text, telechargements: G.download }[sys] || ''}</g>` : ''}</svg>`;
const PAGE = (s, body) => `<svg width="${Math.round(s * 0.83)}" height="${s}" viewBox="0 0 40 48" aria-hidden="true"><path d="M5 3a2.5 2.5 0 0 1 2.5-2.5H26L37 11.5V45a2.5 2.5 0 0 1-2.5 2.5h-27A2.5 2.5 0 0 1 5 45z" fill="#fff" stroke="#d9d2c8"/><path d="M26 .5V9a2.5 2.5 0 0 0 2.5 2.5H37" fill="#f1ece5" stroke="#d9d2c8"/>${body}</svg>`;
const TAG = (txt, color) => `<rect x="8" y="28" width="24" height="11" rx="2.5" fill="${color}"/><text x="20" y="36.6" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff" font-family="Inter,sans-serif">${txt}</text>`;
export function ficon(n, s = 40) {
  if (n.type === 'trashf') return `<span class="aic" style="--c:#8b949a;width:${s}px;height:${s}px;border-radius:12px">${ic('trash', Math.round(s * 0.55), 2)}</span>`;
  if (n.type === 'folder') return FOLDER(s, ['bureau', 'documents', 'telechargements'].includes(n.id) ? n.id : '');
  if (n.type === 'doc') return PAGE(s, '<rect x="10" y="15" width="16" height="3" rx="1.5" fill="#ff7a59"/><rect x="10" y="21" width="20" height="2" rx="1" fill="#cfc7bc"/>' + TAG('ODT', '#ff7a59'));
  if (n.type === 'sheet') return PAGE(s, '<path d="M9 14h22M9 19h22M16 14v11M23.5 14v11" stroke="#2f9e5b" stroke-width="1.2"/>' + TAG('ODS', '#2f9e5b'));
  if (n.type === 'pres') return PAGE(s, '<rect x="9" y="13" width="22" height="12" rx="1.5" fill="#fbe7c6" stroke="#e8a33d"/>' + TAG('ODP', '#e8a33d'));
  if (n.type === 'note') return PAGE(s, '<rect x="10" y="15" width="20" height="2" rx="1" fill="#cfc7bc"/><rect x="10" y="20" width="16" height="2" rx="1" fill="#cfc7bc"/>' + TAG('TXT', '#d9a92b'));
  if (n.type === 'img') return `<img class="thumb" alt="" data-blob="${esc(n.id)}" style="width:${Math.round(s * 1.25)}px;height:${s}px">`;
  const t = { pdf: ['PDF', '#d9534f'], audio: ['SON', '#8a5cd6'], video: ['VID', '#3a6fd8'] }[n.type] || [(n.name.split('.').pop() || '?').slice(0, 4).toUpperCase(), '#8a8178'];
  return PAGE(s, TAG(esc(t[0]), t[1]));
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
export function toast(msg, btn, fn, pos) {
  const host = X.mode === 'os' ? $('#scr') : $('#toastHome');
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  t.className = 'toast' + (pos === 'left' ? ' left' : ''); t.setAttribute('role', 'status');
  t.innerHTML = `<span style="flex:1">${esc(msg)}</span>${btn ? `<button class="btnp">${esc(btn)}</button>` : ''}`;
  host.append(t);
  if (btn) $('button', t).onclick = () => { t.remove(); fn(); };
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
  d.innerHTML = `<div class="box" role="menu">${title ? `<h4>${esc(title)}</h4>` : ''}${items.map((a, i) => `<button data-i="${i}" class="${a.danger ? 'danger' : ''}" ${a.disabled ? 'disabled' : ''}>${a.icon ? (G[a.icon] ? ic(a.icon, 20) : a.icon) : ''}${esc(a.label)}</button>`).join('')}<button data-i="-1" style="justify-content:center;font-weight:600">Annuler</button></div>`;
  document.body.append(d);
  d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (e.target === d || b) { d.remove(); if (b && +b.dataset.i >= 0) items[+b.dataset.i].fn(); } });
}
/** Choix d'un dossier de destination. */
export function pickFolder(title, exclude, cb, okLabel = 'Déplacer ici') {
  const ex = new Set(exclude.flatMap(id => [id, ...D.fs.descendants(id)]));
  let chosen = null;
  const rows = [];
  const walk = (id, depth) => {
    const n = D.state.N[id];
    rows.push(`<button type="button" data-id="${esc(id)}" style="padding-left:${8 + depth * 18}px" ${ex.has(id) ? 'disabled' : ''}>${FOLDER(20, ['bureau', 'documents', 'telechargements'].includes(id) ? id : '')}${esc(n.name)}</button>`);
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
  if (!keepRoot) $$('.mb button.open').forEach(b => b.classList.remove('open'));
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
addEventListener('pointerdown', e => { if (!e.target.closest('.dd,.mb button')) closeMenus(); });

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
  document.body.classList.toggle('calm', !!D.state.cfg.calm);
}
export function wallScene(k) {
  let peb = ''; let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) { const x = rnd() * 1600, y = 870 + rnd() * 110, a = 14 + rnd() * 30; peb += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${a.toFixed(0)}" ry="${(a * 0.48).toFixed(0)}" fill="${['#b8afa4', '#9f958a', '#cfc6bb', '#a99e91'][i % 4]}" opacity=".9"/>`; }
  const sand = '<path d="M0 780C300 720 620 740 920 770S1400 750 1600 720V1000H0z" fill="var(--s1)"/><path d="M0 860C400 820 820 880 1220 850S1500 840 1600 830V1000H0z" fill="var(--s2)"/>';
  const stars = k === 'nuit' ? Array.from({ length: 60 }, () => `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 600).toFixed(0)}" r="${(rnd() * 1.8 + 0.4).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`).join('') : '';
  const logo = k === 'cayu' ? '<use href="#cayu" x="670" y="300" width="260" height="217"/><text x="800" y="590" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="66" fill="var(--wt)" letter-spacing="-1">CayuOS</text>' : '<g transform="translate(1180 520)"><ellipse cx="80" cy="250" rx="110" ry="22" fill="rgba(0,0,0,.12)"/><ellipse cx="80" cy="200" rx="100" ry="58" fill="#a99e91"/><ellipse cx="86" cy="118" rx="74" ry="44" fill="#bdb4a9"/><ellipse cx="78" cy="54" rx="50" ry="30" fill="#d4ccc2"/><use href="#cayu" x="38" y="-40" width="84" height="70"/></g>';
  return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${stars}${sand}${peb}${logo}</svg>`;
}

/* ---------- actions sur les fichiers ---------- */
export const DEFAULT_PARENT = { folder: 'bureau' };
export const KIND_LABEL = { note: 'Notes', doc: 'Textes', sheet: 'Classeurs', pres: 'Présentations' };
export const NEW_NAMES = { folder: 'Nouveau dossier', note: 'Nouvelle note', doc: 'Sans titre', sheet: 'Sans titre', pres: 'Sans titre' };
export const NEW_KINDS = [['folder', 'Dossier', 'files'], ['note', 'Note', 'notes'], ['doc', 'Document texte', 'text'], ['sheet', 'Classeur', 'sheet'], ['pres', 'Présentation', 'pres']];
const FIELDS = type => ({ doc: { html: '' }, sheet: { cells: {} }, pres: { theme: 'sable', slides: [{ layout: 'title', title: '', body: '' }] }, note: { text: '', autoName: true } }[type] || {});
export const pathLabel = id => D.fs.path(id).filter(n => n.id !== 'root').map(n => n.name).join(' › ') || 'Accueil';
/** Création dans un dossier précis (depuis Fichiers, l'accueil, le bureau). */
export function newFile(type, pid) {
  const parent = pid && D.state.N[pid] && pid !== 'trash' && !D.fs.inTrash(pid) ? pid : 'documents';
  return D.fs.mk(type, parent, NEW_NAMES[type], FIELDS(type));
}
/** Dossier par défaut d'un type, s'il existe encore. */
export function defaultFolder(type) {
  const id = D.state.cfg.folders?.[type];
  return id && D.state.N[id] && D.state.N[id].type === 'folder' && !D.fs.inTrash(id) ? id : null;
}
/** Création depuis une application : dossier par défaut, ou question si ce dossier n'existe plus. */
export function newFromApp(type, cb) {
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
