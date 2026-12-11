// CayuOS · interface · « Accueil » (portrait) et éditeurs plein écran

import { D, on, save, estimate, importFiles, hydrate, copyBlobs } from './data.js';
import { chercher, resultatsHTML, champEffacable } from './recherche.js';
import { $, $$, esc, ic, X, APP_FOR, ficon, COULEURS_DOSSIER, subOf, fsize, toast, askName, previewDlg, actionSheet, pickFolder, NEW_KINDS, newFile, exportIds, trashIds, emptyTrash, NOTES, supprimerNote, abandonnerSiVide } from './common.js';
import { RENDER } from './apps.js';
import { itemGestures } from './gestures.js';

const H = { cwd: 'root', picking: false, sel: new Set() };
const list = () => {
  if (H.cwd === 'trash') return D.fs.trashed();
  const k = D.fs.kids(H.cwd, D.state.cfg.homeSort);
  // 0.7 : carte « Notes » à l'accueil (les notes vivent dans l'app Notes, plus dans les fichiers)
  return H.cwd === 'root' ? [...k, { id: 'notes', name: 'Notes', type: 'notesf' }, { id: 'trash', name: 'Corbeille', type: 'trashf' }] : k;
};

export async function meter() {
  const e = await estimate();
  const used = e.used || JSON.stringify(D.state).length;
  const pct = e.quota ? Math.max(2, Math.min(100, (used / e.quota) * 100)) : 3;
  $('#hbar').style.width = pct + '%';
  $('#hmeter').textContent = `${fsize(used)} utilisés${e.quota ? ' sur ' + fsize(e.quota) : ''}`;
  $$('.smeter').forEach(m => (m.innerHTML = `${esc(fsize(used))} utilisés${e.quota ? ' sur ' + esc(fsize(e.quota)) : ''}<div class="bar"><i style="width:${pct}%"></i></div>`));
}
X.meter = meter;

export function renderHome() {
  if (X.mode === 'os') return;
  if (H.cwd !== 'trash' && (!D.state.N[H.cwd] || D.fs.inTrash(H.cwd))) H.cwd = 'root';
  const inTrash = H.cwd === 'trash', root = H.cwd === 'root';
  const path = inTrash ? [D.state.N.root, { id: 'trash', name: 'Corbeille' }] : D.fs.path(H.cwd);
  $('#htitle').textContent = path[path.length - 1].name;
  const back = $('#hback');
  back.hidden = true; // 0.6 : navigation par l'arborescence seulement
  back.innerHTML = ic('back', 22, 2.2);
  if (inTrash || root) delete back.dataset.drop; else back.dataset.drop = parentOf(H.cwd);
  const pnav = $('#hpath');
  pnav.hidden = false;
  // 0.6 : flèche retour à gauche d'« Accueil », grisée à la racine ; elle reçoit aussi les fichiers glissés (dossier parent)
  const haut = inTrash ? 'root' : root ? null : parentOf(H.cwd);
  pnav.innerHTML = `<button class="path-retour" data-retour ${haut ? `data-drop="${esc(haut)}"` : 'disabled'} aria-label="Revenir au dossier précédent">${ic('back', 18, 2.2)}</button><div class="path-fil">` + path.map((p, i) => `${i ? '<i>›</i>' : ''}<button data-go="${esc(p.id)}"${p.id !== 'trash' && i < path.length - 1 ? ` data-drop="${esc(p.id)}"` : ''}>${i === 0 ? ic('home', 14, 2) : ''}${esc(p.name)}</button>`).join('') + '</div>';
  // 0.7 : la flèche retour reste fixe ; seule l'arborescence défile (et s'estompe sous la flèche)
  const fil = $('.path-fil', pnav);
  const bords = () => fil.classList.toggle('coupe', fil.scrollLeft > 2);
  fil.onscroll = bords;
  requestAnimationFrame(() => { fil.scrollLeft = fil.scrollWidth; bords(); }); // le dossier ouvert reste visible au bout de l'arborescence
  const view = D.state.cfg.homeView;
  $('#htools').innerHTML = (inTrash
    ? `<button class="hbtn" data-a="empty">${ic('trash', 17)} Vider la corbeille</button>`
    : `<button class="hbtn pri" data-a="new">${ic('plus', 17, 2.2)} Nouveau</button><label class="hbtn">${ic('up', 17)} Importer<input type="file" multiple hidden></label>`)
    + `<button class="hbtn${H.picking ? ' on' : ''}" data-a="pick">${ic('select', 17)} ${H.picking ? 'Terminé' : 'Sélectionner'}</button><span class="grow"></span><button class="hbtn" data-a="sort" aria-label="Trier">${ic('sort', 18)}</button><button class="hbtn" data-a="view" aria-label="${view === 'grid' ? 'Afficher en liste' : 'Afficher en grille'}">${ic(view === 'grid' ? 'list' : 'gridv', 18)}</button>`;
  const L = list();
  const grid = $('#hlist');
  grid.className = 'hgrid' + (view === 'list' ? ' list' : '');
  grid.innerHTML = L.length ? L.map(n => `<div class="card${H.sel.has(n.id) ? ' sel' : ''}" role="button" tabindex="0" data-id="${esc(n.id)}"${n.type === 'trashf' ? ' data-drop="trash"' : n.type === 'folder' && !inTrash ? ` data-drop="${esc(n.id)}"` : ''}><span class="ico">${ficon(n, 48)}</span><span class="nm">${esc(n.name)}</span><span class="sub">${esc(subOf(n))}</span>${H.picking ? (n.type === 'trashf' || D.fs.isSys(n.id) ? '' : '<i class="ck"></i>') : n.type === 'trashf' || n.type === 'notesf' ? '' : `<button class="more" data-more aria-label="Actions pour ${esc(n.name)}">${ic('more', 20)}</button>`}</div>`).join('')
    : `<p class="empty vide-encart">${inTrash ? 'La corbeille est vide.' : 'Ce dossier est vide. Touchez « Nouveau » ou importez un fichier depuis le téléphone.'}</p>`;
  hydrate(grid);
  for (const id of [...H.sel]) if (!L.some(n => n.id === id)) H.sel.delete(id);
  drawSel();
  meter();
}
X.renderHome = renderHome;

