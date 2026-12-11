// CayuOS · interface · gestes communs à la souris, au doigt et à AssistiveTouch
// - appui + déplacement sur un élément : glisser-déposer (vers un [data-drop])
// - appui long sans bouger : menu (clic droit)
// - tap / double tap : sélection / ouverture (bureau), tap : ouverture (portrait)
// - appui dans le vide + déplacement : rectangle de sélection (bureau)
// - deux doigts : défilement

import { D } from './data.js';
import { $, $$, esc, X, ficon, toast, trashIds } from './common.js';

const MOVE = 7, HOLD_MENU = 550, HOLD_DRAG = 420, DOUBLE = 420;
X.panning = false;
let suppressClick = 0;
addEventListener('click', e => { if (Date.now() < suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
const swallowClick = () => (suppressClick = Date.now() + 350);

/** 0.7 : un « toucher » fiable sur iPhone. Le clic est parfois perdu par Safari iOS (fenêtre qui prend le focus,
 *  dock en étoile qui se ferme au même moment) : on agit dès que le doigt se lève, sans attendre le clic. */
export function surTap(el, fn) {
  let x0 = 0, y0 = 0, t0 = 0, id = null, fait = 0;
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); });
  el.addEventListener('pointerup', e => {
    if (e.pointerId !== id) return; id = null;
    if (X.panning || Date.now() - t0 > 600 || Math.hypot(e.clientX - x0, e.clientY - y0) > 10) return;
    const t = document.elementFromPoint(e.clientX, e.clientY);
    if (!t || !el.contains(t)) return;
    fait = Date.now(); fn({ target: t, clientX: e.clientX, clientY: e.clientY });
  });
  el.addEventListener('pointercancel', () => (id = null));
  el.addEventListener('click', e => { if (Date.now() - fait < 700) return; fn(e); });
}

/* ---------- déposer ---------- */
function dropTargetAt(x, y, ids) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const t = el.closest('[data-drop],.win,.dd,.lp,.etoile,.e-cayu');
  if (!t || !t.dataset.drop) return null;
  const id = t.dataset.drop;
  if (id === 'trash') return { el: t, id };
  const n = D.state.N[id];
  if (!n || n.type !== 'folder' || D.fs.inTrash(id)) return null;
  for (const i of ids) { if (i === id) return null; let p = id, g = 0; while (p && g++ < 64) { if (p === i) return null; p = D.state.N[p]?.parent; } }
  if (ids.every(i => D.state.N[i]?.parent === id && !D.state.N[i]?.trash)) return null;
  return { el: t, id };
}
export function dropIds(ids, target) {
  if (target === 'trash') return trashIds(ids);
  let moved = 0;
  ids.forEach(i => { const err = D.fs.mv(i, target); if (err) toast(err); else moved++; });
  if (moved) toast(`${moved} élément${moved > 1 ? 's' : ''} déplacé${moved > 1 ? 's' : ''} dans « ${D.state.N[target].name} »`);
}
X.dropIds = dropIds;

function makeGhost(ids) {
  const g = document.createElement('div');
  g.className = 'ghost';
  const n = D.state.N[ids[0]];
  g.innerHTML = `<span class="ico">${n ? ficon(n, 28) : ''}</span><span>${ids.length > 1 ? `${ids.length} éléments` : esc(n?.name || '')}</span>`;
  document.body.append(g);
  return g;
}

/**
 * Gestes sur une liste d'éléments.
 * cfg: item (sélecteur), sel() → Set, setSel(Set), open(id), menu(e, el), portrait (bool), picking() → bool
 */
