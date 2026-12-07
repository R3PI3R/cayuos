// CayuOS · interface · Paramètres, guide de démarrage, test du curseur Cayu

import { D, VERSION, save, backupFile, restoreFrom, resetAll, shareFile, estimate } from './data.js';
import { $, $$, esc, ic, X, APPS, appIc, toast, confirmDlg, wallScene, applyTheme, fsize, pickFolder, pathLabel, defaultFolder, KIND_LABEL } from './common.js';
import { RENDER } from './apps.js';

APPS.cursor = { t: "Test du curseur Cayu", c: "#ff7a59", w: 760, h: 470, one: 1, hide: 1 };
const EXTRA = ['calc', 'photos', 'pdf', 'audio', 'video', 'settings'];

export async function downloadBackup() {
  toast('Préparation de la sauvegarde…');
  X.flushAll?.();
  await save(true);
  const f = await backupFile();
  const r = await shareFile(f);
  if (r === 'shared' || r === 'download') { D.state.cfg.lastBackup = Date.now(); save(); toast(`Sauvegarde prête : ${f.name} (${fsize(f.size)}).`); }
  else if (r === 'fail') toast('Le téléchargement est bloqué dans cet aperçu. Il fonctionne dans l’app installée.');
  return r;
}

RENDER.settings = (w, b) => {
  const WALLS = [['cayu', 'Caillou'], ['aube', 'Aube'], ['lagon', 'Lagon'], ['nuit', 'Nuit']];
  let armed = false;
  const seg = (key, opts) => `<div class="seg" data-seg="${key}">${opts.map(([k, l]) => `<button data-v="${k}" class="${D.state.cfg[key] === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const render = async () => {
    const c = D.state.cfg, last = c.lastBackup;
    const est = await estimate();
    b.innerHTML = `<div class="set">
    <section data-sec="wall"><h3>Fond d’écran</h3><p>Choisissez une ambiance ou une de vos photos.</p><div class="walls">${WALLS.map(([k, l]) => `<button class="wsw wall ${k}${c.wall === k ? ' on' : ''}" data-wall="${k}" aria-label="${l}">${wallScene(k)}<span>${l}</span></button>`).join('')}<label class="wsw${c.wall === 'photo' ? ' on' : ''}" style="display:grid;place-items:center;background:var(--side);cursor:pointer;color:var(--ink)">${ic('photos', 22)}<span style="color:var(--ink);text-shadow:none">Votre photo</span><input type="file" accept="image/*" hidden data-photo></label></div></section>
    <section><h3>Apparence</h3><p>Mode clair, sombre, ou selon le réglage du téléphone.</p>${seg('theme', [['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']])}<label class="chk"><input type="checkbox" data-calm ${c.calm ? 'checked' : ''}>Réduire les animations</label></section>
    <section data-sec="display"><h3>Affichage</h3><p>Réglés automatiquement selon l’écran utilisé. Ajustez si l’interface paraît trop grande ou trop petite, ou si les bords sont coupés (télévision).</p><h5>Taille de l’interface</h5><select class="selbox" data-sel="scale" aria-label="Taille de l’interface"><option value="auto">Automatique (${Math.round((X.autoScale ? X.autoScale() : 1) * 100)} %)</option>${[70, 75, 80, 85, 90, 95, 100, 105, 110, 115].map((p, i) => `<option value="${i + 1}" ${String(c.scale) === String(i + 1) ? 'selected' : ''}>Taille ${i + 1} · ${p} %</option>`).join('')}</select><h5>Taille du dock</h5><select class="selbox" data-sel="dockSize" aria-label="Taille du dock"><option value="auto">Automatique</option>${['Très petit', 'Petit', 'Moyen', 'Grand', 'Très grand'].map((l, i) => `<option value="${i + 1}" ${String(c.dockSize) === String(i + 1) ? 'selected' : ''}>${l}</option>`).join('')}</select><h5>Marges de l’écran</h5>${seg('margin', [['auto', 'Automatiques'], ['m', 'Moyennes'], ['l', 'Grandes']])}</section>
    <section><h3>Dock</h3><p>Fichiers, Notes, Textes, Classeurs, Présentations et Navigateur y sont toujours. Ajoutez d’autres applications :</p>${EXTRA.map(k => `<label class="chk"><input type="checkbox" data-dock="${k}" ${c.dock.includes(k) ? 'checked' : ''}>${APPS[k].t}</label>`).join('')}</section>
    <section data-sec="save"><h3>Sauvegarde du bureau</h3><p>Vos fichiers sont supprimés si l’application l’est. Gardez une sauvegarde à jour, idéalement chaque semaine. Dernière sauvegarde : <b>${last ? esc(new Date(last).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })) : 'jamais'}</b>.</p><div class="row"><button class="btnp" data-backup>${ic('download', 16)} Télécharger la sauvegarde (.cayu)</button><label class="tbtn" style="height:36px">Restaurer depuis un fichier .cayu<input type="file" hidden data-restore></label></div><p style="margin-top:10px">Le fichier .cayu contient tous vos dossiers, documents et réglages. Renommé en .zip, il s’ouvre sur n’importe quel ordinateur.</p><p>Espace utilisé : ${est.quota ? `${esc(fsize(est.used))} sur ${esc(fsize(est.quota))} disponibles` : 'information non fournie par le navigateur'}.${D.persistent ? '' : ' Attention : stockage temporaire dans ce navigateur, vos fichiers ne seront pas conservés.'}</p></section>
    <section data-sec="folders"><h3>Dossiers par défaut</h3><p>Un fichier créé depuis une application (dock, écran de départ) est enregistré dans ce dossier. Créé depuis un dossier, il reste dans ce dossier.</p><table class="lic"><tbody>${Object.keys(KIND_LABEL).map(t => { const f = defaultFolder(t); return `<tr><td>${KIND_LABEL[t]}</td><td><span style="color:${f ? 'var(--mute)' : '#d9534f'}">${f ? esc(pathLabel(f)) : 'dossier supprimé : CayuOS demandera'}</span> <button class="tbtn" data-folder="${t}">Changer…</button></td></tr>`; }).join('')}</tbody></table></section>
    <section data-sec="cursor"><h3>Curseur Cayu</h3><p>Quand une souris est utilisée, CayuOS affiche son propre curseur. Au doigt, il disparaît. Sur iPhone, le rond gris d’AssistiveTouch reste visible en plus : vous pouvez réduire sa taille dans les réglages d’AssistiveTouch.</p><label class="chk"><input type="checkbox" data-cur ${c.cursor !== false ? 'checked' : ''}>Afficher le curseur Cayu</label><button class="tbtn" style="height:36px;margin-top:6px" data-cursor>${ic('cursor', 16)} Tester la souris</button></section>
    <section><h3>Réinitialiser</h3><p>Efface tous les fichiers et réglages, puis remet les exemples. Pensez à télécharger une sauvegarde avant.</p><button class="btnd${armed ? ' arm' : ''}" data-reset>${armed ? 'Confirmer : tout effacer' : 'Réinitialiser le bureau'}</button></section>
    <section data-sec="licences"><h3>Licences open source</h3><p>CayuOS s’appuie sur des éléments libres. Merci à leurs auteurs.</p><table class="lic"><tbody><tr><td>Police Inter (Rasmus Andersson)</td><td>SIL Open Font License 1.1</td></tr><tr><td>Police Nunito (Vernon Adams)</td><td>SIL Open Font License 1.1</td></tr><tr><td>Police Source Serif 4 (Adobe)</td><td>SIL Open Font License 1.1</td></tr><tr><td>Formats OpenDocument .odt, .ods, .odp (OASIS, ISO/IEC 26300)</td><td>Norme ouverte</td></tr><tr><td>pdf.js 6.2 (Mozilla) : visionneuse PDF</td><td>Apache 2.0</td></tr><tr><td>Polices Foxit et Liberation fournies avec pdf.js</td><td>BSD · SIL Open Font License 1.1</td></tr></tbody></table></section>
    <section data-sec="about" style="border:0"><div class="row" style="gap:14px"><svg width="72" height="60" viewBox="0 0 120 100" aria-hidden="true"><use href="#cayu"/></svg><div><h3>CayuOS ${VERSION}</h3><p style="margin:0">Un bureau léger dans votre téléphone. Aucune donnée collectée, aucun cloud : tout reste sur cet appareil.</p></div></div></section></div>`;
    if (w.opt.sec) { const s = $(`[data-sec="${w.opt.sec}"]`, b); w.opt.sec = null; if (s) setTimeout(() => s.scrollIntoView({ behavior: 'smooth' }), 60); }
  };
  w.onopen = o => { w.opt.sec = o.sec; render(); };
  w.refresh = () => {};
  render();
  b.addEventListener('click', async e => {
    const t = e.target;
    const wl = t.closest('[data-wall]');
    if (wl) { D.state.cfg.wall = wl.dataset.wall; save(); X.applyWall?.(); return render(); }
    const sg = t.closest('[data-seg] [data-v]');
    if (sg) { const key = sg.parentElement.dataset.seg; D.state.cfg[key] = sg.dataset.v; save(); applyTheme(); X.applyDisplay?.(); return render(); }
    if (t.closest('[data-backup]')) return downloadBackup().then(render);
    if (t.closest('[data-cursor]')) return X.openApp?.('cursor');
    const fb = t.closest('[data-folder]');
    if (fb) { const ty = fb.dataset.folder; return pickFolder(`Dossier par défaut des ${KIND_LABEL[ty].toLowerCase()}`, [], pid => { D.state.cfg.folders[ty] = pid; save(); render(); toast(`Les ${KIND_LABEL[ty].toLowerCase()} seront enregistrés dans ${pathLabel(pid)}.`); }, 'Choisir ce dossier'); }
    if (t.closest('[data-reset]')) {
      if (!armed) { armed = true; render(); setTimeout(() => { if (armed) { armed = false; render(); } }, 5000); return; }
      armed = false;
      await resetAll();
      toast('Bureau réinitialisé.');
    }
  });
  b.addEventListener('change', async e => {
    const t = e.target;
    if (t.matches('[data-calm]')) { D.state.cfg.calm = t.checked; save(); applyTheme(); }
    if (t.matches('[data-cur]')) { D.state.cfg.cursor = t.checked; save(); }
    if (t.matches('[data-sel]')) { D.state.cfg[t.dataset.sel] = t.value === 'auto' ? 'auto' : +t.value; save(); X.applyDisplay?.(); }
    if (t.matches('[data-dock]')) { const k = t.dataset.dock; D.state.cfg.dock = t.checked ? [...D.state.cfg.dock, k] : D.state.cfg.dock.filter(x => x !== k); save(); X.renderDock?.(); }
    if (t.matches('[data-photo]') && t.files[0]) { await X.setWallPhoto?.(t.files[0]); render(); }
    if (t.matches('[data-restore]') && t.files[0]) {
      const f = t.files[0];
      t.value = '';
      confirmDlg('Restaurer cette sauvegarde ?', `Le bureau actuel sera remplacé par le contenu de « ${f.name} ».`, 'Restaurer', async () => {
        try { await restoreFrom(f); toast('Bureau restauré.'); } catch (err) { toast(err.message || 'Cette sauvegarde n’est pas lisible.'); }
      });
    }
  });
};

