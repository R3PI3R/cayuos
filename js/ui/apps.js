// CayuOS · interface · applications (fonctionnent en fenêtre sur le bureau et en plein écran en portrait)
// Chaque application reçoit un « hôte » w : {app, node, opt, mobile, setTitle(t), close()} et son conteneur b.

import { D, save, emit, importFiles, hydrate, blobURL, copyBlobs } from './data.js';
import { cayu } from './look.js';
import { $, $$, esc, ic, X, APPS, APP_FOR, appIc, ficon, fdate, subOf, previewHTML, toast, askName, ctx, NEW_KINDS, newFile, newFromApp, defaultFolder, exportIds, trashIds, emptyTrash, clipFiles, pasteFiles, pickFolder, menuCouleur, notesApp, supprimerNote, estBrouillon, enregistrerSous, fermerBrouillon, abandonnerSiVide, NOUVEAU_BUREAU, brouillonDans } from './common.js';
import { surTap, attachLasso, itemGestures, twoFingerScroll } from './gestures.js';
export { attachLasso };
import { COLS, ROWS, ev, fmt, shiftFormula } from '../core/formulas.js';
import { LABEL } from '../core/fs.js';

export const RENDER = {};

/* ================= Fichiers ================= */
const PLACES = [['root', 'Accueil', 'home'], ['bureau', 'Bureau', 'files'], ['documents', 'Mes fichiers', 'text'], ['telechargements', 'Téléchargements', 'download']];
RENDER.files = (w, b) => {
  w.cwd = w.cwd || w.opt.cwd || 'root';
  w.view = w.view || w.opt.view || 'grid';
  w.sort = w.sort || w.opt.sort || { by: 'name' };
  w.sel = new Set(); w.picking = false;
  const hist = [];
  let anchor = null;
  b.innerHTML = `<div class="fx"><aside class="side"></aside><section class="fm"><div class="ftool"></div><div class="items" tabindex="0"></div><div class="qs"></div></section></div>`;
  const side = $('.side', b), tool = $('.ftool', b), items = $('.items', b), qs = $('.qs', b);
  const list = () => (w.cwd === 'trash' ? D.fs.trashed() : D.fs.kids(w.cwd, w.sort));
  w.go = id => { if (id !== w.cwd) hist.push(w.cwd); w.cwd = id; w.sel.clear(); w.refresh(); X.saveSession?.(); };
  w.setView = v => { w.view = v; w.refresh(); X.saveSession?.(); };
  w.setSort = by => { w.sort = { by }; w.refresh(); X.saveSession?.(); };
  w.selected = () => [...w.sel].filter(id => D.state.N[id]);
  w.pasteTarget = () => (w.cwd === 'trash' ? null : w.cwd);
  const paint = () => $$('.it', items).forEach(x => x.classList.toggle('sel', w.sel.has(x.dataset.id)));
  w.refresh = () => {
    if (w.cwd !== 'trash' && (!D.state.N[w.cwd] || D.fs.inTrash(w.cwd))) w.cwd = 'root';
    // 0.6 : plus de titre « Emplacements » ; la barre peut se réduire à une colonne d'icônes (choix retenu)
    const mini = !!D.state.cfg.sideMini;
    side.classList.toggle('mini', mini);
    const pl = (id, t, g) => `<button class="pl${w.cwd === id ? ' on' : ''}" data-pl="${id}" data-drop="${id}" title="${esc(t)}" aria-label="${esc(t)}">${ic(g, 17)}<span>${esc(t)}</span></button>`;
    side.innerHTML = PLACES.map(([id, t, g]) => pl(id, D.state.N[id]?.name || t, g)).join('') + pl('trash', 'Corbeille', 'trash') + '<div class="smeter"></div>'
      + `<button class="side-mini" data-mini aria-label="${mini ? 'Afficher les noms' : 'N’afficher que les icônes'}" title="${mini ? 'Afficher les noms' : 'N’afficher que les icônes'}" aria-pressed="${mini}">${ic('back', 16)}</button>`;
    X.meter?.();
    const path = w.cwd === 'trash' ? [{ id: 'trash', name: 'Corbeille' }] : D.fs.path(w.cwd);
    w.setTitle(path[path.length - 1].name);
    tool.innerHTML = `<button class="tbtn" data-a="back" aria-label="Précédent" ${hist.length ? '' : 'disabled'}>${ic('back', 16)}</button><div class="crumb">${path.map((p, i) => `${i ? '<span>›</span>' : ''}<button data-go="${esc(p.id)}"${p.id !== 'trash' ? ` data-drop="${esc(p.id)}"` : ''}>${esc(p.name)}</button>`).join('')}</div><span class="grow"></span>`
      + (w.cwd === 'trash' ? `<button class="tbtn" data-a="empty" aria-label="Vider la corbeille">${ic('trash', 15)}<span class="lbl"> Vider la corbeille</span></button>` : `<button class="tbtn" data-a="new" aria-label="Nouveau">${ic('plus', 15)}<span class="lbl"> Nouveau</span></button><label class="tbtn" aria-label="Importer">${ic('up', 15)}<span class="lbl"> Importer</span><input type="file" multiple hidden></label>`)
      + `<button class="tbtn${w.picking ? ' on' : ''}" data-a="pick" aria-label="Sélectionner">${ic('select', 16)}</button><button class="tbtn" data-a="sort" aria-label="Trier">${ic('sort', 16)}</button><button class="tbtn" data-a="view" aria-label="Changer d’affichage">${ic(w.view === 'grid' ? 'list' : 'gridv', 16)}</button>`;
    const L = list();
    items.className = 'items ' + w.view + (w.picking ? ' picking' : '');
    if (w.cwd === 'trash') delete items.dataset.drop; else items.dataset.drop = w.cwd;
    const cut = X.fclip?.mode === 'cut' ? new Set(X.fclip.ids) : null;
    items.innerHTML = L.length ? L.map(n => `<div class="it${w.sel.has(n.id) ? ' sel' : ''}${cut && cut.has(n.id) ? ' cut' : ''}" data-id="${esc(n.id)}"${n.type === 'folder' && w.cwd !== 'trash' ? ` data-drop="${esc(n.id)}"` : ''}><i class="ck"></i><span class="ico">${ficon(n, 48)}</span><span class="nm">${esc(n.name)}</span><span class="mt">${esc(fdate(n.mtime))}</span><span class="sz">${esc(subOf(n))}</span></div>`).join('') : `<p class="empty" style="grid-column:1/-1">${w.cwd === 'trash' ? 'La corbeille est vide.' : 'Dossier vide. Glissez des fichiers ici, ou utilisez Nouveau et Importer.'}</p>`;
    hydrate(items);
    for (const id of [...w.sel]) if (!L.some(n => n.id === id)) w.sel.delete(id);
  };
  const quick = () => { const n = D.state.N[[...w.sel][0]]; if (!n) return; qs.innerHTML = `<div class="qbox"><h3>${esc(n.name)}</h3>${previewHTML(n)}</div>`; hydrate(qs); qs.classList.add('on'); };
  qs.onclick = e => { if (!e.target.closest('audio,video')) qs.classList.remove('on'); };
  const inlineRename = id => {
    const it = $(`.it[data-id="${CSS.escape(id)}"]`, items);
    if (!it || D.fs.isSys(id)) return;
    const nm = $('.nm', it), i = document.createElement('input');
    i.value = D.state.N[id].name; nm.replaceWith(i); i.focus();
    const dot = i.value.lastIndexOf('.'); i.setSelectionRange(0, dot > 0 ? dot : i.value.length);
    let done = false;
    const fin = ok => { if (done) return; done = true; if (ok) D.fs.rename(id, i.value); else w.refresh(); items.focus(); };
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); };
    i.onblur = () => fin(true);
    i.onpointerdown = e => e.stopPropagation();
  };
  const create = type => {
    const pid = w.cwd === 'trash' ? 'documents' : w.cwd;
    if (type !== 'folder') return brouillonDans(type, pid, X.openNode); // 0.8.1 : brouillon, enregistré dans ce dossier
    const id = newFile(type, pid);
    w.sel = new Set([id]); w.refresh(); inlineRename(id);
  };
  const newMenu = (x, y) => ctx(x, y, NOUVEAU_BUREAU.map(([t, l]) => [l, '', () => create(t)]));
  const sortMenu = (x, y) => ctx(x, y, [{ head: 'Trier par' }, ...[['name', 'Nom'], ['date', 'Date de modification'], ['size', 'Taille'], ['type', 'Type']].map(([k, l]) => [(w.sort.by === k ? '✓ ' : '') + l, '', () => w.setSort(k)])]);
  w.open = id => { const n = D.state.N[id]; if (!n) return; if (w.cwd === 'trash') return; if (n.type === 'folder') w.go(id); else X.openNode(id); };
  b.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'back') { const p = hist.pop(); if (p) { w.cwd = p; w.sel.clear(); w.refresh(); } return; }
    if (a === 'new') { const r = e.target.closest('button').getBoundingClientRect(); return newMenu(r.left, r.bottom + 4); }
    if (a === 'sort') { const r = e.target.closest('button').getBoundingClientRect(); return sortMenu(r.left, r.bottom + 4); }
    if (a === 'empty') return emptyTrash();
    if (a === 'view') return w.setView(w.view === 'grid' ? 'list' : 'grid');
    if (a === 'pick') { w.picking = !w.picking; if (!w.picking) w.sel.clear(); return w.refresh(); }
    const g = e.target.closest('[data-go]'); if (g) return w.go(g.dataset.go);
    if (e.target.closest('[data-mini]')) { D.state.cfg.sideMini = !D.state.cfg.sideMini; save(); return w.refresh(); }
    const p = e.target.closest('[data-pl]'); if (p) return w.go(p.dataset.pl);
    if (e.target === items) { w.sel.clear(); paint(); }
  });
  const selApi = { get: () => w.sel, set: v => { w.sel = v; paint(); } };
  itemGestures(items, { item: '.it', sel: () => w.sel, setSel: v => { w.sel = new Set(v); paint(); }, open: id => w.open(id), menu: (e, el) => menuFor(e, el), picking: () => w.picking });
  attachLasso(items, '.it', selApi, { onHold: e => menuFor(e, null) });
  twoFingerScroll(items);
  const menuFor = (e, it) => {
    const x = e.clientX, y = e.clientY;
    if (it) {
      const id = it.dataset.id;
      if (!w.sel.has(id)) { w.sel = new Set([id]); paint(); }
      const ids = w.selected(), many = ids.length > 1, n = D.state.N[id];
      if (w.cwd === 'trash') return ctx(x, y, [['Restaurer', '', () => ids.forEach(i => D.fs.undel(i))], ['Supprimer définitivement', '', () => ids.forEach(i => D.fs.purge(i))]]);
      return ctx(x, y, [
        many ? { head: `${ids.length} éléments` } : null,
        ['Ouvrir', '↵', () => w.open(id), many],
        ['Aperçu', 'Espace', quick, many || n.type === 'folder'],
        '-',
        ['Couper', '⌘ X', () => clipFiles('cut', ids)],
        ['Copier', '⌘ C', () => clipFiles('copy', ids)],
        ['Coller', '⌘ V', () => pasteFiles(n.type === 'folder' && !many ? id : w.cwd), !X.fclip],
        '-',
        ['Renommer', 'F2', () => inlineRename(id), many || D.fs.isSys(id)],
        ['Dupliquer', '', async () => { for (const i of ids) { const r = D.fs.dup(i); if (r) await copyBlobs(r.pairs); } }, ids.some(i => D.fs.isSys(i))],
        ['Déplacer vers…', '', () => pickFolder('Déplacer vers…', ids, pid => ids.forEach(i => { const err = D.fs.mv(i, pid); if (err) toast(err); })), ids.some(i => D.fs.isSys(i))],
        ['Exporter / partager…', '', () => exportIds(ids)],
        menuCouleur(ids),
        '-',
        ['Mettre à la corbeille', '⌫', () => trashIds(ids), ids.some(i => D.fs.isSys(i))],
      ]);
    }
    if (w.cwd === 'trash') return ctx(x, y, [['Vider la corbeille', '', emptyTrash]]);
    ctx(x, y, [['Nouveau', '', null, false, NOUVEAU_BUREAU.map(([t, l]) => [l, '', () => create(t)])], ['Importer depuis le téléphone…', '', () => $('input[type=file]', b)?.click()], ['Coller', '⌘ V', () => pasteFiles(w.cwd), !X.fclip], '-', ['Trier par', '', null, false, [['name', 'Nom'], ['date', 'Date'], ['size', 'Taille'], ['type', 'Type']].map(([k, l]) => [(w.sort.by === k ? '✓ ' : '') + l, '', () => w.setSort(k)])], ['Affichage en ' + (w.view === 'grid' ? 'liste' : 'icônes'), '', () => w.setView(w.view === 'grid' ? 'list' : 'grid')]]);
  };
  items.addEventListener('contextmenu', e => { e.preventDefault(); menuFor(e, e.target.closest('.it')); });
  b.addEventListener('change', e => { if (e.target.matches('input[type=file]')) { importFiles(e.target.files, 'telechargements').then(ids => { if (ids.length) toast(`${ids.length} fichier${ids.length > 1 ? 's' : ''} importé${ids.length > 1 ? 's' : ''} dans Téléchargements`, w.cwd !== 'telechargements' ? 'Voir' : null, () => w.go('telechargements')); }); e.target.value = ''; } });
  items.addEventListener('keydown', e => {
    if (e.target !== items) return;
    if (qs.classList.contains('on') && (e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); qs.classList.remove('on'); return; }
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    const L = $$('.it', items), ids = L.map(x => x.dataset.id), cur = ids.indexOf(anchor);
    if (mod && k === 'a') { e.preventDefault(); w.sel = new Set(ids); paint(); return; }
    if (mod && (k === 'c' || k === 'x')) { e.preventDefault(); e.stopPropagation(); clipFiles(k === 'x' ? 'cut' : 'copy', w.selected()); return; }
    if (mod && k === 'v') { e.preventDefault(); e.stopPropagation(); if (w.cwd !== 'trash') pasteFiles(w.cwd); return; }
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key) && L.length) {
      e.preventDefault();
      const step = w.view === 'list' ? 1 : Math.max(1, Math.round(items.clientWidth / 104));
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: w.view === 'list' ? 1 : step, ArrowUp: w.view === 'list' ? -1 : -step }[e.key];
      anchor = ids[Math.min(ids.length - 1, Math.max(0, cur < 0 ? 0 : cur + d))]; w.sel = new Set([anchor]); paint(); return;
    }
    const sel = w.selected();
    if (!sel.length) return;
    if (e.key === ' ') { e.preventDefault(); quick(); }
    else if (e.key === 'Enter') { e.preventDefault(); w.cwd === 'trash' ? sel.forEach(i => D.fs.undel(i)) : sel.length === 1 && w.open(sel[0]); }
    else if (e.key === 'F2') inlineRename(sel[0]);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); w.cwd === 'trash' ? sel.forEach(i => D.fs.purge(i)) : trashIds(sel); }
  });
  // fichiers venus de l'extérieur (glissés depuis l'ordinateur)
  b.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files') && w.cwd !== 'trash') e.preventDefault(); });
  b.addEventListener('drop', e => {
    if (!e.dataTransfer?.files?.length || w.cwd === 'trash') return;
    e.preventDefault();
    const t = e.target.closest('[data-drop]');
    const pid = t && D.state.N[t.dataset.drop]?.type === 'folder' ? t.dataset.drop : w.cwd;
    importFiles(e.dataTransfer.files, pid);
  });
  w.refresh();
  setTimeout(() => items.focus({ preventScroll: true }), 40);
};