export function itemGestures(root, cfg) {
  let st = null, lastTap = { id: null, t: 0 };
  const reset = () => { if (!st) return; clearTimeout(st.timer); st.el?.classList.remove('lift'); st.ghost?.remove(); $$('.drop').forEach(x => x.classList.remove('drop')); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); root.classList.remove('dragging'); st = null; };
  root.addEventListener('touchmove', e => { if (st && (st.armed || st.drag)) e.preventDefault(); }, { passive: false });
  root.addEventListener('pointerdown', e => {
    const el = e.target.closest(cfg.item);
    if (!el || !root.contains(el) || e.button > 0 || e.target.closest('[data-more],input,textarea')) return;
    const id = el.dataset.id;
    if (!D.state.N[id]) return;
    if (st) reset();
    const mouse = e.pointerType === 'mouse';
    st = { id, el, x0: e.clientX, y0: e.clientY, mouse, moved: false, armed: false, drag: false, menued: false, pid: e.pointerId };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    if (!cfg.portrait) {
      // sélection façon ordinateur
      const sel = new Set(cfg.sel());
      if (mouse && (e.metaKey || e.ctrlKey)) { sel.has(id) ? sel.delete(id) : sel.add(id); st.toggled = true; }
      else if (mouse && e.shiftKey && cfg.anchor) { const ids = $$(cfg.item, root).map(x => x.dataset.id); const a = ids.indexOf(cfg.anchor), b = ids.indexOf(id); if (a >= 0) { sel.clear(); ids.slice(Math.min(a, b), Math.max(a, b) + 1).forEach(x => sel.add(x)); } }
      else if (cfg.picking && cfg.picking()) { sel.has(id) ? sel.delete(id) : sel.add(id); st.toggled = true; }
      else if (!sel.has(id)) { sel.clear(); sel.add(id); }
      if (!e.shiftKey) cfg.anchor = id;
      cfg.setSel(sel);
      if (!mouse) st.timer = setTimeout(() => { if (st && !st.moved && !X.panning) { st.menued = true; swallowClick(); cfg.menu(e, el); } }, HOLD_MENU);
    } else if (!mouse) {
      st.timer = setTimeout(() => { if (st && !st.moved) { st.armed = true; el.classList.add('lift'); } }, HOLD_DRAG);
    }
  });
  function move(e) {
    if (!st || e.pointerId !== st.pid) return;
    if (X.panning) return reset();
    const d = Math.hypot(e.clientX - st.x0, e.clientY - st.y0);
    if (!st.moved && d < MOVE) return;
    if (!st.moved) { st.moved = true; clearTimeout(st.timer); }
    if (st.menued) return;
    if (cfg.portrait && !st.mouse && !st.armed && !st.drag) { reset(); return; } // c'était un défilement
    if (!st.drag) {
      const sel = cfg.portrait ? new Set([st.id]) : cfg.sel();
      st.ids = sel.has(st.id) ? [...sel].filter(i => D.state.N[i] && !D.fs.isSys(i)) : [st.id];
      if (!st.ids.length || D.fs.isSys(st.id)) { st.drag = false; return; }
      st.drag = true; st.ghost = makeGhost(st.ids);
      root.classList.add('dragging');
    }
    st.ghost.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 10}px)`;
    $$('.drop').forEach(x => x.classList.remove('drop'));
    const t = dropTargetAt(e.clientX, e.clientY, st.ids);
    if (t) t.el.classList.add('drop');
    st.target = t;
  }
  function end(e) {
    if (!st || (e.pointerId !== undefined && e.pointerId !== st.pid)) return;
    const s = st;
    root.classList.remove('dragging');
    if (e.type === 'pointercancel') return reset();
    if (s.drag) { swallowClick(); const t = s.target; const ids = s.ids; reset(); if (t) dropIds(ids, t.id); return; }
    if (s.menued) return reset();
    if (cfg.portrait) {
      if (s.armed) { swallowClick(); reset(); cfg.menu(e, s.el); return; }
      if (!s.moved) { swallowClick(); reset(); cfg.tap(s.id); }
      else reset();
      return;
    }
    reset();
    if (s.moved || s.toggled) return;
    // clic simple sans modificateur : ne garder que cet élément ; double tap : ouvrir
    if (cfg.sel().size > 1 && !e.shiftKey) cfg.setSel(new Set([s.id]));
    const now = Date.now();
    if (lastTap.id === s.id && now - lastTap.t < DOUBLE) { lastTap = { id: null, t: 0 }; cfg.open(s.id); }
    else lastTap = { id: s.id, t: now };
  }
}

/* ---------- rectangle de sélection (bureau, Fichiers) ---------- */
export function attachLasso(area, itemSel, sel, opts = {}) {
  const layer = opts.layer || area;
  area.addEventListener('pointerdown', e => {
    if (e.button !== 0 || X.panning || e.target.closest(itemSel)) return;
    if (e.target !== area && !e.target.classList.contains('empty') && !(opts.accept && opts.accept(e.target))) return;
    const z = X.z ? X.z() : 1;
    const x0 = e.clientX, y0 = e.clientY, mouse = e.pointerType === 'mouse';
    const base = (e.metaKey || e.ctrlKey || e.shiftKey) ? new Set(sel.get()) : new Set();
    let box = null, moved = false, done = false;
    const holdT = !mouse && opts.onHold ? setTimeout(() => { if (!moved && !X.panning) { done = true; swallowClick(); cleanup(); opts.onHold(e); } }, HOLD_MENU) : 0;
    const cleanup = () => { clearTimeout(holdT); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (box) box.remove(); };
    const mv = ev => {
      if (done) return;
      if (X.panning) { done = true; cleanup(); sel.set(base); return; }
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < MOVE) return;
      moved = true; clearTimeout(holdT);
      const lr = layer.getBoundingClientRect();
      if (!box) { box = document.createElement('div'); box.className = 'lasso'; layer.append(box); }
      const L = Math.min(x0, ev.clientX), T = Math.min(y0, ev.clientY), R = Math.max(x0, ev.clientX), B = Math.max(y0, ev.clientY);
      Object.assign(box.style, { left: (L - lr.left) / z + layer.scrollLeft + 'px', top: (T - lr.top) / z + layer.scrollTop + 'px', width: (R - L) / z + 'px', height: (B - T) / z + 'px' });
      const s = new Set(base);
      $$(itemSel, area).forEach(it => { const r = it.getBoundingClientRect(); if (r.left < R && r.right > L && r.top < B && r.bottom > T) s.add(it.dataset.id); });
      sel.set(s);
    };
    const up = () => { if (done) return; done = true; cleanup(); if (moved) swallowClick(); else sel.set(base); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/* ---------- défilement à deux doigts (zones sans défilement natif) ---------- */
export function twoFingerScroll(el) {
  const pts = new Map();
  let last = null;
  const avg = () => { let x = 0, y = 0; pts.forEach(p => { x += p.x; y += p.y; }); return { x: x / pts.size, y: y / pts.size }; };
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { X.panning = true; last = avg(); } }, true);
  addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size < 2 || !last) return;
    const a = avg(), z = X.z ? X.z() : 1;
    el.scrollTop -= (a.y - last.y) / z; el.scrollLeft -= (a.x - last.x) / z;
    last = a;
  });
  const up = e => { if (!pts.delete(e.pointerId)) return; if (pts.size < 2) { last = null; setTimeout(() => { if (pts.size < 2) X.panning = false; }, 60); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
