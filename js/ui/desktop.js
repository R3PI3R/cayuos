// CayuOS · interface · le bureau (fenêtres, dock, barre de menus, icônes, raccourcis)

import { D, on, save, hydrate, copyBlobs, importFiles } from './data.js';
import * as db from '../storage/idb.js';
import { $, $$, esc, ic, X, APPS, APP_FOR, appIc, ficon, toast, askName, ctx, ddEl, closeMenus, longPress, wallScene, applyTheme, NEW_KINDS, newFile, DEFAULT_PARENT, NEW_NAMES, exportIds, trashIds, emptyTrash, clipFiles, pasteFiles, previewDlg } from './common.js';
import { RENDER, attachLasso } from './apps.js';
import { downloadBackup } from './settings.js';

const BASE_DOCK = ['files', 'notes', 'text', 'sheet', 'pres', 'web'];
const wins = [];
let Z = 20, active = null, osOn = false, wallURL = null;
X.dsel = new Set();

/* ---------------- affichage : taille et marges ---------------- */
let zoom = 1;
X.z = () => zoom;
X.applyDisplay = () => {
  const c = D.state.cfg, h = innerHeight, wd = innerWidth;
  const auto = h < 460 ? 0.8 : h < 640 ? 0.88 : wd > 1800 ? 1.15 : 1;
  zoom = { s: 0.8, m: 1, l: 1.2 }[c.scale] || auto;
  const os = $('#os');
  os.style.setProperty('--z', zoom);
  os.style.setProperty('--um', { m: '18px', l: '40px' }[c.margin] || '0px');
  wins.forEach(w => { if (!w.min) clampWin(w); });
};
const LW = () => $('#scr').offsetWidth, LH = () => $('#scr').offsetHeight;
/** Coordonnées écran → coordonnées du bureau (tient compte des marges et du zoom). */
const local = (cx, cy) => { const r = $('#scr').getBoundingClientRect(); return [(cx - r.left) / zoom, (cy - r.top) / zoom]; };

/* ---------------- fond d'écran ---------------- */
X.applyWall = async () => {
  const w = $('#wall'), k = D.state.cfg.wall;
  w.className = 'wall ' + k;
  if (k === 'photo') {
    if (!wallURL) { const b = await db.getBlob('wallpaper'); if (b) wallURL = URL.createObjectURL(b); }
    if (wallURL) { w.style.backgroundImage = `url("${wallURL}")`; w.innerHTML = ''; return; }
    w.className = 'wall cayu';
  }
  w.style.backgroundImage = '';
  w.innerHTML = wallScene(k === 'photo' ? 'cayu' : k);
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
  X.applyDisplay(); X.applyWall(); renderDock(); renderDicons(); clock(); updMenu();
  const boot = $('#boot');
  boot.hidden = false; boot.style.opacity = '1'; $('#bootbar').style.width = '0';
  const calm = D.state.cfg.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => requestAnimationFrame(() => ($('#bootbar').style.width = '100%')));
  setTimeout(() => {
    boot.style.opacity = '0'; setTimeout(() => (boot.hidden = true), 300);
    if (!wins.length) (D.state.session || []).forEach(s => { if (!APPS[s.app] || s.app === 'guide') return; if (s.node && (!D.state.N[s.node] || D.fs.inTrash(s.node))) return; openApp(s.app, { ...s, quiet: 1 }); });
    if (!D.state.cfg.guided) openApp('guide');
    const last = D.state.cfg.lastBackup;
    if (!last || Date.now() - last > 7 * 864e5) setTimeout(() => toast(last ? 'Votre dernière sauvegarde date de plus d’une semaine.' : 'Pensez à sauvegarder votre bureau : les fichiers sont supprimés avec l’application.', 'Télécharger', downloadBackup), 900);
  }, calm ? 150 : 950);
}
export function quitOS() {
  flushAll(); saveSession(); closeMenus();
  osOn = false; X.mode = 'home';
  $('#os').classList.remove('on'); $('#home').hidden = false;
  X.renderHome?.();
}
$('#rotback').onclick = quitOS;