/* ================= écran de départ des applications documents ================= */
function startScreen(w, b, app, onPick) {
  const A = APPS[app];
  w.setTitle(A.t);
  const rec = D.fs.all(A.type).filter(n => n.parent !== 'brouillons' && n.parent !== 'notes-app').sort((a, c) => c.mtime - a.mtime).slice(0, 14);
  b.innerHTML = `<div class="start" style="--c:${A.c}"><div class="new">${appIc(app, 56)}<h2>${A.t}</h2><button class="big" data-new>${ic('plus', 30, 2)}<span>Nouveau ${A.noun}</span></button><button class="tbtn" data-browse>${ic('files', 15)} Parcourir les ${A.nouns}</button></div><div><h3>Récents</h3><div class="rec">${rec.length ? rec.map(n => `<button data-id="${esc(n.id)}"><span class="ico">${ficon(n, 28)}</span><span><b>${esc(n.name)}</b><small>${esc(D.fs.path(n.parent).map(p => p.name).join(' › '))}</small></span><time>${esc(fdate(n.mtime))}</time></button>`).join('') : `<p class="empty">Aucun ${A.noun} pour l’instant.</p>`}</div></div></div>`;
  const ecran = b.firstElementChild;
  surTap(ecran, e => {
    if (!ecran.isConnected) return;
    if (e.target.closest('[data-new]')) { newFromApp(A.type, id => onPick(id)); return; }
    if (e.target.closest('[data-browse]')) { X.openApp?.('files', { cwd: defaultFolder(A.type) || 'documents', fresh: 1 }); return; }
    const r = e.target.closest('[data-id]');
    if (r) onPick(r.dataset.id);
  });
}
export const withStart = (app, render) => (w, b) => {
  if (!w.node || !D.state.N[w.node]) {
    if (w.mobile) { w.node = newFile(APPS[app].type, defaultFolder(APPS[app].type)); D.state.N[w.node].neuf = true; }
    else return startScreen(w, b, app, id => { b.onclick = null; if (X.focusExisting?.(app, id, w)) return; w.node = id; render(w, b); X.saveSession?.(); });
  }
  render(w, b);
};

