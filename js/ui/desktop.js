// CayuOS · interface · le bureau (fenêtres, dock, barre de menus, icônes, raccourcis)

import { D, on, save, hydrate, copyBlobs, importFiles } from './data.js';
import * as db from '../storage/idb.js';
import { $, $$, esc, ic, X, APPS, APP_FOR, appIc, ficon, toast, askName, ctx, ddEl, closeMenus, longPress, wallScene, applyTheme, NEW_KINDS, newFile, newFromApp, DEFAULT_PARENT, NEW_NAMES, exportIds, trashIds, emptyTrash, clipFiles, pasteFiles, previewDlg, menuCouleur, COULEURS_DOSSIER, estBrouillon, enregistrerSous, fermerBrouillon } from './common.js';
import { RENDER } from './apps.js';
import { itemGestures, attachLasso, twoFingerScroll } from './gestures.js';
import { downloadBackup } from './settings.js';
import { appIcon, galetBtn } from './look.js';
import { THEMES } from '../core/odf.js';
import { initEtoile, rendreEtoile, ouvrir as ouvrirEtoile, fermer as fermerEtoile, etoileOuverte } from './etoile.js';

const wins = [];
let Z = 20, active = null, osOn = false, wallURL = null;
X.dsel = new Set();

/* ---------------- affichage : taille et marges ---------------- */
let zoom = 1;
X.z = () => zoom;
export const SCALES = [0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15];
/** Détection automatique : téléphone en paysage, petite tablette, écran normal, grand écran. */
X.autoScale = () => { const h = Math.min(innerHeight, innerWidth), wd = Math.max(innerHeight, innerWidth); return h < 460 ? 0.72 : h < 640 ? 0.85 : wd > 1800 ? 1.1 : 1; };
X.applyDisplay = () => {
  const c = D.state.cfg;
  zoom = SCALES[(+c.scale || 0) - 1] || X.autoScale();
  const os = $('#os'), um = { m: '18px', l: '40px' }[c.margin] || '0px';
  os.style.setProperty('--z', zoom);
  os.style.setProperty('--um', um);
  document.documentElement.style.setProperty('--um', um); // marges aussi pour Cayu et le dock en étoile
  if (osOn) renderDock();
  wins.forEach(w => { if (!w.min) clampWin(w); });
};
const LW = () => $('#scr').offsetWidth, LH = () => $('#scr').offsetHeight;
/** Coordonnées écran → coordonnées du bureau (tient compte des marges et du zoom). */
const local = (cx, cy) => { const r = $('#scr').getBoundingClientRect(); return [(cx - r.left) / zoom, (cy - r.top) / zoom]; };

/* ---------------- fond d'écran ---------------- */
X.applyWall = async () => {
  const w = $('#wall'), k = D.state.cfg.wall;
  w.className = 'wall bureau ' + (k === 'photo' ? 'photo' : 'cayu');
  if (k === 'photo') {
    if (!wallURL) { const b = await db.getBlob('wallpaper'); if (b) wallURL = URL.createObjectURL(b); }
    if (wallURL) { w.style.backgroundImage = `url("${wallURL}")`; w.innerHTML = ''; return; }
    w.className = 'wall bureau cayu';
  }
  w.style.backgroundImage = '';
  w.innerHTML = wallScene('cayu');
};
X.setWallPhoto = async file => {
  await db.putBlob('wallpaper', file);
  if (wallURL) URL.revokeObjectURL(wallURL);
  wallURL = URL.createObjectURL(file);
  D.state.cfg.wall = 'photo'; save(); X.applyWall();
};

/* ---------------- lancement / sortie ---------------- */
export function launchOS() {
  osOn = true; X.mode = 'os';
  $('#home').hidden = true; $$('.toast').forEach(t => t.remove());
  $('#os').classList.add('on');
  X.applyDisplay(); X.applyWall(); renderDock(); renderDicons(); clock();
  const boot = $('#boot');
  boot.hidden = false; boot.style.opacity = '1'; $('#bootbar').style.width = '0';
  const calm = D.state.cfg.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => requestAnimationFrame(() => ($('#bootbar').style.width = '100%')));
  setTimeout(() => {
    boot.style.opacity = '0'; setTimeout(() => (boot.hidden = true), 300);
    $('#etoile').hidden = false; $('#eCayu').hidden = false; renderDock();
    if (!wins.length) (D.state.session || []).forEach(s => { if (!APPS[s.app] || s.app === 'guide') return; if (s.node && (!D.state.N[s.node] || D.fs.inTrash(s.node))) return; openApp(s.app, { ...s, quiet: 1 }); });
    // 0.6 : plus de fenêtre de bienvenue au premier lancement (le guide reste dans le menu Aide) ni de rappel de sauvegarde
  }, calm ? 150 : 950);
}
export function quitOS() {
  flushAll(); saveSession(); closeMenus(); fermerEtoile();
  $('#etoile').hidden = true; $('#eCayu').hidden = true;
  osOn = false; X.mode = 'home';
  $('#os').classList.remove('on'); $('#home').hidden = false;
  X.renderHome?.();
}
$('#rotback').onclick = quitOS;

