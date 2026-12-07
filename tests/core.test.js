// CayuOS · tests du moteur. Ouvrir tests/index.html dans un navigateur (servi en http).
import { zip, unzip, crc32, text } from '../js/core/zip.js';
import { ev, fmt, shiftFormula, toOpenFormula, fromOpenFormula } from '../js/core/formulas.js';
import { writeOdt, readOdt, writeOds, readOds, writeOdp, readOdp, imgSize, THEMES } from '../js/core/odf.js';
import { createFS, seedState, migrateV1, migrateV2, typeFor, DEFAULT_FOLDERS } from '../js/core/fs.js';
import { buildCayu, readCayu, parseCsv, importFile } from '../js/core/convert.js';

const results = [];
const ok = (name, cond, info = '') => results.push({ name, pass: !!cond, info: cond ? '' : String(info) });
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

export async function run() {
  // zip
  eq('crc32 de référence', crc32(new TextEncoder().encode('123456789')).toString(16), 'cbf43926');
  const z = zip([{ name: 'a.txt', data: 'Bonjour é' }, { name: 'dossier/b.bin', data: new Uint8Array([1, 2, 3]) }]);
  const u = await unzip(z);
  eq('zip aller-retour (texte)', text(u.get('a.txt')), 'Bonjour é');
  eq('zip aller-retour (binaire)', [...u.get('dossier/b.bin')], [1, 2, 3]);

  // formules
  const C = { A1: '10', A2: '2,5', A3: '=A1*A2', A4: '=SOMME(A1:A3)', A5: '=MOYENNE(A1;A2)', A6: '=A1/0', A7: '=A7+1', A8: '=MAX(A1:A3)-MIN(A1:A3)', A9: '=NB(A1:A8)', B1: 'texte', B2: '=B1*2' };
  eq('multiplication', ev(C, 'A3'), 25);
  eq('SOMME', ev(C, 'A4'), 37.5);
  eq('MOYENNE', ev(C, 'A5'), 6.25);
  eq('division par zéro', ev(C, 'A6'), '#DIV/0');
  eq('référence circulaire', ev(C, 'A7'), '#REF');
  eq('MAX - MIN', ev(C, 'A8'), 22.5);
  eq('texte compté comme 0', ev(C, 'B2'), 0);
  eq('format français', fmt(1234.5), (1234.5).toLocaleString('fr-FR'));
  eq('décalage de formule', shiftFormula('=SOMME(A1:A3)*B2', 1, 2), '=SOMME(B3:B5)*C4');
  eq('vers OpenFormula', toOpenFormula('=SOMME(B2:B6)*C1'), 'of:=SUM([.B2:.B6])*[.C1]');
  eq('depuis OpenFormula', fromOpenFormula('of:=SUM([.B2:.B6])*[.C1]'), '=SOMME(B2:B6)*C1');
  eq('depuis OpenFormula (feuille nommée, $)', fromOpenFormula('of:=AVERAGE([Feuille1.$B$2:.$B$6])'), '=MOYENNE(B2:B6)');

  // .odt
  const html = '<h1>Titre</h1><p>Un <b>gras</b>, un <i>italique</i> et <u>souligné</u>.</p><p style="text-align:center">Centré</p><ul><li>Un</li><li>Deux</li></ul><ol><li>Premier</li></ol><blockquote><p>Citation</p></blockquote><h2>Sous-titre</h2><p>Ligne<br>suivante &amp; fin</p>';
  const odt = writeOdt(html, 'Test');
  const odtFiles = await unzip(odt);
  eq('odt : mimetype en premier', [...odtFiles.keys()][0], 'mimetype');
  const back = await readOdt(odt);
  ok('odt : titre conservé', back.includes('<h1>Titre</h1>'), back);
  ok('odt : gras conservé', back.includes('<b>gras</b>'), back);
  ok('odt : italique conservé', back.includes('<i>italique</i>'), back);
  ok('odt : souligné conservé', back.includes('<u>souligné</u>'), back);
  ok('odt : centrage conservé', back.includes('text-align:center'), back);
  ok('odt : liste à puces', back.includes('<ul><li>Un</li><li>Deux</li></ul>'), back);
  ok('odt : liste numérotée', back.includes('<ol><li>Premier</li></ol>'), back);
  ok('odt : citation', back.includes('<blockquote>'), back);
  ok('odt : retour à la ligne et &', back.includes('Ligne<br>suivante &amp; fin'), back);

  // .ods
  const cells = { A1: 'Poste', B1: 'Montant', A2: 'Loyer', B2: '850', A3: 'Courses', B3: '298,5', A4: 'Total', B4: '=SOMME(B2:B3)', C1: '<&>' };
  const ods = writeOds(cells);
  const cells2 = await readOds(ods);
  eq('ods : aller-retour', cells2, { A1: 'Poste', B1: 'Montant', C1: '<&>', A2: 'Loyer', B2: '850', A3: 'Courses', B3: '298,5', A4: 'Total', B4: '=SOMME(B2:B3)' });
  eq('ods : formule recalculée', ev(cells2, 'B4'), 1148.5);

  // .odp
  const slides = [{ title: 'CayuOS', body: 'Ligne 1\nLigne 2' }, { title: 'Deux', body: '' }];
  eq('odp : aller-retour', await readOdp(writeOdp(slides)), slides);
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8DwHxkzIAMAvJ8L9ZsaUz8AAAAASUVORK5CYII='), c => c.charCodeAt(0));
  eq('taille d’une image PNG', imgSize(png, 'image/png'), [2, 1]);
  const odpImg = writeOdp([{ layout: 'title', title: 'Titre', body: 'Sous-titre' }, { title: 'Avec image', body: 'Point', img: 'i1' }], { theme: 'nuit', images: { i1: { bytes: png, mime: 'image/png' } } });
  const odpFiles = await unzip(odpImg);
  ok('odp : image incluse', odpFiles.has('Pictures/image1.png'));
  ok('odp : image déclarée', text(odpFiles.get('META-INF/manifest.xml')).includes('Pictures/image1.png'));
  ok('odp : couleur du thème', text(odpFiles.get('styles.xml')).includes(THEMES.nuit.bg));
  const backOdp = await readOdp(odpImg);
  eq('odp : diapositive de titre', [backOdp[0].layout, backOdp[0].title, backOdp[0].body], ['title', 'Titre', 'Sous-titre']);
  eq('odp : image relue', [...backOdp[1]._img.bytes], [...png]);

  // arborescence
  const seed = seedState({ 'a.svg': { mime: 'image/svg+xml', data: new Uint8Array([60]) } });
  const fs = createFS(seed.state);
  const f = fs.mk('folder', 'documents', 'Projets');
  const d = fs.mk('doc', f, 'Plan', { html: '<p>x</p>' });
  eq('extension ajoutée', seed.state.N[d].name, 'Plan.odt');
  eq('nom unique', seed.state.N[fs.mk('doc', f, 'Plan.odt')].name, 'Plan 2.odt');
  ok('pas de dossier dans lui-même', fs.mv(f, f) !== '');
  ok('dossier système protégé', fs.del('documents') === false);
  fs.del(f);
  ok('corbeille', fs.trashed().some(n => n.id === f) && fs.inTrash(d));
  fs.undel(f);
  ok('restauration', !fs.inTrash(d));
  const purged = fs.purge(f);
  ok('suppression définitive avec contenu', purged.includes(d) && !seed.state.N[d]);
  eq('types', ['a.odt', 'b.ods', 'c.odp', 'd.txt', 'e.csv', 'f.pdf', 'g.mp3', 'h.mp4', 'i.jpg', 'j.zip'].map(n => typeFor(n)), ['doc', 'sheet', 'pres', 'note', 'sheet', 'pdf', 'audio', 'video', 'img', 'file']);

  // CSV
  eq('CSV point-virgule et guillemets', parseCsv('Nom;Prix\n"Pain; complet";1,40'), { A1: 'Nom', B1: 'Prix', A2: 'Pain; complet', B2: '1,40' });

  // import
  const imp = await importFile(new File([ods], 'Budget.ods'));
  eq('import .ods', imp.fields.cells.B4, '=SOMME(B2:B3)');
  const imp2 = await importFile(new File(['abc'], 'Rapport.docx'));
  eq('format inconnu gardé tel quel', imp2.type, 'file');

  // organisation 0.3
  const fresh = seedState({});
  eq('accueil et mes fichiers', [fresh.state.N.root.name, fresh.state.N.documents.name], ['Accueil', 'Mes fichiers']);
  ok('dossiers par type', Object.values(DEFAULT_FOLDERS).every(id => fresh.state.N[id] && fresh.state.N[id].parent === 'documents'));
  const v2 = { state: { v: 2, N: { root: { id: 'root', name: 'Mes fichiers', type: 'folder', parent: null }, bureau: { id: 'bureau', name: 'Bureau', type: 'folder', parent: 'root' }, documents: { id: 'documents', name: 'Documents', type: 'folder', parent: 'root' }, telechargements: { id: 'telechargements', name: 'Téléchargements', type: 'folder', parent: 'root' }, u: { id: 'u', name: 'Textes', type: 'folder', parent: 'documents' }, d: { id: 'd', name: 'Lettre.odt', type: 'doc', parent: 'documents', html: '' } }, cfg: {} } };
  const m3 = migrateV2(v2).state;
  eq('migration 0.3 : noms', [m3.N.root.name, m3.N.documents.name, m3.v], ['Accueil', 'Mes fichiers', 3]);
  eq('migration 0.3 : dossier existant gardé, nouveau renommé', [m3.N.u.name, m3.N['f-textes'].name], ['Textes', 'Textes 2']);
  eq('migration 0.3 : fichiers non déplacés', m3.N.d.parent, 'documents');

  // migration 0.1
  const old = { N: { bureau: { id: 'bureau', name: 'Bureau', type: 'folder', parent: null }, documents: { id: 'documents', name: 'Documents', type: 'folder', parent: null }, images: { id: 'images', name: 'Images', type: 'folder', parent: null }, x: { id: 'x', name: 'Lettre.odt', type: 'doc', parent: 'documents', content: '<p>Hello</p>' }, y: { id: 'y', name: 'P.svg', type: 'img', parent: 'images', src: 'data:image/svg+xml,%3Csvg%2F%3E' } }, cfg: { wall: 'aube' } };
  const mg = migrateV1(old);
  eq('migration : contenu du document', mg.state.N.x.html, '<p>Hello</p>');
  eq('migration : Images dans Mes fichiers', mg.state.N['f-images'].parent, 'documents');
  eq('migration 0.1 : arrive en 0.3', [mg.state.v, mg.state.N.documents.name], [3, 'Mes fichiers']);
  eq('migration : image convertie', new TextDecoder().decode(mg.blobs.y.data), '<svg/>');
  eq('migration : réglages gardés', mg.state.cfg.wall, 'aube');

  // .cayu
  const blobs = { ...seed.blobs };
  const st = seed.state;
  const cay = await buildCayu(st, async id => (blobs[id] ? new Blob([blobs[id].data]) : null));
  const files = await unzip(cay);
  ok('.cayu : contient cayu.json', files.has('cayu.json'));
  ok('.cayu : chemins lisibles', [...files.keys()].some(k => k === 'Accueil/Mes fichiers/Classeurs/Budget décembre.ods'), [...files.keys()].join(' | '));
  const restored = await readCayu(cay);
  eq('.cayu : même nombre d’éléments', Object.keys(restored.state.N).length, Object.keys(st.N).length);
  const bid = Object.keys(seed.blobs)[0];
  eq('.cayu : image restaurée', [...restored.blobs[bid].data], [...seed.blobs[bid].data]);
  const bud = Object.values(st.N).find(n => n.name === 'Budget décembre.ods');
  eq('.cayu : classeur restauré', restored.state.N[bud.id].cells.C10, '=MOYENNE(C2:C6)');
  const pr = Object.values(st.N).find(n => n.type === 'pres');
  eq('.cayu : diapositives et liens vers les images', restored.state.N[pr.id].slides, pr.slides);
  eq('.cayu : version de l’organisation', restored.state.v, 3);
  let refused = false;
  try { await readCayu(zip([{ name: 'x.txt', data: 'x' }])); } catch (e) { refused = true; }
  ok('.cayu : fichier étranger refusé', refused);

  return { results, samples: { odt, ods: writeOds(st.N[bud.id].cells), odp: odpImg, cayu: cay } };
}