/* ================= Texte (.odt) ================= */
RENDER.text = withStart('text', (w, b) => {
  const n = D.state.N[w.node];
  w.setTitle(n.name);
  b.innerHTML = `<div class="wp"><div class="wtool"><select aria-label="Style de paragraphe"><option value="p">Texte</option><option value="h1">Titre</option><option value="h2">Sous-titre</option><option value="blockquote">Citation</option></select><span class="vs"></span><button class="tbtn" data-c="bold" aria-label="Gras"><b>G</b></button><button class="tbtn" data-c="italic" aria-label="Italique"><i>I</i></button><button class="tbtn" data-c="underline" aria-label="Souligné"><u>S</u></button><span class="vs"></span><button class="tbtn" data-c="insertUnorderedList" aria-label="Liste à puces">• Liste</button><button class="tbtn" data-c="insertOrderedList" aria-label="Liste numérotée">1. Liste</button><span class="vs"></span><button class="tbtn" data-c="justifyLeft" aria-label="Aligner à gauche">${ic('al', 16)}</button><button class="tbtn" data-c="justifyCenter" aria-label="Centrer">${ic('ac', 16)}</button></div><div class="page"><div class="paper" contenteditable="true" spellcheck="true" lang="fr" role="textbox" aria-multiline="true" aria-label="Document"></div></div><div class="wstat"><span class="sv">Enregistré</span><span class="wc"></span></div></div>`;
  const p = $('.paper', b), sv = $('.sv', b), wc = $('.wc', b);
  p.innerHTML = n.html || '';
  const count = () => { const t = p.innerText || ''; const words = (t.match(/[\p{L}\p{N}’'-]+/gu) || []).length; wc.textContent = `${words.toLocaleString('fr-FR')} mot${words > 1 ? 's' : ''} · ${t.replace(/\s/g, '').length.toLocaleString('fr-FR')} caractères`; };
  let t, dirty = false;
  w.flush = () => { if (!dirty || !D.state.N[w.node]) return; dirty = false; clearTimeout(t); D.fs.touch(w.node, { html: p.innerHTML }); sv.textContent = 'Enregistré à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  p.addEventListener('input', () => { dirty = true; sv.textContent = 'Modification…'; count(); clearTimeout(t); t = setTimeout(w.flush, 600); });
  p.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  $('.wtool', b).addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
  $('.wtool', b).addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { p.focus(); document.execCommand(c.dataset.c); dirty = true; w.flush(); } });
  $('select', b).onchange = e => { p.focus(); document.execCommand('formatBlock', false, '<' + e.target.value + '>'); e.target.value = 'p'; dirty = true; w.flush(); };
  // 0.6 : commandes des menus Insertion et Format (comme dans LibreOffice Writer)
  w.cmd = (c, v) => { p.focus(); document.execCommand(c, false, v); dirty = true; count(); w.flush(); };
  p.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.altKey) { const k = e.key.toLowerCase(); if (k === 'b') { e.preventDefault(); document.execCommand('bold'); } if (k === 'i') { e.preventDefault(); document.execCommand('italic'); } if (k === 'u') { e.preventDefault(); document.execCommand('underline'); } } });
  count();
  if (!w.mobile || !n.html) setTimeout(() => p.focus(), 60);
});

