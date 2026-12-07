// CayuOS · stockage · adaptateur IndexedDB (remplaçable par le stockage natif en V2)
// Deux tiroirs : « kv » pour l'arborescence et les réglages, « blobs » pour les fichiers lourds.

const DB = 'cayuos', VER = 1;
let dbp = null;
let memory = null; // secours si IndexedDB est indisponible (navigation privée, aperçu restreint)

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.open(DB, VER); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Base bloquée'));
  }).catch(e => { memory = { kv: new Map(), blobs: new Map() }; return null; });
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await open();
  if (!db) {
    const m = memory[store];
    return fn({ get: k => ({ result: m.get(k) }), put: (v, k) => m.set(k, v), delete: k => m.delete(k), clear: () => m.clear() }, true);
  }
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    const r = fn(s, false);
    if (r && 'onsuccess' in r) r.onsuccess = () => (out = r.result);
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Écriture annulée'));
  });
}

export const persistent = async () => !!(await open());
export async function getState() { const r = await tx('kv', 'readonly', (s, mem) => (mem ? s.get('state').result : s.get('state'))); return r ?? null; }
export async function setState(state) { return tx('kv', 'readwrite', s => s.put(state, 'state')); }
export async function getBlob(id) { const r = await tx('blobs', 'readonly', (s, mem) => (mem ? s.get(id).result : s.get(id))); return r ?? null; }
export async function putBlob(id, blob) { return tx('blobs', 'readwrite', s => s.put(blob, id)); }
export async function delBlobs(ids) { if (!ids.length) return; return tx('blobs', 'readwrite', s => { ids.forEach(id => s.delete(id)); }); }
export async function clearAll() { await tx('blobs', 'readwrite', s => s.clear()); await tx('kv', 'readwrite', s => s.clear()); }

/** Espace utilisé / disponible annoncé par le navigateur (octets). */
export async function estimate() {
  try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, quota: e.quota || 0 }; } catch (e) { return { used: 0, quota: 0 }; }
}
export async function askPersist() { try { return await navigator.storage?.persist?.(); } catch (e) { return false; } }

/** Ancienne sauvegarde 0.1 (localStorage), lue une seule fois pour la migration. */
export function readLegacy() { try { const v = localStorage.getItem('cayu.state'); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
export function dropLegacy() { try { localStorage.setItem('cayu.migrated', '0.2'); localStorage.removeItem('cayu.state'); } catch (e) {} }