function clock() { $('#horloge').textContent = new Date().toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
setInterval(clock, 15000);
addEventListener('resize', () => { if (osOn) X.applyDisplay(); });

/* ---------------- dock en étoile (0.5) ---------------- */
/** Ouvre une appli, ou ramène ses fenêtres au premier plan si elle est déjà ouverte. */
function ouvrirAppli(k) {
  const ws = wins.filter(w => w.app === k);
  if (!ws.length) return openApp(k);
  const vis = ws.filter(w => !w.min);
  if (!vis.length) return restore(ws.sort((a, c) => c.z - a.z)[0]);
  vis.sort((a, c) => a.z - c.z).forEach(w => focus(w));
}
export function renderDock() { rendreEtoile(); }
X.renderDock = renderDock;
X.rendreEtoile = renderDock;
const tip = $('#tip');
initEtoile({ wins: () => wins, active: () => active, openApp, openNode: id => openNode(id), restore: w => restore(w), toggleLP: v => toggleLP(v), ouvrirAppli, emptyTrash });

/* ---------------- applications (grille) ---------------- */
function toggleLP(force) { const lp = $('#lp'); const o = force ?? !lp.classList.contains('on'); lp.classList.toggle('on', o); if (o) { $('#lpq').value = ''; renderLP(); setTimeout(() => $('#lpq').focus(), 30); } }
function renderLP() { const q = $('#lpq').value.toLowerCase(); $('#lpg').innerHTML = Object.keys(APPS).filter(k => !APPS[k].hide && APPS[k].t.toLowerCase().includes(q)).map(k => `<button data-app="${k}">${appIc(k, 64)}<span>${APPS[k].t}</span>${APPS[k].soon ? '<small>Version 0.3</small>' : ''}</button>`).join(''); }
$('#lpq').oninput = renderLP;
$('#lpq').onkeydown = e => { if (e.key === 'Enter') $('#lpg button')?.click(); };
$('#lp').onclick = e => { const b = e.target.closest('[data-app]'); if (b) { toggleLP(false); openApp(b.dataset.app); } else if (e.target.id === 'lp' || e.target.id === 'lpg') toggleLP(false); };
$('#lp').oncontextmenu = e => {
  const b = e.target.closest('[data-app]'); if (!b) return; e.preventDefault();
  const k = b.dataset.app;
  const inD = D.state.cfg.pins.includes(k);
  ctx(e.clientX, e.clientY, [[inD ? 'Détacher du dock' : 'Épingler au dock', '', () => { D.state.cfg.pins = inD ? D.state.cfg.pins.filter(x => x !== k) : [...D.state.cfg.pins, k]; save(); renderDock(); }]]);
};

/* ---------------- icônes du bureau ---------------- */
const dic = $('#dicons');
function renderDicons() {
  dic.innerHTML = D.fs.kids('bureau', D.state.cfg.deskSort).map(n => `<div class="dic${X.dsel.has(n.id) ? ' sel' : ''}" data-id="${esc(n.id)}"${n.type === 'folder' ? ` data-drop="${esc(n.id)}"` : ''} tabindex="0"><span class="ico">${ficon(n, 48)}</span><span class="nm">${esc(n.name)}</span></div>`).join('');
  hydrate(dic);
  for (const id of [...X.dsel]) if (!D.state.N[id] || D.state.N[id].parent !== 'bureau' || D.fs.inTrash(id)) X.dsel.delete(id);
}
const paintD = () => $$('.dic', dic).forEach(x => x.classList.toggle('sel', X.dsel.has(x.dataset.id)));
const scr = $('#scr');
scr.dataset.drop = 'bureau';
dic.addEventListener('pointerdown', e => { if (e.target.closest('.dic')) blurWins(); }, true);
itemGestures(dic, { item: '.dic', sel: () => X.dsel, setSel: v => { X.dsel = new Set(v); paintD(); }, open: id => openNode(id), menu: (e, el) => deskMenu(e, el) });
attachLasso(scr, '.dic', { get: () => X.dsel, set: v => { X.dsel = v; paintD(); } }, { layer: scr, onHold: e => deskMenu(e, null) });
twoFingerScroll(scr);
scr.addEventListener('pointerdown', e => { if (e.target === scr || e.target === dic || e.target.closest('#wall')) fermerEtoile(); if (e.target === scr || e.target === dic) { blurWins(); if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { X.dsel.clear(); paintD(); } } });
function deskMenu(e, d) {
  const x = e.clientX, y = e.clientY;
  if (d) {
    const id = d.dataset.id;
    if (!X.dsel.has(id)) { X.dsel = new Set([id]); paintD(); }
    const ids = [...X.dsel], many = ids.length > 1, n = D.state.N[id];
    return ctx(x, y, [many ? { head: `${ids.length} éléments` } : null, ['Ouvrir', '', () => openNode(id), many], ['Aperçu', '', () => previewDlg(n, []), many], '-', ['Couper', '⌘ X', () => clipFiles('cut', ids)], ['Copier', '⌘ C', () => clipFiles('copy', ids)], ['Coller', '⌘ V', () => pasteFiles(n.type === 'folder' && !many ? id : 'bureau'), !X.fclip], '-', ['Renommer…', '', () => askName('Renommer', n.name, v => D.fs.rename(id, v)), many], ['Dupliquer', '', async () => { for (const i of ids) { const r = D.fs.dup(i); if (r) await copyBlobs(r.pairs); } }], ['Exporter / partager…', '', () => exportIds(ids)], menuCouleur(ids), '-', ['Mettre à la corbeille', '⌫', () => trashIds(ids)]]);
  }
  const ids = [...X.dsel];
  ctx(x, y, [['Nouveau', '', null, false, NEW_KINDS.map(([t, l]) => [l, '', () => createIn(t, 'bureau')])], '-', ['Couper', '⌘ X', () => clipFiles('cut', ids), !ids.length], ['Copier', '⌘ C', () => clipFiles('copy', ids), !ids.length], ['Coller', '⌘ V', () => pasteFiles('bureau'), !X.fclip], ['Tout sélectionner', '⌘ A', () => { X.dsel = new Set(D.fs.kids('bureau').map(n => n.id)); paintD(); }], '-', ['Trier les icônes par', '', null, false, sortItems(D.state.cfg.deskSort, by => { D.state.cfg.deskSort = { by }; save(); renderDicons(); })], ['Changer le fond d’écran…', '', () => openApp('settings', { sec: 'wall' })], '-', ['À propos de CayuOS', '', () => openApp('settings', { sec: 'about' })], ['Télécharger la sauvegarde (.cayu)', '', downloadBackup], ['Paramètres…', '', () => openApp('settings')], '-', ['Quitter CayuOS', '', quitOS]]);
}
const sortItems = (cur, fn) => [['name', 'Nom'], ['date', 'Date de modification'], ['size', 'Taille'], ['type', 'Type']].map(([k, l]) => [((cur?.by || 'name') === k ? '✓ ' : '') + l, '', () => fn(k)]);
const onDesk = e => !e.target.closest('.win,.lp,.dd,.tip');
scr.addEventListener('contextmenu', e => { if (!onDesk(e)) return; e.preventDefault(); deskMenu(e, e.target.closest('.dic')); });
['dragover', 'drop'].forEach(t => scr.addEventListener(t, e => {
  if (!e.dataTransfer?.types?.includes('Files') || !onDesk(e)) return;
  e.preventDefault();
  if (t === 'drop' && e.dataTransfer.files.length) { const d0 = e.target.closest('.dic'); importFiles(e.dataTransfer.files, d0 && D.state.N[d0.dataset.id]?.type === 'folder' ? d0.dataset.id : 'bureau'); }
}));

function createIn(type, pid) {
  if (type === 'folder') return askName('Nouveau dossier', NEW_NAMES.folder, v => D.fs.mk('folder', pid || DEFAULT_PARENT.folder, v));
  if (pid) openNode(newFile(type, pid));
  else newFromApp(type, openNode);
}

/* ---------------- barre de menus ---------------- */
function editState() {
  const a = document.activeElement;
  const editable = a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) && !a.readOnly;
  const s = getSelection();
  const hasText = s && !s.isCollapsed && String(s).length > 0;
  const files = filesContext();
  const winEdit = active && active.edit && !editable;
  return {
    cut: winEdit ? true : editable ? hasText : files.ids.length > 0,
    copy: winEdit ? true : hasText || files.ids.length > 0,
    paste: winEdit ? (active.canEdit ? active.canEdit('paste') : true) : editable ? true : !!(X.fclip && files.target),
  };
}
function filesContext() {
  if (active && active.app === 'files') return { ids: active.selected(), target: active.pasteTarget() };
  if (!active) return { ids: [...X.dsel], target: 'bureau' };
  return { ids: [], target: null };
}
async function editCmd(cmd) {
  const a = document.activeElement;
  const editable = a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName));
  if (active && active.edit && !editable && active.edit(cmd)) return;
  if (editable || (cmd === 'copy' && !getSelection().isCollapsed)) {
    if (cmd !== 'paste') { document.execCommand(cmd); return; }
    try { const t = await navigator.clipboard.readText(); if (t) document.execCommand('insertText', false, t); } catch (e) { toast('Pour coller, utilisez ⌘ V (ou Ctrl V).'); }
    return;
  }
  const f = filesContext();
  if (cmd === 'paste') { if (f.target) pasteFiles(f.target); return; }
  clipFiles(cmd, f.ids);
}
const ctxAppTitle = () => (active ? APPS[active.app].t : 'Bureau');
/* ---------------- menus des fenêtres (0.6) : propres à chaque appli ----------------
   Textes, Classeurs et Présentations reprennent l'organisation de LibreOffice ; Fichiers garde Fichier et Édition ;
   les fonctions de fenêtre (réduire, agrandir, disposer) sont sur les boutons de la barre de titre, l'aide au clic droit du bureau. */
