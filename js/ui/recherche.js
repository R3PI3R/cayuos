// CayuOS · recherche partout (0.5) : fichiers et dossiers, contenu des notes et des textes, applis, réglages.
// Utilisée par la branche Recherche du dock en étoile (bureau) et par le champ de l'accueil (portrait).

import { D } from './data.js';
import { esc, APPS, ficon, fdate, pathLabel } from './common.js';
import { appIcon, cayu } from './look.js';

/** Minuscules sans accents, pour comparer « idees » et « Idées ». */
export const plat = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const texte = html => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/** Réglages trouvables, avec des mots-clés. */
export const REGLAGES = [
  ['wall', 'Fond d’écran', 'fond ecran photo sauge image'],
  ['display', 'Affichage', 'taille interface zoom marges ecran television'],
  ['dock', 'Dock', 'dock epingler applis ordre'],
  ['save', 'Sauvegarde du bureau', 'sauvegarde cayu restaurer telecharger'],
  ['folders', 'Dossiers par défaut', 'dossiers defaut enregistrer'],
  ['cursor', 'Curseur Cayu', 'curseur souris assistivetouch pointeur'],
  ['licences', 'Licences open source', 'licences polices pdf'],
  ['about', 'À propos de CayuOS', 'a propos version'],
];
const GROUPES = [['applis', 'Applis'], ['documents', 'Documents'], ['notes', 'Notes'], ['reglages', 'Réglages']];

/** Cherche q. Renvoie au plus `max` résultats, groupés : [{ groupe, titre, items:[{ kind, id, nom, sous, icone }] }]. */
export function chercher(q, { max = 8, sans = [] } = {}) {
  const m = plat(q).trim();
  if (!m) return [];
  const R = { applis: [], documents: [], notes: [], reglages: [] };
  if (!sans.includes('applis')) for (const k of Object.keys(APPS)) {
    const A = APPS[k];
    if (A.hide || !plat(A.t).includes(m)) continue;
    R.applis.push({ kind: 'app', id: k, nom: A.t, sous: 'Application', icone: appIcon(k, 28), rang: plat(A.t).startsWith(m) ? 0 : 1 });
  }
  for (const n of Object.values(D.state.N)) {
    if (!n || !n.parent || n.id === 'root' || n.parent === 'brouillons' || D.fs.inTrash(n.id)) continue;
    const nomOk = plat(n.name).includes(m);
    const corps = n.type === 'note' ? n.text : n.type === 'doc' ? texte(n.html) : '';
    const corpsOk = !nomOk && corps && plat(corps).includes(m);
    if (!nomOk && !corpsOk) continue;
    const g = n.parent === 'notes-app' ? 'notes' : 'documents';
    if (sans.includes(g)) continue;
    R[g].push({ kind: 'node', id: n.id, nom: n.name, sous: `${pathLabel(n.parent)} · ${fdate(n.mtime)}`, icone: ficon(n, 28), rang: nomOk ? (plat(n.name).startsWith(m) ? 0 : 1) : 2, t: n.mtime || 0 });
  }
  if (!sans.includes('reglages')) for (const [sec, t, mots] of REGLAGES) {
    if (!plat(t).includes(m) && !mots.includes(m)) continue;
    R.reglages.push({ kind: 'reglage', id: sec, nom: t, sous: 'Paramètres', icone: appIcon('settings', 28), rang: 1 });
  }
  for (const k in R) R[k].sort((a, b) => a.rang - b.rang || (b.t || 0) - (a.t || 0) || a.nom.localeCompare(b.nom, 'fr'));
  // au plus `max` résultats en tout, en gardant l'ordre des groupes
  const out = []; let reste = max;
  for (const [g, titre] of GROUPES) {
    if (!reste || !R[g].length) continue;
    const items = R[g].slice(0, reste); reste -= items.length;
    out.push({ groupe: g, titre, items });
  }
  return out;
}

/** Petite croix au bout d'un champ de recherche : visible dès qu'on tape, efface tout (0.6). */
export function champEffacable(input, apres) {
  const x = input.parentElement.querySelector('.champ-eff');
  const maj = () => { x.hidden = !input.value; };
  input.addEventListener('input', maj);
  x.addEventListener('pointerdown', e => e.preventDefault()); // garde le clavier ouvert
  x.addEventListener('click', e => { e.stopPropagation(); input.value = ''; maj(); apres && apres(); input.focus(); });
  maj();
  return maj;
}

/** HTML des résultats. Le premier est surligné (classe .on). */
export function resultatsHTML(q, groupes) {
  if (!plat(q).trim()) return '';
  if (!groupes.length) return `<div class="r-vide">${cayu(28, { yeux: 'endormi' })}<span>Rien trouvé pour « ${esc(q.trim())} »</span></div>`;
  let i = 0;
  return groupes.map(G => `<div class="r-groupe" role="group" aria-label="${G.titre}"><h6>${G.titre}</h6>${G.items.map(r => `<button class="r-item${i++ === 0 ? ' on' : ''}" role="option" data-kind="${r.kind}" data-id="${esc(r.id)}"><span class="r-ic">${r.icone}</span><span class="r-tx"><b>${esc(r.nom)}</b><small>${esc(r.sous)}</small></span></button>`).join('')}</div>`).join('');
}