function drawSel() {
  const bar = $('#hselbar');
  bar.hidden = !H.picking;
  if (!H.picking) return;
  const k = H.sel.size, inTrash = H.cwd === 'trash';
  bar.innerHTML = `<b>${k} sélectionné${k > 1 ? 's' : ''}</b>` + (inTrash
    ? `<button class="hbtn" data-s="undel" ${k ? '' : 'disabled'}>Restaurer</button><button class="hbtn danger" data-s="purge" ${k ? '' : 'disabled'}>Supprimer</button>`
    : `<button class="hbtn" data-s="move" ${k ? '' : 'disabled'}>${ic('move', 17)} Déplacer</button><button class="hbtn" data-s="export" ${k ? '' : 'disabled'}>${ic('share', 17)} Exporter</button><button class="hbtn danger" data-s="trash" ${k ? '' : 'disabled'}>${ic('trash', 17)}</button>`);
}
const go = id => { H.cwd = id; H.sel.clear(); renderHome(); $('#home').scrollTop = 0; };
const parentOf = id => (id === 'trash' ? 'root' : D.state.N[id]?.parent || 'root');

function open(id) {
  if (id === 'trash') return go('trash');
  if (id === 'notes') return openMobile('notes', null);
  const n = D.state.N[id];
  if (!n) return;
  if (n.trash) return actions(n);
  if (n.type === 'folder') return go(id);
  const app = { doc: 'text', note: 'notes', sheet: 'sheet', pres: 'pres', pdf: 'pdf', audio: 'audio', video: 'video' }[n.type];
  if (app) return openMobile(app, id);
  const acts = [{ label: 'Exporter', fn: () => exportIds([id]) }, { label: 'Renommer', fn: () => askName('Renommer', n.name, v => D.fs.rename(id, v)) }];
  previewDlg(n, acts);
}
function actions(n) {
  const id = n.id;
  if (n.trash) return actionSheet(n.name, [{ label: 'Restaurer', icon: 'reload', fn: () => D.fs.undel(id) }, { label: 'Supprimer définitivement', icon: 'trash', danger: true, fn: () => D.fs.purge(id) }]);
  const sys = D.fs.isSys(id);
  actionSheet(n.name, [
    { label: 'Ouvrir', icon: 'fwd', fn: () => open(id) },
    { label: 'Renommer', icon: 'rename', disabled: sys, fn: () => askName('Renommer', n.name, v => D.fs.rename(id, v)) },
    { label: 'Déplacer vers…', icon: 'move', disabled: sys, fn: () => pickFolder('Déplacer vers…', [id], pid => { const e = D.fs.mv(id, pid); if (e) toast(e); }) },
    { label: 'Dupliquer', icon: 'copy', disabled: sys, fn: async () => { const r = D.fs.dup(id); if (r) await copyBlobs(r.pairs); } },
    { label: 'Exporter', icon: 'share', disabled: n.type === 'folder', fn: () => exportIds([id]) },
    ...(n.type === 'folder' ? [{ label: 'Couleur…', icon: 'files', fn: () => actionSheet('Couleur du dossier', COULEURS_DOSSIER.map(([k, l]) => ({ label: ((n.tint || 'sable') === k ? '✓ ' : '') + l, fn: () => D.fs.touch(id, { tint: k }) }))) }] : []),
    { label: 'Mettre à la corbeille', icon: 'trash', danger: true, disabled: sys, fn: () => trashIds([id]) },
  ]);
}
function newMenu() {
  const pid = H.cwd === 'trash' ? 'root' : H.cwd;
  actionSheet('Créer dans « ' + D.state.N[pid].name + ' »', NEW_KINDS.map(([t, l, g]) => ({
    label: l, icon: g === 'files' ? 'files' : g === 'notes' ? 'rename' : g === 'sheet' ? 'sheet' : g === 'pres' ? 'gridv' : 'list',
    fn: () => {
      if (t === 'folder') return askName('Nouveau dossier', 'Nouveau dossier', v => D.fs.mk('folder', pid, v));
      const id = newFile(t, pid);
      openMobile({ note: 'notes', doc: 'text', sheet: 'sheet', pres: 'pres' }[t], id);
    },
  })));
}