const clic = (w, sel) => { const x = $(sel, w.el); if (x) x.click(); };
const touche = (w, sel, key, mod) => { const x = $(sel, w.el); if (x) { x.focus(); x.dispatchEvent(new KeyboardEvent('keydown', { key, metaKey: !!mod, ctrlKey: !!mod, bubbles: true })); } };
const exec = (w, c, v) => (w.cmd ? w.cmd(c, v) : document.execCommand(c, false, v));
const KIND_DE = { text: 'doc', sheet: 'sheet', pres: 'pres', notes: 'note' };
function menusDe(w) {
  const es = editState(), A = APPS[w.app], doc = !!w.node && !!D.state.N[w.node];
  const fermer = ['Fermer la fenêtre', 'Alt W', () => closeWin(w)];
  const exporter = ['Exporter / partager…', '', () => exportIds([w.node]), !doc || estBrouillon(w.node)];
  const enregistrer = [doc && estBrouillon(w.node) ? 'Enregistrer…' : 'Enregistrer', '⌘ S', () => { focus(w); saveNow(); }, !doc];
  const ouvrir = t => ['Ouvrir…', '', () => openApp('files', { cwd: D.state.cfg.folders?.[t] && D.state.N[D.state.cfg.folders[t]] ? D.state.cfg.folders[t] : 'documents' })];
  const nouveau = (t, l) => [l, t === 'note' ? 'Alt N' : '', () => createIn(t, null)];
  const ccp = [['Couper', '⌘ X', () => editCmd('cut'), !es.cut], ['Copier', '⌘ C', () => editCmd('copy'), !es.copy], ['Coller', '⌘ V', () => editCmd('paste'), !es.paste]];
  const annuler = [['Annuler', '⌘ Z', () => exec(w, 'undo')], ['Rétablir', '⇧ ⌘ Z', () => exec(w, 'redo')]];
  const toutSel = ['Tout sélectionner', '⌘ A', () => exec(w, 'selectAll')];
  switch (w.app) {
    case 'files': return {
      'Fichier': [['Nouveau', '', null, false, NEW_KINDS.map(([t, l]) => [l, t === 'note' ? 'Alt N' : '', () => createIn(t, w.pasteTarget() || (t === 'folder' ? 'bureau' : null))])], ['Importer…', '', () => clic(w, '.ftool input[type=file]'), w.cwd === 'trash'], '-', ['Vider la corbeille', '', emptyTrash, !D.fs.trashed().length], '-', fermer],
      'Édition': [...ccp, '-', ['Tout sélectionner', '⌘ A', () => touche(w, '.items', 'a', true)]],
    };
    case 'text': return {
      'Fichier': [nouveau('doc', 'Nouveau texte'), ouvrir('doc'), '-', enregistrer, exporter, '-', fermer],
      'Édition': [...annuler, '-', ...ccp, '-', toutSel],
      'Insertion': [['Liste à puces', '', () => exec(w, 'insertUnorderedList'), !doc], ['Liste numérotée', '', () => exec(w, 'insertOrderedList'), !doc], ['Citation', '', () => exec(w, 'formatBlock', '<blockquote>'), !doc], ['Ligne horizontale', '', () => exec(w, 'insertHorizontalRule'), !doc]],
      'Format': [['Gras', '⌘ B', () => exec(w, 'bold'), !doc], ['Italique', '⌘ I', () => exec(w, 'italic'), !doc], ['Souligné', '⌘ U', () => exec(w, 'underline'), !doc], '-',
        ['Style de paragraphe', '', null, !doc, [['Titre', '', () => exec(w, 'formatBlock', '<h1>')], ['Sous-titre', '', () => exec(w, 'formatBlock', '<h2>')], ['Texte', '', () => exec(w, 'formatBlock', '<p>')]]],
        ['Alignement', '', null, !doc, [['À gauche', '', () => exec(w, 'justifyLeft')], ['Centré', '', () => exec(w, 'justifyCenter')], ['À droite', '', () => exec(w, 'justifyRight')], ['Justifié', '', () => exec(w, 'justifyFull')]]],
        '-', ['Effacer la mise en forme', '', () => exec(w, 'removeFormat'), !doc]],
    };
    case 'sheet': return {
      'Fichier': [nouveau('sheet', 'Nouveau classeur'), ouvrir('sheet'), '-', enregistrer, exporter, '-', fermer],
      'Édition': [...ccp, '-', ['Effacer le contenu', 'Suppr', () => touche(w, '.gw', 'Delete'), !doc]],
    };
    case 'pres': return {
      'Fichier': [nouveau('pres', 'Nouvelle présentation'), ouvrir('pres'), '-', enregistrer, exporter, '-', fermer],
      'Édition': [...ccp],
      'Diapositive': [['Nouvelle diapositive', '', () => clic(w, '[data-a="add"]'), !doc], ['Dupliquer', '', () => clic(w, '[data-a="dup"]'), !doc], ['Monter', '', () => clic(w, '[data-a="up"]'), !doc], ['Descendre', '', () => clic(w, '[data-a="down"]'), !doc], '-', ['Supprimer la diapositive', '', () => clic(w, '[data-a="del"]'), !doc]],
      'Insertion': [['Image…', '', () => clic(w, '[data-a="img"]'), !doc]],
      'Format': [['Mise en page', '', null, !doc, [['Titre', '', () => clic(w, '[data-a="layout"] [data-v="title"]')], ['Contenu', '', () => clic(w, '[data-a="layout"] [data-v="content"]')]]], ['Thème', '', null, !doc, Object.entries(THEMES).map(([k, t]) => [t.name, '', () => clic(w, `[data-theme="${k}"]`)])]],
      'Diaporama': [['Présenter', '', () => clic(w, '[data-a="play"]'), !doc]],
    };
    case 'notes': return {
      'Fichier': [nouveau('note', 'Nouvelle note'), '-', ['Supprimer la note', '', () => clic(w, '[data-del]'), !doc], '-', fermer],
      'Édition': [...annuler, '-', ...ccp, '-', toutSel],
    };
    case 'pdf': case 'audio': case 'video': case 'photos': return { 'Fichier': [exporter, '-', fermer] };
    case 'web': case 'calc': return { 'Fichier': [fermer], 'Édition': ccp };
    default: return { 'Fichier': [fermer] };
  }
}
function menus() { return active ? menusDe(active) : {}; }
/* barre de menus dans chaque fenêtre, juste sous la barre de titre */
function barreMenus(w) { $('.wmenu', w.el).innerHTML = Object.keys(menusDe(w)).map(k => `<button role="menuitem" data-m="${k}">${k}</button>`).join(''); }
function openTop(w, b) { focus(w); closeMenus(); const r = b.getBoundingClientRect(); ddEl(menusDe(w)[b.dataset.m] || [], r.left, r.bottom + 2); b.classList.add('open'); }
function bindMenus(w) {
  barreMenus(w);
  const m = $('.wmenu', w.el);
  m.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.classList.contains('open')) { closeMenus(); return; } openTop(w, b); });
  m.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (!b || !$('.wmenu button.open', w.el) || b.classList.contains('open')) return; openTop(w, b); });
  m.addEventListener('keydown', e => { const b = e.target.closest('button'); if (b && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) { e.preventDefault(); openTop(w, b); } });
}
function updMenu() { if (etoileOuverte()) rendreEtoile(); }

