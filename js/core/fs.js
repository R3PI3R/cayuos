// CayuOS · moteur · arborescence des fichiers (indépendante de l'affichage et du stockage)

export const ROOT = 'root';
export const SYS = ['root', 'bureau', 'documents', 'telechargements'];
/** Dossiers proposés par défaut (supprimables) et dossier d'enregistrement par type. */
export const DEFAULT_FOLDERS = { note: 'f-notes', doc: 'f-textes', sheet: 'f-classeurs', pres: 'f-presentations' };
const STD = [['f-textes', 'Textes'], ['f-classeurs', 'Classeurs'], ['f-presentations', 'Présentations'], ['f-notes', 'Notes'], ['f-images', 'Images'], ['f-musique', 'Musique']];
export const TRASH = 'trash';
export const BINARY = ['img', 'audio', 'video', 'pdf', 'file'];
export const EXT = { doc: 'odt', sheet: 'ods', pres: 'odp', note: 'txt' };
export const LABEL = { folder: 'Dossier', doc: 'Document texte', sheet: 'Classeur', pres: 'Présentation', note: 'Note', img: 'Image', audio: 'Audio', video: 'Vidéo', pdf: 'PDF', file: 'Fichier' };

let uid = Date.now();
export const nid = () => 'n' + (uid++).toString(36);