function clock() { $('#mbclock').textContent = new Date().toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
setInterval(clock, 15000);
addEventListener('resize', () => { if (osOn) X.applyDisplay(); });

/* ---------------- dock ---------------- */
function dockApps() { return [...BASE_DOCK, ...D.state.cfg.dock.filter(k => APPS[k] && !BASE_DOCK.includes(k))]; }
export function renderDock() {
  const mins = wins.filter(w => w.min);
  $('#dock').innerHTML = dockApps().map(k => `<button class="di${wins.some(w => w.app === k) ? ' run' : ''}" data-app="${k}" data-t="${APPS[k].t}" aria-label="${APPS[k].t}">${appIc(k)}<i class="dot"></i></button>`).join('')
    + `<span class="sep"></span><button class="di" data-lp="1" data-t="Applications" aria-label="Applications"><span class="aic" style="--c:#5b6b73;width:52px;height:52px;border-radius:14px">${ic('grid', 26, 3.4)}</span></button>`
    + (mins.length ? '<span class="sep"></span>' + mins.map(w => `<button class="di mini" data-win="${w.id}" data-t="${esc(w.title)}" aria-label="Rouvrir ${esc(w.title)}">${appIc(w.app, 44)}</button>`).join('') : '')
    + `<span class="sep"></span><button class="di" data-trash="1" data-t="Corbeille" aria-label="Corbeille"><span class="aic" style="--c:#8b949a;width:52px;height:52px;border-radius:14px">${ic('trash', 26, 2)}</span></button>`;
}
X.renderDock = renderDock;
const dock = $('#dock'), tip = $('#tip');
dock.addEventListener('click', e => {
  const b = e.target.closest('.di'); if (!b) return;
  tip.hidden = true;
  if (b.dataset.lp) return toggleLP();
  if (b.dataset.trash) return openApp('files', { cwd: 'trash' });
  if (b.dataset.win) { const w = wins.find(x => x.id === b.dataset.win); if (w) restore(w); return; }
  const k = b.dataset.app, ws = wins.filter(w => w.app === k);
  if (!ws.length) return openApp(k);
  const vis = ws.filter(w => !w.min);
  if (!vis.length) return restore(ws[0]);
  vis.sort((a, c) => c.z - a.z).reverse().forEach(w => focus(w));
});
dock.addEventListener('pointerover', e => {
  const b = e.target.closest('.di');
  if (!b || e.pointerType !== 'mouse') return;
  const r = b.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.top);
  tip.textContent = b.dataset.t; tip.hidden = false;
  tip.style.left = x + 'px'; tip.style.top = (y - 32) + 'px';
});
dock.addEventListener('pointerout', e => { if (!e.relatedTarget || !e.relatedTarget.closest?.('.di')) tip.hidden = true; });
function dockMenu(e, b) {
  tip.hidden = true;
  const x = e.clientX, y = e.clientY;
  if (b.dataset.trash) return ctx(x, y, [['Ouvrir la corbeille', '', () => openApp('files', { cwd: 'trash' })], ['Vider la corbeille', '', emptyTrash, !D.fs.trashed().length]]);
  if (b.dataset.lp || b.dataset.win) return;
  const k = b.dataset.app, A = APPS[k], ws = wins.filter(w => w.app === k);
  const items = [{ head: A.t }];
  if (k === 'files') items.push(['Nouvelle fenêtre', '', () => openApp('files', { fresh: 1 })], ['Bureau', '', () => openApp('files', { cwd: 'bureau', fresh: 1 })], ['Documents', '', () => openApp('files', { cwd: 'documents', fresh: 1 })], ['Téléchargements', '', () => openApp('files', { cwd: 'telechargements', fresh: 1 })]);
  else if (A.type) {
    items.push([`Nouveau ${A.noun}`, '', () => openNode(newFile(A.type))], ['Ouvrir…', '', () => openApp(k, { fresh: 1 })]);
    const rec = D.fs.all(A.type).sort((a, c) => c.mtime - a.mtime).slice(0, 5);
    if (rec.length) items.push('-', { head: 'Récents' }, ...rec.map(n => [n.name, '', () => openNode(n.id)]));
  } else if (!A.one) items.push(['Nouvelle fenêtre', '', () => openApp(k, { fresh: 1 })]);
  if (ws.length) items.push('-', { head: 'Fenêtres ouvertes' }, ...ws.map(w => [(w === active ? '✓ ' : '') + w.title, '', () => restore(w)]));
  if (!BASE_DOCK.includes(k)) items.push('-', ['Retirer du dock', '', () => { D.state.cfg.dock = D.state.cfg.dock.filter(x => x !== k); save(); renderDock(); }]);
  if (ws.length) items.push('-', ['Quitter', '', () => ws.slice().forEach(closeWin)]);
  ctx(x, y, items);
}
dock.addEventListener('contextmenu', e => { const b = e.target.closest('.di'); if (!b) return; e.preventDefault(); dockMenu(e, b); });
longPress(dock, e => { const b = e.target.closest('.di'); if (b) dockMenu(e, b); });
['dragover', 'drop'].forEach(t => dock.addEventListener(t, e => {
  const b = e.target.closest('[data-trash]'); if (!b) return; e.preventDefault();
  if (t === 'drop') { const d = e.dataTransfer.getData('text/plain'); if (d.startsWith('cayu:')) trashIds(d.slice(5).split(',')); }
}));