/* ---------------- fenêtres ---------------- */
function clampWin(w) {
  if (w.max) return place(w);
  const W = LW(), H = LH();
  w.W = Math.min(w.W, W - 8); w.H = Math.min(w.H, H - 40);
  w.x = Math.min(Math.max(w.x, -w.W + 100), W - 100); w.y = Math.min(Math.max(w.y, 0), H - 60);
  place(w);
}
export function openApp(app, o = {}) {
  if (!APPS[app]) return;
  const A = APPS[app];
  if (app === 'files' && o.cwd && !o.fresh && !o.quiet) { const ex = wins.find(w => w.app === 'files'); if (ex) { restore(ex); ex.go(o.cwd); return ex; } }
  if (A.one || o.node) { const ex = wins.find(w => w.app === app && (A.one || w.node === o.node)); if (ex) { restore(ex); ex.onopen && ex.onopen(o); return ex; } }
  const k = wins.length % 6, W = LW(), H = LH();
  const ww = Math.min(o.W || A.w, W - 20), hh = Math.min(o.H || A.h, H - 24);
  const w = { id: 'w' + Date.now().toString(36) + k, app, node: o.node || null, cwd: o.cwd, view: o.view, sort: o.sort, opt: { ...o }, mobile: false, x: o.x ?? Math.max(8, Math.round((W - ww) / 2 - 60 + k * 28)), y: o.y ?? Math.max(12, Math.round((H - hh) / 2 - 20 + k * 24)), W: ww, H: hh, min: !!o.min, max: !!o.max, title: A.t, z: 0 };
  const el = document.createElement('div');
  el.className = 'win'; el.dataset.id = w.id; el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="tb"><span class="wi">${appIcon(app, 20)}</span><div class="wt"></div><i class="wpx" aria-hidden="true"></i><div class="lights"><button class="l f" aria-label="Disposer la fenêtre" aria-haspopup="true">${galetBtn('f')}</button><button class="l m" aria-label="Réduire">${galetBtn('m')}</button><button class="l x" aria-label="Agrandir">${galetBtn('x')}</button><button class="l c" aria-label="Fermer">${galetBtn('c')}</button></div></div><div class="wmenu" role="menubar" aria-label="Menus"></div><div class="wb"></div><div class="rz" aria-hidden="true"></div>`;
  w.el = el;
  w.setTitle = t => { if (w.node && estBrouillon(w.node)) t += ' — non enregistré'; w.title = t; $('.wt', el).textContent = t; if (active === w) updMenu(); };
  w.close = () => closeWin(w);
  $('#wins').append(el); wins.push(w);
  clampWin(w); bindWin(w); bindMenus(w); w.setTitle(A.t);
  try { RENDER[app](w, $('.wb', el)); } catch (err) { console.error(err); $('.wb', el).innerHTML = `<div class="soon"><div><h3>Oups</h3><p>Cette application n’a pas pu s’ouvrir.</p></div></div>`; }
  if (w.min) el.style.display = 'none'; else { pop(el); focus(w); }
  renderDock(); saveSession();
  return w;
}
X.openApp = openApp;
export function openNode(id) {
  const n = D.state.N[id]; if (!n) return;
  if (n.type === 'folder') return openApp('files', { cwd: id });
  const app = APP_FOR[n.type];
  if (!app) return previewDlg(n, [{ label: 'Exporter', fn: () => exportIds([id]) }]);
  if (app === 'notes') { const nw = wins.find(w => w.app === 'notes'); if (nw && nw.show) { restore(nw); nw.show(id); return; } }
  openApp(app, { node: id });
}
X.openNode = openNode;
X.focusExisting = (app, id, startWin) => { const ex = wins.find(w => w !== startWin && w.app === app && w.node === id); if (!ex) return false; closeWin(startWin); restore(ex); return true; };
function place(w) {
  const s = w.el.style;
  w.el.classList.toggle('maxd', w.max);
  if (w.max) { s.left = '0'; s.top = '0'; s.width = '100%'; s.height = '100%'; }
  else { s.left = w.x + 'px'; s.top = w.y + 'px'; s.width = w.W + 'px'; s.height = w.H + 'px'; }
}
function drag(h, move, start, ok = () => true) {
  h.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !ok(e)) return;
    const x0 = e.clientX, y0 = e.clientY, st = start();
    try { h.setPointerCapture(e.pointerId); } catch (x) {}
    const mv = ev => move((ev.clientX - x0) / zoom, (ev.clientY - y0) / zoom, st);
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); saveSession(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}
function bindWin(w) {
  const el = w.el, tb = $('.tb', el);
  el.addEventListener('pointerdown', () => focus(w), true);
  $('.c', el).onclick = e => { e.stopPropagation(); closeWin(w); };
  $('.m', el).onclick = e => { e.stopPropagation(); minimize(w); };
  $('.x', el).onclick = e => { e.stopPropagation(); toggleMax(w); };
  $('.f', el).onclick = e => { e.stopPropagation(); focus(w); formes(w, e.currentTarget); };
  tb.addEventListener('dblclick', e => { if (!e.target.closest('.lights')) toggleMax(w); });
  drag(tb, (dx, dy, st) => { if (w.max) return; w.x = Math.min(Math.max(st.x + dx, -w.W + 100), LW() - 100); w.y = Math.min(Math.max(st.y + dy, 0), LH() - 60); place(w); }, () => ({ x: w.x, y: w.y }), e => !e.target.closest('.lights'));
  drag($('.rz', el), (dx, dy, st) => { if (w.max) return; w.W = Math.max(280, st.W + dx); w.H = Math.max(200, st.H + dy); place(w); }, () => ({ W: w.W, H: w.H }));
}
function focus(w) {
  if (!w || w.min) return;
  if (w.z !== Z) { w.z = ++Z; w.el.style.zIndex = w.z; }
  wins.forEach(x => x.el.classList.toggle('act', x === w));
  active = w; updMenu();
}
function blurWins() { if (!active) return; active = null; wins.forEach(x => x.el.classList.remove('act')); updMenu(); }
const topWin = () => wins.filter(x => !x.min).sort((a, b) => b.z - a.z)[0];
export function closeWin(w, force) {
  if (!wins.includes(w)) return;
  // 0.7 : un document jamais enregistré demande s'il faut l'enregistrer avant de fermer
  if (!force && w.node && estBrouillon(w.node)) { w.flush && w.flush(); return fermerBrouillon(w.node, ok => ok && closeWin(w, true)); }
  w.flush && w.flush();
  try { w.onclose && w.onclose(); } catch (e) {}
  const el = w.el; el.classList.add('bye'); setTimeout(() => el.remove(), 170);
  wins.splice(wins.indexOf(w), 1);
  if (active === w) { active = null; const t = topWin(); t ? focus(t) : updMenu(); }
  renderDock(); saveSession();
}
function minimize(w) {
  w.flush && w.flush(); w.min = true; renderDock();
  const t = $('#eCayu'), r = w.el.getBoundingClientRect();
  if (!t || t.hidden) w.el.style.display = 'none';
  else { const d = t.getBoundingClientRect(); w.el.style.transform = `translate(${Math.round((d.left + d.width / 2 - (r.left + r.width / 2)) / zoom)}px,${Math.round((d.top + d.height / 2 - (r.top + r.height / 2)) / zoom)}px) scale(.06)`; w.el.style.opacity = '0'; setTimeout(() => { if (w.min) w.el.style.display = 'none'; }, 230); }
  if (active === w) { active = null; wins.forEach(x => x.el.classList.remove('act')); const n = topWin(); n ? focus(n) : updMenu(); }
  saveSession();
}
function restore(w) {
  if (w.min) {
    w.min = false; w.el.style.display = '';
    w.el.style.transform = 'scale(.7)'; w.el.style.opacity = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => { w.el.style.transform = ''; w.el.style.opacity = ''; }));
    renderDock();
  }
  focus(w); saveSession();
}
function pop(el) { el.style.transform = 'scale(.96)'; el.style.opacity = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = ''; el.style.opacity = ''; })); }
/* ---------------- formes de fenêtre (0.6) : coin, moitié gauche ou droite, plein écran ---------------- */
const FORMES = [
  ['gauche', 'Moitié gauche', [0, 0, .5, 1]], ['droite', 'Moitié droite', [.5, 0, .5, 1]],
  ['hg', 'Coin en haut à gauche', [0, 0, .5, .5]], ['hd', 'Coin en haut à droite', [.5, 0, .5, .5]],
  ['bg', 'Coin en bas à gauche', [0, .5, .5, .5]], ['bd', 'Coin en bas à droite', [.5, .5, .5, .5]],
  ['plein', 'Plein écran', [0, 0, 1, 1]],
];
function disposer(w, f) {
  const W = LW(), H = LH(), g = 6, [x, y, l, h] = f[2];
  if (f[0] === 'plein') { w.max = true; place(w); saveSession(); return; }
  w.max = false;
  w.x = Math.round(x * W + (x ? g / 2 : g)); w.y = Math.round(y * H + (y ? g / 2 : g));
  w.W = Math.round(l * W - (l < 1 ? g * 1.5 : g * 2)); w.H = Math.round(h * H - (h < 1 ? g * 1.5 : g * 2));
  place(w); saveSession();
}
function formes(w, btn) {
  closeMenus();
  const r = btn.getBoundingClientRect(), p = document.createElement('div');
  p.className = 'dd formes'; p.setAttribute('role', 'menu'); p.setAttribute('aria-label', 'Disposer la fenêtre');
  p.innerHTML = '<div class="hd2">Disposer la fenêtre</div><div class="formes-g">' + FORMES.map(([k, t, [x, y, l, h]]) => `<button role="menuitem" data-f="${k}" aria-label="${t}" title="${t}"><svg viewBox="0 0 36 24" width="36" height="24" aria-hidden="true"><rect class="fo-ecran" x="0.75" y="0.75" width="34.5" height="22.5" rx="3"/><rect class="fo-zone" x="${2 + x * 32}" y="${2 + y * 20}" width="${l * 32}" height="${h * 20}" rx="1.5"/></svg></button>`).join('') + '</div>';
  document.body.append(p);
  const pw = p.offsetWidth;
  p.style.left = Math.max(8, Math.min(innerWidth - pw - 8, r.right - pw)) + 'px'; p.style.top = (r.bottom + 6) + 'px';
  p.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; disposer(w, FORMES.find(f => f[0] === b.dataset.f)); closeMenus(); });
  p.querySelector('button').focus({ preventScroll: true });
}
function toggleMax(w) { if (!w) return; w.max = !w.max; place(w); saveSession(); }
function cycle() { const vis = wins.filter(w => !w.min).sort((a, b) => a.z - b.z); if (vis.length > 1) focus(vis[0]); }
export function saveSession() { D.state.session = wins.map(w => ({ app: w.app, node: w.node, cwd: w.cwd, view: w.view, sort: w.sort, x: w.x, y: w.y, W: w.W, H: w.H, min: w.min, max: w.max })); save(); }
X.saveSession = saveSession;
export function flushAll() { wins.forEach(w => w.flush && w.flush()); }
X.flushAll = flushAll;
function saveNow() {
  if (active?.node && estBrouillon(active.node)) { const w = active; w.flush && w.flush(); return enregistrerSous(w.node, () => { w.setTitle(D.state.N[w.node].name); saveSession(); }); }
  flushAll(); saveSession(); save(true); toast('Tout est enregistré sur cet appareil.');
}

/* ---------------- clavier ---------------- */
addEventListener('keydown', e => {
  if (!osOn) return;
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (mod && !e.altKey && e.code === 'Space') { e.preventDefault(); ouvrirEtoile({ recherche: true, clavier: true }); return; }
  if (e.key === 'Escape') { if (etoileOuverte()) { fermerEtoile({ clavier: true }); return; } closeMenus(); toggleLP(false); return; }
  if (e.altKey && !mod) {
    const map = { KeyW: () => active && closeWin(active), Backquote: cycle, IntlBackslash: cycle, KeyN: () => newFromApp('note', openNode), Space: () => toggleLP(), KeyM: () => active && minimize(active), KeyF: () => active && toggleMax(active) };
    if (map[e.code]) { e.preventDefault(); map[e.code](); }
    return;
  }
  if (mod && !e.altKey && k === 's') { e.preventDefault(); saveNow(); return; }
  const t = e.target, editable = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  if (editable || active) return;
  // bureau sans fenêtre active : actions sur les icônes sélectionnées
  const ids = [...X.dsel];
  if (mod && k === 'a') { e.preventDefault(); X.dsel = new Set(D.fs.kids('bureau').map(n => n.id)); paintD(); }
  else if (mod && (k === 'c' || k === 'x')) { e.preventDefault(); clipFiles(k === 'x' ? 'cut' : 'copy', ids); }
  else if (mod && k === 'v') { e.preventDefault(); pasteFiles('bureau'); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && ids.length) { e.preventDefault(); trashIds(ids); }
  else if (e.key === 'Enter' && ids.length === 1) { e.preventDefault(); openNode(ids[0]); }
});
addEventListener('pagehide', () => { flushAll(); saveSession(); save(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { flushAll(); saveSession(); save(true); } });

/* ---------------- mises à jour ---------------- */
let raf = 0;
on(kind => {
  if (kind === 'restore') { wins.slice().forEach(w => { w.flush = null; closeWin(w, true); }); X.dsel.clear(); if (osOn) { X.applyWall(); applyTheme(); renderDock(); renderDicons(); } return; }
  if (kind === 'error') return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    if (!osOn) return;
    wins.forEach(w => {
      if (w.node && !D.state.N[w.node] && w.app !== 'notes' && w.app !== 'photos') { closeWin(w); return; }
      if (w.node && D.state.N[w.node] && D.fs.inTrash(w.node) && !['notes', 'photos', 'files'].includes(w.app)) { w.flush = null; closeWin(w); return; }
      if (w.node && D.state.N[w.node] && w.title !== D.state.N[w.node].name && ['text', 'sheet', 'pres'].includes(w.app)) w.setTitle(D.state.N[w.node].name);
      w.refresh && w.refresh();
    });
    renderDicons();
  });
});
