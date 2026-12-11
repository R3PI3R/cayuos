// CayuOS · dock en étoile (0.5)
// Cayu, en bas à droite, est le seul déclencheur. Un toucher déplie trois branches en même temps :
// Applis (↑, le long du bord droit), Fenêtres (←, le long du bas), Recherche (↖, en diagonale).

import { D, save } from './data.js';
import { $, $$, esc, X, APPS, ctx, closeMenus } from './common.js';
import { cayu, appIcon } from './look.js';
import { chercher, resultatsHTML, champEffacable } from './recherche.js';
let majEff = () => {};

let api = null, ouvert = false, decal = 0, clavier = false, avaler = false;
const compact = matchMedia('(orientation: portrait), (max-height: 499px)');
const el = s => $(s);
export const etoileOuverte = () => ouvert;

/* ---------- Cayu ---------- */
function dessinerCayu() {
  const b = el('#eCayu');
  b.innerHTML = cayu(74, { etat: X.etatCayu || 'ok', yeux: ouvert ? 'content' : undefined });
  b.setAttribute('aria-expanded', String(ouvert));
  b.setAttribute('aria-label', ouvert ? 'Fermer le dock' : 'Ouvrir le dock');
}

/* ---------- branche Applis ---------- */
const pins = () => (D.state.cfg.pins || []).filter(k => APPS[k] && !APPS[k].hide);
function rendreApplis() {
  const wins = api.wins();
  const item = (k, i, t, ic, extra = '') => `<button class="e-app" role="menuitem" aria-label="${esc(t)}" data-t="${esc(t)}" ${extra} style="--i:${i}">${ic}</button>`;
  // 0.6 : Fichiers, mis en évidence, juste à côté de Cayu ; au-dessus, les applis épinglées puis « Applications ».
  // La Corbeille quitte le dock : elle reste dans la barre latérale de Fichiers.
  const px = k => `<i class="e-px${wins.some(w => w.app === k) ? ' on' : ''}" aria-hidden="true"></i>`;
  const liste = pins().filter(k => k !== 'files').map((k, i) => item(k, i + 1, APPS[k].t, px(k) + appIcon(k, 40), `data-app="${k}"`));
  liste.push(item('lp', liste.length + 1, 'Applications', appIcon('grid', 40), 'data-lp="1"'));
  el('#eApplis').innerHTML = `<div class="e-liste">${liste.reverse().join('')}</div><i class="e-sep" aria-hidden="true"></i>`
    + `<div class="e-fichiers">${item('files', 0, APPS.files.t, px('files') + appIcon('files', 40), 'data-app="files"')}</div>`;
}

/* ---------- branche Fenêtres ---------- */
/* 0.6 : ordre d'ouverture (la plus récente au plus près de Cayu), réorganisable à la main par glisser-déposer */
let ordre = [];
function ordreFenetres() {
  const W = api.wins(), ids = new Set(W.map(w => w.id));
  ordre = ordre.filter(id => ids.has(id));
  const nouvelles = W.filter(w => !ordre.includes(w.id)).map(w => w.id).reverse(); // wins est dans l'ordre d'ouverture
  ordre = [...nouvelles, ...ordre];
  return ordre.map(id => W.find(w => w.id === id));
}
function rendreFenetres() {
  const W = ordreFenetres(), a = api.active();
  if (!W.length) { el('#eFenetres').innerHTML = '<p class="e-aucune">Aucune fenêtre ouverte</p>'; return; }
  // 0.7 : plus de pages « + N » : toutes les fenêtres, sur une ligne qui défile
  const vis = W;
  el('#eFenetres').innerHTML = vis.map((w, i) => `<div class="e-vigc" data-vig="${w.id}"><button class="e-vig${w === a ? ' act' : ''}${w.min ? ' min' : ''}" role="menuitem" aria-label="${esc(w.title)}${w.min ? ' (réduite)' : ''}" data-win="${w.id}" style="--i:${i}"><span class="e-vt">${appIcon(w.app, 16)}<b>${esc(w.title)}</b></span><span class="e-va" aria-hidden="true"><i></i><i></i><i></i></span></button><button class="e-fermer" data-fermer="${w.id}" aria-label="Fermer ${esc(w.title)}" title="Fermer la fenêtre"><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6"/></svg></button></div>`).join('');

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
  el('#eQ').value = ''; chercherMaintenant(); majEff();
  const E = el('#etoile');
  E.classList.add('ouvert');
  el('#eApplis .e-liste').scrollTop = 1e6;
  // 0.6 : le champ n'est plus activé d'office (pas de clavier à chaque ouverture) ; Ctrl Espace l'active
  if (o.recherche) el('#eQ').focus({ preventScroll: true });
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

/* clavier iPhone affiché : le champ et ses résultats remontent au-dessus */
function suivreClavier() {
  const vv = window.visualViewport; if (!vv) return;
  const maj = () => { const k = Math.max(0, innerHeight - vv.height - vv.offsetTop); el('#etoile').style.setProperty('--kb', k + 'px'); };
  vv.addEventListener('resize', maj); vv.addEventListener('scroll', maj);
}

/* ---------- glisser-déposer des vignettes (souris, doigt, AssistiveTouch) ---------- */
function glisserVignettes(zone) {
  // 0.7 : au doigt, glisser tout de suite fait défiler la ligne ; appuyer un instant puis glisser déplace la vignette
  let src = null, x0 = 0, y0 = 0, actif = false, defile = false, t0 = 0, doigt = false, xp = 0;
  zone.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { zone.scrollLeft -= e.deltaY; e.preventDefault(); } }, { passive: false });
  zone.addEventListener('pointerdown', e => {
    const c = e.target.closest('.e-vigc'); if (!c || e.target.closest('.e-fermer') || e.button > 0) return;
    src = c.dataset.vig; x0 = xp = e.clientX; y0 = e.clientY; actif = false; defile = false; t0 = Date.now(); doigt = e.pointerType !== 'mouse';
  });
  addEventListener('pointermove', e => {
    if (!src) return;
    if (defile) { zone.scrollLeft -= e.clientX - xp; xp = e.clientX; return; }
    if (!actif && Math.hypot(e.clientX - x0, e.clientY - y0) < 10) return;
    if (!actif && doigt && Date.now() - t0 < 300) { defile = true; avaler = true; xp = e.clientX; return; }
    if (!actif) { actif = true; zone.classList.add('glisse'); zone.querySelector(`[data-vig="${src}"]`)?.classList.add('tenue'); }
    const cible = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.e-vigc');
    if (cible && cible.dataset.vig !== src) {
      const i = ordre.indexOf(src), j = ordre.indexOf(cible.dataset.vig);
      if (i >= 0 && j >= 0) { ordre.splice(i, 1); ordre.splice(j, 0, src); rendreFenetres(); zone.querySelector(`[data-vig="${src}"]`)?.classList.add('tenue'); }
    }
  });
  const fin = () => { if (actif || defile) avaler = true; src = null; actif = false; defile = false; zone.classList.remove('glisse'); zone.querySelectorAll('.tenue').forEach(x => x.classList.remove('tenue')); setTimeout(() => { avaler = false; }, 0); };
  addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
}