export function typeFor(name, mime = '') {
  const e = (name.split('.').pop() || '').toLowerCase();
  if (e === 'odt') return 'doc';
  if (e === 'ods') return 'sheet';
  if (e === 'odp') return 'pres';
  if (e === 'txt' || e === 'md') return 'note';
  if (e === 'csv') return 'sheet';
  if (e === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/') || /^(png|jpe?g|gif|webp|svg|heic|bmp)$/.test(e)) return 'img';
  if (mime.startsWith('audio/') || /^(mp3|m4a|aac|wav|ogg|flac)$/.test(e)) return 'audio';
  if (mime.startsWith('video/') || /^(mp4|mov|m4v|webm)$/.test(e)) return 'video';
  return 'file';
}

/** Nom de fichier avec la bonne extension pour un type texte. */
export function withExt(name, type) {
  const ext = EXT[type];
  if (!ext) return name;
  const base = name.replace(/\.(odt|ods|odp|txt|md|csv|docx?|xlsx?|pptx?)$/i, '');
  return `${base}.${ext}`;
}

export function createFS(state, onChange = () => {}) {
  const N = () => state.N;
  const changed = (kind, info) => onChange(kind, info);
  const isSys = id => SYS.includes(id);

  const sizeOf = n => {
    if (!n) return 0;
    if (n.type === 'folder') return 0;
    if (BINARY.includes(n.type)) return n.size || 0;
    return JSON.stringify(n.html ?? n.cells ?? n.text ?? n.slides ?? '').length;
  };
  const cmp = (sort = {}) => {
    const by = sort.by || 'name', dir = sort.dir === 'desc' ? -1 : 1;
    return (a, b) => {
      const fa = a.type === 'folder' ? 0 : 1, fb = b.type === 'folder' ? 0 : 1;
      if (fa !== fb) return fa - fb;
      const sa = isSys(a.id) ? SYS.indexOf(a.id) : 99, sb = isSys(b.id) ? SYS.indexOf(b.id) : 99;
      if (sa !== sb && by === 'name') return sa - sb;
      let r = 0;
      if (by === 'date') r = (a.mtime || 0) - (b.mtime || 0);
      else if (by === 'size') r = sizeOf(a) - sizeOf(b);
      else if (by === 'type') r = (LABEL[a.type] || '').localeCompare(LABEL[b.type] || '', 'fr');
      if (!r) r = a.name.localeCompare(b.name, 'fr', { numeric: true });
      return r * (by === 'date' && !sort.dir ? -1 : dir);
    };
  };
  const kids = (pid, sort) => Object.values(N()).filter(n => n.parent === pid && !n.trash).sort(cmp(sort));
  const trashed = () => Object.values(N()).filter(n => n.trash).sort((a, b) => (b.tdate || 0) - (a.tdate || 0));
  const all = type => Object.values(N()).filter(n => (!type || n.type === type) && !n.trash && !inTrash(n.id));
  const inTrash = id => { let p = N()[id]; let g = 0; while (p && g++ < 64) { if (p.trash) return true; p = N()[p.parent]; } return false; };
  const path = id => { const p = []; let c = id, g = 0; while (c && N()[c] && g++ < 64) { p.unshift(N()[c]); c = N()[c].parent; } return p; };
  const descendants = id => { const out = []; for (const n of Object.values(N())) if (n.parent === id) out.push(n.id, ...descendants(n.id)); return out; };

  const uniq = (name, pid, self) => {
    const used = new Set(kids(pid).filter(n => n.id !== self).map(n => n.name.toLowerCase()));
    if (!used.has(name.toLowerCase())) return name;
    const m = name.match(/^(.*?)(\.[^.]+)?$/);
    let i = 2;
    while (used.has(`${m[1]} ${i}${m[2] || ''}`.toLowerCase())) i++;
    return `${m[1]} ${i}${m[2] || ''}`;
  };
  const clean = s => String(s || '').replace(/[\\/:*?"<>|]/g, '-').trim().slice(0, 120);

  function mk(type, pid, name, extra = {}) {
    if (!N()[pid]) pid = 'documents';
    const id = extra.id || nid();
    const nm = clean(name) || 'Sans titre';
    N()[id] = { ...extra, id, type, parent: pid, mtime: Date.now(), name: uniq(type === 'folder' ? nm : withExt(nm, type), pid) };
    changed('create', { id });
    return id;
  }
  function mv(id, pid) {
    const n = N()[id];
    if (!n || isSys(id) || !N()[pid] || N()[pid].type !== 'folder') return 'Déplacement impossible';
    let p = pid, g = 0;
    while (p && g++ < 64) { if (p === id) return 'Impossible de ranger un dossier dans lui-même'; p = N()[p]?.parent; }
    if (n.parent === pid && !n.trash) return '';
    n.parent = pid; n.trash = false; n.name = uniq(n.name, pid, id); n.mtime = Date.now();
    changed('move', { id });
    return '';
  }
  function del(id) {
    const n = N()[id];
    if (!n || isSys(id)) return false;
    n.trash = true; n.tdate = Date.now();
    changed('trash', { id });
    return true;
  }
  function undel(id) {
    const n = N()[id];
    if (!n) return;
    n.trash = false;
    if (!N()[n.parent] || inTrash(n.parent)) n.parent = 'documents';
    n.name = uniq(n.name, n.parent, id);
    changed('restore', { id });
  }
  /** Supprime définitivement ; renvoie les ids supprimés (pour effacer leurs contenus binaires). */
  function purge(id) {
    if (isSys(id) || !N()[id]) return [];
    const ids = [id, ...descendants(id)];
    ids.forEach(x => delete N()[x]);
    changed('purge', { ids });
    return ids;
  }
  function emptyTrash() { return trashed().flatMap(n => purge(n.id)); }
  function rename(id, name) {
    const n = N()[id];
    name = clean(name);
    if (!n || !name || isSys(id)) return;
    n.name = uniq(n.type === 'folder' || BINARY.includes(n.type) ? name : withExt(name, n.type), n.parent, id);
    n.mtime = Date.now(); n.autoName = false;
    changed('rename', { id });
  }
  /** Duplique un fichier (pas les dossiers). Renvoie {id, from} : le binaire éventuel est copié par l'appelant. */
  function dup(id, pid) {
    const n = N()[id];
    if (!n) return null;
    if (n.type === 'folder') {
      const nf = mk('folder', pid || n.parent, n.name + (pid ? '' : ' copie'));
      const pairs = [{ id: nf, from: id }];
      kids(id).forEach(k => pairs.push(...dupAll(k.id, nf)));
      return { id: nf, pairs };
    }
    const c = JSON.parse(JSON.stringify(n));
    delete c.id; delete c.trash; delete c.tdate;
    const m = n.name.match(/^(.*?)(\.[^.]+)?$/);
    const nm = pid && pid !== n.parent ? n.name : `${m[1]} copie${m[2] || ''}`;
    const nidv = mk(n.type, pid || n.parent, BINARY.includes(n.type) ? nm : nm, c);
    N()[nidv].name = uniq(nm, pid || n.parent, nidv);
    return { id: nidv, pairs: [{ id: nidv, from: id }] };
  }
  function dupAll(id, pid) { return dup(id, pid)?.pairs || []; }
  function touch(id, patch = {}) {
    const n = N()[id];
    if (!n) return;
    Object.assign(n, patch, { mtime: Date.now() });
    changed('edit', { id });
  }
  return { N, kids, trashed, all, path, descendants, inTrash, uniq, mk, mv, del, undel, purge, emptyTrash, rename, dup, touch, isSys, sizeOf, cmp };
}

/** Arborescence de départ (nouvel utilisateur). Les binaires d'exemple sont renvoyés à part. */
export function seedState(samples = {}) {
  const t0 = Date.now();
  let k = 0;
  const N = {};
  const add = (id, name, type, parent, x = {}) => { N[id] = { id, name, type, parent, mtime: t0 - (k++) * 3.6e6 * 5, ...x }; return id; };
  add('root', 'Accueil', 'folder', null);
  add('bureau', 'Bureau', 'folder', 'root');
  add('documents', 'Mes fichiers', 'folder', 'root');
  add('telechargements', 'Téléchargements', 'folder', 'root');
  STD.forEach(([id, name]) => add(id, name, 'folder', 'documents'));
  add(nid(), 'Idées CayuOS.odt', 'doc', 'bureau', { html: '<h1>Idées pour CayuOS</h1><p>Un bureau calme, qui tient dans la poche. Les fichiers ne quittent jamais le téléphone.</p><h2>À tester cette semaine</h2><ul><li>Souris Bluetooth avec AssistiveTouch</li><li>Raccourcis clavier qui n’entrent pas en conflit avec iOS</li><li>Recopie d’écran sur le moniteur du salon</li></ul><blockquote><p>Peu d’applications, mais bien faites.</p></blockquote>' });
  add(nid(), 'Liste de courses.ods', 'sheet', 'bureau', { cells: { A1: 'Article', B1: 'Quantité', C1: 'Prix unitaire', D1: 'Total', A2: 'Pain', B2: '2', C2: '1,40', D2: '=B2*C2', A3: 'Tomates', B3: '1', C3: '3,20', D3: '=B3*C3', A4: 'Café', B4: '1', C4: '6,90', D4: '=B4*C4', A5: 'Pommes', B5: '6', C5: '0,45', D5: '=B5*C5', A7: 'Total', D7: '=SOMME(D2:D5)' } });
  const v = add(nid(), 'Voyage Lisbonne', 'folder', 'documents');
  add(nid(), 'Notes de voyage.odt', 'doc', v, { html: '<h1>Lisbonne, mars</h1><p>Arrivée jeudi soir, quartier de l’Alfama. Prévoir de bonnes chaussures : ça monte.</p><h2>Envies</h2><ol><li>Tram 28 tôt le matin</li><li>Belém et ses pastéis</li><li>Coucher de soleil au Miradouro da Senhora do Monte</li></ol>' });
  add(nid(), 'Budget voyage.ods', 'sheet', v, { cells: { A1: 'Poste', B1: 'Montant', A2: 'Avion', B2: '186', A3: 'Logement', B3: '420', A4: 'Repas', B4: '240', A5: 'Transports', B5: '45', A7: 'Total', B7: '=SOMME(B2:B5)', A8: 'Par jour (5 j)', B8: '=B7/5' } });
  add(nid(), 'Budget décembre.ods', 'sheet', 'f-classeurs', { cells: { A1: 'Poste', B1: 'Prévu', C1: 'Réel', D1: 'Écart', A2: 'Loyer', B2: '850', C2: '850', D2: '=C2-B2', A3: 'Courses', B3: '320', C3: '298', D3: '=C3-B3', A4: 'Transport', B4: '75', C4: '75', D4: '=C4-B4', A5: 'Loisirs', B5: '120', C5: '164', D5: '=C5-B5', A6: 'Cadeaux', B6: '200', C6: '236', D6: '=C6-B6', A8: 'Total', B8: '=SOMME(B2:B6)', C8: '=SOMME(C2:C6)', D8: '=C8-B8', A9: 'Plus grosse dépense', C9: '=MAX(C2:C6)', A10: 'Moyenne par poste', C10: '=MOYENNE(C2:C6)' } });
  add(nid(), 'Lettre au propriétaire.odt', 'doc', 'f-textes', { html: '<p>Madame, Monsieur,</p><p>Je vous informe que le radiateur de la chambre ne chauffe plus depuis lundi. Pourriez-vous faire intervenir un chauffagiste dans les prochains jours ?</p><p>Je reste disponible en semaine après 18 h pour lui ouvrir.</p><p>Bien cordialement,</p>' });
  const pitch = add(nid(), 'Pitch CayuOS.odp', 'pres', 'f-presentations', { theme: 'lagon', slides: [{ layout: 'title', title: 'CayuOS', body: 'Un vrai poste de travail dans la poche' }, { title: 'Pour qui ?', body: 'Étudiants et nomades\nFamilles sans ordinateur\nDépannage à l’hôtel ou en coworking' }, { title: 'Nos fichiers restent ici', body: 'Aucun cloud\nSauvegarde .cayu\nFormats LibreOffice' }] });
  add(nid(), 'Idées de cadeaux.txt', 'note', 'f-notes', { text: 'Idées de cadeaux\n\n- Maman : un livre de cuisine portugaise\n- Léo : un casque audio\n- Pour moi : un adaptateur USB-C vers HDMI', autoName: true });
  add(nid(), 'Mots de passe Wi-Fi.txt', 'note', 'f-notes', { text: 'Wi-Fi\n\nCoworking : demander à l’accueil\nChez Julie : sur le frigo', autoName: true });
  const blobs = {};
  for (const [name, s] of Object.entries(samples)) { const id = add(nid(), name, 'img', 'f-images', { mime: s.mime, size: s.data.length }); blobs[id] = s; }
  const firstImg = Object.keys(blobs)[0];
  if (firstImg) N[pitch].slides[2].img = firstImg;
  return { state: { v: 3, N, cfg: {}, session: [] }, blobs };
}

/** Migration des données de la 0.1 (localStorage) vers la 0.2. Renvoie {state, blobs}. */
export function migrateV1(old) {
  const N = {};
  const blobs = {};
  N.root = { id: 'root', name: 'Mes fichiers', type: 'folder', parent: null, mtime: Date.now() };
  N.telechargements = { id: 'telechargements', name: 'Téléchargements', type: 'folder', parent: 'root', mtime: Date.now() };
  for (const n of Object.values(old.N || {})) {
    const c = { ...n };
    if (c.id === 'bureau' || c.id === 'documents') c.parent = 'root';
    if (c.id === 'images') { c.id = 'f-images'; c.parent = 'documents'; }
    if (c.parent === 'images') c.parent = 'f-images';
    if (c.type === 'doc') { c.html = c.content || ''; delete c.content; }
    if (c.type === 'img' && c.src) {
      const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(c.src);
      if (m) {
        const raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
        const bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) & 255;
        blobs[c.id] = { mime: m[1], data: bytes };
        c.mime = m[1]; c.size = bytes.length;
      }
      delete c.src;
    }
    if (c.type === 'file') { c.size = c.bytes || 0; delete c.bytes; }
    N[c.id] = c;
  }
  if (!N['f-images']) N['f-images'] = { id: 'f-images', name: 'Images', type: 'folder', parent: 'documents', mtime: Date.now() };
  N['f-musique'] = N['f-musique'] || { id: 'f-musique', name: 'Musique', type: 'folder', parent: 'documents', mtime: Date.now() };
  N['f-notes'] = N['f-notes'] || { id: 'f-notes', name: 'Notes', type: 'folder', parent: 'documents', mtime: Date.now() };
  const cfg = { ...(old.cfg || {}) };
  delete cfg.photo;
  if (cfg.wall === 'photo') cfg.wall = 'cayu';
  return migrateV2({ state: { v: 2, N, cfg, session: [] }, blobs });
}

/** Migration 0.2 → 0.3 : « Accueil » et « Mes fichiers », dossiers par type. Les fichiers ne bougent pas. */
export function migrateV2(r) {
  const st = r.state;
  if ((st.v || 2) >= 3) return r;
  const N = st.N;
  if (N.root && N.root.name === 'Mes fichiers') N.root.name = 'Accueil';
  if (N.documents && N.documents.name === 'Documents') N.documents.name = 'Mes fichiers';
  const taken = new Set(Object.values(N).filter(n => n.parent === 'documents').map(n => n.name.toLowerCase()));
  STD.forEach(([id, name]) => {
    if (N[id]) return;
    let nm = name, i = 2;
    while (taken.has(nm.toLowerCase())) nm = `${name} ${i++}`;
    N[id] = { id, name: nm, type: 'folder', parent: 'documents', mtime: Date.now() };
  });
  st.v = 3;
  return r;
}
