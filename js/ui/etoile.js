// CayuOS · dock en étoile (0.5)
// Cayu, en bas à droite, est le seul déclencheur. Un toucher déplie trois branches en même temps :
// Applis (↑, le long du bord droit), Fenêtres (←, le long du bas), Recherche (↖, en diagonale).

import { D, save } from './data.js';
import { $, $$, esc, X, APPS, ctx, closeMenus } from './common.js';
import { cayu, appIcon } from './look.js';
import { chercher, resultatsHTML } from './recherche.js';

let api = null, ouvert = false, decal = 0, clavier = false, avaler = false;
const compact = matchMedia('(orientation: portrait), (max-height: 499px)');
const el = s => $(s);
export const etoileOuverte = () => ouvert;

/* ---------- Cayu ---------- */
function dessinerCayu() {
  const b = el('#eCayu');
  b.innerHTML = cayu(84, { etat: X.etatCayu || 'ok', yeux: ouvert ? 'content' : undefined });
  b.setAttribute('aria-expanded', String(ouvert));
  b.setAttribute('aria-label', ouvert ? 'Fermer le dock' : 'Ouvrir le dock');
}

/* ---------- branche Applis ---------- */
const pins = () => (D.state.cfg.pins || []).filter(k => APPS[k] && !APPS[k].hide);
function rendreApplis() {
  const wins = api.wins();
  const item = (k, i, t, ic, extra = '') => `<button class="e-app" role="menuitem" aria-label="${esc(t)}" data-t="${esc(t)}" ${extra} style="--i:${i}">${ic}</button>`;
  // de Cayu vers le haut : applis épinglées, puis « Applications » ; la Corbeille reste en haut, au bout de la branche
  const liste = pins().map((k, i) => item(k, i, APPS[k].t, `<i class="e-px${wins.some(w => w.app === k) ? ' on' : ''}" aria-hidden="true"></i>${appIcon(k, 40)}`, `data-app="${k}"`));
  liste.push(item('lp', liste.length, 'Applications', appIcon('grid', 40), 'data-lp="1"'));
  const n = liste.length;
  const vides = compact.matches && n % 2 === 0 ? '<span class="e-vide" aria-hidden="true"></span>' : '';
  el('#eApplis').innerHTML = item('trash', n + 1, 'Corbeille', appIcon('trash', 40), 'data-trash="1"') + '<i class="e-sep" aria-hidden="true"></i>'
    + `<div class="e-liste">${vides}${liste.reverse().join('')}</div>`;
}

/* ---------- branche Fenêtres ---------- */
function ordreFenetres() {
  const a = api.active();
  return api.wins().slice().sort((x, y) => (y === a) - (x === a) || y.z - x.z);
}
function rendreFenetres() {
  const W = ordreFenetres(), a = api.active(), max = compact.matches ? 2 : 4;
  if (!W.length) { el('#eFenetres').innerHTML = '<p class="e-aucune">Aucune fenêtre ouverte</p>'; return; }
  if (decal >= W.length) decal = 0;
  const vis = W.slice(decal, decal + max), reste = W.length - vis.length;
  el('#eFenetres').innerHTML = vis.map((w, i) => `<button class="e-vig${w === a ? ' act' : ''}${w.min ? ' min' : ''}" role="menuitem" aria-label="${esc(w.title)}${w.min ? ' (réduite)' : ''}" data-win="${w.id}" style="--i:${i}"><span class="e-vt">${appIcon(w.app, 16)}<b>${esc(w.title)}</b></span><span class="e-va" aria-hidden="true"><i></i><i></i><i></i></span></button>`).join('')
    + (reste > 0 ? `<button class="e-plus" data-plus="1" style="--i:${vis.length}" aria-label="Voir les ${reste} autres fenêtres">+ ${reste}</button>` : '');
}

/* ---------- recherche ---------- */
let resultats = [];
function chercherMaintenant() {
  const q = el('#eQ').value;
  resultats = chercher(q, { max: 8 });
  el('#eRes').innerHTML = resultatsHTML(q, resultats);
  el('#eRes').hidden = !q.trim();
}
function ouvrirResultat(b) {
  if (!b) return;
  const { kind, id } = b.dataset;
  fermer();
  if (kind === 'app') api.ouvrirAppli(id);
  else if (kind === 'node') api.openNode(id);
  else if (kind === 'reglage') api.openApp('settings', { sec: id });
}
function surligner(dir) {
  const L = $$('.r-item', el('#eRes')); if (!L.length) return;
  let i = L.findIndex(b => b.classList.contains('on'));
  i = (i + dir + L.length) % L.length;
  L.forEach((b, j) => b.classList.toggle('on', j === i));
  L[i].scrollIntoView({ block: 'nearest' });
}