/* ================= Notes (.txt) ================= */
const noteTitle = t => (String(t || '').split('\n').find(l => l.trim()) || '').trim().slice(0, 48);
function noteEditor(w, host, id, onChange) {
  const n = D.state.N[id];
  host.innerHTML = `<textarea aria-label="Note" spellcheck="true" lang="fr" placeholder="Écrivez votre note…"></textarea><div class="wstat"><span class="sv">Enregistré</span><span class="wc"></span></div>`;
  const ta = $('textarea', host), sv = $('.sv', host), wc = $('.wc', host);
  ta.value = n.text || '';
  const count = () => { const k = (ta.value.match(/[\p{L}\p{N}’'-]+/gu) || []).length; wc.textContent = `${k} mot${k > 1 ? 's' : ''}`; };
  let t, dirty = false;
  w.flush = () => {
    const m = D.state.N[id];
    if (!dirty || !m) return;
    dirty = false; clearTimeout(t);
    const patch = { text: ta.value };
    D.fs.touch(id, patch);
    if (m.autoName) { const ti = noteTitle(ta.value); if (ti && ti + '.txt' !== m.name) { D.fs.rename(id, ti); D.state.N[id].autoName = true; } }
    w.setTitle(D.state.N[id].name);
    sv.textContent = 'Enregistré à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    onChange && onChange();
  };
  ta.addEventListener('input', () => { dirty = true; sv.textContent = 'Modification…'; count(); clearTimeout(t); t = setTimeout(w.flush, 700); });
  count();
  w.setTitle(n.name);
  setTimeout(() => ta.focus(), 60);
}
RENDER.notes = (w, b) => {
  // 0.8 : en portrait aussi, Notes s'ouvre en liste ; une note précise s'ouvre dedans, avec « Supprimer »
  // 0.6 : les notes en liste ; une note s'ouvre en grand, avec Supprimer
  let q = '';
  b.innerHTML = `<div class="nx2"><div class="nbar"><button class="btnp" data-new>${ic('plus', 16)} Nouvelle note</button><input type="search" class="nq" placeholder="Rechercher une note" aria-label="Rechercher une note"></div><div class="nlib"></div><div class="nopen" hidden><div class="nhead"><button class="tbtn" data-back>${ic('back', 16)} Toutes les notes</button><span class="grow"></span><button class="btnd" data-del>${ic('trash', 16)} Supprimer</button></div><div class="ned"></div></div></div>`;
  const lib = $('.nlib', b), open = $('.nopen', b), ed = $('.ned', b), bar = $('.nbar', b);
  const notes = () => notesApp().filter(n => !q || (n.name + ' ' + (n.text || '')).toLowerCase().includes(q)).sort((a, c) => c.mtime - a.mtime);
  const titre = n => esc(n.name.replace(/\.txt$/i, ''));
  const extrait = (n, k) => esc((n.text || '').split('\n').filter(l => l.trim()).slice(1).join(' ').slice(0, k));
  const suppr = id => `<button class="ndel" data-del-id="${esc(id)}" aria-label="Supprimer la note">${ic('trash', 15)}</button>`;
  const drawList = () => {
    const L = notes();
    if (!L.length) { lib.innerHTML = `<div class="soon"><div>${appIc('notes', 56)}<h3>${q ? 'Aucune note trouvée' : 'Aucune note'}</h3><p>${q ? 'Essayez un autre mot.' : 'Créez votre première note.'}</p></div></div>`; return; }
    lib.className = 'nlib liste';
    lib.innerHTML = L.map(n => `<div class="nl"><button class="nl-ouvrir" data-id="${esc(n.id)}">${appIc('notes', 28)}<span><b>${titre(n)}</b><small>${esc(fdate(n.mtime))}${extrait(n, 80) ? ' · ' + extrait(n, 80) : ''}</small></span></button>${suppr(n.id)}</div>`).join('');
  };
  const show = id => {
    w.flush && w.flush();
    if (w.node && w.node !== id) abandonnerSiVide(w.node); // 0.8 : une note vide disparaît en quittant
    w.node = id && D.state.N[id] ? id : null;
    const ouvert = !!w.node;
    open.hidden = !ouvert; lib.hidden = ouvert; bar.hidden = ouvert;
    if (ouvert) noteEditor(w, ed, w.node);
    else { w.flush = null; w.setTitle('Notes'); drawList(); }
    X.saveSession?.();
  };
  const supprimer = id => { if (id === w.node) { w.flush && w.flush(); w.flush = null; } const ouvert = id === w.node; supprimerNote(id, () => (ouvert ? show(null) : drawList())); };
  w.show = show;
  w.refresh = () => { if (w.node && (!D.state.N[w.node] || D.fs.inTrash(w.node))) { w.flush = null; show(null); } else if (!w.node) drawList(); };
  b.addEventListener('click', e => {
    if (e.target.closest('[data-new]')) return newFromApp('note', show);
    if (e.target.closest('[data-back]')) return show(null);
    if (e.target.closest('[data-del]')) return w.node && supprimer(w.node);
    const d = e.target.closest('[data-del-id]'); if (d) return supprimer(d.dataset.delId);
    const it = e.target.closest('[data-id]'); if (it) show(it.dataset.id);
  });
  $('.nq', b).oninput = e => { q = e.target.value.toLowerCase(); drawList(); };
  show(w.node && D.state.N[w.node] ? w.node : null);
};

/* ================= Classeur (.ods) ================= */
RENDER.sheet = withStart('sheet', (w, b) => {
  const n = D.state.N[w.node];
  w.setTitle(n.name);
  if (!n.cells) n.cells = {};
  const C = n.cells;
  let cur = 'A1', anc = 'A1', editing = null;
  let rows = '';
  for (let r = 1; r <= ROWS; r++) rows += `<tr><th class="rh">${r}</th>${COLS.map(c => `<td data-r="${c}${r}"${r === 1 ? ' class="h1"' : ''}></td>`).join('')}</tr>`;
  b.innerHTML = `<div class="sx"><div class="fbar"><span class="ref">A1</span><span class="fxl">fx</span><input class="fin" aria-label="Contenu de la cellule" placeholder="Valeur ou formule, ex. =SOMME(B2:B6)"></div><div class="gw" tabindex="0" aria-label="Grille du classeur"><table class="ss"><thead><tr><th class="corner"></th>${COLS.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><div class="sstat"></div></div>`;
  const gw = $('.gw', b), fin = $('.fin', b);
  const tds = new Map($$('td', b).map(td => [td.dataset.r, td]));
  const pos = r => [COLS.indexOf(r[0]), +r.slice(1)];
  const at = (c, r) => COLS[Math.max(0, Math.min(COLS.length - 1, c))] + Math.max(1, Math.min(ROWS, r));
  const paint = () => tds.forEach((td, ref) => { if (td.firstElementChild) return; const v = ev(C, ref); const s = fmt(v); if (td.textContent !== s) td.textContent = s; td.classList.toggle('num', typeof v === 'number'); td.classList.toggle('err', typeof v === 'string' && v[0] === '#'); });
  const range = () => { const [c0, r0] = pos(anc), [c1, r1] = pos(cur); const out = []; for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) out.push(COLS[c] + r); return out; };
  let prevSel = [];
  const show = () => {
    const R = range();
    prevSel.forEach(td => td.classList.remove('in', 'cur'));
    prevSel = R.map(r => tds.get(r)); prevSel.push(tds.get(cur));
    if (R.length > 1) R.forEach(r => tds.get(r).classList.add('in'));
    tds.get(cur).classList.add('cur');
    $('.ref', b).textContent = R.length > 1 ? `${anc}:${cur}` : cur;
    fin.value = C[cur] ?? '';
    const vals = R.map(r => ev(C, r)).filter(v => typeof v === 'number');
    $('.sstat', b).textContent = vals.length > 1 ? `Somme ${fmt(vals.reduce((a, c) => a + c, 0))} · Moyenne ${fmt(vals.reduce((a, c) => a + c, 0) / vals.length)} · Min ${fmt(Math.min(...vals))} · Max ${fmt(Math.max(...vals))}` : 'Formules : =SOMME(B2:B6), =MOYENNE(), =MIN(), =MAX(), =NB(), + − × ÷. Maj + flèches pour sélectionner une plage.';
    tds.get(cur).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const go = (r, ext) => { cur = r; if (!ext) anc = r; show(); };
  const save = () => { D.fs.touch(w.node, { cells: C }); };
  const commit = (r, val) => { if (val === '' || val == null) delete C[r]; else C[r] = val; save(); paint(); show(); };
  const edit = start => {
    const td = tds.get(cur); editing = cur;
    const i = document.createElement('input');
    i.value = start ?? (C[cur] ?? ''); td.textContent = ''; td.append(i); i.focus();
    let done = false;
    const fin2 = (ok, move) => { if (done) return; done = true; const r = editing; editing = null; i.remove(); if (ok) commit(r, i.value); else { paint(); show(); } if (move) { const [c, rw] = pos(r); go(at(c + move[0], rw + move[1])); } gw.focus(); };
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fin2(true, [0, 1]); } else if (e.key === 'Tab') { e.preventDefault(); fin2(true, [e.shiftKey ? -1 : 1, 0]); } else if (e.key === 'Escape') fin2(false); };
    i.onblur = () => fin2(true);
  };
  const copy = cut => {
    const [c0, r0] = pos(anc), [c1, r1] = pos(cur), R = range();
    X.sclip = { c: Math.min(c0, c1), r: Math.min(r0, r1), cells: R.map(x => [x, C[x]]) };
    const tsv = [];
    for (let y = Math.min(r0, r1); y <= Math.max(r0, r1); y++) { const row = []; for (let x = Math.min(c0, c1); x <= Math.max(c0, c1); x++) row.push(fmt(ev(C, COLS[x] + y))); tsv.push(row.join('\t')); }
    navigator.clipboard?.writeText(tsv.join('\n'))?.catch(() => {});
    if (cut) { R.forEach(x => delete C[x]); commit(cur, C[cur]); }
    toast(cut ? 'Cellules coupées' : 'Cellules copiées');
  };
  const paste = () => {
    const clip = X.sclip; if (!clip) return false;
    const [tc, tr] = pos(cur);
    clip.cells.forEach(([ref, val]) => { const [x, y] = pos(ref); const dest = at(tc + x - clip.c, tr + y - clip.r); if (val == null) delete C[dest]; else C[dest] = shiftFormula(val, tc - clip.c, tr - clip.r); });
    commit(cur, C[cur]); return true;
  };
  w.edit = cmd => { if (editing) return false; if (cmd === 'copy') copy(false); else if (cmd === 'cut') copy(true); else if (cmd === 'paste') return paste(); return true; };
  w.canEdit = cmd => (cmd === 'paste' ? !!X.sclip : true);
  gw.addEventListener('pointerdown', e => { const td = e.target.closest('td'); if (!td || editing) return; go(td.dataset.r, e.shiftKey); });
  gw.addEventListener('dblclick', e => { if (e.target.closest('td')) edit(); });
  let lastTap = 0;
  gw.addEventListener('pointerup', e => { if (e.pointerType !== 'touch' || !e.target.closest('td')) return; const now = Date.now(); if (now - lastTap < 350) edit(); lastTap = now; });
  gw.addEventListener('keydown', e => {
    if (editing) return;
    e.stopPropagation();
    const [c, r] = pos(cur), mod = e.metaKey || e.ctrlKey;
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (mv) { e.preventDefault(); go(at(c + mv[0], r + mv[1]), e.shiftKey); return; }
    if (e.key === 'Tab') { e.preventDefault(); go(at(c + (e.shiftKey ? -1 : 1), r)); return; }
    if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); edit(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); range().forEach(x => delete C[x]); commit(cur, C[cur]); return; }
    if (mod && (e.key === 'c' || e.key === 'x')) { e.preventDefault(); copy(e.key === 'x'); return; }
    if (mod && e.key === 'v') { e.preventDefault(); paste(); return; }
    if (mod && e.key === 's') return;
    if (!mod && !e.altKey && e.key.length === 1) { e.preventDefault(); edit(e.key); }
  });
  fin.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); commit(cur, fin.value); gw.focus(); } if (e.key === 'Escape') { fin.value = C[cur] ?? ''; gw.focus(); } });
  paint(); show();
  setTimeout(() => gw.focus({ preventScroll: true }), 60);
});

