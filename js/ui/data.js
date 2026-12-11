// CayuOS · liaison moteur ↔ stockage : chargement, migration, enregistrement, contenus binaires.

import * as db from '../storage/idb.js';
import { createFS, seedState, migrateV1, migrateV2, BINARY, DEFAULT_FOLDERS } from '../core/fs.js';
import { buildCayu, readCayu, importFile, exportNode } from '../core/convert.js';

export const VERSION = '0.9.0';
export const D = { state: null, fs: null, persistent: true, listeners: new Set() };
const urls = new Map();

/** Applis épinglées par défaut au dock en étoile, de la plus proche de Cayu à la plus éloignée. */
export const PINS_DEFAUT = ['files', 'notes', 'text', 'sheet', 'web', 'photos', 'audio', 'settings'];
const CFG = { wall: 'cayu', theme: 'auto', dock: [], calm: false, lastBackup: null, guided: false, scale: 'auto', margin: 'auto', homeView: 'grid', homeSort: { by: 'name' }, deskSort: { by: 'name' }, folders: { ...DEFAULT_FOLDERS }, dockSize: 'auto', cursor: true };

function sampleImages() {
  const svg = s => ({ mime: 'image/svg+xml', data: new TextEncoder().encode(s) });
  const peb = [[60, 210, 30, 14], [120, 226, 22, 11], [190, 214, 36, 16], [270, 230, 26, 12], [330, 212, 32, 15], [95, 240, 18, 9], [235, 246, 20, 9]].map(([x, y, a, b], i) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${['#b8afa4', '#9f958a', '#cfc6bb', '#a99e91'][i % 4]}"/>`).join('');
  return {
    'Plage de galets.svg': svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fcac4"/><stop offset=".55" stop-color="#c8e8dc"/><stop offset="1" stop-color="#f2dbb4"/></linearGradient></defs><rect width="400" height="260" fill="url(#a)"/><circle cx="320" cy="60" r="26" fill="#fff4d2"/><path d="M0 170c80-20 160-10 240 4s120 0 160-10v96H0z" fill="#ecd1a6"/>${peb}</svg>`),
    'Cairn au coucher du soleil.svg': svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd7c2"/><stop offset=".6" stop-color="#ff9f80"/><stop offset="1" stop-color="#ffcf6e"/></linearGradient></defs><rect width="400" height="260" fill="url(#a)"/><circle cx="200" cy="170" r="54" fill="#fff1c9" opacity=".9"/><path d="M0 180h400v80H0z" fill="#1f8f86" opacity=".85"/><path d="M0 200c60-8 120 6 200 0s140-6 200 2v58H0z" fill="#177a73"/><ellipse cx="300" cy="150" rx="30" ry="22" fill="#a99e91"/><ellipse cx="300" cy="118" rx="22" ry="16" fill="#c4bbb0"/><ellipse cx="300" cy="94" rx="14" ry="10" fill="#d9d1c6"/></svg>`),
  };
}

async function putBlobs(blobs) {
  for (const [id, b] of Object.entries(blobs)) await db.putBlob(id, b instanceof Blob ? b : new Blob([b.data], { type: b.mime }));
}

function adopt(state) {
  state.cfg = Object.assign({}, CFG, state.cfg || {});
  if (typeof state.cfg.scale === 'string' && state.cfg.scale !== 'auto') state.cfg.scale = 'auto';
  state.cfg.folders = Object.assign({ ...DEFAULT_FOLDERS }, state.cfg.folders || {});
  state.session = state.session || [];
  // 0.5 : applis épinglées au dock en étoile (liste par défaut du brief + applis ajoutées à l'ancien dock)
  if (!Array.isArray(state.cfg.pins)) state.cfg.pins = [...PINS_DEFAUT, ...(state.cfg.dock || []).filter(k => !PINS_DEFAUT.includes(k))];
  // 0.7 : notes rangées dans l'app Notes (plus dans les fichiers) et brouillons de documents
  const N = state.N, t = Date.now();
  if (!N['notes-app']) N['notes-app'] = { id: 'notes-app', name: 'Notes', type: 'folder', parent: null, mtime: t };
  if (!N.brouillons) N.brouillons = { id: 'brouillons', name: 'Brouillons', type: 'folder', parent: null, mtime: t };
  if (!state.cfg.notesV7) {
    const dansNotes = id => { let p = N[id], g = 0; while (p && g++ < 64) { if (p.id === 'f-notes') return true; p = N[p.parent]; } return false; };
    for (const n of Object.values(N)) if (n.type === 'note' && !n.trash && n.parent !== 'trash' && n.parent !== 'notes-app' && (n.autoName || dansNotes(n.id))) n.parent = 'notes-app';
    if (N['f-notes'] && !Object.values(N).some(n => n.parent === 'f-notes')) delete N['f-notes'];
    state.cfg.notesV7 = true;
  }
  // brouillons qui ne sont plus ouverts dans une fenêtre : abandonnés
  const ouverts = new Set((state.session || []).map(w => w.node));
  for (const n of Object.values(N)) if (n.parent === 'brouillons' && !ouverts.has(n.id)) delete N[n.id];
  // 0.8 : notes restées vides (fermeture brutale) : supprimées
  for (const n of Object.values(N)) if (n.parent === 'notes-app' && n.type === 'note' && !String(n.text || '').trim() && !ouverts.has(n.id)) delete N[n.id];
  D.state = state;
  D.fs = createFS(state, (kind, info) => {
    if (kind === 'purge') { info.ids.forEach(revoke); db.delBlobs(info.ids).catch(() => {}); }
    save(); emit(kind, info);
  });
}

export async function load() {
  D.persistent = await db.persistent();
  let state = await db.getState().catch(() => null);
  let migrated = false;
  if (!state) {
    const legacy = db.readLegacy();
    if (legacy && legacy.N) {
      const m = migrateV1(legacy);
      await putBlobs(m.blobs);
      state = m.state; migrated = '0.2';
    } else {
      const s = seedState(sampleImages());
      await putBlobs(s.blobs);
      state = s.state;
    }
    await db.setState(state);
    if (migrated) db.dropLegacy();
  }
  if ((state.v || 2) < 3) { state = migrateV2({ state }).state; await db.setState(state); migrated = migrated || '0.3'; }
  adopt(state);
  db.askPersist();
  return { migrated };
}

let saveT = null;
export function save(now = false) {
  clearTimeout(saveT);
  const go = () => db.setState(D.state).catch(() => emit('error', { msg: 'Enregistrement impossible : espace de stockage plein ?' }));
  if (now) return go();
  saveT = setTimeout(go, 250);
}
export const on = fn => { D.listeners.add(fn); return () => D.listeners.delete(fn); };
export const emit = (kind, info) => D.listeners.forEach(fn => { try { fn(kind, info); } catch (e) { console.error(e); } });

/* ---- contenus binaires ---- */
export const getBlob = id => db.getBlob(id);
export async function blobURL(id) {
  if (urls.has(id)) return urls.get(id);
  const b = await db.getBlob(id);
  if (!b) return '';
  const u = URL.createObjectURL(b);
  urls.set(id, u);
  return u;
}
function revoke(id) { const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); } }
/** Remplit les <img data-blob="id"> / <video> / <audio> d'un conteneur. */
export function hydrate(root) {
  root.querySelectorAll('[data-blob]').forEach(async el => {
    const u = await blobURL(el.dataset.blob);
    if (u && el.dataset.blob) { el.src = u; el.removeAttribute('data-blob'); }
  });
}