RENDER.guide = (w, b) => {
  b.innerHTML = `<div class="gd"><svg width="78" height="65" viewBox="0 0 120 100" aria-hidden="true"><use href="#cayu"/></svg><h2>Bienvenue sur CayuOS</h2><p style="color:var(--mute);margin:0">Trois branchements, et votre téléphone devient un petit ordinateur.</p>
  <ol><li><b>1</b><div><strong>Clavier</strong><p>Réglages › Bluetooth : appairez votre clavier. Il fonctionne tout de suite.</p></div></li>
  <li><b>2</b><div><strong>Souris</strong><p>Sur iPhone, la souris passe par Réglages › Accessibilité › Toucher › AssistiveTouch, rubrique des appareils de pointage.</p></div></li>
  <li><b>3</b><div><strong>Écran externe</strong><p>Branchez un adaptateur USB-C ou Lightning vers HDMI, ou utilisez la recopie AirPlay. Tournez le téléphone en paysage.</p></div></li></ol>
  <h3 style="font:700 17px Nunito,sans-serif;margin:8px 0 2px" data-keys>Raccourcis clavier</h3><table class="keys"><tbody>
  <tr><td>Fenêtre suivante</td><td><kbd>Alt</kbd> + <kbd>\`</kbd></td></tr><tr><td>Fermer la fenêtre</td><td><kbd>Alt</kbd> + <kbd>W</kbd></td></tr><tr><td>Réduire / agrandir</td><td><kbd>Alt</kbd> + <kbd>M</kbd> / <kbd>F</kbd></td></tr><tr><td>Nouvelle note</td><td><kbd>Alt</kbd> + <kbd>N</kbd></td></tr><tr><td>Applications</td><td><kbd>Alt</kbd> + <kbd>Espace</kbd></td></tr><tr><td>Sauvegarder</td><td><kbd>⌘</kbd> + <kbd>S</kbd></td></tr><tr><td>Couper, copier, coller (texte et fichiers)</td><td><kbd>⌘</kbd> + <kbd>X</kbd> <kbd>C</kbd> <kbd>V</kbd></td></tr><tr><td>Tout sélectionner</td><td><kbd>⌘</kbd> + <kbd>A</kbd></td></tr><tr><td>Aperçu d’un fichier</td><td><kbd>Espace</kbd></td></tr>
  </tbody></table><h3 style="font:700 17px Nunito,sans-serif;margin:8px 0 2px">Au doigt</h3><table class="keys"><tbody><tr><td>Clic droit (menu)</td><td>Appui long sans bouger</td></tr><tr><td>Déplacer un fichier</td><td>Appui puis glisser</td></tr><tr><td>Ouvrir sur le bureau</td><td>Double tap</td></tr><tr><td>Sélectionner plusieurs fichiers</td><td>Glisser dans le vide</td></tr><tr><td>Faire défiler une liste</td><td>Deux doigts</td></tr>
  </tbody></table><p style="color:var(--mute);font-size:13px">⌘ + Tab et ⌘ + Espace restent réservés à iOS : CayuOS utilise Alt à la place. Sur un clavier Windows, Ctrl remplace ⌘.</p><button class="btnp" data-go>C’est parti</button></div>`;
  $('[data-go]', b).onclick = () => { D.state.cfg.guided = true; save(); w.close(); };
  w.onopen = o => { if (o.keys) setTimeout(() => $('[data-keys]', b).scrollIntoView({ behavior: 'smooth' }), 60); };
  w.onopen(w.opt);
};