/* ================= Navigateur ================= */
RENDER.web = (w, b) => {
  const hist = ['cayu:accueil']; let i = 0;
  b.innerHTML = `<div class="br"><div class="btool"><button class="tbtn" data-a="back" aria-label="Précédent">${ic('back', 16)}</button><button class="tbtn" data-a="fwd" aria-label="Suivant">${ic('fwd', 16)}</button><button class="tbtn" data-a="rl" aria-label="Actualiser">${ic('reload', 16)}</button><form><input aria-label="Adresse ou recherche" placeholder="Rechercher ou saisir une adresse" enterkeyhint="go" autocapitalize="off" autocomplete="off"></form><button class="tbtn" data-a="home" aria-label="Accueil">${ic('home', 16)}</button></div><div class="bview"></div></div>`;
  const view = $('.bview', b), inp = $('.btool input', b);
  const norm = q => { q = q.trim(); if (!q) return null; if (/^https?:\/\//i.test(q)) return q; if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q)) return 'https://' + q; return 'https://duckduckgo.com/?q=' + encodeURIComponent(q); };
  const fav = [['Wikipédia', 'https://fr.wikipedia.org', 'galet', 'W'], ['Service-public', 'https://www.service-public.fr', 'ciel', 'S'], ['OpenStreetMap', 'https://www.openstreetmap.org', 'jade', 'O'], ['Météo-France', 'https://meteofrance.com', 'ciel', 'M'], ['DuckDuckGo', 'https://duckduckgo.com', 'petale', 'D'], ['Le Monde', 'https://www.lemonde.fr', 'sable', 'L']];
  const host = u => { try { return new URL(u).hostname; } catch (x) { return 'Navigateur'; } };
  const render = () => {
    const u = hist[i]; inp.value = u === 'cayu:accueil' ? '' : u; w.setTitle(u === 'cayu:accueil' ? 'Navigateur' : host(u));
    if (u === 'cayu:accueil') {
      view.innerHTML = `<div class="bhome">${cayu(84)}<h2>Où allons-nous ?</h2><form><input aria-label="Rechercher sur le web" placeholder="Rechercher sur le web" enterkeyhint="search"></form><div class="favs">${fav.map(f => `<a class="fav" target="_blank" rel="noopener" href="${esc(f[1])}"><b class="t-${f[2]}">${f[3]}</b>${esc(f[0])}</a>`).join('')}</div><p class="bnote">Dans la PWA, la plupart des sites refusent de s’afficher dans une autre application : ils s’ouvrent dans votre navigateur habituel. La navigation intégrée viendra avec l’app native.</p></div>`;
      $('.bhome form', view).onsubmit = e => { e.preventDefault(); const t = norm($('input', e.target).value); if (t) nav(t); };
      return;
    }
    view.innerHTML = '<div class="bcard"><h3></h3><p>Ce site s’ouvrira dans votre navigateur : la plupart des sites bloquent l’affichage dans une autre application.</p></div>';
    $('h3', view).textContent = host(u);
    const a = document.createElement('a'); a.className = 'openx'; a.target = '_blank'; a.rel = 'noopener'; a.href = u; a.innerHTML = `${ic('share', 17, 2)} Ouvrir dans le navigateur`;
    $('.bcard', view).append(a);
  };
  const nav = u => { hist.splice(i + 1); hist.push(u); i = hist.length - 1; render(); };
  $('.btool form', b).onsubmit = e => { e.preventDefault(); const t = norm(inp.value); if (t) nav(t); };
  $('.btool', b).addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'back' && i > 0) { i--; render(); } if (a === 'fwd' && i < hist.length - 1) { i++; render(); } if (a === 'rl') render(); if (a === 'home') nav('cayu:accueil'); });
  render();
};