/* ---- import / export ---- */
export async function importFiles(list, pid) {
  const fs = D.fs;
  const ids = [];
  for (const f of [...list]) {
    const r = await importFile(f);
    if (r.type === 'pres') {
      const imgPid = D.state.N['f-images'] && !fs.inTrash('f-images') ? 'f-images' : pid;
      for (const sl of r.fields.slides || []) {
        if (!sl._img) continue;
        const im = sl._img; delete sl._img;
        const iid = fs.mk('img', imgPid, im.name, { mime: im.mime, size: im.bytes.length });
        await db.putBlob(iid, new Blob([im.bytes], { type: im.mime }));
        sl.img = iid;
      }
    }
    const id = fs.mk(r.type, pid, r.name, r.fields);
    if (r.blob) await db.putBlob(id, r.blob);
    ids.push(id);
  }
  emit('import', { ids });
  return ids;
}
export async function copyBlobs(pairs) {
  for (const { id, from } of pairs) {
    const n = D.state.N[from];
    if (n && BINARY.includes(n.type)) { const b = await db.getBlob(from); if (b) await db.putBlob(id, b); }
  }
}
export async function fileFor(id) {
  const n = D.state.N[id];
  const f = await exportNode(n, getBlob);
  return f && new File([f.data], f.filename, { type: f.mime });
}
export async function backupFile() {
  const bytes = await buildCayu(D.state, getBlob);
  const d = new Date();
  const name = `CayuOS-sauvegarde-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.cayu`;
  return new File([bytes], name, { type: 'application/octet-stream' });
}
export async function restoreFrom(file) {
  const r = migrateV2(await readCayu(new Uint8Array(await file.arrayBuffer())));
  const keep = { ...D.state.cfg };
  await db.clearAll();
  urls.forEach(u => URL.revokeObjectURL(u)); urls.clear();
  await putBlobs(r.blobs);
  const dejaV7 = r.state.cfg?.notesV7;
  r.state.cfg = Object.assign({}, keep, r.state.cfg, { lastBackup: Date.now() });
  if (!dejaV7) delete r.state.cfg.notesV7; // une sauvegarde d'avant la 0.7 : ses notes passent dans l'app Notes
  await db.setState(r.state);
  adopt(r.state);
  emit('restore', {});
}
export async function resetAll() {
  const keep = { lastBackup: D.state.cfg.lastBackup, guided: true };
  await db.clearAll();
  urls.forEach(u => URL.revokeObjectURL(u)); urls.clear();
  const s = seedState(sampleImages());
  await putBlobs(s.blobs);
  s.state.cfg = keep;
  await db.setState(s.state);
  adopt(s.state);
  emit('restore', {});
}
export const estimate = db.estimate;

/** Partage d'un fichier : feuille de partage iOS si possible, sinon téléchargement. */
export async function shareFile(file) {
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: file.name }); return 'shared'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  try {
    const u = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = u; a.download = file.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    return 'download';
  } catch (e) { return 'fail'; }
}