RENDER.cursor = (w, b) => {
  const st = { type: '—', moves: 0, hover: 0, clicks: 0, right: 0, wheel: 0, touch: 0, log: [] };
  const mq = q => matchMedia(q).matches ? 'oui' : 'non';
  b.innerHTML = `<div class="ct"><div class="pad" tabindex="0"><div><b>Zone de test</b><br>Bougez la souris ici sans cliquer, puis faites un clic, un clic droit et tournez la molette.</div><span class="dotm" hidden></span><svg class="ccur" viewBox="0 0 26 30" hidden aria-hidden="true"><path d="M3 2l19 12-8.5 2 4.6 9-3.6 1.8-4.6-9L3 24z" fill="#fff" stroke="#22272b" stroke-width="2" stroke-linejoin="round"/><circle cx="9.5" cy="12" r="1.6" fill="#22272b"/><circle cx="13" cy="13.6" r="1.6" fill="#22272b"/></svg></div><aside><h4>Ce que reçoit l’application</h4><dl></dl><div class="verdict"></div><h4 style="margin-top:12px">Derniers évènements</h4><ol class="lg" style="margin:0;padding-left:18px;color:var(--mute)"></ol></aside></div>`;
  const pad = $('.pad', b), dot = $('.dotm', b), cur = $('.ccur', b);
  const draw = () => {
    $('dl', b).innerHTML = [['Dernier type de pointeur', st.type], ['Mouvements sans clic (survol)', st.hover], ['Mouvements en appuyant', st.moves], ['Clics', st.clicks], ['Clics droits', st.right], ['Molette', st.wheel], ['Toucher au doigt', st.touch], ['Pointeur précis annoncé', mq('(any-pointer: fine)')], ['Survol annoncé', mq('(any-hover: hover)')]].map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    let v;
    if (st.hover > 15) v = '✓ La souris transmet ses mouvements : un curseur CayuOS pourra la suivre sur cet appareil.';
    else if (st.clicks + st.touch > 2 && st.hover === 0) v = 'Seuls les appuis arrivent, pas les mouvements : sur cet appareil, un curseur CayuOS ne pourra pas suivre la souris dans la PWA. À réévaluer en app native.';
    else v = 'Bougez la souris dans la zone sans cliquer, puis cliquez. Le verdict s’affiche ici.';
    $('.verdict', b).textContent = v;
    $('.lg', b).innerHTML = st.log.slice(-6).reverse().map(l => `<li>${esc(l)}</li>`).join('');
  };
  const log = s => { st.log.push(s); if (st.log.length > 30) st.log.shift(); };
  let lastLog = 0;
  pad.addEventListener('pointermove', e => {
    st.type = e.pointerType;
    if (e.buttons) st.moves++; else st.hover++;
    const r = pad.getBoundingClientRect(), z = X.z ? X.z() : 1;
    const x = (e.clientX - r.left) / z, y = (e.clientY - r.top) / z;
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') { cur.removeAttribute('hidden'); dot.hidden = true; cur.style.position = 'absolute'; cur.style.left = x + 'px'; cur.style.top = y + 'px'; }
    else { dot.hidden = false; cur.setAttribute('hidden', ''); dot.style.left = x + 'px'; dot.style.top = y + 'px'; }
    if (Date.now() - lastLog > 400) { log(`${e.buttons ? 'glissé' : 'survol'} (${e.pointerType})`); lastLog = Date.now(); }
    draw();
  });
  pad.addEventListener('pointerdown', e => { st.type = e.pointerType; if (e.pointerType === 'touch') st.touch++; if (e.button === 2) st.right++; else st.clicks++; log(`appui bouton ${e.button} (${e.pointerType})`); draw(); });
  pad.addEventListener('contextmenu', e => { e.preventDefault(); log('menu contextuel demandé'); draw(); });
  pad.addEventListener('wheel', e => { e.preventDefault(); st.wheel++; log('molette'); draw(); }, { passive: false });
  pad.addEventListener('pointerleave', () => cur.setAttribute('hidden', ''));
  draw();
};