/* ---------- ouvrir / fermer ---------- */
export function rendreEtoile() { if (!api) return; dessinerCayu(); if (ouvert) { rendreApplis(); rendreFenetres(); } else majPixelsSeuls(); }
function majPixelsSeuls() { /* repliée : seul Cayu est visible, rien d'autre à redessiner */ }
export function ouvrir(o = {}) {
  if (!api || ouvert) { if (o.recherche) el('#eQ').focus(); return; }
  closeMenus();
  ouvert = true; decal = 0; clavier = !!o.clavier;
  rendreApplis(); rendreFenetres(); dessinerCayu();
  el('#eQ').value = ''; chercherMaintenant();
  const E = el('#etoile');
  E.classList.add('ouvert');
  el('#eApplis .e-liste').scrollTop = 1e6;
  // le champ est déjà actif à l'ouverture (clavier affiché sur iPhone)
  el('#eQ').focus({ preventScroll: true });
  requestAnimationFrame(tracerFil);
}
export function fermer(o = {}) {
  if (!ouvert) return;
  ouvert = false;
  el('#etoile').classList.remove('ouvert');
  el('#eQ').blur(); el('#eBulle').hidden = true;
  dessinerCayu();
  if (o.clavier || clavier) el('#eCayu').focus();
  clavier = false;
}
export const basculer = o => (ouvert ? fermer(o) : ouvrir(o));

/* fil de repère : pointillés jade de Cayu au champ de recherche (positions sans les déplacements d'animation) */
function boite(n) { let x = 0, y = 0; const w = n.offsetWidth, h = n.offsetHeight; for (let p = n; p; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; } return { x, y, w, h }; }
function tracerFil() {
  if (!ouvert) return;
  const c = boite(el('#eCayu')), f = boite(el('#eChamp')), L = $('line', el('#eFil'));
  L.setAttribute('x1', c.x + c.w / 2); L.setAttribute('y1', c.y + c.h / 2);
  const haut = f.y + f.h / 2 < c.y; // champ au-dessus de Cayu
  L.setAttribute('x2', Math.min(f.x + f.w, c.x + c.w / 2)); L.setAttribute('y2', haut ? f.y + f.h : f.y);
}

/* clavier iPhone affiché : le champ et ses résultats remontent au-dessus */
function suivreClavier() {
  const vv = window.visualViewport; if (!vv) return;
  const maj = () => { const k = Math.max(0, innerHeight - vv.height - vv.offsetTop); el('#etoile').style.setProperty('--kb', k + 'px'); if (ouvert) requestAnimationFrame(tracerFil); };
  vv.addEventListener('resize', maj); vv.addEventListener('scroll', maj);
}

/* ---------- menus d'appui long ---------- */
function menuApp(e, b) {
  const x = e.clientX, y = e.clientY;
  if (b.dataset.trash) return ctx(x, y, [['Ouvrir la corbeille', '', () => { fermer(); api.openApp('files', { cwd: 'trash' }); }], ['Vider la corbeille', '', api.emptyTrash, !D.fs.trashed().length]]);
  if (b.dataset.lp) return;
  const k = b.dataset.app, A = APPS[k];
  ctx(x, y, [{ head: A.t }, ['Détacher du dock', '', () => { D.state.cfg.pins = D.state.cfg.pins.filter(p => p !== k); save(); rendreApplis(); }], ['Nouvelle fenêtre', '', () => { fermer(); api.openApp(k, { fresh: 1 }); }, !!A.one]]);
}
function menuVignette(e, b) {
  const w = api.wins().find(x => x.id === b.dataset.win); if (!w) return;
  const dans = (D.state.cfg.pins || []).includes(w.app);
  ctx(e.clientX, e.clientY, [{ head: w.title }, [dans ? 'Déjà épinglée au dock' : 'Épingler au dock', '', () => { D.state.cfg.pins = [...D.state.cfg.pins, w.app]; save(); rendreApplis(); }, dans]]);
}
/** Appui long (doigt, souris, AssistiveTouch) et clic droit : menu de l'élément. */
function appuiLong(zone, sel, fn) {
  let t = 0, x0 = 0, y0 = 0;
  zone.addEventListener('pointerdown', e => { const b = e.target.closest(sel); if (!b || e.button > 0) return; x0 = e.clientX; y0 = e.clientY; clearTimeout(t); t = setTimeout(() => { avaler = true; fn(e, b); }, 550); });
  zone.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 8) clearTimeout(t); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => zone.addEventListener(k, () => clearTimeout(t)));
  zone.addEventListener('contextmenu', e => { const b = e.target.closest(sel); if (!b) return; e.preventDefault(); clearTimeout(t); fn(e, b); });
}