/* ---------------- applications (grille) ---------------- */
function toggleLP(force) { const lp = $('#lp'); const o = force ?? !lp.classList.contains('on'); lp.classList.toggle('on', o); if (o) { $('#lpq').value = ''; renderLP(); setTimeout(() => $('#lpq').focus(), 30); } }
function renderLP() { const q = $('#lpq').value.toLowerCase(); $('#lpg').innerHTML = Object.keys(APPS).filter(k => !APPS[k].hide && APPS[k].t.toLowerCase().includes(q)).map(k => `<button data-app="${k}">${appIc(k, 64)}<span>${APPS[k].t}</span>${APPS[k].soon ? '<small>Version 0.3</small>' : ''}</button>`).join(''); }
$('#lpq').oninput = renderLP;
$('#lpq').onkeydown = e => { if (e.key === 'Enter') $('#lpg button')?.click(); };
$('#lp').onclick = e => { const b = e.target.closest('[data-app]'); if (b) { toggleLP(false); openApp(b.dataset.app); } else if (e.target.id === 'lp' || e.target.id === 'lpg') toggleLP(false); };
$('#lp').oncontextmenu = e => {
  const b = e.target.closest('[data-app]'); if (!b) return; e.preventDefault();
  const k = b.dataset.app; if (BASE_DOCK.includes(k)) return;
  const inD = D.state.cfg.dock.includes(k);
  ctx(e.clientX, e.clientY, [[inD ? 'Retirer du dock' : 'Ajouter au dock', '', () => { D.state.cfg.dock = inD ? D.state.cfg.dock.filter(x => x !== k) : [...D.state.cfg.dock, k]; save(); renderDock(); }]]);
};

