// CayuOS · interface · Paramètres

import { D, VERSION, save, backupFile, restoreFrom, resetAll, shareFile, estimate } from './data.js';
import { $, $$, esc, ic, X, APPS, appIc, toast, confirmDlg, wallScene, applyTheme, fsize } from './common.js';
import { RENDER } from './apps.js';
import { logo } from './look.js';

/** Lignes du réglage Dock : applis épinglées dans l'ordre (avec ↑ ↓), puis les autres. */
function pinRows() {
  const P = D.state.cfg.pins.filter(k => APPS[k] && !APPS[k].hide && k !== 'files'), autres = Object.keys(APPS).filter(k => !APPS[k].hide && k !== 'files' && !P.includes(k));
  const ligne = (k, i) => `<div class="pin"><label class="chk"><input type="checkbox" data-pin="${k}" ${i >= 0 ? 'checked' : ''}>${appIc(k, 28)}${APPS[k].t}</label>${i >= 0 ? `<span class="grow"></span><button class="tbtn" data-mv="${k}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Monter ${APPS[k].t} dans la liste (plus près de Cayu)">${ic('up', 16)}</button><button class="tbtn" data-mv="${k}" data-d="1" ${i === P.length - 1 ? 'disabled' : ''} aria-label="Descendre ${APPS[k].t} dans la liste (plus loin de Cayu)">${ic('down', 16)}</button>` : ''}</div>`;
  return (P.length ? `<h5>Épinglées</h5>${P.map(ligne).join('')}` : '') + (autres.length ? `<h5>Non épinglées</h5>${autres.map(k => ligne(k, -1)).join('')}` : '');
}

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
  const WALLS = [['cayu', 'Sauge']];
  let armed = false;
  const seg = (key, opts) => `<div class="seg" data-seg="${key}">${opts.map(([k, l]) => `<button data-v="${k}" class="${D.state.cfg[key] === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const render = async () => {
    const c = D.state.cfg, last = c.lastBackup;
    const est = await estimate();
    // 0.6 : garder la position de défilement (et l'élément actif) quand la page se redessine
    const sc = $('.set', b)?.scrollTop || 0, fo = document.activeElement?.closest?.('[data-pin],[data-mv]'), cle = fo && (fo.dataset.pin ? `[data-pin="${fo.dataset.pin}"]` : `[data-mv="${fo.dataset.mv}"][data-d="${fo.dataset.d}"]`);
    queueMicrotask(() => { const st = $('.set', b); if (st) st.scrollTop = sc; if (cle) { const x = $(cle, b); x && !x.disabled && x.focus({ preventScroll: true }); } });
    b.innerHTML = `<div class="set">
    <section data-sec="wall"><h3>Fond d’écran</h3><p>Sélectionnez le fond d’écran du bureau.</p><div class="walls">${WALLS.map(([k, l]) => `<button class="wsw wall bureau ${k}${c.wall !== 'photo' ? ' on' : ''}" data-wall="${k}" aria-label="${l}">${wallScene(k)}<span>${l}</span></button>`).join('')}<label class="wsw wphoto${c.wall === 'photo' ? ' on' : ''}">${ic('photos', 22)}<span>Votre photo</span><input type="file" accept="image/*" hidden data-photo></label></div></section>
    <section data-sec="theme"><h3>Apparence</h3><p>Sélectionnez votre préférence. Par défaut, le thème s’adaptera au système de votre téléphone.</p>${seg('theme', [['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']])}</section>
    <section data-sec="dock"><h3>Dock</h3><p>Ajoutez et organisez vos applications favorites comme vous le souhaitez.</p><div class="pins">${pinRows()}</div><button class="tbtn" style="height:36px;margin-top:10px" disabled aria-disabled="true">${ic('download', 16)} Télécharger une application (.cayu) <span class="a-venir">À venir</span></button></section>
    <section data-sec="save"><h3>Sauvegarde du bureau</h3><p>Aucune de vos données n’est stockée sur un serveur. Toutes sont stockées sur l’appareil avec lequel vous utilisez l’application. Si vous supprimez l’application, vos données le seront aussi.</p><p><b>Pensez à télécharger une sauvegarde (.cayu) de votre bureau !</b></p><div class="row"><button class="btnp" data-backup>${ic('download', 16)} Télécharger une sauvegarde (.cayu)</button><label class="tbtn" style="height:36px">${ic('up', 16)} Restaurer une sauvegarde (.cayu)<input type="file" hidden data-restore></label></div><p style="margin-top:10px">Espace utilisé : ${est.quota ? `${esc(fsize(est.used))} sur ${esc(fsize(est.quota))} disponibles` : 'information non fournie par le navigateur'}.</p></section>
    <section data-sec="reset"><h3>Effacer les données</h3><p>Efface toutes les données stockées dans l’application. Pensez à télécharger votre sauvegarde (.cayu) avant.</p><button class="btnd${armed ? ' arm' : ''}" data-reset>${armed ? 'Confirmer : tout effacer' : 'Effacer les données'}</button></section>
    <section data-sec="licences"><h3>Licences open source</h3><p>CayuOS s’appuie sur des éléments libres. Merci à leurs auteurs.</p><table class="lic"><tbody><tr><td>Police Rubik (Hubert et Fischer)</td><td>SIL Open Font License 1.1</td></tr><tr><td>Police JetBrains Mono (JetBrains)</td><td>SIL Open Font License 1.1</td></tr><tr><td>Police Inter, en secours (Rasmus Andersson)</td><td>SIL Open Font License 1.1</td></tr><tr><td>Formats OpenDocument .odt, .ods, .odp (OASIS, ISO/IEC 26300)</td><td>Norme ouverte</td></tr><tr><td>pdf.js 6.2 (Mozilla) : visionneuse PDF</td><td>Apache 2.0</td></tr><tr><td>Polices Foxit et Liberation fournies avec pdf.js</td><td>BSD · SIL Open Font License 1.1</td></tr></tbody></table></section>
    <section data-sec="about" style="border:0"><div class="about">${logo(28)}<div><h3>Version ${VERSION}</h3><p style="margin:0">Un bureau d’ordinateur complet… dans votre poche !</p></div></div></section></div>`;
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
    const mv = t.closest('[data-mv]');
    if (mv) { const P = D.state.cfg.pins.filter(k => k !== 'files' && APPS[k] && !APPS[k].hide), i = P.indexOf(mv.dataset.mv), j = i + +mv.dataset.d; if (i >= 0 && j >= 0 && j < P.length) { [P[i], P[j]] = [P[j], P[i]]; D.state.cfg.pins = ['files', ...P]; save(); X.renderDock?.(); render(); } return; }
    if (t.closest('[data-reset]')) {
      if (!armed) { armed = true; render(); setTimeout(() => { if (armed) { armed = false; render(); } }, 5000); return; }
      armed = false;
      await resetAll();
      toast('Bureau réinitialisé.');
    }
  });
  b.addEventListener('change', async e => {
    const t = e.target;
    if (t.matches('[data-pin]')) { const k = t.dataset.pin; D.state.cfg.pins = t.checked ? [...D.state.cfg.pins, k] : D.state.cfg.pins.filter(x => x !== k); save(); X.renderDock?.(); render(); }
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