/* ================= Calculatrice ================= */
import { arith } from '../core/formulas.js';
RENDER.calc = (w, b) => {
  let ex = '', last = '0';
  const K = [['C', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['0', 'z'], [','], ['=', 'op']];
  b.innerHTML = `<div class="calc" tabindex="0" aria-label="Calculatrice"><div class="cdisp"><div class="cexp"></div><div class="cres" aria-live="polite">0</div></div><div class="ckeys">${K.map(([k, c]) => `<button class="${c || ''}" data-k="${k}">${k}</button>`).join('')}</div></div>`;
  const ce = $('.cexp', b), cr = $('.cres', b), root = $('.calc', b);
  const toE = s => s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.');
  const upd = () => { ce.textContent = ex; let v = null; try { v = ex ? arith(toE(ex)) : 0; } catch (x) {} cr.textContent = v == null ? last : fmt(Math.round(v * 1e10) / 1e10); };
  const press = k => {
    if (k === 'C') { ex = ''; last = '0'; }
    else if (k === '=') { try { const v = arith(toE(ex)); ex = String(Math.round(v * 1e10) / 1e10).replace('.', ','); last = ex; } catch (x) { cr.textContent = 'Erreur'; return; } }
    else if (k === '±') ex = ex.startsWith('−(') ? ex.slice(2, -1) : `−(${ex || 0})`;
    else if (k === '%') { try { ex = String(arith(toE(ex)) / 100).replace('.', ','); } catch (x) {} }
    else ex += k;
    upd();
  };
  b.addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) press(k.dataset.k); });
  root.addEventListener('keydown', e => { const m = { '*': '×', '/': '÷', '-': '−', '+': '+', Enter: '=', '=': '=', Escape: 'C', '.': ',', ',': ',' }; if (/^\d$/.test(e.key)) press(e.key); else if (m[e.key]) { e.preventDefault(); press(m[e.key]); } else if (e.key === 'Backspace') { ex = ex.slice(0, -1); upd(); } });
  setTimeout(() => root.focus(), 60);
};