/* ---------- clavier : Tab entre branches, flèches dans les branches ---------- */
const branches = () => [el('#eQ'), ...$$('#eApplis .e-liste [role=menuitem]').reverse(), ...$$('#eFenetres [role=menuitem]')];
function premier(nom) {
  if (nom === 'recherche') return el('#eQ');
  if (nom === 'applis') return $$('#eApplis .e-liste [role=menuitem]').pop();
  return $('#eFenetres [role=menuitem]') || $('#eFenetres .e-aucune');
}
function brancheDe(n) { return n.closest('#eApplis') ? 'applis' : n.closest('#eFenetres') ? 'fenetres' : n.closest('#eRecherche') ? 'recherche' : null; }
function clavierEtoile(e) {
  if (!ouvert) return;
  const a = document.activeElement, br = brancheDe(a);
  if (e.key === 'Tab') {
    e.preventDefault(); clavier = true;
    const ord = ['recherche', 'applis', 'fenetres'], i = Math.max(0, ord.indexOf(br));
    const cible = premier(ord[(i + (e.shiftKey ? 2 : 1)) % 3]);
    if (cible) { if (cible.classList.contains('e-aucune')) cible.tabIndex = -1; cible.focus(); }
    return;
  }
  if (br === 'recherche') {
    if (e.key === 'ArrowUp') { e.preventDefault(); surligner(-1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); surligner(1); }
    else if (e.key === 'Enter') { e.preventDefault(); ouvrirResultat($('.r-item.on', el('#eRes'))); }
    return;
  }
  if (br === 'applis' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault(); clavier = true;
    const L = [...$$('#eApplis [role=menuitem]')].reverse(); // de Cayu vers le haut, Corbeille au bout
    const i = L.indexOf(a); const j = Math.min(L.length - 1, Math.max(0, i + (e.key === 'ArrowUp' ? 1 : -1)));
    L[j]?.focus();
  }
  if (br === 'fenetres' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); clavier = true;
    const L = [...$$('#eFenetres button')]; const i = L.indexOf(a);
    L[Math.min(L.length - 1, Math.max(0, i + (e.key === 'ArrowLeft' ? 1 : -1)))]?.focus();
  }
}

/* ---------- mise en place ---------- */
export function initEtoile(a) {
  api = a;
  const E = el('#etoile'), C = el('#eCayu'), bulle = el('#eBulle');
  C.addEventListener('click', e => { basculer({ clavier: e.detail === 0 }); });
  C.addEventListener('keydown', e => { if (e.key === 'Escape' && ouvert) { e.preventDefault(); fermer({ clavier: true }); } });
  E.addEventListener('click', e => {
    if (avaler) { avaler = false; return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.app) { fermer(); api.ouvrirAppli(b.dataset.app); }
    else if (b.dataset.lp) { fermer(); api.toggleLP(true); }
    else if (b.dataset.trash) { fermer(); api.openApp('files', { cwd: 'trash' }); }
    else if (b.dataset.win) { const w = api.wins().find(x => x.id === b.dataset.win); fermer(); if (w) api.restore(w); }
    else if (b.dataset.plus) { decal += compact.matches ? 2 : 4; rendreFenetres(); $('#eFenetres button')?.focus({ preventScroll: true }); }
    else if (b.classList.contains('r-item')) ouvrirResultat(b);
  });
  E.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); fermer({ clavier: true }); } else clavierEtoile(e); });
  el('#eQ').addEventListener('input', chercherMaintenant);
  appuiLong(el('#eApplis'), '.e-app', menuApp);
  appuiLong(el('#eFenetres'), '.e-vig', menuVignette);
  // bulle au survol à la souris : nom de l'appli, à gauche de l'icône
  el('#eApplis').addEventListener('pointerover', e => {
    const b = e.target.closest('.e-app'); if (!b || e.pointerType !== 'mouse') return;
    const r = b.getBoundingClientRect();
    bulle.textContent = b.dataset.t; bulle.hidden = false;
    bulle.style.right = (innerWidth - r.left + 8) + 'px'; bulle.style.top = (r.top + r.height / 2) + 'px';
  });
  el('#eApplis').addEventListener('pointerout', e => { if (!e.relatedTarget?.closest?.('.e-app')) bulle.hidden = true; });
  compact.addEventListener('change', () => { if (ouvert) { rendreApplis(); rendreFenetres(); requestAnimationFrame(tracerFil); } });
  addEventListener('resize', () => { if (ouvert) requestAnimationFrame(tracerFil); });
  suivreClavier();
  dessinerCayu();
}