/* ---------------- icônes du bureau ---------------- */
const dic = $('#dicons');
function renderDicons() {
  dic.innerHTML = D.fs.kids('bureau', D.state.cfg.deskSort).map(n => `<div class="dic${X.dsel.has(n.id) ? ' sel' : ''}" draggable="true" data-id="${esc(n.id)}" tabindex="0"><span class="ico">${ficon(n, 46)}</span><span class="nm">${esc(n.name)}</span></div>`).join('');
  hydrate(dic);
  for (const id of [...X.dsel]) if (!D.state.N[id] || D.state.N[id].parent !== 'bureau' || D.fs.inTrash(id)) X.dsel.delete(id);
}
const paintD = () => $$('.dic', dic).forEach(x => x.classList.toggle('sel', X.dsel.has(x.dataset.id)));
let danchor = null;
dic.addEventListener('pointerdown', e => {
  const d = e.target.closest('.dic'); if (!d) return;
  blurWins();
  const id = d.dataset.id;
  if (e.pointerType === 'mouse') {
    if (e.metaKey || e.ctrlKey) X.dsel.has(id) ? X.dsel.delete(id) : X.dsel.add(id);
    else if (e.shiftKey && danchor) { const ids = $$('.dic', dic).map(x => x.dataset.id); const a = ids.indexOf(danchor), b2 = ids.indexOf(id); X.dsel = new Set(ids.slice(Math.min(a, b2), Math.max(a, b2) + 1)); }
    else if (!X.dsel.has(id)) X.dsel = new Set([id]);
    danchor = id; paintD();
  }
});
dic.addEventListener('click', e => { const d = e.target.closest('.dic'); if (d && e.pointerType === 'touch') openNode(d.dataset.id); });
dic.addEventListener('dblclick', e => { const d = e.target.closest('.dic'); if (d) openNode(d.dataset.id); });
dic.addEventListener('dragstart', e => { const d = e.target.closest('.dic'); if (!d) return; const ids = X.dsel.has(d.dataset.id) ? [...X.dsel] : [d.dataset.id]; e.dataTransfer.setData('text/plain', 'cayu:' + ids.join(',')); });
const scr = $('#scr');
attachLasso(scr, '.dic', { get: () => X.dsel, set: s => { X.dsel = s; paintD(); } }, scr);
scr.addEventListener('pointerdown', e => { if (e.target.closest('#wall') || e.target === scr || e.target === dic) { blurWins(); if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.pointerType !== 'mouse') { X.dsel.clear(); paintD(); } } });
function deskMenu(e, d) {
  const x = e.clientX, y = e.clientY;
  if (d) {
    const id = d.dataset.id;
    if (!X.dsel.has(id)) { X.dsel = new Set([id]); paintD(); }
    const ids = [...X.dsel], many = ids.length > 1;
    return ctx(x, y, [many ? { head: `${ids.length} éléments` } : null, ['Ouvrir', '', () => openNode(id), many], ['Aperçu', '', () => previewDlg(D.state.N[id], []), many], '-', ['Couper', '⌘ X', () => clipFiles('cut', ids)], ['Copier', '⌘ C', () => clipFiles('copy', ids)], '-', ['Renommer…', '', () => askName('Renommer', D.state.N[id].name, v => D.fs.rename(id, v)), many], ['Dupliquer', '', async () => { for (const i of ids) { const r = D.fs.dup(i); if (r) await copyBlobs(r.pairs); } }], ['Exporter / partager…', '', () => exportIds(ids)], '-', ['Mettre à la corbeille', '⌫', () => trashIds(ids)]]);
  }
  ctx(x, y, [['Nouveau', '', null, false, NEW_KINDS.map(([t, l]) => [l, '', () => createIn(t, 'bureau')])], ['Coller', '⌘ V', () => pasteFiles('bureau'), !X.fclip], '-', ['Trier les icônes par', '', null, false, sortItems(D.state.cfg.deskSort, by => { D.state.cfg.deskSort = { by }; save(); renderDicons(); })], ['Changer le fond d’écran…', '', () => openApp('settings', { sec: 'wall' })], ['Applications', 'Alt Espace', () => toggleLP(true)]]);
}
const sortItems = (cur, fn) => [['name', 'Nom'], ['date', 'Date de modification'], ['size', 'Taille'], ['type', 'Type']].map(([k, l]) => [((cur?.by || 'name') === k ? '✓ ' : '') + l, '', () => fn(k)]);
const onDesk = e => !e.target.closest('.win,.dock,.mb,.lp,.dd,.tip');
scr.addEventListener('contextmenu', e => { if (!onDesk(e)) return; e.preventDefault(); deskMenu(e, e.target.closest('.dic')); });
longPress(scr, e => { if (onDesk(e)) deskMenu(e, e.target.closest('.dic')); });
['dragover', 'drop'].forEach(t => scr.addEventListener(t, e => {
  if (e.target !== scr) return;
  e.preventDefault();
  if (t !== 'drop') return;
  const d = e.dataTransfer.getData('text/plain');
  if (d.startsWith('cayu:')) d.slice(5).split(',').forEach(id => { const err = D.fs.mv(id, 'bureau'); if (err) toast(err); });
  else if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files, 'bureau');
}));
['dragover', 'drop'].forEach(t => dic.addEventListener(t, e => {
  const d0 = e.target.closest('.dic');
  const target = d0 && D.state.N[d0.dataset.id]?.type === 'folder' ? d0.dataset.id : 'bureau';
  e.preventDefault();
  if (t !== 'drop') return;
  const d = e.dataTransfer.getData('text/plain');
  if (d.startsWith('cayu:')) d.slice(5).split(',').filter(id => id !== target).forEach(id => { const err = D.fs.mv(id, target); if (err) toast(err); });
}));

