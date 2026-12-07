// CayuOS · moteur · import/export de fichiers et sauvegarde .cayu

import { zip, unzip, text } from './zip.js';
import { writeOdt, readOdt, writeOds, readOds, writeOdp, readOdp, MIME } from './odf.js';
import { COLS } from './formulas.js';
import { typeFor, withExt, BINARY, SYS } from './fs.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const textToHtml = t => String(t).split(/\r?\n\r?\n/).map(p => `<p>${esc(p).replace(/\r?\n/g, '<br>')}</p>`).join('');

export function parseCsv(str) {
  const cells = {};
  const lines = String(str).replace(/^﻿/, '').split(/\r?\n/);
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : (lines[0].includes('\t') ? '\t' : ',');
  lines.slice(0, 100).forEach((line, i) => {
    const vals = [];
    let cur = '', q = false;
    for (let k = 0; k < line.length; k++) {
      const ch = line[k];
      if (q) { if (ch === '"' && line[k + 1] === '"') { cur += '"'; k++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { vals.push(cur); cur = ''; }
      else cur += ch;
    }
    vals.push(cur);
    vals.slice(0, COLS.length).forEach((v, j) => { if (v !== '') cells[COLS[j] + (i + 1)] = v; });
  });
  return cells;
}

/**
 * Lit un fichier importé (File/Blob + nom) et renvoie ce qu'il faut créer :
 * {type, name, fields, blob?}. Les formats inconnus deviennent des fichiers binaires.
 */
export async function importFile(file, name = file.name) {
  const mime = file.type || '';
  const type = typeFor(name, mime);
  const bytes = () => file.arrayBuffer().then(b => new Uint8Array(b));
  try {
    if (type === 'doc') return { type, name, fields: { html: await readOdt(await bytes()) } };
    if (type === 'sheet' && /\.ods$/i.test(name)) return { type, name, fields: { cells: await readOds(await bytes()) } };
    if (type === 'sheet') return { type, name: withExt(name, 'sheet'), fields: { cells: parseCsv(await file.text()) } };
    if (type === 'pres') return { type, name, fields: { slides: await readOdp(await bytes()) } };
    if (type === 'note') return { type, name: withExt(name, 'note'), fields: { text: await file.text() } };
  } catch (e) {
    // fichier abîmé ou format inattendu : on le garde tel quel
    return { type: 'file', name, fields: { mime, size: file.size }, blob: file };
  }
  return { type, name, fields: { mime, size: file.size }, blob: file };
}

/** Fichier prêt à partager pour un élément : {data: Uint8Array|Blob, mime, filename}. getBlob(id) pour les binaires. */
export async function exportNode(n, getBlob) {
  if (n.type === 'doc') return { data: writeOdt(n.html || '', n.name.replace(/\.odt$/i, '')), mime: MIME.odt, filename: withExt(n.name, 'doc') };
  if (n.type === 'sheet') return { data: writeOds(n.cells || {}), mime: MIME.ods, filename: withExt(n.name, 'sheet') };
  if (n.type === 'pres') {
    const images = {};
    for (const sl of n.slides || []) {
      if (!sl.img || images[sl.img]) continue;
      const b = await getBlob(sl.img);
      if (b) images[sl.img] = { bytes: new Uint8Array(await b.arrayBuffer()), mime: b.type || 'image/png' };
    }
    return { data: writeOdp(n.slides || [], { theme: n.theme, images }), mime: MIME.odp, filename: withExt(n.name, 'pres') };
  }
  if (n.type === 'note') return { data: new TextEncoder().encode(n.text || ''), mime: 'text/plain;charset=utf-8', filename: withExt(n.name, 'note') };
  if (BINARY.includes(n.type)) {
    const b = await getBlob(n.id);
    return { data: b ? new Uint8Array(await b.arrayBuffer()) : new Uint8Array(), mime: n.mime || 'application/octet-stream', filename: n.name };
  }
  return null;
}

/**
 * Sauvegarde complète : un zip lisible par tous (renommer en .zip), extension .cayu.
 * Contient cayu.json (arborescence, réglages) et chaque fichier à son vrai chemin.
 */
export async function buildCayu(state, getBlob) {
  const N = state.N;
  const entries = [];
  const paths = {};
  const used = new Set();
  const pathOf = id => {
    const parts = [];
    let c = id, g = 0;
    while (c && N[c] && g++ < 64) { parts.unshift(N[c].name.replace(/\//g, '-')); c = N[c].parent; }
    return parts.join('/');
  };
  const nodes = {};
  for (const n of Object.values(N)) {
    const meta = { ...n };
    delete meta.html; delete meta.cells; delete meta.text;
    if (n.type !== 'pres') delete meta.slides; // les diapositives gardent leurs liens vers les images
    nodes[n.id] = meta;
    if (n.type === 'folder') continue;
    let p = (n.trash ? 'Corbeille/' + n.name : pathOf(n.id));
    while (used.has(p.toLowerCase())) p = p.replace(/(\.[^./]+)?$/, m => ' (' + n.id + ')' + m);
    used.add(p.toLowerCase());
    const f = await exportNode(n, getBlob);
    if (!f) continue;
    entries.push({ name: p, data: f.data });
    paths[n.id] = p;
  }
  const manifest = { app: 'CayuOS', format: 'cayu', version: 1, stateVersion: state.v || 2, created: new Date().toISOString(), nodes, paths, cfg: state.cfg || {} };
  entries.unshift({ name: 'cayu.json', data: JSON.stringify(manifest, null, 1) });
  entries.splice(1, 0, { name: 'LISEZMOI.txt', data: 'Sauvegarde CayuOS.\nPour la restaurer : CayuOS › Paramètres › Restaurer une sauvegarde.\nPour récupérer vos fichiers sans CayuOS : renommez ce fichier en .zip et ouvrez-le.\n' });
  return zip(entries);
}

/** Lit un .cayu → {state, blobs: {id: {mime, data}}}. Lève une erreur claire si le fichier n'est pas valide. */
export async function readCayu(bytes) {
  let files;
  try { files = await unzip(bytes); } catch (e) { throw new Error('Ce fichier n’est pas une sauvegarde CayuOS.'); }
  if (!files.has('cayu.json')) throw new Error('Ce fichier n’est pas une sauvegarde CayuOS.');
  const m = JSON.parse(text(files.get('cayu.json')));
  if (m.app !== 'CayuOS' || !m.nodes) throw new Error('Sauvegarde CayuOS illisible.');
  const N = {};
  const blobs = {};
  for (const [id, meta] of Object.entries(m.nodes)) {
    const n = { ...meta };
    const p = m.paths?.[id];
    const data = p && files.get(p);
    if (n.type !== 'folder' && data) {
      try {
        if (n.type === 'doc') n.html = await readOdt(data);
        else if (n.type === 'sheet') n.cells = await readOds(data);
        else if (n.type === 'pres') { if (!Array.isArray(n.slides)) n.slides = (await readOdp(data)).map(({ _img, ...sl }) => sl); }
        else if (n.type === 'note') n.text = text(data);
        else { blobs[id] = { mime: n.mime || 'application/octet-stream', data }; n.size = data.length; }
      } catch (e) { n.type = 'file'; blobs[id] = { mime: 'application/octet-stream', data }; }
    }
    N[id] = n;
  }
  for (const s of SYS) if (!N[s]) throw new Error('Sauvegarde incomplète.');
  return { state: { v: m.stateVersion || 2, N, cfg: m.cfg || {}, session: [] }, blobs };
}