/* ================= Photos ================= */
RENDER.photos = (w, b) => {
  b.innerHTML = '<div class="phx" tabindex="0"></div>';
  const box = $('.phx', b);
  const imgs = () => D.fs.all('img').sort((a, c) => a.name.localeCompare(c.name, 'fr'));
  w.refresh = () => {
    const L = imgs(), cur = D.state.N[w.node];
    if (!cur || cur.trash) {
      w.setTitle('Photos');
      box.innerHTML = L.length ? `<div class="pgrid">${L.map(n => `<button data-id="${esc(n.id)}" aria-label="${esc(n.name)}"><img alt="" data-blob="${esc(n.id)}"></button>`).join('')}</div>` : '<div class="soon"><div><h3>Aucune image</h3><p>Importez des photos depuis l’app Fichiers.</p></div></div>';
    } else {
      w.setTitle(cur.name);
      const i = L.findIndex(n => n.id === cur.id);
      box.innerHTML = `<div class="ftool"><button class="tbtn" data-a="all">${ic('gridv', 15)} Toutes</button><span class="grow"></span><button class="tbtn" data-a="prev" aria-label="Image précédente">${ic('back', 16)}</button><span style="font-size:13px;color:var(--cayu-texte-2)">${i + 1} / ${L.length}</span><button class="tbtn" data-a="next" aria-label="Image suivante">${ic('fwd', 16)}</button></div><div class="pview"><img alt="${esc(cur.name)}" data-blob="${esc(cur.id)}"></div>`;
    }
    hydrate(box);
  };
  w.onopen = o => { if (o.node) { w.node = o.node; w.refresh(); } };
  box.addEventListener('click', e => {
    const L = imgs(), a = e.target.closest('[data-a]')?.dataset.a, t = e.target.closest('[data-id]');
    if (t) { w.node = t.dataset.id; w.refresh(); X.saveSession?.(); }
    if (a === 'all') { w.node = null; w.refresh(); }
    if ((a === 'prev' || a === 'next') && L.length) { const i = L.findIndex(n => n.id === w.node); w.node = L[(i + (a === 'next' ? 1 : -1) + L.length) % L.length].id; w.refresh(); }
  });
  box.addEventListener('keydown', e => { if (!w.node) return; if (e.key === 'ArrowRight') $('[data-a="next"]', b)?.click(); if (e.key === 'ArrowLeft') $('[data-a="prev"]', b)?.click(); });
  w.refresh();
};