function createIn(type, pid) {
  if (type === 'folder') return askName('Nouveau dossier', NEW_NAMES.folder, v => D.fs.mk('folder', pid || DEFAULT_PARENT.folder, v));
  openNode(newFile(type, pid));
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
function menus() {
  const es = editState();
  const filesWin = active && active.app === 'files';
  const target = filesWin ? active.pasteTarget() : null;
  return {
    'Fichier': [['Nouveau fichier', '', null, false, NEW_KINDS.map(([t, l]) => [l, t === 'note' ? 'Alt N' : '', () => createIn(t, target || (t === 'folder' ? 'bureau' : null))])], '-', ['Fermer la fenêtre', 'Alt W', () => active && closeWin(active), !active]],
    'Édition': [['Couper', '⌘ X', () => editCmd('cut'), !es.cut], ['Copier', '⌘ C', () => editCmd('copy'), !es.copy], ['Coller', '⌘ V', () => editCmd('paste'), !es.paste]],
    'Affichage': filesWin
      ? [['Icônes', '', () => active.setView('grid')], ['Liste', '', () => active.setView('list')], '-', ['Trier par', '', null, false, sortItems(active.sort, by => active.setSort(by))], '-', ['Agrandir la fenêtre', 'Alt F', () => toggleMax(active)], ['Applications', 'Alt Espace', () => toggleLP(true)]]
      : !active
        ? [['Ranger les icônes', '', () => { D.state.cfg.deskSort = { by: 'name' }; save(); renderDicons(); }], ['Trier les icônes par', '', null, false, sortItems(D.state.cfg.deskSort, by => { D.state.cfg.deskSort = { by }; save(); renderDicons(); })], '-', ['Applications', 'Alt Espace', () => toggleLP(true)]]
        : [['Agrandir la fenêtre', 'Alt F', () => toggleMax(active)], ['Applications', 'Alt Espace', () => toggleLP(true)]],
    'Fenêtre': [['Réduire', 'Alt M', () => active && minimize(active), !active], ['Agrandir', 'Alt F', () => active && toggleMax(active), !active], ['Fenêtre suivante', 'Alt `', cycle, wins.length < 2], ...(wins.length ? ['-'] : []), ...wins.map(w => [(w === active ? '✓ ' : '') + w.title, '', () => restore(w)])],
    'Aide': [['Raccourcis clavier', '', () => openApp('guide', { keys: 1 })], ['Guide de démarrage', '', () => openApp('guide')], ['Test du curseur Cayu', '', () => openApp('cursor')]],
  };
}
$('#mbmenus').innerHTML = ['Fichier', 'Édition', 'Affichage', 'Fenêtre', 'Aide'].map(k => `<button data-m="${k}">${k}</button>`).join('');
function topItems(b) {
  if (b.id === 'mblogo') return [['À propos de CayuOS', '', () => openApp('settings', { sec: 'about' })], '-', ['Sauvegarder', '⌘ S', saveNow], ['Télécharger la sauvegarde (.cayu)', '', downloadBackup], ['Paramètres…', '', () => openApp('settings')], '-', ['Quitter CayuOS', '', quitOS]];
  if (b.id === 'mbapp') return [{ head: ctxAppTitle() }, ['Masquer la fenêtre', 'Alt M', () => active && minimize(active), !active], ['Vider la corbeille', '', emptyTrash, !D.fs.trashed().length]];
  return menus()[b.dataset.m];
}
function openTop(b) { const r = b.getBoundingClientRect(); ddEl(topItems(b), r.left, r.bottom + 2); b.classList.add('open'); }
$('#mb').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.classList.contains('open')) { closeMenus(); return; } openTop(b); });
$('#mb').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (!b || !$('.mb button.open') || b.classList.contains('open')) return; openTop(b); });
function updMenu() { $('#mbapp').textContent = ctxAppTitle(); }