/* ---------- éditeur plein écran ---------- */
let mobileHost = null;
export function openMobile(app, id) {
  closeMobile();
  const wrap = document.createElement('div');
  wrap.id = 'mapp';
  wrap.innerHTML = `<div class="mtop"><button data-a="back">${ic('back', 20, 2.2)} Accueil</button><span class="mt"></span><button data-a="more" aria-label="Actions">${ic('more', 22)}</button></div><div class="mbody mobile"></div>`;
  document.body.append(wrap);
  const w = { app, node: id, opt: {}, mobile: true };
  // 0.8.1 : dans Notes, les trois points n'apparaissent que sur une note ouverte (Renommer, Exporter, Supprimer)
  w.setTitle = t => { $('.mt', wrap).textContent = t; const m = $('[data-a="more"]', wrap); if (m) m.style.visibility = app === 'notes' && !(w.node && D.state.N[w.node]) ? 'hidden' : ''; };
  w.close = closeMobile;
  mobileHost = { w, wrap };
  RENDER[app](w, $('.mbody', wrap));
  wrap.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'back') closeMobile();
    if (a === 'more') {
      w.flush && w.flush();
      const n = D.state.N[w.node]; if (!n) return;
      actionSheet(n.name, [
        { label: 'Renommer', icon: 'rename', fn: () => askName('Renommer', n.name, v => { D.fs.rename(n.id, v); w.setTitle(D.state.N[n.id].name); }) },
        { label: 'Exporter', icon: 'share', fn: () => exportIds([n.id]) },
        n.parent === NOTES
          ? { label: 'Supprimer la note', icon: 'trash', danger: true, fn: () => { w.flush = null; supprimerNote(n.id, () => (w.show ? w.show(null) : closeMobile())); } }
          : { label: 'Mettre à la corbeille', icon: 'trash', danger: true, fn: () => { trashIds([n.id]); w.flush = null; closeMobile(); } },
      ]);
    }
  });
}
function closeMobile() {
  if (!mobileHost) return;
  const { w, wrap } = mobileHost;
  w.flush && w.flush();
  try { w.onclose && w.onclose(); } catch (e) {}
  if (w.node) abandonnerSiVide(w.node); // 0.8 : rien de créé s'il n'y a rien d'écrit
  wrap.remove(); mobileHost = null;
  renderHome();
}