/* ---------- menus d'appui long ---------- */
function menuApp(e, b) {
  const x = e.clientX, y = e.clientY;
  if (b.dataset.lp) return;
  const k = b.dataset.app, A = APPS[k];
  ctx(x, y, [{ head: A.t }, ['Détacher du dock', '', () => { D.state.cfg.pins = D.state.cfg.pins.filter(p => p !== k); save(); rendreApplis(); }, k === 'files'], ['Nouvelle fenêtre', '', () => { fermer(); api.openApp(k, { fresh: 1 }); }, !!A.one]]);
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
function premier(nom) {
  if (nom === 'recherche') return el('#eQ');
  if (nom === 'applis') return $('#eApplis .e-fichiers [role=menuitem]');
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
    const L = [...$$('#eFenetres .e-vig, #eFenetres .e-plus')]; const i = L.indexOf(a);
    L[Math.min(L.length - 1, Math.max(0, i + (e.key === 'ArrowLeft' ? 1 : -1)))]?.focus();
  }
}

/* ---------- mise en place ---------- */
export function initEtoile(a) {
  api = a;
  const E = el('#etoile'), C = el('#eCayu'), bulle = el('#eBulle');
  C.addEventListener('click', e => { basculer({ clavier: e.detail === 0 }); });
  el('#eQuitter').addEventListener('click', () => { fermer(); api.quitter && api.quitter(); }); // 0.8.1 : Quitter CayuOS, en haut à gauche
  C.addEventListener('keydown', e => { if (e.key === 'Escape' && ouvert) { e.preventDefault(); fermer({ clavier: true }); } });
  E.addEventListener('click', e => {
    if (avaler) { avaler = false; return; }
    const b = e.target.closest('button'); if (!b) return;
    // 0.6 : ouvrir une appli, une fenêtre ou un résultat laisse le dock ouvert (on peut en ouvrir plusieurs) ;
    // il se replie avec Cayu, Échap ou un toucher en dehors du dock
    if (b.dataset.app) api.ouvrirAppli(b.dataset.app);
    else if (b.dataset.lp) { fermer(); api.toggleLP(true); }
    else if (b.dataset.fermer) { const w = api.wins().find(x => x.id === b.dataset.fermer); if (w) w.close(); setTimeout(rendreFenetres, 260); }
    else if (b.dataset.win) { const w = api.wins().find(x => x.id === b.dataset.win); if (w) api.restore(w); rendreFenetres(); }
    else if (b.dataset.plus) { decal += compact.matches ? 2 : 4; rendreFenetres(); $('#eFenetres button')?.focus({ preventScroll: true }); }
    else if (b.classList.contains('r-item')) ouvrirResultat(b);
  });
  E.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); fermer({ clavier: true }); } else clavierEtoile(e); });
  el('#eQ').addEventListener('input', chercherMaintenant);
  majEff = champEffacable(el('#eQ'), chercherMaintenant);
  appuiLong(el('#eApplis'), '.e-app', menuApp);
  appuiLong(el('#eFenetres'), '.e-vig', menuVignette);
  glisserVignettes(el('#eFenetres'));
  // bulle au survol à la souris : nom de l'appli, à gauche de l'icône
  el('#eApplis').addEventListener('pointerover', e => {
    const b = e.target.closest('.e-app'); if (!b || e.pointerType !== 'mouse') return;
    const r = b.getBoundingClientRect();
    bulle.textContent = b.dataset.t; bulle.hidden = false;
    bulle.style.right = (innerWidth - r.left + 8) + 'px'; bulle.style.top = (r.top + r.height / 2) + 'px';
  });
  el('#eApplis').addEventListener('pointerout', e => { if (!e.relatedTarget?.closest?.('.e-app')) bulle.hidden = true; });
  // un toucher n'importe où en dehors du dock (et de ses menus) le replie
  addEventListener('pointerdown', e => { if (ouvert && !e.target.closest('#etoile,#eCayu,.dd,.dlg,.sheet')) fermer(); }, true);
  compact.addEventListener('change', () => { if (ouvert) { rendreApplis(); rendreFenetres(); } });
  suivreClavier();
  dessinerCayu();
}
