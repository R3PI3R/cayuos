// CayuOS · démarrage
import { D, load, on, VERSION } from './ui/data.js';
import { $, X, toast, applyTheme } from './ui/common.js';
import './ui/apps.js';
import './ui/settings.js';
import { renderHome } from './ui/home.js';
import { launchOS } from './ui/desktop.js';

X.launch = launchOS;
$('#launch').onclick = launchOS;

(async () => {
  let res = { migrated: false };
  try { res = await load(); } catch (e) { console.error(e); toast('Impossible de charger vos fichiers. Rechargez la page.'); return; }
  applyTheme();
  renderHome();
  if (res.migrated) toast('CayuOS passe en version ' + VERSION + ' : vos fichiers ont été transférés vers le nouveau stockage.');
  if (!D.persistent) toast('Stockage temporaire : vos fichiers ne seront pas conservés dans ce navigateur.');
  on((kind, info) => { if (kind === 'error') toast(info.msg); });
  if (location.hash === '#bureau') launchOS();
})();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