/* ---------- évènements ---------- */
$('#hback').onclick = () => go(parentOf(H.cwd));
$('#hpath').addEventListener('click', e => { const r = e.target.closest('[data-retour]'); if (r && !r.disabled) { e.stopPropagation(); go(H.cwd === 'trash' ? 'root' : parentOf(H.cwd)); } });
$('#hpath').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
$('#htools').addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (a === 'new') newMenu();
  if (a === 'empty') emptyTrash();
  if (a === 'pick') { H.picking = !H.picking; H.sel.clear(); renderHome(); }
  if (a === 'view') { D.state.cfg.homeView = D.state.cfg.homeView === 'grid' ? 'list' : 'grid'; save(); renderHome(); }
  if (a === 'sort') {
    const cur = D.state.cfg.homeSort?.by || 'name';
    actionSheet('Trier par', [['name', 'Nom'], ['date', 'Date de modification'], ['size', 'Taille'], ['type', 'Type']].map(([k, l]) => ({ label: l, icon: cur === k ? 'check' : '', fn: () => { D.state.cfg.homeSort = { by: k }; save(); renderHome(); } })));
  }
});
$('#htools').addEventListener('change', e => {
  if (!e.target.matches('input[type=file]')) return;
  importFiles(e.target.files, 'telechargements').then(ids => {
    if (ids.length) toast(`${ids.length} fichier${ids.length > 1 ? 's' : ''} importé${ids.length > 1 ? 's' : ''} dans Téléchargements`, H.cwd !== 'telechargements' ? 'Voir' : null, () => go('telechargements'));
  });
  e.target.value = '';
});
const tap = id => {
  if (H.picking) { if (id === 'trash' || id === 'notes' || D.fs.isSys(id)) return; H.sel.has(id) ? H.sel.delete(id) : H.sel.add(id); $(`.card[data-id="${CSS.escape(id)}"]`)?.classList.toggle('sel', H.sel.has(id)); drawSel(); return; }
  open(id);
};
// appui long puis glisser : déplacer ; appui long sans bouger : actions ; toucher : ouvrir
itemGestures($('#hlist'), { item: '.card', portrait: true, tap, open, menu: (e, el) => { const n = D.state.N[el.dataset.id]; if (n) actions(n); }, sel: () => H.sel, setSel: () => {} });
$('#hlist').addEventListener('click', e => {
  const c = e.target.closest('.card'); if (!c) return;
  const id = c.dataset.id, n = D.state.N[id];
  if (e.target.closest('[data-more]')) return actions(n);
  tap(id); // corbeille, clavier, souris sans geste
});
$('#hlist').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('card')) open(e.target.dataset.id); });
$('#hlist').addEventListener('contextmenu', e => { const c = e.target.closest('.card'); if (c && D.state.N[c.dataset.id]) { e.preventDefault(); actions(D.state.N[c.dataset.id]); } });
$('#hselbar').addEventListener('click', e => {
  const a = e.target.closest('[data-s]')?.dataset.s; if (!a) return;
  const ids = [...H.sel];
  const done = () => { H.picking = false; H.sel.clear(); renderHome(); };
  if (a === 'move') pickFolder('Déplacer vers…', ids, pid => { ids.forEach(id => { const er = D.fs.mv(id, pid); if (er) toast(er); }); done(); });
  if (a === 'export') exportIds(ids);
  if (a === 'trash') { trashIds(ids); done(); }
  if (a === 'undel') { ids.forEach(id => D.fs.undel(id)); done(); }
  if (a === 'purge') { ids.forEach(id => D.fs.purge(id)); done(); }
});
const fixScroll = () => { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; };
addEventListener('resize', fixScroll);
addEventListener('orientationchange', () => setTimeout(fixScroll, 120));
let raf = 0;
on(kind => { if (kind === 'error') return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (X.mode !== 'os' && !mobileHost) renderHome(); }); });

/* ---------------- recherche en portrait (0.5) ---------------- */
// Même moteur que le dock en étoile : noms de fichiers et de dossiers, contenu des notes et des textes.
function chercherAccueil() {
  const q = $('#hq').value, actif = !!q.trim();
  ['#hpath', '#htools', '#hlist'].forEach(s => $(s).classList.toggle('cache-recherche', actif));
  const r = $('#hres'); r.hidden = !actif;
  r.innerHTML = actif ? resultatsHTML(q, chercher(q, { max: 30, sans: ['applis', 'reglages'] })) : '';
}
$('#hq').addEventListener('input', chercherAccueil);
champEffacable($('#hq'), chercherAccueil);
$('#hq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#hres .r-item')?.click(); } else if (e.key === 'Escape') { $('#hq').value = ''; $('#hq').dispatchEvent(new Event('input')); } });
$('#hres').addEventListener('click', e => {
  const b = e.target.closest('.r-item'); if (!b) return;
  $('#hq').value = ''; $('#hq').blur(); chercherAccueil();
  const n = D.state.N[b.dataset.id]; if (!n) return;
  if (n.type === 'folder') go(n.id); else open(n.id);
});