/* ---------------- fenêtres ---------------- */
function clampWin(w) {
  if (w.max) return place(w);
  const W = LW(), H = LH();
  w.W = Math.min(w.W, W - 8); w.H = Math.min(w.H, H - 40);
  w.x = Math.min(Math.max(w.x, -w.W + 100), W - 100); w.y = Math.min(Math.max(w.y, 30), H - 60);
  place(w);
}
export function openApp(app, o = {}) {
  if (!APPS[app]) return;
  const A = APPS[app];
  if (app === 'files' && o.cwd && !o.fresh && !o.quiet) { const ex = wins.find(w => w.app === 'files'); if (ex) { restore(ex); ex.go(o.cwd); return ex; } }
  if (A.one || o.node) { const ex = wins.find(w => w.app === app && (A.one || w.node === o.node)); if (ex) { restore(ex); ex.onopen && ex.onopen(o); return ex; } }
  const k = wins.length % 6, W = LW(), H = LH();
  const ww = Math.min(o.W || A.w, W - 20), hh = Math.min(o.H || A.h, H - 30 - 96);
  const w = { id: 'w' + Date.now().toString(36) + k, app, node: o.node || null, cwd: o.cwd, view: o.view, sort: o.sort, opt: { ...o }, mobile: false, x: o.x ?? Math.max(8, Math.round((W - ww) / 2 - 60 + k * 28)), y: o.y ?? Math.max(38, Math.round((H - 96 - hh) / 2 + k * 24)), W: ww, H: hh, min: !!o.min, max: !!o.max, title: A.t, z: 0 };
  const el = document.createElement('div');
  el.className = 'win'; el.dataset.id = w.id; el.setAttribute('role', 'dialog');
  el.innerHTML = '<div class="tb"><div class="lights"><button class="l c" aria-label="Fermer"></button><button class="l m" aria-label="Réduire"></button><button class="l x" aria-label="Agrandir"></button></div><div class="wt"></div></div><div class="wb"></div><div class="rz" aria-hidden="true"></div>';
  w.el = el;
  w.setTitle = t => { w.title = t; $('.wt', el).textContent = t; if (active === w) updMenu(); };
  w.close = () => closeWin(w);
  $('#wins').append(el); wins.push(w);
  clampWin(w); bindWin(w); w.setTitle(A.t);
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
  if (w.max) { s.left = '0'; s.top = '30px'; s.width = '100%'; s.height = 'calc(100% - 30px - 86px)'; }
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
  tb.addEventListener('dblclick', e => { if (!e.target.closest('.lights')) toggleMax(w); });
  drag(tb, (dx, dy, st) => { if (w.max) return; w.x = Math.min(Math.max(st.x + dx, -w.W + 100), LW() - 100); w.y = Math.min(Math.max(st.y + dy, 30), LH() - 60); place(w); }, () => ({ x: w.x, y: w.y }), e => !e.target.closest('.lights'));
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
export function closeWin(w) {
  if (!wins.includes(w)) return;
  w.flush && w.flush();
  const el = w.el; el.classList.add('bye'); setTimeout(() => el.remove(), 170);
  wins.splice(wins.indexOf(w), 1);
  if (active === w) { active = null; const t = topWin(); t ? focus(t) : updMenu(); }
  renderDock(); saveSession();
}
function minimize(w) {
  w.flush && w.flush(); w.min = true; renderDock();
  const t = $(`#dock [data-win="${w.id}"]`), r = w.el.getBoundingClientRect();
  if (!t) w.el.style.display = 'none';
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
function toggleMax(w) { if (!w) return; w.max = !w.max; place(w); saveSession(); }
function cycle() { const vis = wins.filter(w => !w.min).sort((a, b) => a.z - b.z); if (vis.length > 1) focus(vis[0]); }
export function saveSession() { D.state.session = wins.map(w => ({ app: w.app, node: w.node, cwd: w.cwd, view: w.view, sort: w.sort, x: w.x, y: w.y, W: w.W, H: w.H, min: w.min, max: w.max })); save(); }
X.saveSession = saveSession;
export function flushAll() { wins.forEach(w => w.flush && w.flush()); }
X.flushAll = flushAll;
function saveNow() { flushAll(); saveSession(); save(true); toast('Tout est enregistré sur cet appareil.'); }

/* ---------------- clavier ---------------- */
addEventListener('keydown', e => {
  if (!osOn) return;
  if (e.key === 'Escape') { closeMenus(); toggleLP(false); return; }
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (e.altKey && !mod) {
    const map = { KeyW: () => active && closeWin(active), Backquote: cycle, IntlBackslash: cycle, KeyN: () => openNode(newFile('note')), Space: () => toggleLP(), KeyM: () => active && minimize(active), KeyF: () => active && toggleMax(active) };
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
  if (kind === 'restore') { wins.slice().forEach(w => { w.flush = null; closeWin(w); }); X.dsel.clear(); if (osOn) { X.applyWall(); applyTheme(); renderDock(); renderDicons(); } return; }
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
